// lib/telegram.js — Telegram send helper + alert message formatter

export async function sendTelegram(text) {
  const dryRun = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true';
  if (dryRun) {
    console.log(`[telegram DRY RUN]\n${text}`);
    return;
  }

  const token  = process.env.RWA_TELEGRAM_BOT_TOKEN;
  const chatId = process.env.RWA_TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.log('[telegram] not configured, skipping');
    return;
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error(`[telegram] send failed HTTP ${res.status}: ${body.slice(0, 120)}`);
    }
  } catch (err) {
    console.error(`[telegram] send error: ${err.message}`);
  }
}

function fmtDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ev fields used:
//   event, asset, gap_pct, market_state, chainlink_updated_at  — always
//   _collectedAt  — poll timestamp (injected by insertAlerts, not stored in DB)
//   _openedAt     — alert open timestamp for CLOSE duration (injected by computeAlerts)
export function formatAlertMessage(ev) {
  const footer = 'rwa-watch.netlify.app\nNot financial advice.';

  if (ev.event === 'open') {
    const absGap    = Math.abs(ev.gap_pct).toFixed(2);
    const dir       = ev.gap_pct >= 0 ? 'above' : 'below';
    const mktState  = ev.market_state === 'open' ? 'market open' : 'market closed';
    const oracleAge = ev.chainlink_updated_at && ev._collectedAt
      ? Math.round((new Date(ev._collectedAt) - new Date(ev.chainlink_updated_at)) / 60_000)
      : null;
    const agePart   = oracleAge != null ? ` · oracle ${oracleAge} min old` : '';
    return `🔴 <b>${ev.asset} alert</b>: tokens ${absGap}% ${dir} the Chainlink price · ${mktState}${agePart}\nVerdict: DO NOT TRUST\n${footer}`;
  }

  if (ev.event === 'close') {
    const sign        = ev.gap_pct >= 0 ? '+' : '';
    const gapStr      = `${sign}${ev.gap_pct.toFixed(2)}%`;
    let durationPart  = '';
    if (ev._openedAt && ev._collectedAt) {
      const mins   = Math.round((new Date(ev._collectedAt) - new Date(ev._openedAt)) / 60_000);
      durationPart = ` · open for ${fmtDuration(mins)}`;
    }
    return `🟢 <b>${ev.asset} alert closed</b>: gap back to ${gapStr}${durationPart}\n${footer}`;
  }

  return null;
}
