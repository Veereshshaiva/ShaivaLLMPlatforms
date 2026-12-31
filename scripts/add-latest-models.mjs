// Adds the newest chat models each provider lists today to your running router.
// Preview:  node scripts/add-latest-models.mjs
// Add them: node scripts/add-latest-models.mjs --apply
// Settings come from environment variables; see START-HERE.md.

const ROUTER = (process.env.FREELLMAPI_URL || 'http://localhost:3001').replace(/\/$/, '');
const APPLY = process.argv.includes('--apply');

const PROVIDERS = [
  // OpenRouter and NVIDIA list models without a key.
  { platform: 'openrouter', url: 'https://openrouter.ai/api/v1/models', env: 'OPENROUTER_API_KEY', keyless: true,
    // Only models priced at zero, so nothing here can bill you.
    keep: (m) => m.id.endsWith(':free') && Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0 },
  { platform: 'nvidia', url: 'https://integrate.api.nvidia.com/v1/models', env: 'NVIDIA_API_KEY', keyless: true },
  { platform: 'groq', url: 'https://api.groq.com/openai/v1/models', env: 'GROQ_API_KEY' },
  { platform: 'cerebras', url: 'https://api.cerebras.ai/v1/models', env: 'CEREBRAS_API_KEY' },
  { platform: 'mistral', url: 'https://api.mistral.ai/v1/models', env: 'MISTRAL_API_KEY' },
  { platform: 'google', url: 'https://generativelanguage.googleapis.com/v1beta/openai/models', env: 'GEMINI_API_KEY' },
  { platform: 'huggingface', url: 'https://router.huggingface.co/v1/models', env: 'HF_TOKEN' },
  { platform: 'ollama', url: 'https://ollama.com/v1/models', env: 'OLLAMA_API_KEY' },
];

// Model ids that are not chat models.
const NOT_CHAT = /embed|whisper|transcri|tts|speech|audio|voxtral|rerank|guard|moderation|safety|imagen|image-gen|-image|veo|lyria|ocr|parse|reward|retriev|clip|aqa/i;

async function json(url, options = {}) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(30_000) });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, body };
}

async function login() {
  const { FREELLMAPI_EMAIL: email, FREELLMAPI_PASSWORD: password } = process.env;
  if (!email || !password) throw new Error('Set FREELLMAPI_EMAIL and FREELLMAPI_PASSWORD (your dashboard login).');
  const r = await json(`${ROUTER}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }),
  });
  if (!r.ok) throw new Error(`Dashboard login failed (${r.status}): ${r.body.error?.message ?? ''}`);
  return r.body.token;
}

async function main() {
  const token = await login();
  const auth = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const current = await json(`${ROUTER}/api/models`, { headers: auth });
  if (!current.ok) throw new Error(`Could not read the router's models (${current.status}).`);
  const have = new Set(current.body.map((m) => `${m.platform}|${m.modelId}`));

  let found = 0, added = 0, failed = 0;
  for (const p of PROVIDERS) {
    const key = process.env[p.env];
    if (!key && !p.keyless) { console.log(`${p.platform}: skipped (set ${p.env} to include it)`); continue; }

    let list;
    try {
      const r = await json(p.url, key ? { headers: { authorization: `Bearer ${key}` } } : {});
      if (!r.ok || !Array.isArray(r.body.data)) { console.log(`${p.platform}: could not list models (HTTP ${r.status})`); continue; }
      list = r.body.data;
    } catch (err) {
      console.log(`${p.platform}: could not connect (${err.message})`);
      continue;
    }

    const fresh = list
      .map((m) => ({ ...m, id: String(m.id).replace(/^models\//, '') }))
      .filter((m) => !NOT_CHAT.test(m.id) && m.active !== false && (!p.keep || p.keep(m)) && !have.has(`${p.platform}|${m.id}`));

    console.log(`${p.platform}: ${fresh.length} new`);
    for (const m of fresh) {
      found++;
      console.log(`   ${m.id}`);
      if (!APPLY) continue;
      const context = m.context_length ?? m.context_window ?? m.max_context_length;
      const r = await json(`${ROUTER}/api/models`, {
        method: 'POST', headers: auth,
        body: JSON.stringify({
          platform: p.platform,
          modelId: m.id,
          displayName: String(m.name || m.id).slice(0, 200),
          ...(Number.isInteger(context) && context > 0 ? { contextWindow: context } : {}),
          supportsVision: Boolean(m.architecture?.input_modalities?.includes('image') || m.capabilities?.vision),
          ...(m.supported_parameters ? { supportsTools: m.supported_parameters.includes('tools') } : {}),
        }),
      });
      if (r.ok) added++;
      else if (r.status !== 409) { failed++; console.log(`      not added: ${r.body.error?.message ?? r.status}`); }
    }
  }

  console.log(APPLY
    ? `\nDone. Added ${added} models, ${failed} failed.`
    : `\nPreview only: ${found} new models. Run again with --apply to add them.`);
}

main().catch((err) => { console.error(err.message); process.exit(1); });
