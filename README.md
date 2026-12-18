# Atmosphere Hair & Beauty
Database and config.js are already set up (Supabase project "Atmosphere").
1. Supabase > Authentication > Users > Add user: the owner's email and password.
2. SQL Editor: insert into admins select id from auth.users where email = 'OWNER_EMAIL';
3. Push to GitHub, then on Render create a Static Site (no build command, publish directory ".").
4. Open /admin.html, sign in, add staff, services and header photos.
