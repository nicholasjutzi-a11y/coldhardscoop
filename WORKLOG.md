# Cold Hard Scoop — Work Log

Every entry is timestamped and written in plain English so you can follow along with what was built and why.

---

## How to Read This Log

- Entries marked **[CODE]** mean a file was created or changed.
- Entries marked **[ACTION NEEDED]** mean you need to do something manually before work can continue.
- Entries marked **[HALT POINT]** are checkpoints where you verify things are working before we move on.

---

## Phase 0 — Project Foundation

[2026-04-02 18:00] **[CODE]** Created this WORKLOG.md file. Its job is to track every step of the build so you can review what was done and why.

[2026-04-02 18:00] **[CODE]** Created `.env.local` — a placeholder file where your secret API keys will go. The file has instructions explaining what each key is and where to get it. It is NOT committed to version control (it's in .gitignore), so your keys stay private.

[2026-04-02 18:00] **[CODE]** Created `.gitignore` — tells Git which files to ignore. Mainly: the `.env.local` secrets file, the `node_modules/` folder (thousands of files installed by npm), and Next.js build output.

[2026-04-02 18:00] **[CODE]** Created `supabase/config.toml` — configuration for the Supabase local development tool. Most importantly, it turns off automatic JWT (login token) verification for the review submission function — because we verify the token ourselves inside that function instead, which gives us more control.

---

## Phase 1 — Database Schema

[2026-04-02 18:01] **[CODE]** Created `supabase/migrations/001_initial_schema.sql` — this file defines the shape of your entire database. It creates 7 tables:
- **products** — stores ice cream product info (name, brand, image, description). Also has a hidden "search column" that PostgreSQL uses to do fast full-text search.
- **nutrition_facts** — stores the nutrition label data (calories, fats, sugars, ingredients) — one row per product.
- **tags** — a list of labels like "vegan", "gluten-free", "chocolate", etc.
- **product_tags** — connects products to their tags (many-to-many relationship).
- **retailer_links** — stores the cleaned-up buy links for Amazon, Walmart, Target, Costco, and Meijer.
- **profiles** — one row per user, stores whether they are anonymous, a member, or a professional reviewer.
- **reviews** — stores every review submitted (rating 1–5, written review, and a snapshot of the user's tier at the time they wrote it).

---

## Phase 2 — Security Policies, Views, and Automation

[2026-04-02 18:02] **[CODE]** Created `supabase/migrations/002_rls_policies.sql` — sets up Row-Level Security (RLS) on all tables. Think of this as a gatekeeper for your database. Key rule: **anyone can read everything, but no one can write a review directly** — reviews must go through the rate-limiting Edge Function. All other write operations require a logged-in user (even anonymous counts as "logged in").

[2026-04-02 18:02] **[CODE]** Created `supabase/migrations/003_views_and_triggers.sql` — two things:
1. A **view** called `product_tiered_scores` that automatically calculates the average rating separately for anonymous users, members, and professionals. You never write to this — it updates itself based on the reviews table.
2. A **trigger** that automatically creates a profile record for every new user (anonymous or not) the moment they first visit the site.

[2026-04-02 18:02] **[CODE]** Created `supabase/migrations/004_pg_cron.sql` — sets up a nightly automatic cleanup job (runs at 3am) that deletes anonymous user accounts older than 30 days who never left a review. This keeps the database from filling up with abandoned ghost accounts.

---

## ⚠️ HALT POINT 1 — You Must Do This Before Continuing

**[ACTION NEEDED]** Before the Edge Function and website code can work, you need to:

1. **Install the Supabase CLI** (run this in your terminal):
   ```
   npm install -g supabase
   ```

2. **Create a free Supabase account** at https://supabase.com and create a new project called `coldhardscoop`.

3. **Create a free Upstash account** at https://upstash.com and create a Redis database (pick the free tier).

4. **Fill in your `.env.local` file** with the real values from those accounts. Instructions are inside that file.

5. **Push the database migrations** to your Supabase project:
   ```
   supabase link --project-ref YOUR_PROJECT_ID
   supabase db push
   ```

6. **Enable the pg_cron extension** in Supabase Studio: go to Database → Extensions → search "pg_cron" → enable it. (Do this BEFORE pushing migration 004.)

7. **Open Supabase Studio** and verify:
   - All 7 tables are visible in the Table Editor
   - The `product_tiered_scores` view exists under Views
   - RLS is enabled (shield icon) on each table
   - The trigger `on_auth_user_created` appears under Database → Triggers

**Tell me when this is done and I'll continue with the Edge Function.**

---

## Phase 3 — Review Submission Edge Function

[2026-04-02 18:03] **[CODE]** Created `supabase/functions/submit-review/index.ts` — this is the heart of the review system. It's a serverless function (runs on Supabase's servers, not your computer) that:
1. Checks how many reviews the visitor has submitted in the last hour (max 3). If too many, it sends back a "slow down" error.
2. Validates the review data (rating must be 1–5, product must exist).
3. Looks up whether the reviewer is anonymous, a member, or a professional.
4. Saves the review to the database using a secret admin key that bypasses the security rules (only this function is allowed to do that).

---

## ⚠️ HALT POINT 2 — Test the Edge Function

**[ACTION NEEDED]** Test that the Edge Function works before building the website:

1. **Add your Upstash secrets** to the Supabase Edge Function environment:
   ```
   supabase secrets set UPSTASH_REDIS_REST_URL=your_url_here
   supabase secrets set UPSTASH_REDIS_REST_TOKEN=your_token_here
   ```

2. **Deploy the function**:
   ```
   supabase functions deploy submit-review
   ```

3. **Test it** with this command (replace the values with real ones from your Supabase dashboard):
   ```
   curl -X POST https://YOUR_PROJECT.supabase.co/functions/v1/submit-review \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_ANON_KEY" \
     -d '{"product_id": "00000000-0000-0000-0000-000000000000", "rating": 4, "content": "Great ice cream!"}'
   ```

   Expected results:
   - First 3 tries: you should get back the saved review data
   - 4th try within an hour: you should get "429 Too Many Requests"
   - If you send `"rating": 6`: you should get a 400 error

**Tell me when this works and I'll build the website.**

---

## Phase 4 — Next.js Website Setup

[2026-04-02 18:04] **[CODE]** Created the Next.js project structure — this is the actual website framework. Next.js handles routing (which URL shows which page), server-side rendering (the server builds the page before sending it to the browser), and the overall app structure.

[2026-04-02 18:04] **[CODE]** Created `src/lib/supabase/client.ts` — the browser-side connection to your database. Used when the user's browser needs to read data.

[2026-04-02 18:04] **[CODE]** Created `src/lib/supabase/server.ts` — the server-side connection to your database. Used when the server is building a page before sending it to the browser. More secure because it handles authentication cookies correctly.

[2026-04-02 18:04] **[CODE]** Created `src/middleware.ts` — this runs automatically before every page loads. Its job: if a visitor has no login cookie (they're brand new), silently create an anonymous account for them. This means everyone can submit reviews without signing up, but we still have a record of who submitted what.

[2026-04-02 18:04] **[CODE]** Created `next.config.ts` — tells Next.js to allow images from Amazon, Walmart, Target, Costco, and Meijer. Without this, Next.js would refuse to load product images from those sites.

[2026-04-02 18:04] **[CODE]** Created `src/app/layout.tsx` — the outer shell that wraps every page. Contains the navigation bar at the top and footer at the bottom. Every page you visit on the site shares this shell.

---

## Phase 5 — Read-Only Pages (Browsing the Site)

[2026-04-02 18:05] **[CODE]** Created `src/components/ui/StarRating.tsx` — a reusable star display. Give it a number (like 3.7) and it shows filled and partial stars. Used everywhere ratings appear.

[2026-04-02 18:05] **[CODE]** Created `src/components/ui/SearchBar.tsx` — the search box at the top of the homepage. When you type and hit Enter, it takes you to the search results page.

[2026-04-02 18:05] **[CODE]** Created `src/components/product/ProductIdentity.tsx` — the top section of a product page: product image, name, brand, and "Buy at Walmart / Amazon / etc." links.

[2026-04-02 18:05] **[CODE]** Created `src/components/product/TieredScoreDisplay.tsx` — shows the three separate rating averages (Anonymous, Member, Professional) with stars and a count of how many reviews each tier has. If a tier has no reviews yet, it shows "No reviews yet" instead of a broken number.

[2026-04-02 18:05] **[CODE]** Created `src/components/product/NutritionFactsLabel.tsx` — displays the FDA-standard black-and-white nutrition facts panel. Custom-built to match the 2016 FDA format (larger calorie number, "Added Sugars" line).

[2026-04-02 18:05] **[CODE]** Created `src/components/product/TaxonomyAndIngredients.tsx` — the tags section (vegan, gluten-free, chocolate, etc.) shown as clickable chips. Clicking a tag searches for other products with that tag. The full ingredient list is shown below the chips.

[2026-04-02 18:05] **[CODE]** Created `src/components/product/ReviewOrchestrator.tsx` — the reviews section on a product page. Shows existing reviews grouped by tier (anonymous, member, professional), and contains the review submission form. Updates the list after you submit without reloading the whole page.

[2026-04-02 18:05] **[CODE]** Created `src/app/page.tsx` — the homepage. Shows the search bar and a grid of recently added products.

[2026-04-02 18:05] **[CODE]** Created `src/app/search/page.tsx` — the search results page. Uses PostgreSQL's built-in full-text search to find products matching your query. You can also filter by tags.

[2026-04-02 18:05] **[CODE]** Created `src/app/product/[id]/page.tsx` — the individual product detail page. Loads product info, nutrition facts, tags, retailer links, and ratings all at once.

---

## Phase 6 — Write Pages (Submitting Products and Reviews)

[2026-04-02 18:06] **[CODE]** Created `src/lib/utils/url-validators.ts` — the URL cleaning and validation tool. When someone submits a product link (like a Walmart URL), this strips out all the tracking garbage and extracts just the product ID. For example, a messy Amazon URL becomes a clean canonical link. Supports Amazon, Walmart, Target, Costco, and Meijer.

[2026-04-02 18:06] **[CODE]** Created `src/components/forms/ReviewForm.tsx` — the star-selector and text box for writing a review. When you submit, it sends your review directly to the Edge Function (which handles rate limiting). Shows a friendly "please wait" message if you've hit the 3-per-hour limit.

[2026-04-02 18:06] **[CODE]** Created `src/components/forms/ProductSubmitForm.tsx` — the form for adding a new product to the database. Validates that you've entered a name, brand, and a valid retailer URL (from a supported site). Cleans the URL before saving.

[2026-04-02 18:06] **[CODE]** Created `src/app/submit/page.tsx` — the product submission page that contains the product form.

---

## ⚠️ HALT POINT 3 — Full End-to-End Test

**[ACTION NEEDED]** With `npm run dev` running, test the full flow:

1. Open http://localhost:3000 — homepage loads with a search bar
2. Open browser DevTools → Application → Cookies — confirm a Supabase session cookie exists (anonymous login worked automatically)
3. Go to `/submit` and add a test product with a real Walmart URL
4. Find your product and click into its detail page — all sections should render
5. Write a review — it should appear in the reviews list without a page reload
6. Write 3 more reviews on the same product — the 4th should show a "slow down" message
7. Open an incognito window — a new separate anonymous session should be created

**When all 7 steps pass, the site is ready for deployment to Vercel.**

---

## Evening Session — Getting Ready to Launch

[2026-04-02 23:15] **[CODE]** Copied your real credentials from `env.local` into `.env.local` (the file Next.js actually reads). Your keys are now in the right place.

[2026-04-02 23:15] **[ACTION TAKEN]** Attempted to push database migrations directly to Supabase. Discovered that newer Supabase projects (with `sb_publishable_` key format) have IPv4 direct connections disabled. The CLI route requires a personal access token from your Supabase account. You'll need to do this step manually (see "What to do tomorrow" below).

[2026-04-02 23:16] **[CODE]** Created `PASTE_INTO_SUPABASE_SQL_EDITOR.sql` — a single file containing all three core migrations (schema + security policies + views + auto-trigger). **You can paste this directly into Supabase Studio → SQL Editor and click Run** instead of using the CLI. This gets the database set up without needing the CLI at all.

[2026-04-02 23:17] **[CODE]** Fixed three build errors found during `npm run build`:
- Two cookie type issues in the Supabase client files (used the correct `SetAllCookies` type from `@supabase/ssr`)  
- One React hook dependency warning in the review list component (moved fetch logic inside the `useEffect`)

[2026-04-02 23:18] **[CODE]** Fixed a Next.js workspace warning by adding `outputFileTracingRoot` to `next.config.ts`.

**Result: `npm run build` now passes cleanly.** ✓ The website compiles to a production build with zero errors.

---

## What To Do Tomorrow (In Order)

**Step 1 — Set up the database (5 minutes):**
1. Open Supabase Studio: https://supabase.com → your project → SQL Editor
2. Open the file `PASTE_INTO_SUPABASE_SQL_EDITOR.sql` from your project folder
3. Paste the whole thing and click "Run" — this creates all your tables
4. Go to Database → Extensions → search "pg_cron" → Enable it
5. Go back to SQL Editor, paste the contents of `supabase/migrations/004_pg_cron.sql`, and Run

**Step 2 — Deploy the Edge Function (5 minutes):**

You need to log in to the Supabase CLI first (one-time):
```
supabase login
```
(This opens a browser window — log in and it saves your token automatically)

Then link your project and deploy:
```
cd C:\Users\xbach\OneDrive\Desktop\coldhardscoop
supabase link --project-ref nouxttasgtohdfqrdpbf
supabase secrets set UPSTASH_REDIS_REST_URL=<your_upstash_url>
supabase secrets set UPSTASH_REDIS_REST_TOKEN=<your_upstash_token>
supabase functions deploy submit-review
```

**Step 3 — Start the site:**
```
cd C:\Users\xbach\OneDrive\Desktop\coldhardscoop
npm run dev
```
Open http://localhost:3000

**Step 4 — (Optional) Get proper TypeScript types:**
After the migrations are pushed, this generates exact types from your real database:
```
npx supabase gen types typescript --project-id nouxttasgtohdfqrdpbf > src/types/database.ts
```

---

## Phase 4 Continued — TypeScript Fix

[2026-04-02 18:10] **[CODE]** Fixed TypeScript compile errors. Three categories of issues were resolved:
1. The Deno Edge Function file (`supabase/functions/`) was excluded from the Next.js TypeScript checker (it runs under Deno, not Node.js — different runtime).
2. The Supabase client type generics were temporarily removed from the database clients. This is intentional — the proper types will be auto-generated from your actual Supabase schema after you push the migrations (run `npx supabase gen types typescript --project-id YOUR_ID > src/types/database.ts`). Adding them back takes one line of code.
3. Two minor type assertion casts were updated to use the correct TypeScript `unknown` intermediate.

**Result:** `npx tsc --noEmit` passes with zero errors.

---

## Deployment (After All Halt Points Pass)

**[ACTION NEEDED]** To put the site on the internet:

1. Push your code to GitHub (create a repo, `git init`, `git push`)
2. Go to vercel.com, import your GitHub repo
3. Add your 5 environment variables in Vercel's project settings (the same values from your `.env.local`)
4. Deploy — Vercel will build and host the site automatically

Your site will be live at `your-project-name.vercel.app`. You can later connect your custom domain `coldhardscoop.com`.

---

## Overnight Session — End-to-End Automated Testing

[2026-04-03 00:22] **[CODE]** Upgraded `@supabase/supabase-js` and `@supabase/ssr` to latest — required because the CLI type generator now produces a `PostgrestVersion`-aware format that older versions can't interpret (results typed as `never`).

[2026-04-03 00:22] **[CODE]** Generated real TypeScript types from the live Supabase schema (`src/types/database.ts`) and re-added the `<Database>` generic to both Supabase client files. Added convenience type aliases (`Product`, `Tag`, `Review`, `TieredScores`, etc.) at the bottom of the types file.

[2026-04-03 00:22] **[CODE]** Fixed `supabase/config.toml` — updated `major_version` from 15 to 17 to match the remote project.

[2026-04-03 00:23] **[TESTED]** Ran full automated end-to-end test suite against the live Supabase project:
- ✓ Dev server starts and homepage returns HTTP 200
- ✓ Product page returns HTTP 200 with real product data
- ✓ Search page returns HTTP 200; full-text search finds products
- ✓ Submit page returns HTTP 200
- ✓ Edge Function accepted 3 reviews (ratings 5, 4, 5 saved correctly)
- ✓ 4th review in the same hour returns HTTP 429 "Too Many Requests" with correct reset timestamp
- ✓ `product_tiered_scores` view auto-calculates: `anonymous_avg: 4.67`, `anonymous_count: 3`
- ✓ Product page HTML renders product name, brand, and tiered score (4.67)

**One browser step remaining before everything works end-to-end:**

## ⚠️ ACTION NEEDED — Enable Anonymous Sign-ins (2 minutes)

The middleware creates anonymous sessions for every visitor, but this feature is **disabled** in your Supabase project by default.

1. Go to your Supabase Dashboard → **Authentication** → **Providers**
2. Find **"Anonymous Sign-ins"** and toggle it **ON**
3. Save

That's it. Once enabled, every visitor to the site will automatically get an anonymous session and can submit reviews without signing up. Without this, the session cookie is never set and the middleware fails silently.

After you enable this, **Halt Point 3 is complete** and the site is ready for Vercel deployment.

---

## [2026-04-12] Decision — Supabase Bot and Abuse Protection (CAPTCHA) NOT Enabled

**Decision:** Do not enable the CAPTCHA toggle under Supabase Dashboard → Authentication → Attack Protection.

**Reasoning:**
- Enabling this setting adds CAPTCHA to Supabase's Auth endpoints (sign-in, sign-up, etc.).
- Our anonymous auth happens **server-side in Next.js middleware** — it calls `signInAnonymously()` automatically for every new visitor. A server-side process cannot complete a CAPTCHA challenge, so enabling this would silently break anonymous sessions for all visitors.
- The hCaptcha secret field in the dashboard was also empty — even if we tried to enable it, it would not function without registering for hCaptcha and obtaining a secret key.
- **Bot protection already exists where it matters:** the Edge Function rate-limits review submissions to 3 per hour per IP via Upstash Redis. That is the actual attack surface (spam reviews), not the auth layer.
- A `TurnstileWidget.tsx` component (Cloudflare Turnstile) is already built into the codebase and can be wired into the review form in the future if stricter CAPTCHA enforcement is ever needed at the submission level.

---

## [2026-04-12] Login / Sign Up — Built, Needs Manual Test Before Go-Live

**[ACTION NEEDED — before launching to production]**

Login and signup were built and error handling was verified (invalid credentials shows correct error message). However, a full end-to-end test with a real account was not completed. Before going live, manually verify:

1. Go to `/auth` and create a new account with a real email
2. Check that the confirmation email arrives
3. Click the confirmation link
4. Sign back in — nav should switch from "Log in" to showing your email + "Log out"
5. Click "Log out" — nav should return to "Log in"
6. Confirm that any reviews left while anonymous are still attached to the account after upgrading
