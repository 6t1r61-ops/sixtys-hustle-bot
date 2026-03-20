'use strict';

const Stripe = require('stripe');

const STRIPE_KEY = process.env.STRIPE_SECRET_KEY;
const PREMIUM_PRICE_NZD = 500; // $5 NZD in cents

function getStripe() {
  return new Stripe(STRIPE_KEY, { apiVersion: '2024-06-20' });
}

/**
 * One-time tip jar — $2 NZD
 */
async function createTipJarSession(chatId) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: 'nzd',
          product_data: {
            name: "Sixty's Hustle Tip Jar ☕",
            description: 'Support the grind. Every dollar fuels more wins.',
          },
          unit_amount: 200,
        },
        quantity: 1,
      },
    ],
    metadata: {
      chat_id: String(chatId),
      type: 'tip_jar',
    },
    success_url: 'https://t.me/sixtyonerbot?start=thanks',
    cancel_url:  'https://t.me/sixtyonerbot?start=cancelled',
    locale: 'auto',
  });

  return session.url;
}

/**
 * Premium membership — $5 NZD/month recurring
 */
async function createPremiumCheckoutSession(chatId) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'subscription',
    line_items: [
      {
        price_data: {
          currency: 'nzd',
          product_data: {
            name: "Sixty's Premium Vault 💎",
            description: 'Full access: daily AI tips, priority alerts, exclusive strategies. $5 NZD/month.',
          },
          unit_amount: PREMIUM_PRICE_NZD,
          recurring: {
            interval: 'month',
          },
        },
        quantity: 1,
      },
    ],
    metadata: {
      chat_id: String(chatId),
      type: 'premium_subscription',
    },
    success_url: 'https://t.me/sixtyonerbot?start=premium_unlocked',
    cancel_url:  'https://t.me/sixtyonerbot?start=cancelled',
    locale: 'auto',
  });

  return session.url;
}

module.exports = { createTipJarSession, createPremiumCheckoutSession };
