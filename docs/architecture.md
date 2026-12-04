# Architecture

```text
Mobile browser
   │
   ▼
Next.js dashboard (Vercel)
   ├── Brand profiles + generation API
   ├── Gemini API (scripts, scene plans, captions)
   ├── Supabase (auth, projects, assets, job state) [phase 2]
   │
   ▼
Render queue / worker API [phase 3]
   ├── Python scene compositor (Skia)
   ├── FFmpeg (audio mix, captions, 1080x1920 MP4)
   ├── Licensed asset manifest + credits
   └── Render artifact
          │
          ▼
Telegram Bot API → private delivery chat
```

## Trust boundaries
- Gemini key, Supabase service-role key, Telegram bot token and worker secret stay server-side.
- Browser receives generated content and signed asset URLs only.
- Worker validates a signed job request and writes status transitions.
- A human must approve the script and final video; no auto-posting is included.
- Every asset sourced from Commons records source URL, creator, license and attribution text.
