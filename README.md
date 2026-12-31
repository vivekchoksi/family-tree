# Family tree

A private, password-protected, text-only family tree. React, Vite, Tailwind, [family-chart](https://github.com/donatso/family-chart), Cloudflare Pages + D1. Runs on free plans.

Anyone with the family password can view. To edit, the app asks for a name and email, which are recorded with each change (not verified). Every save is kept as a version that can be restored from **History**.

## Local development

Needs Node 22.19 or newer.

```bash
npm install
cp .dev.vars.example .dev.vars   # then set a passphrase
npm run db:local
npm run preview                  # http://localhost:8788
```

For live reload, keep `npx wrangler pages dev` running and start `npm run dev` in a second terminal (run `npm run build` once first).

`npm test` runs the model tests.

## Deploy

```bash
npx wrangler login
npx wrangler d1 create family-tree          # copy database_id into wrangler.toml
npm run db:remote                            # also run before deploying a new migration
npx wrangler pages project create vchoksi-family-tree --production-branch main
npx wrangler pages secret put FAMILY_PASSWORD
npm run deploy
```

Use a long passphrase: it is the only lock. Changing it signs everyone out (redeploy after changing).

## Backups

**Download JSON** saves the current tree as JSON. Do not commit exports. D1 Time Travel can also restore the whole database to any minute in the last 7 days on the free plan.

## Layout

| Path | What it holds |
| --- | --- |
| `src/model/` | Data model, rules, branch filter, chart adapter (pure, tested) |
| `src/components/` | UI |
| `functions/api/` | API routes |
| `functions/lib/auth.ts` | The only code that knows how sign-in works |
| `migrations/` | Database schema |

## Limits

The chart is always drawn around one person, so it cannot show every relative at once. Up to 1,000 people.
