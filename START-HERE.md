# Start here

ShaivaLLMPlatforms is based on FreeLLMAPI by Tashfeen Ahmed (MIT license, see `LICENSE`).
Added here: the new name and About page, a website (`client/public/site/`), a WhatsApp bot
(`whatsapp-bot/`) and `scripts/add-latest-models.mjs`.

## What it does

You collect free API keys from several AI companies. The router gives you **one address
and one key** in the OpenAI format, and picks which company answers.

    Your app / chatbot
          |  http://localhost:3001/v1  +  one unified key
          v
    ShaivaLLMPlatforms router  --> picks a model in your fallback order
          |             --> limit hit or error? tries the next one
          v
    Google, Groq, OpenRouter, Mistral, NVIDIA, Cerebras, ...

- Your provider keys are stored encrypted in a local SQLite database.
- `server/` is the router (Node + TypeScript), `client/` is the dashboard (React),
  `desktop/` is the desktop app, `cli/` is the command line tool.

## 1. Install

You need **Node.js 20.18 or newer** (https://nodejs.org). Unzip, then open a terminal
inside the `ShaivaLLMPlatforms` folder.

    npm install

Create your settings file:

    cp .env.example .env          (Windows: copy .env.example .env)
    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Open `.env` and replace `your-64-char-hex-key-here` with the text that command printed.
Keep it safe. If you lose it, saved provider keys cannot be read.

## 2. Run

For daily use:

    npm run build
    npm start -w server

Open http://localhost:3001

For editing the code, use `npm run dev` and open the address the terminal prints.

With Docker instead: `docker compose up -d --build`
(`--build` uses the code in this folder, not the original author's image.)

## 3. First setup in the dashboard

1. Create your account (email + password).
2. Open **Keys** and add a key from any provider. Start with these:

   | Provider   | Get a key at                          |
   |------------|---------------------------------------|
   | Google     | https://aistudio.google.com/apikey    |
   | Groq       | https://console.groq.com/keys         |
   | OpenRouter | https://openrouter.ai/keys            |
   | Cerebras   | https://cloud.cerebras.ai             |
   | Mistral    | https://console.mistral.ai            |
   | NVIDIA     | https://build.nvidia.com              |

3. Copy your **unified API key** from the top of the Keys page.

## 4. Add the newest models

The router already downloads model list updates by itself. On the free tier they arrive
up to 30 days late. This script asks the providers directly what they offer today.
Keep the router running and open a second terminal.

Linux / macOS:

    export FREELLMAPI_EMAIL="you@example.com"
    export FREELLMAPI_PASSWORD="your dashboard password"
    export GROQ_API_KEY="..."        # optional, one per provider you use
    node scripts/add-latest-models.mjs            # preview
    node scripts/add-latest-models.mjs --apply    # add

Windows PowerShell:

    $env:FREELLMAPI_EMAIL="you@example.com"
    $env:FREELLMAPI_PASSWORD="your dashboard password"
    $env:GROQ_API_KEY="..."
    node scripts/add-latest-models.mjs
    node scripts/add-latest-models.mjs --apply

Other key names: `GEMINI_API_KEY`, `CEREBRAS_API_KEY`, `MISTRAL_API_KEY`,
`OPENROUTER_API_KEY`, `NVIDIA_API_KEY`, `HF_TOKEN`, `OLLAMA_API_KEY`.

A model being listed does not prove it is free for your account. OpenRouter is limited to
zero-price models. For the others, do not add a key that has paid billing turned on
unless you accept charges. Test new models in the Playground.

## 5. Use it (for example in your WhatsApp bot)

    curl http://localhost:3001/v1/chat/completions \
      -H "Authorization: Bearer YOUR_UNIFIED_KEY" \
      -H "Content-Type: application/json" \
      -d '{"model":"auto","messages":[{"role":"user","content":"Hi"}]}'

Python:

    from openai import OpenAI
    client = OpenAI(base_url="http://localhost:3001/v1", api_key="YOUR_UNIFIED_KEY")
    r = client.chat.completions.create(model="auto",
        messages=[{"role": "user", "content": "Hi"}])
    print(r.choices[0].message.content)

## 6. Put it on your own GitHub

Create an empty repository named `ShaivaLLMPlatforms` on your account, then run this in the folder:

    git init
    git add .
    git commit -m "ShaivaLLMPlatforms"
    git branch -M main
    git remote add origin https://github.com/veereshshaiva/ShaivaLLMPlatforms.git
    git push -u origin main

Keep the `LICENSE` file and credit the original:
https://github.com/tashfeenahmed/freellmapi

## Sharing with other people

Each person should run their own copy with their own keys. It is built for one user.
Never share your `.env` file or `server/data` folder, and do not put it on the public
internet without protection. Check each provider's terms before using free keys for
a product.

## Problems

- `npm install` fails on `better-sqlite3`: use Node 22 LTS.
- Port already in use: change `PORT` in `.env`.
- Asked for a setup code: it is printed in the server terminal.

## WhatsApp bot
See `whatsapp-bot/README.md`.

## Windows desktop app with the new name
    npm run build
    cd desktop
    npm install
    npm run dist:win
It installs as a separate app from FreeLLMAPI, so add your keys again.

## Use without provider limits (model on your own PC)
Online free tiers always have limits set by the provider. A model running on your own
computer has no quota; its speed and size depend on your RAM and graphics card.

1. Install Ollama from https://ollama.com/download
2. In a terminal: `ollama pull llama3.2`
3. In the dashboard, open **Keys**, add a **custom** endpoint with the address
   `http://localhost:11434/v1`, and add the model `llama3.2`.
4. Put it last in the fallback order, so it answers when the online ones are used up.

## Claude Fable 5.2 and Opus 5.6 (paid)
These are not free. You need your own Anthropic API key with billing, and each request costs money.

1. Create a key at https://console.anthropic.com
2. On **Keys**, add a **custom** endpoint: address `https://api.anthropic.com/v1`, with your key.
3. Add the models `claude-fable-5-2` and `claude-opus-5-6`.
4. Turn them off in the automatic fallback order, so they are used only when you pick them by name.
