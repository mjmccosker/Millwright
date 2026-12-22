# MillRight starter application

This is the first browser-based application shell for MillRight. It includes:
- Email/password sign-in through Supabase Auth
- Manager dashboard
- Customer list
- Add-customer form

## Important

This is an early development build, not a production-ready system. Do not enter real customer information until the database security rules have been reviewed and tested, cross-record organization consistency has been enforced, and backups have been checked.

Never put a Supabase `service_role` key in this application. The browser application must use the publishable/anon key only.

## Run locally

1. Install Node.js (LTS) from https://nodejs.org/
2. Copy `.env.example` to `.env.local`.
3. In Supabase, open Project Settings -> API. Copy the Project URL and the publishable key (or legacy anon key) into `.env.local`.
4. Open a terminal in this project folder and run:

   ```bash
   npm install
   npm run dev
   ```

5. Visit http://localhost:3000

## Deploy with Vercel

1. Push this project to the private GitHub repository.
2. In Vercel, import that GitHub repository.
3. Add the same two environment variables in Vercel Project Settings -> Environment Variables.
4. Deploy.

## Notes

The app uses Supabase Row Level Security for data access. The current database foundation is an initial schema and its policies need a security-hardening pass before real operational use.
