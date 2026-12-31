// WhatsApp auto-reply bot: Meta Cloud API -> ShaivaLLMPlatforms -> reply.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';

const STYLES = {
  professional: 'Be polite, clear and professional.',
  friendly: 'Be warm and casual, with an occasional emoji.',
  funny: 'Be light and playful, but still useful.',
};
const CONFIG_FILE = new URL('./config.json', import.meta.url);
const LOG_FILE = new URL('./chat-log.jsonl', import.meta.url);

// Read on every message, so edits apply without a restart.
export const loadConfig = () => JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));

export function isWorkingTime(config, now = new Date()) {
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  const { start, end } = config.workingHours;
  // A start later than the end means the shift runs past midnight.
  return start <= end ? time >= start && time < end : time >= start || time < end;
}

export function validSignature(body, header, secret) {
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
  return typeof header === 'string' && header.length === expected.length
    && crypto.timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}

const history = new Map();
const seen = new Set();

export async function buildReply(user, text, config, env = process.env, now = new Date()) {
  if (!isWorkingTime(config, now)) return config.awayMessage;
  const past = history.get(user) ?? [];
  const system = `You reply to WhatsApp messages for ${config.businessName}. ${STYLES[config.style] ?? STYLES.friendly} `
    + 'Reply in the language of the customer. Keep it to 1-3 short lines. '
    + 'If asked whether you are a bot or a person, say you are an automated assistant. '
    + `Do not invent facts. Business information: ${config.businessInfo}`;
  const res = await fetch(`${env.LLM_BASE_URL || 'http://localhost:3001/v1'}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.LLM_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'auto', messages: [{ role: 'system', content: system }, ...past, { role: 'user', content: text }] }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`router returned ${res.status}`);
  const reply = (await res.json()).choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('router returned an empty reply');
  history.set(user, [...past, { role: 'user', content: text }, { role: 'assistant', content: reply }].slice(-10));
  return reply;
}

async function send(to, text, env) {
  const res = await fetch(`https://graph.facebook.com/${env.GRAPH_VERSION}/${env.PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`WhatsApp returned ${res.status}: ${await res.text()}`);
}

export async function handle(payload, env = process.env) {
  const messages = (payload.entry ?? []).flatMap((e) => e.changes ?? []).flatMap((c) => c.value?.messages ?? []);
  for (const m of messages) {
    if (m.type !== 'text' || seen.has(m.id)) continue; // Meta can deliver twice
    seen.add(m.id);
    if (seen.size > 1000) seen.delete(seen.values().next().value);
    try {
      const config = loadConfig();
      if (!config.enabled) continue;
      const reply = await buildReply(m.from, m.text.body, config, env);
      await send(m.from, reply, env);
      fs.appendFileSync(LOG_FILE, JSON.stringify({ at: new Date().toISOString(), from: m.from, message: m.text.body, reply }) + '\n');
    } catch (err) {
      console.error('Could not reply:', err.message);
    }
  }
}

export function createServer(env = process.env) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname !== '/webhook') return res.writeHead(404).end();
    if (req.method === 'GET') {
      const ok = url.searchParams.get('hub.verify_token') === env.VERIFY_TOKEN;
      return res.writeHead(ok ? 200 : 403).end(ok ? url.searchParams.get('hub.challenge') : '');
    }
    if (req.method !== 'POST') return res.writeHead(405).end();
    const chunks = [];
    let size = 0;
    req.on('data', (c) => { size += c.length; if (size > 1e6) req.destroy(); else chunks.push(c); });
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      if (!validSignature(body, req.headers['x-hub-signature-256'], env.APP_SECRET)) return res.writeHead(401).end();
      let payload;
      try { payload = JSON.parse(body); } catch { return res.writeHead(400).end(); }
      res.writeHead(200).end(); // answer Meta at once, reply afterwards
      handle(payload, env);
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('bot.mjs')) {
  const need = ['LLM_API_KEY', 'WHATSAPP_TOKEN', 'PHONE_NUMBER_ID', 'VERIFY_TOKEN', 'APP_SECRET', 'GRAPH_VERSION'].filter((k) => !process.env[k]);
  if (need.length) { console.error('Missing in .env: ' + need.join(', ')); process.exit(1); }
  const port = Number(process.env.BOT_PORT || 3002);
  createServer().listen(port, () => console.log(`Bot listening on http://localhost:${port}/webhook`));
}
