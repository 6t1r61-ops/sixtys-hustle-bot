'use strict';

const TelegramBot = require('node-telegram-bot-api');
const { generateDailyTip, generateOpportunityAlert } = require('./tips');
const { createTipJarSession, createPremiumCheckoutSession } = require('./stripe');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const MODE  = process.env.TELEGRAM_MODE || 'polling';

let bot;
if (MODE === 'polling') {
  bot = new TelegramBot(TOKEN, { polling: true });
} else {
  bot = new TelegramBot(TOKEN);
}

// ─── /start ─────────────────────────────────────────────────────────────────
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const name   = msg.from.first_name || 'Hustler';

  await bot.sendMessage(chatId, `
⚡ *Sixty's Hustle Bot — Online* ⚡

Yo ${name}! Welcome to the grind 💪

I'm your AI-powered side hustle wingman — NZ market focused, no fluff.

*Commands:*
/tips          → Daily side hustle gold
/status        → Bot & subscription status
/opportunities → Current hot income picks
/premium       → Unlock premium tips ($5 NZD/mo)
/tipjar        → Support the hustle 🫡

Let's get it. Let's get paid.
  `, { parse_mode: 'Markdown' });
});

// ─── /tips ──────────────────────────────────────────────────────────────────
bot.onText(/\/tips/, async (msg) => {
  const chatId = msg.chat.id;
  await bot.sendMessage(chatId, '🔥 Cooking up today\'s hustle tip...', { reply_to_message_id: msg.message_id });
  await bot.sendChatAction(chatId, 'typing');

  try {
    const tip = await generateDailyTip();
    await bot.sendMessage(chatId, tip, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('[tips] failed:', err);
    await bot.sendMessage(chatId, '⚠️ Tip generation hit a snag. Try again shortly.');
  }
});

// ─── /status ────────────────────────────────────────────────────────────────
bot.onText(/\/status/, async (msg) => {
  const chatId = msg.chat.id;
  const user   = msg.from.username || msg.from.first_name || 'Hustler';
  const now    = new Date().toLocaleString('en-NZ', { timeZone: 'Pacific/Auckland' });

  await bot.sendMessage(chatId, `
⚡ *Bot Status — Sixty's Hustle Engine*

✅ Bot:        Online & grinding
👤 User:       @${user}
🕐 NZ Time:    ${now}
🧠 AI Model:   GPT-4o-mini
💳 Stripe:     Live mode
🌐 Mode:       ${MODE === 'polling' ? 'Long-polling' : 'Webhook'}

*Premium:*    Not active
*Tip Jar:*    Ready

Need more fire? /premium unlocks the full vault.
  `, { parse_mode: 'Markdown' });
});

// ─── /opportunities ─────────────────────────────────────────────────────────
bot.onText(/\/opportunities/, async (msg) => {
  const chatId  = msg.chat.id;
  const sectors = ['tech', 'creative', 'trade', 'remote'];
  const sector  = sectors[Math.floor(Math.random() * sectors.length)];

  await bot.sendMessage(chatId, `📡 Scanning ${sector} sector for opportunities...`);
  await bot.sendChatAction(chatId, 'typing');

  try {
    const alert = await generateOpportunityAlert(sector);
    await bot.sendMessage(chatId, alert, { parse_mode: 'Markdown' });
    await bot.sendMessage(chatId, `
🔍 *More opportunities:*
/opportunities  → More picks
/premium        → Full vault + alerts
/tips           → Daily tip
    `, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('[opportunities] failed:', err);
    await bot.sendMessage(chatId, '⚠️ Scan failed. Retry shortly.');
  }
});

// ─── /premium ───────────────────────────────────────────────────────────────
bot.onText(/\/premium/, async (msg) => {
  const chatId = msg.chat.id;

  await bot.sendMessage(chatId, `
💎 *Premium Vault — $5 NZD/mo*

Unlocks:
→ Daily AI-generated niche tips
→ Priority opportunity alerts
→ Exclusive strategies not posted publicly
→ Early access to new income systems

*One price. Cancel anytime.*

⚙️ Setting up secure checkout...
  `, { parse_mode: 'Markdown' });

  try {
    const url = await createPremiumCheckoutSession(chatId);
    await bot.sendMessage(chatId, `✅ *Checkout ready:*\n${url}`, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('[premium] Stripe error:', err);
    await bot.sendMessage(chatId, '⚠️ Checkout failed. Try /tipjar instead or retry shortly.');
  }
});

// ─── /tipjar ─────────────────────────────────────────────────────────────────
bot.onText(/\/tipjar/, async (msg) => {
  const chatId = msg.chat.id;

  await bot.sendMessage(chatId, `
🫡 *Tip Jar — Support the Hustle*

Every dollar fuels more bots, more research, more wins.

Even $2 keeps the grind going.

⚙️ Setting up tip checkout...
  `, { parse_mode: 'Markdown' });

  try {
    const url = await createTipJarSession(chatId);
    await bot.sendMessage(chatId, `✅ *Tip jar ready:*\n${url}`, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('[tipjar] Stripe error:', err);
    await bot.sendMessage(chatId, '⚠️ Tip jar failed to load. Try again shortly.');
  }
});

// ─── Catch-all: respond naturally to non-command text ──────────────────────
bot.on('message', (msg) => {
  if (!msg.text || msg.text.startsWith('/')) return;
  const chatId = msg.chat.id;
  const text   = msg.text.toLowerCase();

  if (text.includes('thanks') || text.includes('thank')) {
    bot.sendMessage(chatId, '🙌 Keep grinding. Come back tomorrow for more.', { reply_to_message_id: msg.message_id });
  } else if (text.includes('help')) {
    bot.sendMessage(chatId, 'Try /start to see all commands. Fire away 💪', { reply_to_message_id: msg.message_id });
  }
});

// ─── Error handlers ─────────────────────────────────────────────────────────
bot.on('polling_error', (err) => {
  console.error('[telegram] polling error:', err.message);
});

bot.on('webhook_error', (err) => {
  console.error('[telegram] webhook error:', err.message);
});

module.exports = { bot };
