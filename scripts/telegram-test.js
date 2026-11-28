// scripts/telegram-test.js — sends one message to verify the Telegram bot is configured.
// Run once: node scripts/telegram-test.js
import 'dotenv/config';
import { sendTelegram } from '../lib/telegram.js';

await sendTelegram(
  '✅ RWA Watch Alerts is live. You\'ll get a message here whenever tokenised stocks or gold split from their Chainlink oracle while markets are shut.'
);
console.log('Done.');
