// test/nyse-calendar.test.js — NYSE calendar unit tests (node:test, no extra deps)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isNYSEOpen } from '../lib/nyse-calendar.js';

// ── EST regular session ───────────────────────────────────────────────────────
// 2026-11-25 (Wednesday) is a plain trading day, fully in EST (UTC−5).

describe('EST — regular trading day', () => {
  it('10:00 AM ET (15:00 UTC) is open', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-25T15:00:00Z')), true);
  });

  it('9:00 AM ET (14:00 UTC) is before open', () => {
    // 14:00 UTC − 5h = 9:00 AM ET → before the 9:30 AM bell
    assert.equal(isNYSEOpen(new Date('2026-11-25T14:00:00Z')), false);
  });

  it('4:00 PM ET (21:00 UTC) is after close', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-25T21:00:00Z')), false);
  });
});

// ── EDT regular session ───────────────────────────────────────────────────────
// 2026-07-15 (Wednesday) is a plain trading day, fully in EDT (UTC−4).

describe('EDT — regular trading day', () => {
  it('10:00 AM ET (14:00 UTC) is open', () => {
    // 14:00 UTC − 4h = 10:00 AM ET → open
    assert.equal(isNYSEOpen(new Date('2026-07-15T14:00:00Z')), true);
  });

  it('4:30 PM ET (20:30 UTC) is after close', () => {
    // 20:30 UTC − 4h = 4:30 PM ET → after 4:00 PM close
    assert.equal(isNYSEOpen(new Date('2026-07-15T20:30:00Z')), false);
  });
});

// ── DST sensitivity: same UTC time, opposite state in EST vs EDT ──────────────

describe('DST sensitivity', () => {
  it('14:00 UTC is BEFORE open in EST (9:00 AM) but IN-SESSION in EDT (10:00 AM)', () => {
    // Winter (EST): 2026-01-14, 14:00 UTC = 9:00 AM ET → before 9:30 bell → closed
    assert.equal(isNYSEOpen(new Date('2026-01-14T14:00:00Z')), false);
    // Summer (EDT): 2026-07-15, 14:00 UTC = 10:00 AM ET → open
    assert.equal(isNYSEOpen(new Date('2026-07-15T14:00:00Z')), true);
  });

  it('20:30 UTC is IN-SESSION in EST (3:30 PM) but AFTER close in EDT (4:30 PM)', () => {
    // Winter (EST): 2026-01-14, 20:30 UTC = 3:30 PM ET → open
    assert.equal(isNYSEOpen(new Date('2026-01-14T20:30:00Z')), true);
    // Summer (EDT): 2026-07-15, 20:30 UTC = 4:30 PM ET → closed
    assert.equal(isNYSEOpen(new Date('2026-07-15T20:30:00Z')), false);
  });
});

// ── Full holiday ──────────────────────────────────────────────────────────────

describe('Full holidays', () => {
  it('Thanksgiving 2026 (Nov 26, Thursday) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-26T15:00:00Z')), false);
  });

  it('Christmas 2026 (Dec 25, Friday) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2026-12-25T15:00:00Z')), false);
  });

  it('New Year 2027 (Jan 1, Friday) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2027-01-01T15:00:00Z')), false);
  });

  it('Independence Day observed 2027 (Jul 5, Monday) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2027-07-05T14:00:00Z')), false);
  });
});

// ── Early-close day ───────────────────────────────────────────────────────────
// 2026-11-27 (Friday, day after Thanksgiving): closes at 1:00 PM ET.
// All times in EST (UTC−5): subtract 5h from UTC.

describe('Early-close day (2026-11-27)', () => {
  it('12:30 PM ET (17:30 UTC) is open', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-27T17:30:00Z')), true);
  });

  it('exactly 1:00 PM ET (18:00 UTC) is closed (close is exclusive)', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-27T18:00:00Z')), false);
  });

  it('1:30 PM ET (18:30 UTC) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-27T18:30:00Z')), false);
  });
});

// ── Weekends ──────────────────────────────────────────────────────────────────

describe('Weekends', () => {
  it('Saturday (2026-11-21) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-21T15:00:00Z')), false);
  });

  it('Sunday (2026-11-22) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-22T15:00:00Z')), false);
  });
});

// ── DST switch days ───────────────────────────────────────────────────────────

describe('DST switch days (always weekends → always closed)', () => {
  it('Spring-forward Sunday (2026-03-08) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2026-03-08T15:00:00Z')), false);
  });

  it('Fall-back Sunday (2026-11-01) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2026-11-01T15:00:00Z')), false);
  });

  it('First EDT trading day (2026-03-09, Monday) 10:00 AM ET is open', () => {
    // 2026-03-09: now in EDT (UTC−4), so 10:00 AM ET = 14:00 UTC
    assert.equal(isNYSEOpen(new Date('2026-03-09T14:00:00Z')), true);
  });

  it('First EST trading day (2026-11-02, Monday) 10:00 AM ET is open', () => {
    // 2026-11-02: now back in EST (UTC−5), so 10:00 AM ET = 15:00 UTC
    assert.equal(isNYSEOpen(new Date('2026-11-02T15:00:00Z')), true);
  });
});

// ── 2027 early-close ──────────────────────────────────────────────────────────

describe('2027 early-close day (Nov 26, day after Thanksgiving)', () => {
  it('11:00 AM ET (16:00 UTC, EST) is open', () => {
    assert.equal(isNYSEOpen(new Date('2027-11-26T16:00:00Z')), true);
  });

  it('2:00 PM ET (19:00 UTC, EST) is closed', () => {
    assert.equal(isNYSEOpen(new Date('2027-11-26T19:00:00Z')), false);
  });
});
