'use strict';

const express = require('express');
const path = require('path');

const { bot } = require('./bot');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root endpoint - serve HTML landing page to browsers, JSON to API clients
app.get('/', (req, res) => {
  const acceptsHtml = req.accepts('html');
  const acceptsJson = req.accepts('json');
  
  // If client prefers HTML (browsers), serve the landing page with analytics
  if (acceptsHtml && (!acceptsJson || req.accepts(['html', 'json']) === 'html')) {
    return res.sendFile(path.join(__dirname, '../public/index.html'));
  }
  
  // Otherwise return JSON status (for API clients, health checks, etc.)
  res.json({ status: 'ok', service: 'sixtys-hustle-bot', timestamp: new Date().toISOString() });
});

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// ─── Telegram webhook endpoint ──────────────────────────────────────────────
if (process.env.TELEGRAM_WEBHOOK_PATH && process.env.TELEGRAM_BOT_TOKEN) {
  const TelegramBot = require('node-telegram-bot-api');
  const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  const tb    = new TelegramBot(TOKEN);
  const webhookUrl = `${process.env.WEBHOOK_BASE_URL}${process.env.TELEGRAM_WEBHOOK_PATH}`;
  tb.setWebHook(webhookUrl);
  console.log(`[telegram] webhook set to ${webhookUrl}`);

  app.post(process.env.TELEGRAM_WEBHOOK_PATH, (req, res) => {
    res.status(200).send('OK');
    try { bot.processUpdate(req.body); } catch(e) { console.error('[webhook update error]', e.message); }
  });
}

// ─── Stripe webhook endpoint ─────────────────────────────────────────────────
if (process.env.STRIPE_WEBHOOK_SECRET) {
  app.post('/webhooks/stripe', (req, res) => {
    let event;
    try {
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      console.error('[stripe] webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        console.log(`[stripe] ✅ ${session.metadata?.type} — chatId: ${session.metadata?.chat_id}`);
        break;
      }
      case 'customer.subscription.deleted': {
        console.log('[stripe] subscription cancelled:', event.data.object.id);
        break;
      }
      default:
        console.log(`[stripe] unhandled event: ${event.type}`);
    }

    res.json({ received: true });
  });
}

// ─── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`⚡ Sixty's Hustle Bot running on port ${PORT}`);
});

module.exports = app;
