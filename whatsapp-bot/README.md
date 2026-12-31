# WhatsApp auto-reply bot

1. Start ShaivaLLMPlatforms and copy your unified key from the **Keys** page.
2. At https://developers.facebook.com create an app, add **WhatsApp**, and note the
   access token, phone number ID, app secret and Graph API version.
3. Copy `.env.example` to `.env` and fill it in.
4. Edit `config.json`: `enabled` (auto-reply on/off), `style` (`professional`,
   `friendly`, `funny`), working hours, away message and your business details.
5. Run: `node --env-file=.env bot.mjs`
6. Meta needs a public HTTPS address. Point a tunnel (for example Cloudflare Tunnel)
   at port 3002, **not** 3001, and set the webhook in Meta to
   `https://YOUR-ADDRESS/webhook` with your `VERIFY_TOKEN`. Subscribe to `messages`.

Chat logs are saved in `chat-log.jsonl`. They hold customers' numbers and messages, so
keep the file private.

Before going live, read Meta's WhatsApp Business terms. They restrict general-purpose
AI assistants; keep the bot about your own business.
