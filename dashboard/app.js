(function () {
  'use strict';

  // ── Helpers ────────────────────────────────────────────────────────────────

  function fmt(n, decimals) {
    if (n == null || !Number.isFinite(Number(n))) return '—';
    return Number(n).toLocaleString('en-US', {
      minimumFractionDigits: decimals ?? 2,
      maximumFractionDigits: decimals ?? 2,
    });
  }

  function fmtVol(n) {
    if (n == null || !Number.isFinite(Number(n)) || Number(n) === 0) return null;
    const v = Number(n);
    if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
    if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
    if (v >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
    return `$${Math.round(v)}`;
  }

  function fmtUTC(isoStr) {
    if (!isoStr) return '—';
    return new Date(isoStr).toUTCString().replace(' GMT', ' UTC');
  }

  function fmtHHMM(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  }

  function fmtShortUTC(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    const pad = n => String(n).padStart(2, '0');
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return `${days[d.getUTCDay()]} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  }

  function fmtDateShort(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${days[d.getUTCDay()]} ${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
  }

  function fmtDuration(minutes) {
    if (minutes == null) return '—';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  function gapInfo(gap) {
    if (gap == null) return { text: '—', cls: 'gap-ok' };
    const sign = gap >= 0 ? '+' : '';
    const pct = `${sign}${Number(gap).toFixed(2)}%`;
    if (Math.abs(gap) >= 3) return { text: `${pct} HIGH`, cls: 'gap-high' };
    if (Math.abs(gap) >= 1) return { text: `${pct} WIDE`, cls: 'gap-wide' };
    return { text: pct, cls: 'gap-ok' };
  }

  function clAge(a) {
    if (a.chainlink_age_min != null) return `${a.chainlink_age_min}m`;
    if (!a.chainlink_updated_at) return '—';
    const ms = new Date(a.created_at) - new Date(a.chainlink_updated_at);
    return `${Math.round(ms / 60000)}m`;
  }

  // Returns "Tokens (oracle caught up)" | "Oracle (tokens came back)" | "Met in the middle" | null
  function whoWasRight(openEvt, closeEvt) {
    if (!openEvt || !closeEvt) return null;
    const tO = Number(openEvt.token_median);
    const oO = Number(openEvt.chainlink_price);
    const tC = Number(closeEvt.token_median);
    const oC = Number(closeEvt.chainlink_price);
    if (!tO || !oO || !tC || !oC) return null;
    const dir         = tO > oO ? 1 : -1;
    const oracleMove  = Math.max(0, dir * (oC - oO));
    const tokenMove   = Math.max(0, dir * (tO - tC));
    const total       = oracleMove + tokenMove;
    if (total < 1e-6) return 'Met in the middle';
    const share = oracleMove / total;
    return share >= 0.66 ? 'Tokens (oracle caught up)'
         : share <= 0.34 ? 'Oracle (tokens came back)'
         : 'Met in the middle';
  }

  // ── Annotation plugin ──────────────────────────────────────────────────────
  const rwaAnnotationsPlugin = {
    id: 'rwaAnnotations',
    afterDraw(chart) {
      const opts = chart.options.plugins?.rwaAnnotations;
      if (!opts?.items?.length || !opts.points?.length) return;
      const { ctx, chartArea } = chart;
      const points = opts.points;
      const meta = chart.getDatasetMeta(0);

      function timeToPixel(isoStr) {
        const target = new Date(isoStr).getTime();
        let best = 0, bestDiff = Infinity;
        for (let i = 0; i < points.length; i++) {
          const diff = Math.abs(new Date(points[i].time).getTime() - target);
          if (diff < bestDiff) { bestDiff = diff; best = i; }
        }
        return meta.data[best]?.x ?? chartArea.left;
      }

      ctx.save();
      for (const item of opts.items) {
        if (item.type === 'region') {
          const px1 = timeToPixel(item.fromISO);
          const px2 = timeToPixel(item.toISO);
          const cx  = (px1 + px2) / 2;
          ctx.save();
          ctx.beginPath();
          ctx.rect(chartArea.left, chartArea.top, chartArea.right - chartArea.left, chartArea.bottom - chartArea.top);
          ctx.clip();
          ctx.fillStyle = 'rgba(235,104,52,0.11)';
          ctx.fillRect(px1, chartArea.top, px2 - px1, chartArea.bottom - chartArea.top);
          ctx.restore();
          if (item.label && cx > chartArea.left && cx < chartArea.right) {
            ctx.fillStyle = '#eb6834';
            ctx.font = '600 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(item.label, Math.max(chartArea.left + 2, Math.min(chartArea.right - 2, cx)), chartArea.top + 4);
          }
        } else if (item.type === 'line') {
          const px = timeToPixel(item.atISO);
          if (px > chartArea.left && px < chartArea.right) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(chartArea.left, chartArea.top, chartArea.right - chartArea.left, chartArea.bottom - chartArea.top);
            ctx.clip();
            ctx.strokeStyle = 'rgba(230,237,243,0.45)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 3]);
            ctx.beginPath();
            ctx.moveTo(px, chartArea.top);
            ctx.lineTo(px, chartArea.bottom);
            ctx.stroke();
            ctx.restore();
            if (!item.label) continue;
            ctx.fillStyle = '#c9d1d9';
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(item.label, Math.max(chartArea.left + 2, Math.min(chartArea.right - 2, px)), chartArea.top + 18);
          }
        }
      }
      ctx.restore();
    },
  };

  Chart.register(rwaAnnotationsPlugin);

  const CS_ANNOTATIONS = [
    { type: 'region', fromISO: '2026-11-23T13:46:00Z', toISO: '2026-11-23T14:02:00Z', label: 'News lands' },
    { type: 'line',   atISO:  '2026-11-23T14:30:00Z',                                  label: 'Opening bell' },
  ];
  const CS_GOLD_ANNOTATIONS_OVERVIEW = [
    { type: 'region', fromISO: '2026-11-20T22:00:00Z', toISO: '2026-11-22T23:00:00Z', label: 'Market shut' },
  ];
  const CS_GOLD_ANNOTATIONS_ZOOM = [
    { type: 'line', atISO: '2026-11-22T23:00:00Z', label: 'Gold reopens' },
  ];

  // ── Charts ─────────────────────────────────────────────────────────────────

  Chart.defaults.color = '#8b949e';
  Chart.defaults.borderColor = '#21262d';
  Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif";

  function makeChart(ctx, points, { title, annotations } = {}) {
    return new Chart(ctx, {
      type: 'line',
      data: {
        labels: points.map(p => fmtShortUTC(p.time)),
        datasets: [
          {
            label: 'Token median',
            data: points.map(p => p.tokenMedian),
            borderColor: '#2a78d6',
            backgroundColor: 'transparent',
            borderWidth: 1.5,
            pointRadius: 0,
            tension: 0.15,
            spanGaps: true,
          },
          {
            label: 'Chainlink',
            data: points.map(p => p.clPrice),
            borderColor: '#eb6834',
            backgroundColor: 'transparent',
            borderWidth: 1.5,
            pointRadius: 0,
            stepped: 'before',
            spanGaps: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          rwaAnnotations: annotations?.length ? { points, items: annotations } : { items: [] },
          title: title ? { display: true, text: title, color: '#8b949e', font: { size: 12 } } : { display: false },
          legend: {
            labels: { boxWidth: 12, padding: 16, font: { size: 12 } },
          },
          tooltip: {
            backgroundColor: '#1c2128',
            borderColor: '#30363d',
            borderWidth: 1,
            titleColor: '#8b949e',
            bodyColor: '#e6edf3',
            callbacks: {
              title(items) {
                const idx = items[0]?.dataIndex;
                return points[idx] ? fmtUTC(points[idx].time) : '';
              },
              label(item) {
                const v = item.raw;
                if (v == null) return null;
                const prefix = item.datasetIndex === 0 ? 'Token:    ' : 'Chainlink:';
                return `${prefix} $${Number(v).toFixed(2)}`;
              },
              afterBody(items) {
                const tok = items.find(i => i.datasetIndex === 0)?.raw;
                const cl  = items.find(i => i.datasetIndex === 1)?.raw;
                if (tok != null && cl != null && cl > 0) {
                  const g = (tok - cl) / cl * 100;
                  return [`Gap: ${g >= 0 ? '+' : ''}${g.toFixed(2)}%`];
                }
                return [];
              },
            },
          },
        },
        scales: {
          x: {
            ticks: { maxTicksLimit: 8, maxRotation: 0, font: { size: 11 } },
            grid:  { color: '#21262d' },
          },
          y: {
            grid:  { color: '#21262d' },
            ticks: { font: { size: 11 }, callback: v => `$${Number(v).toFixed(2)}` },
          },
        },
      },
    });
  }

  // ── Verdict badge ──────────────────────────────────────────────────────────

  function verdictBadge(verdict) {
    if (!verdict) return '';
    const map = {
      OK:           { cls: 'verdict-ok',          label: 'OK' },
      CAUTION:      { cls: 'verdict-caution',      label: 'CAUTION' },
      DO_NOT_TRUST: { cls: 'verdict-do-not-trust', label: 'DO NOT TRUST' },
      NO_ORACLE:    { cls: 'verdict-no-oracle',    label: 'NO ORACLE' },
      UNKNOWN:      { cls: 'verdict-unknown',      label: 'UNKNOWN' },
    };
    const v = map[verdict] ?? { cls: 'verdict-unknown', label: verdict };
    return `<span class="verdict-badge ${v.cls}" title="Oracle verdict">${v.label}</span>`;
  }

  // ── Render scorecard ───────────────────────────────────────────────────────

  function renderScorecard(data) {
    const el = document.getElementById('scorecard');
    if (!el) return;
    const cases = data.live_cases ?? [];
    const N = data.live_open_count ?? cases.length;
    if (N === 0) { el.textContent = 'No live alerts yet.'; return; }

    const gaps  = cases.map(c => Math.abs(c.open_gap_pct)).filter(g => g != null && Number.isFinite(g));
    const ages  = cases.map(c => c.chainlink_age_at_open_min).filter(a => a != null && Number.isFinite(a));
    const K     = cases.filter(c => c.who_was_right?.verdict === 'Tokens (oracle caught up)').length;
    const Z     = cases.length;

    const gapMin = gaps.length ? Math.min(...gaps).toFixed(2) : '?';
    const gapMax = gaps.length ? Math.max(...gaps).toFixed(2) : '?';
    const ageMinH = ages.length ? (Math.min(...ages) / 60).toFixed(1) : '?';
    const ageMaxH = ages.length ? (Math.max(...ages) / 60).toFixed(1) : '?';
    const ageStr  = ageMinH === ageMaxH ? `${ageMinH}h` : `${ageMinH}–${ageMaxH}h`;

    el.textContent =
      `Live since 23 Nov: ${N} alert${N !== 1 ? 's' : ''} · ` +
      `gaps of ${gapMin}–${gapMax}% · ` +
      `oracle ${ageStr} old at the time · ` +
      `${Z} of ${N} closed by themselves · ` +
      `in ${K} of ${N} the oracle moved to meet the tokens`;
  }

  // ── Render live cases list ─────────────────────────────────────────────────

  function wwrHtml(verdict) {
    if (!verdict) return '';
    const cls = verdict === 'Tokens (oracle caught up)' ? 'wwr-tokens'
              : verdict === 'Oracle (tokens came back)'  ? 'wwr-oracle'
              : 'wwr-middle';
    return `<span class="live-case-wwr ${cls}">${verdict}</span>`;
  }

  function renderLiveCases(liveCases) {
    const listEl = document.getElementById('live-cases-list');
    if (!listEl) return;
    if (!liveCases.length) {
      listEl.innerHTML = '<p class="casestudy-text">No live alerts closed yet.</p>';
      return;
    }
    const sorted = [...liveCases].sort((a, b) => new Date(b.opened_at) - new Date(a.opened_at));
    listEl.innerHTML = sorted.map(c => {
      const dirStr  = c.open_gap_pct < 0
        ? `${Math.abs(c.open_gap_pct).toFixed(2)}% below`
        : `${Number(c.open_gap_pct).toFixed(2)}% above`;
      const ageH    = c.chainlink_age_at_open_min != null
        ? (c.chainlink_age_at_open_min / 60).toFixed(1) + 'h'
        : '—';
      const closeGap = c.close_gap_pct != null
        ? `${c.close_gap_pct >= 0 ? '+' : ''}${c.close_gap_pct.toFixed(2)}%`
        : '—';
      return `<div class="live-case-item">
        <span class="live-case-date">${fmtDateShort(c.opened_at)}</span>
        <span class="live-case-asset">${c.asset}</span>
        <span class="live-case-gap">${dirStr}</span>
        <span class="live-case-meta">oracle ${ageH} old</span>
        <span class="live-case-meta">closed ${fmtHHMM(c.closed_at)} (${fmtDuration(c.duration_min)}) at ${closeGap}</span>
        ${wwrHtml(c.who_was_right?.verdict)}
      </div>`;
    }).join('');
  }

  // ── Render cards ───────────────────────────────────────────────────────────

  const ASSET_ORDER  = ['SPY', 'NVDA', 'AAPL', 'TSLA', 'GOLD', 'QQQ'];
  const EQUITY_ASSETS = new Set(['SPY', 'NVDA', 'AAPL', 'TSLA']);

  function renderCards(latest, verdictMap) {
    const section = document.getElementById('cards-section');
    section.innerHTML = '';
    for (const asset of ASSET_ORDER) {
      const d = latest[asset];
      if (!d) continue;
      if (verdictMap[asset]?.verdict === 'NO_ORACLE') continue;
      const { text: gapText, cls: gapCls } = gapInfo(d.gap);
      const peerSpreadStr = d.peerSpread != null ? `Spread ${fmt(d.peerSpread, 2)}%` : '';

      const ageStr = d.clAgeMin != null ? ` · ${d.clAgeMin}m ago` : '';
      const closedHtml = !d.market_open && EQUITY_ASSETS.has(asset)
        ? '<div class="card-cl-closed">Market closed: oracle updates slowly, gaps are expected to grow.</div>'
        : '';
      const clHtml = `<div class="card-cl">CL $${fmt(d.clPrice)}${ageStr}${closedHtml}</div>`;

      const card = document.createElement('div');
      card.className = 'card';
      card.id = `card-${asset}`;
      card.innerHTML = `
        <div class="card-header">
          <span class="card-asset">${asset}</span>
          <span class="badge ${d.market_open ? 'badge-open' : 'badge-closed'}">${d.market_open ? 'Open' : 'Closed'}</span>
          ${d.alertOpen ? '<span class="badge badge-alert">Alert open</span>' : ''}
        </div>
        <div class="card-price">$${fmt(d.tokenMedian)}</div>
        ${clHtml}
        <div class="card-gap ${gapCls}">Gap: ${gapText}</div>
        <div class="card-meta">
          <span>${d.tokensUsed} token${d.tokensUsed !== 1 ? 's' : ''}</span>
          ${peerSpreadStr ? `<span>${peerSpreadStr}</span>` : ''}
          ${fmtVol(d.volume24h) ? `<span>rolling 24h vol: ${fmtVol(d.volume24h)}</span>` : ''}
        </div>
        <div class="card-verdict" id="verdict-${asset}">${verdictBadge(verdictMap[asset]?.verdict)}</div>
      `;
      section.appendChild(card);
    }
  }

  function renderCoverageLine(latest, verdictMap) {
    const el = document.getElementById('coverage-line');
    if (!el) return;
    const noOracleAssets = ASSET_ORDER.filter(a => verdictMap[a]?.verdict === 'NO_ORACLE');
    if (!noOracleAssets.length) { el.hidden = true; return; }
    const parts = noOracleAssets.map(a => {
      const d = latest[a];
      const price = d?.tokenMedian != null ? ` $${fmt(d.tokenMedian)}` : '';
      return `<strong>${a}</strong>${price}`;
    });
    const plural = noOracleAssets.length > 1;
    el.innerHTML =
      `Also tracked, no Chainlink feed on Arbitrum yet: ${parts.join(', ')} — ` +
      `token price${plural ? 's' : ''} shown, not checked against an oracle.`;
    el.hidden = false;
  }

  // ── Render alert log ───────────────────────────────────────────────────────

  function computeWhoWasRightMap(allAlerts) {
    // Walk ascending to pair open → close correctly
    const asc = [...allAlerts].sort((a, b) => a.created_at < b.created_at ? -1 : 1);
    const openMap = {};
    const result  = new Map();
    for (const ev of asc) {
      if (ev.alert_type !== 'divergence') continue;
      const key = `${ev.asset}:divergence`;
      if (ev.event === 'open') {
        openMap[key] = ev;
      } else if (ev.event === 'close' && openMap[key]) {
        const verdict = whoWasRight(openMap[key], ev);
        if (verdict) result.set(ev, verdict);
        openMap[key] = null;
      }
    }
    return result;
  }

  function renderAlerts(allAlerts) {
    const tbody = document.getElementById('alerts-body');
    if (!allAlerts.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="loading-cell">No alerts yet.</td></tr>';
      return;
    }
    const wwrMap = computeWhoWasRightMap(allAlerts);
    tbody.innerHTML = allAlerts.map(a => {
      const gapStr = a.gap_pct != null
        ? `${Number(a.gap_pct) >= 0 ? '+' : ''}${Number(a.gap_pct).toFixed(2)}%`
        : '—';
      const sourceLabel = a.source === 'live' ? 'Live' : 'Backtest';
      let wwrCell = '—';
      if (a.event === 'close' && a.alert_type === 'divergence') {
        const verdict = wwrMap.get(a);
        if (verdict) {
          const cls = verdict === 'Tokens (oracle caught up)' ? 'wwr-tokens'
                    : verdict === 'Oracle (tokens came back)'  ? 'wwr-oracle'
                    : 'wwr-middle';
          wwrCell = `<span class="wwr-badge ${cls}">${verdict}</span>`;
        }
      }
      return `<tr>
        <td>${fmtShortUTC(a.created_at)}</td>
        <td><strong>${a.asset}</strong></td>
        <td class="type-${a.alert_type}">${a.alert_type}</td>
        <td class="ev-${a.event}">${a.event.toUpperCase()}</td>
        <td>${a.market_state ?? '—'}</td>
        <td>${gapStr}</td>
        <td>${clAge(a)}</td>
        <td><span class="badge badge-${a.source}">${sourceLabel}</span></td>
        <td>${wwrCell}</td>
      </tr>`;
    }).join('');
  }

  // ── Render excluded / data quality ─────────────────────────────────────────

  function renderExcluded(excluded) {
    const container = document.getElementById('excluded-list');
    if (!excluded.length) {
      container.innerHTML = '<p class="loading-cell" style="color:var(--muted)">No tokens currently excluded.</p>';
      return;
    }
    container.innerHTML = excluded.map(e => `
      <div class="excl-card">
        <div><span class="excl-sym">${e.symbol ?? '?'}</span>
        <span class="excl-issuer"> · ${e.asset} · ${e.issuer ?? '—'}</span></div>
        <span class="excl-reason ${e.excluded_reason}">${
          e.excluded_reason === 'stale'            ? 'Stale — price frozen 2h+'
          : e.excluded_reason === 'hyperliquid_perp' ? 'Hyperliquid perp (not spot)'
          : e.excluded_reason
        }</span>
      </div>
    `).join('');
  }

  // ── Main ───────────────────────────────────────────────────────────────────

  let mainChart = null;

  async function init() {
    let data, verdictMap = {};
    try {
      const [dataRes, checkRes] = await Promise.all([
        fetch('/api/data'),
        fetch('/api/check'),
      ]);
      if (!dataRes.ok) throw new Error(`HTTP ${dataRes.status} ${dataRes.statusText}`);
      data = await dataRes.json();
      if (data.error) throw new Error(data.error);
      if (checkRes.ok) {
        const checkResults = await checkRes.json();
        if (Array.isArray(checkResults)) {
          for (const item of checkResults) verdictMap[item.asset] = item;
        }
      }
    } catch (err) {
      const banner = document.getElementById('error-banner');
      banner.textContent = `Failed to load data: ${err.message}. Please try refreshing.`;
      banner.removeAttribute('hidden');
      document.getElementById('last-updated').textContent = 'Data unavailable';
      return;
    }

    // Header
    document.getElementById('last-updated').textContent =
      `Last updated: ${fmtUTC(data.meta.lastPoll)} · ${(data.meta.total ?? '?').toLocaleString()} total rows`;

    // Scorecard
    renderScorecard(data);

    // Live case study — list all cases + keep 24 Nov chart
    renderLiveCases(data.live_cases ?? []);

    const livePoints = data.casestudy_live_nvda ?? [];
    const liveCase   = (data.live_cases ?? []).find(p => p.asset === 'NVDA');

    if (!livePoints.length) {
      const liveCsSection = document.getElementById('live-cs-section');
      const chartWrap = liveCsSection?.querySelector('.chart-wrap--cs');
      if (chartWrap) chartWrap.hidden = true;
    } else {
      const CS_LIVE_ANNOTATIONS = [
        { type: 'line', atISO: '2026-11-24T14:30:00Z', label: 'Opening bell' },
        ...(liveCase ? [
          { type: 'line', atISO: liveCase.opened_at, label: 'Alert open'  },
          { type: 'line', atISO: liveCase.closed_at, label: 'Alert close' },
        ] : []),
      ];
      makeChart(
        document.getElementById('cs-live-chart').getContext('2d'),
        livePoints,
        { annotations: CS_LIVE_ANNOTATIONS }
      );
    }

    // Cards
    renderCards(data.latest, verdictMap);
    renderCoverageLine(data.latest, verdictMap);

    // Asset picker + main chart
    const picker = document.getElementById('asset-picker');
    const assets = ASSET_ORDER.filter(a => data.series[a]?.length);

    function switchAsset(asset) {
      picker.querySelectorAll('.pick-btn').forEach(b => b.classList.toggle('active', b.dataset.asset === asset));
      const points = data.series[asset] ?? [];
      if (mainChart) {
        mainChart.data.labels = points.map(p => fmtShortUTC(p.time));
        mainChart.data.datasets[0].data = points.map(p => p.tokenMedian);
        mainChart.data.datasets[1].data = points.map(p => p.clPrice);
        mainChart.update('none');
      }
    }

    assets.forEach(asset => {
      const btn = document.createElement('button');
      btn.className = 'pick-btn';
      btn.dataset.asset = asset;
      btn.textContent = asset;
      btn.addEventListener('click', () => switchAsset(asset));
      picker.appendChild(btn);
    });

    const defaultAsset = assets[0] ?? 'SPY';
    const initialPoints = data.series[defaultAsset] ?? [];
    mainChart = makeChart(document.getElementById('main-chart').getContext('2d'), initialPoints);
    switchAsset(defaultAsset);

    // Weekend volume stat line
    const wv = data.weekendVol ?? {};
    const wvEl = document.getElementById('weekend-vol-stat');
    if (wvEl && Object.keys(wv).length) {
      const fv = a => fmtVol(wv[a]) ?? '—';
      wvEl.textContent =
        `In the 24 hours to Sun 22 Nov 14:00 UTC, with markets shut, CoinMarketCap recorded ` +
        `${fv('NVDA')} of tokenised NVDA, ${fv('GOLD')} of gold, ` +
        `${fv('TSLA')} of TSLA and ${fv('SPY')} of SPY trading.`;
    }

    // Case study — full weekend overview
    const csPoints = data.casestudy ?? [];
    makeChart(
      document.getElementById('cs-chart').getContext('2d'),
      csPoints,
      { annotations: CS_ANNOTATIONS.map(a => ({ ...a, label: null })) }
    );

    // Case study — Monday zoom
    const zoomFrom   = new Date('2026-11-23T13:00:00Z').getTime();
    const zoomTo     = new Date('2026-11-23T15:00:00Z').getTime();
    const zoomPoints = csPoints.filter(p => {
      const t = new Date(p.time).getTime();
      return t >= zoomFrom && t <= zoomTo;
    });
    makeChart(
      document.getElementById('cs-zoom-chart').getContext('2d'),
      zoomPoints,
      { annotations: CS_ANNOTATIONS }
    );

    // Case study — GOLD overview
    const csGoldPoints = data.casestudy_gold ?? [];
    makeChart(
      document.getElementById('cs-gold-chart').getContext('2d'),
      csGoldPoints,
      { annotations: CS_GOLD_ANNOTATIONS_OVERVIEW.map(a => ({ ...a, label: null })) }
    );

    // Case study — GOLD zoom
    const goldZoomFrom   = new Date('2026-11-22T20:00:00Z').getTime();
    const goldZoomTo     = new Date('2026-11-23T02:00:00Z').getTime();
    const goldZoomPoints = csGoldPoints.filter(p => {
      const t = new Date(p.time).getTime();
      return t >= goldZoomFrom && t <= goldZoomTo;
    });
    makeChart(
      document.getElementById('cs-gold-zoom-chart').getContext('2d'),
      goldZoomPoints,
      { annotations: CS_GOLD_ANNOTATIONS_ZOOM }
    );

    // Alert log — merge live + backtest
    const liveAlerts = (data.alerts ?? []).map(a => ({ ...a, source: 'live' }));
    let backtestAlerts = [];
    try {
      const br = await fetch('/backtest-alerts.json');
      if (br.ok) {
        backtestAlerts = (await br.json()).map(a => ({ ...a, created_at: a.time, source: 'backtest' }));
      }
    } catch {}
    const allAlerts = [...liveAlerts, ...backtestAlerts]
      .sort((a, b) => (a.created_at > b.created_at ? -1 : 1));
    renderAlerts(allAlerts);

    // Excluded
    renderExcluded(data.excluded ?? []);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
