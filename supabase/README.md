# Supabase setup and legacy data migration

The React app is at the repository root. The in-workspace PHP/MySQL archive has been removed after porting its supported workflows; keep the separate backup as the rollback source. The SQL migration creates the application tables, Supabase Auth profile trigger, role/ownership policies, workflow RPCs, status history, and audit records. It does not import rows from MySQL or modify the MySQL database.

## Set up a Supabase project

1. Create a Supabase project and keep its database password and service-role key private.
2. From the repository root, install the Supabase CLI if it is not already available, then link the project and apply the migrations:

   ```sh
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push
   ```

3. Configure the React app by copying `.env.example` to `.env.local` and filling in the project URL and **anon/publishable** key:

   ```text
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```

   Never put a `service_role` key in a `VITE_` variable or in frontend code.

4. Create the first customer account through the app and confirm its email. Promote that account to the initial administrator from the Supabase SQL editor after verifying its email:

   ```sql
   update public.profiles
   set role = 'admin', account_status = 'Active'
   where email = lower('admin@example.com');
   ```

   Keep the first administrator account protected and do not enable public role selection. Subsequent staff invitations are authorized against the active administrator profile.

5. Deploy staff invitations:

   ```sh
   supabase functions deploy invite-staff
   supabase functions deploy resend-staff-invitation
   ```

   Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions; the `SUPABASE_` names are reserved and must not be added as custom secrets. Both functions check the caller's active admin profile; the service key is used only on the server. Their CORS and invitation redirects use `https://voltgrid-staging.vercel.app`; update the constant in both functions when the app gets a different public domain. Pending staff invitations can be resent from the administrator's People list.

6. In Supabase Auth settings, configure the production site URL and allowed redirect URLs for `/set-password` and `/login`. Configure email confirmation and password recovery email delivery before enabling registrations.

## Legacy MySQL data

The legacy MySQL schema and seed dump are not included in this workspace. They are not Supabase migrations and must **not** be applied to the Supabase SQL editor. Keep a verified backup of the MySQL database before extracting records.

The React schema preserves a `profiles.legacy_user_id` column and the original identifiers for bills, complaints, jobs, inquiries, ratings, messages, payments, and status history. Foreign keys to legacy users now reference Supabase Auth UUIDs. A data import must therefore:

1. Export a consistent, access-controlled snapshot of the MySQL tables; do not export password hashes into application logs or browser-visible files.
2. Create/claim each Auth user through a controlled administrative process, then map each old `users.user_id` to the new Auth UUID and set `profiles.legacy_user_id`.
3. Import dependent records in foreign-key order, replacing old numeric user IDs with mapped UUIDs and retaining non-user IDs where possible.
4. Validate per-table row counts, foreign-key mappings, account roles/statuses, amounts, and a sample of each user's visible records under RLS.
5. Arrange password resets or account recovery for imported users. PHP password hashes are not copied as Supabase credentials by this migration.

No automatic importer is included because it needs source-database access, a project-specific identity/consent process, and a secure mapping for legacy accounts. Do not start a production data import until those are decided and tested against a staging project. Use the separate backup as the rollback source; no legacy application files or MySQL seed data remain in this workspace.

## Local frontend

From the repository root:

```sh
npm ci
npm run dev
npm run build
npm run lint
```

Deploy `dist` to a static host with SPA fallback routing. `react-public/_redirects` supplies the fallback for hosts that support Netlify-style redirects. Authentication and account data require the project environment variables; public content can be viewed without them.

## Security boundaries

- Browser operations use the public anon key and are constrained by Postgres RLS.
- Admin role assignment is not exposed as a client-updateable profile field.
- Billing, payment-demo recording, job transitions, ratings, staff invitations, and inquiry chat use checked SQL RPCs or server-only Edge Functions.
- Customer bookings create an assigned job and a private customer-wireman chat thread; callback requests remain unassigned until a wireman accepts them.
- Active users' login activity is recorded through a throttled SQL function and is visible only to administrators.
- The payment flow is explicitly a demo record; it does not charge a payment method.
- Account permissions are derived from `profiles.role` and `profiles.account_status`, not user-editable Auth metadata.
