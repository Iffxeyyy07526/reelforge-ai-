# Brand Reel Studio — KASPER FX + PRO STOCK FUND

A mobile-first, white-label short-form content workspace. The product UI carries no third-party brand identity; exported creative assets are intended to use only the selected client brand's supplied assets.

## Current MVP
- Separate KASPER FX and PRO STOCK FUND brand profiles and content guardrails.
- Gemini-powered Reel script, hook, scene beat sheet, caption and hashtag generation.
- Hinglish, Hindi, English and Gujarati language options.
- 15/30/45/60/90-second script durations.
- Human review and copy-to-clipboard flow.
- Server-side Gemini API key handling.

## Planned next phases
1. Supabase authentication, projects, asset storage and job status.
2. Brand asset upload (logos, fonts, palettes, lower thirds and end cards).
3. Python/Skia + FFmpeg rendering worker based on the cinematic-skill workflow.
4. Wikimedia Commons asset sourcing with license and attribution records.
5. Voice generation, subtitle timing, SRT export and scene-level regeneration.
6. Telegram MP4 delivery and approval callbacks.
7. Render queue, retry handling, logs and export history.

**Important:** Vercel hosts the web application and API orchestration. Long-running FFmpeg rendering should run in a separate worker/container, not inside a normal Vercel serverless request. Free tiers have limits; no unlimited free rendering is assumed.

## Local setup

```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY to .env.local
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel
1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Add `GEMINI_API_KEY` and optionally `GEMINI_MODEL` in Project Settings → Environment Variables.
4. Deploy.

Do not commit `.env.local` or expose `GEMINI_API_KEY` through a `NEXT_PUBLIC_` variable.

## Financial content safety
The generator is instructed not to fabricate returns, live prices, testimonials, regulatory claims or product terms. Generated output still requires human fact-checking and compliance review before publication. This project does not execute trades or publish to Instagram.
