# Runbook: Sync / rotate Cloudflare Pages secrets

`pnpm sync:pages-secrets` runs `scripts/sync-pages-secrets.mjs`, which pushes
the runtime variables from `.env.local` to Cloudflare Pages. Use it on first
setup or whenever a runtime secret such as `JWT_SECRET` rotates.

## When to run

- First-time production setup.
- After rotating any runtime secret (see
  [`rotate-jwt-secret.md`](rotate-jwt-secret.md)).

## Steps

1. Put the current runtime values in `.env.local` (gitignored). Never commit
   them.
2. ```bash
   pnpm sync:pages-secrets
   ```
3. Redeploy so cold starts pick up the new values:
   ```bash
   pnpm deploy
   ```
4. Smoke the affected surface. For `JWT_SECRET`, verify sign-in.

## Notes

- The script only writes the variables it knows about; it does not delete
  extras. To remove a stale secret, delete it in the Cloudflare dashboard.
- `pnpm validate:env:deploy` checks that the required runtime secret **names**
  are configured on Cloudflare before deploying — it never reads values.
