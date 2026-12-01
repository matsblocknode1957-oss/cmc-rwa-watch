# RWA Watch: is the oracle telling the truth while the market is shut?

Tokenised stocks and gold keep trading when their real markets are closed. The Chainlink oracles that DeFi lending relies on mostly don't. RWA Watch measures that gap every 15 minutes from CoinMarketCap's RWA data and tells you when not to trust the oracle.

**Live dashboard:** https://rwa-watch.netlify.app  
**Oracle check API:** https://rwa-watch.netlify.app/api/check  
**Live alerts on Telegram:** https://t.me/rwawatch_alerts  
**Demo video:** https://youtu.be/CbF5Nlv76_k  
Built by [FintechCheck](https://pegcheck.uk) · [@PegCheckApp](https://x.com/PegCheckApp)  
Track: Real World Assets · [#BuildwithCMC](https://x.com/hashtag/BuildwithCMC)

---

## Why it matters

Lending protocols value tokenised collateral using a Chainlink oracle. When NYSE or gold markets are shut, the oracle barely updates — but tokens keep trading 24/7.

If the real price moves while the oracle is frozen, the protocol is valuing collateral at a stale number. Too high means bad debt waiting to happen; too low means users get liquidated or under-borrow unfairly.

---

## What we found (17 Nov – 1 Dec 2026)

### Caught live — 24 Nov, NVDA

At 09:32 UTC, with the US market shut, tokenised NVDA was trading 3.49% below a Chainlink price that had not updated for 762 minutes. RWA Watch opened a live alert. At the 14:30 opening bell the oracle moved to meet the tokens, and the alert closed itself at 14:32 UTC with the gap at +0.26%. Nobody touched it.

### Caught again — 25 Nov, NVDA

At 07:47 UTC, with the US market shut, tokenised NVDA was trading 3.97% below a Chainlink price that had not updated for 654 minutes. RWA Watch opened a live alert. It closed itself at 14:48 UTC, after the opening bell, with the gap at +0.43%.

### Caught a third time — 27 Nov, NVDA (after Thanksgiving)

At 02:46 UTC, after the US market had been shut all Thursday for Thanksgiving, tokenised NVDA was trading 3.15% above a Chainlink price that had not updated for 355 minutes. This time the oracle was the one that was too low. The alert closed itself at 13:18 UTC, before the open, once the oracle's pre-market update brought the gap down to 1.20%.

### Caught a fifth time — 1 Dec, NVDA

At 11:00 UTC, with the US market shut, tokenised NVDA traded 3.41% above a Chainlink price that had not updated for 13.4 hours. RWA Watch opened a live alert and posted it to Telegram. It closed itself at 13:16 UTC, 2h 16m later, with the gap at +1.44%. The oracle moved to meet the tokens.

### Caught a fourth time — 30 Nov, TSLA

With the US market shut, tokenised TSLA was trading 3.50% above a Chainlink price that had not updated for 1,128 minutes (18.8 hours). RWA Watch opened a live alert. It closed itself 43 minutes later with the gap at +1.39%. The oracle moved to meet the tokens.

### 23 Nov — NVDA: tokens moved first, the oracle caught up at the bell

Tokens drifted upward all weekend while the oracle stayed put, reaching +9.45% above the oracle by Mon 09:17 UTC before any news broke. Nvidia reinstated Jensen Huang as CEO (news landed 13:46–14:02 UTC); at 14:16 UTC tokens were $160.66 vs oracle $143.52 (+11.94%, volume-weighted). The oracle caught up at 14:30:37. The backtest flags this weekend divergence as early as Sat 21 Nov 22:17 UTC.

### 20–22 Nov — gold: tokens and the oracle disagreed all weekend

Gold markets shut at 22:00 UTC on Friday. While they were shut, the Chainlink XAU/USD feed on Arbitrum didn't settle on one price. In three bursts (Friday night, Saturday late morning, and Sunday afternoon into evening) it flipped back and forth between exactly two values, $3,538.18 and $3,575.31, about 1% apart, more than 50 times, and in between it went quiet for long stretches, including 24 hours from Saturday to Sunday. Tokenised gold kept trading between $3,500 and $3,553, up to 2.12% below the oracle when the oracle sat on its higher value (Sat 21 Nov 04:30 UTC). When gold reopened at 23:00 UTC on Sunday it traded around $3,581, and the tokens went back to their usual small discount (about 0.27%). Over the weekend the tokens drifted low, and even the oracle couldn't settle on a price.

That is the point: while the market is shut, nobody knows which price is right, and a lending protocol is relying on one of them.

### Real money

In the 24 hours to Sun 22 Nov 14:00 UTC, with markets shut, CoinMarketCap recorded **$91.6M** of tokenised NVDA, **$209.6M** of gold, **$26.1M** of TSLA, and **$21.9M** of SPY trading.

### Honest note

This covers a few closed-market periods, not years of data. The claim is not "tokens predict the open"; it is "while the market is shut, tokens and the oracle can disagree by several per cent, and nobody knows which is right until it reopens."

---

## What's next: from warning to protection

RWA Watch already tells you when not to trust the oracle. The next step is acting on it. Its verdict can feed StableGuard, our on-chain circuit breaker (already live on Arbitrum Sepolia, where it zeroes Morpho market caps during a stablecoin depeg). For a lending market that accepts tokenised NVDA or gold as collateral, that means new borrowing pauses automatically while the market is shut and the token price and oracle disagree, then reopens on its own once they agree again. Repaying and adding collateral stay open the whole time. The detection side is RWA Watch, the protection side is StableGuard; joining them is the next build.

On 26 Nov 2026 Chainlink launched Chainlink 24/7, weekend and holiday pricing for tokenised assets, which confirms the problem is real. Many markets still run on 24/5 feeds (Robinhood Chain's stock feeds, for example, can hold their last price over weekends), and where weekend prices do exist, an independent check of them against where the tokens actually trade is still worth having. RWA Watch is built to do both.

---

## How it works

```
Railway cron (every 15 min)
  → CMC /v5/real-world-assets/quotes/latest  (one API call, all assets)
  → Chainlink AggregatorV3 feeds on Arbitrum One  (one RPC call per feed)
  → Supabase: rwa_quotes + rwa_alerts tables
  → Netlify: static dashboard + serverless API functions
```

**Assets and Chainlink feeds on Arbitrum One:**

| Asset | CMC rwa\_id | Chainlink feed address |
|-------|------------|------------------------|
| GOLD  | 1   | `0x1F954Dc24a49708C26E0C1777f16750B5C6d5a2c` |
| NVDA  | 2   | `0x4881A4418b5F2460B21d6F08CD5aA0678a7f262F` |
| AAPL  | 3   | `0x8d0CC5f38f9E802475f2CFf4F9fc7000C2E1557c` |
| TSLA  | 14  | `0x3609baAa0a9b1f0FE4d6CC01884585d0e191C3E3` |
| SPY   | 86  | `0x46306F3795342117721D8DEd50fbcF6DF2b3cc10` |
| QQQ   | 118 | — no Arbitrum feed |

**Price calculation:** volume-weighted median across all tokens for the asset. Tokens are excluded if they are Hyperliquid perpetuals, have a price frozen for 8 consecutive polls, or have zero volume. Per-gram gold tokens are converted to troy ounces (×31.1035) before comparison.

**Market hours:** NYSE calendar for equities — regular session 9:30 AM–4:00 PM ET (1:00 PM ET on early-close days). DST-aware: uses America/New_York via the Intl API, so summer (EDT) and winter (EST) are handled correctly. Gold: open Sun 23:00 – Fri 22:00 UTC with a daily break 22:00–23:00 UTC.

**Alert thresholds** (trigger / clear, `lib/thresholds.js`):

| Asset | Market open | Market closed |
|-------|-------------|---------------|
| SPY, NVDA, TSLA | 2.0% / 1.0% | 3.0% / 1.5% |
| GOLD | 1.5% / 0.75% | 1.5% / 0.75% |

Backtest replays the same alert rules over stored history and writes results to `dashboard/backtest-alerts.json`.

---

## Oracle check API

Returns a machine-readable trust verdict for any asset. Use it in bots, agents, or scripts before acting on a Chainlink price.

```
GET /api/check            → all assets (array)
GET /api/check?asset=NVDA → one asset
```

```bash
curl https://rwa-watch.netlify.app/api/check?asset=NVDA
```

**Verdicts:**

| Verdict | Meaning |
|---------|---------|
| `OK` | Gap is below half the trigger threshold. |
| `CAUTION` | Gap is at or above half the trigger threshold but below the trigger. |
| `DO_NOT_TRUST` | An active alert is open, or the gap meets or exceeds the trigger threshold. |
| `NO_ORACLE` | No Chainlink feed exists for this asset on Arbitrum One (QQQ). |
| `UNKNOWN` | Our latest poll is more than 35 minutes old, or the gap could not be computed. |

**Example response (real, 24 Nov 13:17 UTC, during the live alert):**

```json
{
  "asset": "NVDA",
  "verdict": "DO_NOT_TRUST",
  "reason": "An active divergence alert is open for NVDA (gap -2.35%, market closed).",
  "market": { "state": "closed" },
  "oracle": {
    "source": "Chainlink",
    "network": "Arbitrum One",
    "feed_address": "0x4881A4418b5F2460B21d6F08CD5aA0678a7f262F",
    "price": 161.11,
    "updated_at": "2026-11-24T13:01:04+00:00",
    "age_minutes": 17
  },
  "tokens": { "median_price": 157.324094, "tokens_used": 7, "volume_24h_usd": 784236695.32, "excluded_count": 1 },
  "gap_pct": -2.3499,
  "alert_open": true,
  "data_as_of": "2026-11-24T13:02:37.286+00:00"
}
```

CORS is open. Cache: 60 seconds. Full spec: [`/openapi.json`](https://rwa-watch.netlify.app/openapi.json). Agent-friendly description: [`/llms.txt`](https://rwa-watch.netlify.app/llms.txt).

---

## What the CMC API made possible

**Cross-issuer volume-weighted price.** One call to `/v5/real-world-assets/quotes/latest` returns every issuer's token for an asset with price, 24h volume, and market cap. That is what makes a volume-weighted median across all issuers possible in a single request — no scraping, no joins.

**24/7 token pricing.** CMC's RWA data reports token prices continuously, not just during market hours. That continuous feed is the only way to observe what the market thinks while NYSE is shut.

---

## Where the CMC API got in the way

- **No per-token last-updated timestamp.** We detect frozen prices ourselves: eight consecutive polls with an identical price mark a token as stale. One SPY token sat at exactly $714.344610 for days.
- **Symbol collisions.** Three tokens are all called "SPY". `crypto_id` is the only safe unique key.
- **Non-tradable rows.** Hyperliquid perpetuals sit at frozen, stale prices (the TSLA and QQQ ones at roughly half the spot price) with zero volume. "NA (Derivatives)" rows show a sensible-looking price but zero volume. Both look like tokens but are not tradable spot prices, so both are excluded.
- **Mixed units for gold.** Some gold tokens are priced per gram, not per troy ounce. We detect and correct the discrepancy using the Chainlink reference price as a sanity check.
- **Wrong parameter name.** The quotes endpoint requires `rwa_id`, not `id` — this cost us a failed first call.
- **Rolling volume window.** `volume_24h` is always rolling, so measuring "volume while the market is shut" requires choosing the time window carefully. Token volume is CoinMarketCap's rolling 24-hour figure, so during a weekend or overnight it can include volume from the previous regular session. It is not a measure of liquidity inside the closed-market window.

---

## CMC API call (evidence)

The collector issues one request per poll. From `collector.js`:

```js
const CMC_KEY = process.env.CMC_API_KEY;

async function fetchCmc() {
  const url = new URL('https://pro-api.coinmarketcap.com/v5/real-world-assets/quotes/latest');
  url.searchParams.set('rwa_id', Object.values(ASSETS).map(a => a.rwa_id).join(','));
  const r = await fetch(url.toString(), { headers: { 'X-CMC_PRO_API_KEY': CMC_KEY } });
  if (!r.ok) {
    const body = await r.text();
    throw new Error(`CMC ${r.status}: ${body.slice(0, 300)}`);
  }
  return r.json();
}
```

Trimmed real response (from `probe-output/08b-rwa-quotes-gold-nvda.json`, 17 Nov 2026 13:48 UTC):

```json
{
  "data": {
    "rwa_assets": [
      {
        "name": "Gold",
        "symbol": "GOLD",
        "rwa_id": 1,
        "average_tokenized_price": 3829.7008378987057,
        "tokenized_volume_24h": 237579578.19247985,
        "tokens": [
          {
            "symbol": "PAXG",
            "name": "PAX Gold",
            "price": 3834.680065817812,
            "crypto_id": 4705,
            "issuer_name": "Paxos",
            "market_cap": 1716139739.6998248,
            "volume_24h": 70832289.93113959
          },
          {
            "symbol": "XAUt",
            "name": "Tether Gold",
            "price": 3832.389021898476,
            "crypto_id": 5176,
            "issuer_name": "Tether Holdings",
            "market_cap": 2872082641.464461,
            "volume_24h": 166477763.8882068
          },
          {
            "symbol": "XAUM",
            "name": "Matrixdock Gold",
            "price": 3846.735350200762,
            "crypto_id": 34212,
            "issuer_name": "Matrixdock",
            "market_cap": 66778993.27431691,
            "volume_24h": 509119.73656354897
          }
        ]
      },
      { "...": "5 more assets (NVDA, AAPL, TSLA, SPY, QQQ) follow the same shape" }
    ]
  }
}
```

---

## Run it yourself

**Requirements:** Node 22, a CoinMarketCap Pro API key with RWA endpoint access, a Supabase project, an Arbitrum RPC URL.

```bash
# 1. Clone and install
git clone https://github.com/matsblocknode1957-oss/cmc-rwa-watch.git
cd cmc-rwa-watch
npm install

# 2. Configure
cp .env.example .env
# edit .env and fill in CMC_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY

# 3. Set up the database
# In the Supabase SQL editor, run these in order:
#   schema.sql
#   sql/002_alerts.sql
#   sql/003_rwa_alerts.sql

# 4. Test without writing to the database
DRY_RUN=1 node collector.js

# 5. Run the dashboard locally
node scripts/serve-dashboard.js
# open http://localhost:8888

# 6. Replay alerts over stored history
node scripts/backtest-alerts.js
```

**Environment variables** (see `.env.example`):

| Variable | Required | Notes |
|----------|----------|-------|
| `CMC_API_KEY` | Yes | CoinMarketCap Pro key |
| `SUPABASE_URL` | Yes | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | Anon key (insert + select only) |
| `ARBITRUM_RPC` | No | Defaults to `https://arb1.arbitrum.io/rpc` |
| `DRY_RUN` | No | Set to `1` to skip DB writes |

The Netlify dashboard deploys automatically on push to `main`. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` as environment variables in Netlify's site settings.

---

## Security note

The anon key can insert rows — this is a prototype where the collector and the public dashboard share one key. In production, writes would use a service-role key (never exposed to the browser) and the public would receive read-only access.

---

## Acknowledgements

Thanks to Manoj Kumar Desai (MconnectDAO Web3 Research) for a preliminary methodology review (30 Nov 2026), which led to the timezone-aware NYSE calendar and the rolling-volume labelling.

---

*Not financial advice.*

Licence: MIT. See LICENSE.
