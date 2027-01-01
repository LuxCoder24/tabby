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
| `HYPERDRIVE` | Hyperdrive binding that holds the `tabby_app` database login |
| `TABBY_DATABASE_URL` | PostgreSQL connection string for local development, used only without `HYPERDRIVE` |
| `TABBY_ORIGIN` | Canonical deployment origin used to create invites and auth return URLs |
| `TABBY_LEGACY_NATHAN` | Verified email for the first existing ledger owner |
| `TABBY_LEGACY_JOSH` | Verified email for the second existing ledger owner |
| `TABBY_SIGN_IN_PROVIDER` | Optional Supabase OAuth provider, `google` or `github` |

### Claim links

A claim link lets an existing person join with any email and keep their history. Add a row to `ot_invites` as the database owner, with a long random `token`, the inviter as `owner`, and `claims` set to the email the history is stored under. Send `TABBY_ORIGIN/?invite=<token>`. Like any invite it works once, for seven days. Whoever accepts it first gets that history, so send it privately. To undo a claim, clear `claims` on the row.

### Database connection

Supabase signs its database certificate with its own private CA, which a Worker's direct TLS socket rejects. Production therefore connects through a Hyperdrive configuration:

- Origin: `db.<project-ref>.supabase.co`, port `5432`, database `postgres`, user `tabby_app`.
- SSL mode `verify-full` with the [Supabase CA certificate](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt).
- Query caching disabled. Otherwise balances can stay stale for a minute after a change.

Bind it as `HYPERDRIVE` in `wrangler.jsonc`. The configuration ID is not a secret; the password stays in Hyperdrive.

Set the Supabase Auth Site URL to `TABBY_ORIGIN` and allow the `/auth/callback` URL. For public email registration, enable email verification and configure a custom SMTP provider. The default Supabase SMTP service only sends to project team members. Configure any optional OAuth provider in Supabase before enabling its button.

Before switching users over, reconcile the source and destination rows again, test both existing accounts, and verify that an invited account can access only its own shared transactions.
