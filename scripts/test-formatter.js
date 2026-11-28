// scripts/test-formatter.js — verify formatAlertMessage against real alert fixtures.
// Run: node scripts/test-formatter.js
import { formatAlertMessage } from '../lib/telegram.js';

// Oracle ages verified against on-chain round history (scripts/_probe_rounds.js).
// 24 Nov: gap -3.49%, oracle 762 min old.  chainlink_updated_at = collectedAt - 762min
// 25 Nov: gap -3.97%, oracle 654 min old.  chainlink_updated_at = collectedAt - 654min
// 27 Nov: gap +3.15%, oracle 355 min old.  chainlink_updated_at confirmed 2026-11-26T20:51:26Z
const fixtures = [
  {
    label: '24 Nov NVDA — open',
    ev: {
      asset: 'NVDA', event: 'open', alert_type: 'divergence',
      gap_pct: -3.49, market_state: 'closed',
      chainlink_updated_at: '2026-11-23T20:50:00Z',
      _collectedAt: '2026-11-24T09:32:00Z',
    },
    // expected oracle age: 762 min; direction: below
  },
  {
    label: '24 Nov NVDA — close',
    ev: {
      asset: 'NVDA', event: 'close', alert_type: 'divergence',
      gap_pct: 0.26,
      _openedAt: '2026-11-24T09:32:00Z',
      _collectedAt: '2026-11-24T14:32:00Z',
    },
    // expected duration: 5h 0m
  },
  {
    label: '25 Nov NVDA — open',
    ev: {
      asset: 'NVDA', event: 'open', alert_type: 'divergence',
      gap_pct: -3.97, market_state: 'closed',
      chainlink_updated_at: '2026-11-24T20:53:00Z',
      _collectedAt: '2026-11-25T07:47:00Z',
    },
    // expected oracle age: 654 min; direction: below
  },
  {
    label: '25 Nov NVDA — close',
    ev: {
      asset: 'NVDA', event: 'close', alert_type: 'divergence',
      gap_pct: 0.43,
      _openedAt: '2026-11-25T07:47:00Z',
      _collectedAt: '2026-11-25T14:48:00Z',
    },
    // expected duration: 7h 1m
  },
  {
    label: '27 Nov NVDA — open (Thanksgiving)',
    ev: {
      asset: 'NVDA', event: 'open', alert_type: 'divergence',
      gap_pct: 3.15, market_state: 'closed',
      chainlink_updated_at: '2026-11-26T20:51:26Z',
      _collectedAt: '2026-11-27T02:46:05Z',
    },
    // expected oracle age: 355 min; direction: above
  },
  {
    label: '27 Nov NVDA — close',
    ev: {
      asset: 'NVDA', event: 'close', alert_type: 'divergence',
      gap_pct: 1.19,
      _openedAt: '2026-11-27T02:46:05Z',
      _collectedAt: '2026-11-27T13:18:00Z',
    },
    // expected duration: 10h 32m
  },
];

let passed = 0;
let failed = 0;

for (const { label, ev } of fixtures) {
  const msg = formatAlertMessage(ev);
  if (msg == null) {
    console.log(`\n❌ ${label}\n   formatAlertMessage returned null`);
    failed++;
  } else {
    console.log(`\n✅ ${label}\n${msg}`);
    passed++;
  }
}

console.log(`\n${'─'.repeat(60)}`);
console.log(`${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
