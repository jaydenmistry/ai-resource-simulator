# The Receipt — what AI costs

A two-part web app for the *AI for Humans* (ARTI 2130) final project.

1. **Ask:** a real Gemini chatbot. Every answer comes with a receipt for the electricity, water,
   and minerals behind it, with sources.
2. **The town:** a fictional Georgia town in 2046 shares 100 compute credits a day between its
   hospital, school, farms, and personal chatbot use. You decide who gets what.

> Work in progress. Deployment instructions will follow once the app is finished.

## Development

```bash
cp .env.example .env   # add your GEMINI_API_KEY
npm ci
npm run dev            # http://localhost:3000
```

Checks: `npm run lint && npm run typecheck && npm test && npm run build`.

See [docs/BRIEF.md](docs/BRIEF.md) for the project brief and team file ownership.
