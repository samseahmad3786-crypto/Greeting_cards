# My Greeting Card — setup

This starter uses Vercel for static hosting and Supabase for accounts, database and private photo storage.

## 1. Create Supabase project
1. Create a project at https://supabase.com/.
2. Copy the Project URL and anon/publishable key from Project Settings → API.
3. Open SQL Editor, paste `supabase-schema.sql`, and run it.
4. In Authentication settings, configure email confirmation. Keep it enabled for real users; password reset needs a working email provider.

## 2. Configure app.js
Replace `PASTE_SUPABASE_URL` and `PASTE_SUPABASE_ANON_KEY` with your project values.
Use only the anon/publishable key in browser code. NEVER put a service_role/secret key in app.js.

## 3. GitHub and Vercel
1. Upload `index.html`, `style.css`, `app.js`, and `supabase-schema.sql` to the repository root.
2. Import the repository into Vercel.
3. Choose Framework Preset: Other. No build command is needed; output directory is `.`.
4. Deploy. Vercel gives you a stable `*.vercel.app` URL; no paid domain is required.
5. In Supabase Authentication → URL Configuration, set Site URL to your Vercel URL and add it to Redirect URLs.

## What this starter does / limitations
- Users register with email + password and choose a username. Supabase generates their unique UUID. Login uses email, not username.
- The photo bucket is private. RLS restricts photo access to the owner's UUID folder; signed links are short-lived.
- Greeting-card text and photo reference are saved. Download PNG is generated in the browser; the generated PNG is not separately stored in cloud storage.
- Replacing a photo uploads a new file; old photo files are not automatically removed.
- This is a starter, not a security audit. Test registration, email confirmation, login, password reset, photo upload and isolation between two test accounts before public launch.
- Supabase free-plan quotas and inactivity pausing can change. Check current limits and maintain independent backups.
