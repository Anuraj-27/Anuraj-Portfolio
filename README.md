# Interactive Portfolio

A responsive React and TypeScript portfolio template built with Vite, React Router, and Tailwind CSS v4.

## Run locally

- Install dependencies with `npm ci`.
- Start Vite with `npm run dev` and open the URL it prints.
- Run `npm run typecheck` for the TypeScript check.
- Run `npm run build` to type-check and build into `dist/`. Use `npm run preview` to inspect the production build locally.

## Routes

| Path | Page |
| --- | --- |
| / | Home |
| /about | About |
| /experience | Experience |
| /projects | Projects |
| /skills | Skills |
| /contact | Contact |
| /admin | Project management for authorized Supabase users |
| Any other path | Page not found |

For deployment, serve the contents of `dist/` and configure a fallback that serves `index.html` for paths that have no matching file. Keep the requested URL in the address bar so React Router can resolve direct visits, refreshes, and unknown routes. On hosts with a redirects file, a rule such as `/* /index.html 200` provides that behavior.

## Phase 2 content

Edit `src/content/portfolio.ts` to update portfolio copy, education, experience, skills, highlights, and links. Published projects appear in display order. Home selects the first three published projects marked as featured, and Projects derives its filters from published categories.

Place images, skill icons, and the résumé under `public/` and use root-relative paths such as `/projects/cover.jpg` or `/resume.pdf`. Supply alternative text for informative project images. The decorative landscape is in `public/art/`.

The contact form is a local preview with its submit button disabled. Contact links can be configured in the profile independently of form delivery.

## Connect Supabase

1. Apply [the portfolio migration](supabase/migrations/20261213000100_portfolio_projects.sql) to the Supabase database using the Supabase CLI or SQL Editor. It creates the projects table, private image bucket, admin allowlist, and access policies.
2. Create your sign-in account under **Authentication → Users**. Copy its user UUID. Run the following command in the Supabase SQL Editor with that UUID.

   ```sql
   insert into portfolio_private.admins (user_id)
   values ('YOUR-AUTH-USER-UUID')
   on conflict do nothing;
   ```

3. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase project's **Connect** dialog. An older project's `anon` key also works in the publishable key field. Keep the Postgres connection string and secret keys out of all `VITE_` variables.
4. Restart Vite and open `/admin`. Sign in with the allowlisted account. For deployment, set the same two browser values in the host's build environment and rebuild.

Supabase Auth signs in the user, and the database and Storage policies enforce permissions. Public views read published projects and obtain short-lived image URLs. With no Supabase settings, `/admin` offers the temporary in-memory preview on a loopback development URL. An unconfigured production build keeps admin access locked.

Apply [the Skills migration](supabase/migrations/20261213000200_portfolio_skills.sql) after the portfolio migration. It seeds the initial sections and skills once. Use **Skills** in the authenticated admin dashboard for later changes. Deleting a section also deletes its skills, and empty sections are visible only in the admin interface.

Apply [the résumé migration](supabase/migrations/20261214000100_portfolio_resume.sql) to enable **Admin → Résumé**. Upload and publish a PDF up to 5 MB. The public buttons download the currently published file. Upload a new PDF there to replace it.
