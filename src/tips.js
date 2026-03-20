'use strict';

const OpenAI = require('openai');

const OPENAI_KEY = process.env.OPENAI_API_KEY;
const TIPS_PROMPT = `You are Sixty's Hustle Bot — sharp, motivating, and savvy about NZ/AU market opportunities.

Give ONE short, punchy side hustle tip (2-3 sentences max). Include:
- A specific opportunity name or platform
- Why it works right now in NZ
- A rough earning estimate (be realistic, not hype)

Keep it energetic. No fluff. Drop knowledge.`;

const SECTORS = {
  tech:     'AI automation tools, no-code apps, SaaS micro-tools for small NZ businesses',
  creative: 'video editing, podcast production, motion graphics for brands',
  trade:    'EV charging installs, solar setup, home insulation — NZ govt subsidies available',
  remote:   'customer support, data entry, copy writing for USD-paying companies',
};

function getOpenAIClient() {
  return new OpenAI({ apiKey: OPENAI_KEY });
}

async function generateDailyTip() {
  try {
    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: TIPS_PROMPT },
        { role: 'user',   content: 'Give me today\'s hustle tip for NZ.' }
      ],
      max_tokens: 200,
      temperature: 0.85,
    });
    return completion.choices[0].message.content.trim();
  } catch (err) {
    console.error('[tips] OpenAI error:', err.message);
    const fallbacks = [
      '🔥 *Flip TradeMe Finds*\n\nBuy underpriced items at garage sales, resell on TradeMe for 3-5x. Low effort, quick flips. Test with $0 — find free items first.',
      '💡 *Remote Admin Support*\n\nAussie and Singapore businesses pay in AUD/SGD but you work from NZ. Start on Upwork, charge $25-40 USD/hr. No commute needed.',
      '🚀 *AI Content Side-Hustle*\n\nUse GPT + Canva to produce social media content for small NZ businesses at $200-500/mth per client. 3 clients = $900-1500/mth.',
    ];
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }
}

async function generateOpportunityAlert(sector) {
  const focus = SECTORS[sector] || SECTORS.remote;

  try {
    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: `You are Sixty's Hustle Bot. Give a SHORT alert about a current income opportunity in: ${focus}. 2 sentences max. Punchy. No filler.` },
        { role: 'user',   content: `What's a hot income opportunity in ${sector} right now for NZ?` }
      ],
      max_tokens: 150,
      temperature: 0.9,
    });
    return completion.choices[0].message.content.trim();
  } catch (err) {
    return `🚀 ${focus}\n\nThis sector is heating up. Position yourself before the wave.`;
  }
}

module.exports = { generateDailyTip, generateOpportunityAlert };
