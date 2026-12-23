# Tabby

Tabby splits expenses and tracks settlements between friends. Cloudflare Workers serves the app. Supabase supplies authentication, PostgreSQL and a private receipt bucket.

## Development and deployment

Use Node 22.13 or newer. Run `npm ci`, `npm test`, and `npm run build`. Use `npm run dev` with the required settings in a local `.dev.vars` file. For a Cloudflare Workers build connected to GitHub, set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.

Apply the versioned SQL in `supabase/migrations` to a new Supabase project before deploying. Data backups and the legacy import contain private information and belong outside the repository. The database tables grant browser roles zero data privileges. The scoped role is provisioned without a password by the second migration. Enable login and set its password through the database dashboard before configuring the Worker. The Worker validates the Supabase session, checks ledger membership, and reads and writes records on the server. Receipt storage uses the signed-in user’s token and Storage policies. Seed the two verified legacy emails in the private receipt-reader table during deployment.

Set these Cloudflare Worker variables and secrets before deployment.

| Setting | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key for Auth |
| `TABBY_DATABASE_URL` | TLS PostgreSQL connection string, preferably scoped to Tabby's six tables |
| `TABBY_ORIGIN` | Canonical deployment origin used to create invites and auth return URLs |
| `TABBY_LEGACY_NATHAN` | Verified email for the first existing ledger owner |
| `TABBY_LEGACY_JOSH` | Verified email for the second existing ledger owner |
| `TABBY_SIGN_IN_PROVIDER` | Optional Supabase OAuth provider, `google` or `github` |

Set the Supabase Auth Site URL to `TABBY_ORIGIN` and allow the `/auth/callback` URL. For public email registration, enable email verification and configure a custom SMTP provider. The default Supabase SMTP service only sends to project team members. Configure any optional OAuth provider in Supabase before enabling its button.

Before switching users over, reconcile the source and destination rows again, test both existing accounts, and verify that an invited account can access only its own shared transactions.
