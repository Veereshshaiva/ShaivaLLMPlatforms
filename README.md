# ShaivaLLMPlatforms

One key for many AI models. Run your own router on your computer, add your provider keys,
and point any OpenAI-style app at `http://localhost:3001/v1`. When one provider hits its
limit, the next one answers.

- Dashboard for keys, fallback order, playground and analytics
- WhatsApp auto-reply bot (`whatsapp-bot/`)
- Importer for the newest provider models (`scripts/add-latest-models.mjs`)

Free limits are set by each provider and can change.

## Setup

See [START-HERE.md](START-HERE.md).

## Credits and license

Based on [FreeLLMAPI](https://github.com/tashfeenahmed/freellmapi) by Tashfeen Ahmed.
Changes by [veereshshaiva](https://github.com/veereshshaiva). MIT License, see [LICENSE](LICENSE).
