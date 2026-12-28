# Wealthline

A personal financial operating system for tracking money, investments, net worth, and FIRE progress.

## What it does

Shows what is safe to spend today, tracks spending by category and shop, plans budgets, bills, subscriptions and goals, and adds up net worth. Payments can be typed in, read from a screenshot, or shared from a UPI app or bank message.

## How it is built

- **Next.js** serves one page. `src/engine/engine.js` draws every screen and handles taps and animation.
- `src/engine/data.ts` turns Supabase rows into what the screens use, and writes back only what changed.
- `src/engine/bridge.ts` covers sign-in, saving, brand logos, screenshot reading, sharing and installing.
- **Supabase** (Postgres and Auth) stores everything, with row level security. Run the files in `supabase/migrations` in order.
- The service worker (`public/sw.js`) makes it installable and receives shared screenshots and messages on the phone.

## Local Development

1. **Clone the repository**

   ```bash
   git clone https://github.com/suriyauxdesigner-code/Wealthline.git
   cd Wealthline
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Copy the example file and fill in your own values:

   ```bash
   cp .env.example .env.local
   ```

4. **Connect Supabase**

   Create a project at [supabase.com](https://supabase.com), then copy its
   Project URL and anon key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL`
   and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Database migrations live in
   `supabase/migrations` (added as the Supabase integration lands).

5. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

See [`.env.example`](./.env.example) for the full list. Required for Supabase integration:

| Variable | Exposed to browser | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anonymous/public API key |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Server-only key for privileged operations; never expose this client-side |

Never commit `.env` or `.env.local` — they're excluded via `.gitignore`.

## Deployment

Wealthline is deployed on [Vercel](https://vercel.com):

1. Import the `suriyauxdesigner-code/Wealthline` GitHub repository into Vercel.
2. Set the same environment variables from `.env.example` in the Vercel
   project's **Settings → Environment Variables**.
3. Vercel builds and deploys automatically on every push to `main`.

```
Local Development → Git → GitHub → Vercel → Wealthline (PWA)
```

GitHub is the source of truth — all development happens through pull requests
and commits to this repository.
