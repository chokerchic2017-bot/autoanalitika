# AutoAnalitika.mk — Deployment Guide
## Complete step-by-step to get your platform live

---

## Overview

Your platform has three user roles, all under one domain (autoanalitika.mk):
- **Consumers** → visit the homepage, use the price estimator
- **Dealers** → sign up, onboard their salon, manage inventory at /dealer
- **Admin (you)** → manage all data, view all dealers at /admin

Tech stack: Next.js 14 + Supabase (PostgreSQL + Auth) + Vercel hosting

**Estimated time:** 2-3 hours
**Cost:** €0/month (both Supabase and Vercel have generous free tiers)

---

## Step 1: Create a Supabase Project (15 min)

1. Go to https://supabase.com and sign up (free)
2. Click "New Project"
3. Name it: `autoanalitika`
4. Set a strong database password (save this somewhere safe!)
5. Choose region: **EU West** (closest to Macedonia)
6. Wait ~2 minutes for the project to spin up

### Get your API keys:
1. Go to **Settings → API**
2. Copy the **Project URL** (looks like `https://xxxxx.supabase.co`)
3. Copy the **anon/public key** (the long string starting with `eyJ...`)
4. Save both — you'll need them for Vercel

---

## Step 2: Set Up the Database (10 min)

1. In Supabase, go to **SQL Editor**
2. Click "New Query"
3. Open the file `supabase/schema.sql` from this project
4. Copy the ENTIRE contents and paste it into the SQL editor
5. Click **Run** (the green play button)
6. You should see "Success. No rows returned" — that's correct

This creates:
- `profiles` table (user accounts with roles)
- `dealerships` table (salon info)
- `cars` table (all vehicle data — the core of your business)
- `price_reports` table (consumer crowdsourced prices)
- Row Level Security policies (dealers can only see their own data, admin sees everything)
- Auto-profile creation trigger (new users automatically get a profile)
- Price statistics function (powers the estimator)

---

## Step 3: Create Your Admin Account (5 min)

1. In Supabase, go to **Authentication → Users**
2. Click "Add User" → "Create New User"
3. Enter YOUR email and a password
4. Check "Auto Confirm User"
5. Click "Create User"
6. Now go to **Table Editor → profiles**
7. Find the row with your email's user ID
8. Change the `role` column from `consumer` to `admin`
9. Save

You now have admin access. When you log in at autoanalitika.mk, you'll be redirected to /admin.

---

## Step 4: Configure Supabase Auth (5 min)

1. Go to **Authentication → URL Configuration**
2. Set **Site URL** to: `https://autoanalitika.mk` (or your Vercel URL initially, like `https://autoanalitika.vercel.app`)
3. Add to **Redirect URLs**:
   - `https://autoanalitika.mk/auth/callback`
   - `https://autoanalitika.vercel.app/auth/callback` (for testing)
   - `http://localhost:3000/auth/callback` (for local dev)
4. Save

---

## Step 5: Push Code to GitHub (10 min)

1. Create a GitHub account if you don't have one (github.com)
2. Create a new repository called `autoanalitika`
3. Make it Private
4. Upload all the project files from this package

**If you have Git installed on your computer:**
```bash
cd autoanalitika
git init
git add .
git commit -m "Initial commit - AutoAnalitika.mk"
git remote add origin https://github.com/YOUR_USERNAME/autoanalitika.git
git branch -M main
git push -u origin main
```

**If you don't have Git:**
- On GitHub, click "Upload files" and drag the entire project folder contents

---

## Step 6: Deploy on Vercel (10 min)

1. Go to https://vercel.com and sign up with your GitHub account
2. Click "Add New Project"
3. Import your `autoanalitika` repository
4. Vercel will auto-detect it's a Next.js project
5. Before clicking Deploy, add **Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL` → paste your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → paste your anon key
6. Click **Deploy**
7. Wait 1-2 minutes. Your site is now live at `autoanalitika.vercel.app`!

---

## Step 7: Connect Your Domain (15 min)

1. Buy the domain `autoanalitika.mk` from a Macedonian registrar (like marnet.mk)
2. In Vercel, go to your project → **Settings → Domains**
3. Add `autoanalitika.mk`
4. Vercel will show you DNS records to add
5. Go to your domain registrar's DNS settings and add:
   - Type: `A`, Name: `@`, Value: `76.76.21.21`
   - Type: `CNAME`, Name: `www`, Value: `cname.vercel-dns.com`
6. Wait 5-30 minutes for DNS propagation
7. Update your Supabase Site URL to `https://autoanalitika.mk`

---

## Step 8: Test Everything (15 min)

### Test as Consumer:
1. Visit autoanalitika.mk
2. Use the price estimator — select a car and get an estimate
3. Should work even with no data (falls back to formula)

### Test as Dealer:
1. Click "Регистрација" → select "Дилер" → create account
2. Confirm email → log in
3. Complete the salon onboarding form
4. Add a car to inventory
5. Edit the car, mark it as sold
6. Check analytics tab

### Test as Admin:
1. Log in with YOUR admin email
2. You should be redirected to /admin
3. Add a manual data entry
4. Check the dashboard stats
5. View the dealers tab — you should see the test dealer

---

## Project File Structure

```
autoanalitika/
├── app/
│   ├── globals.css          # Tailwind + fonts
│   ├── layout.js            # Root layout with metadata
│   ├── page.js              # Consumer homepage + estimator
│   ├── auth/
│   │   ├── page.js          # Login/signup with role selection
│   │   └── callback/
│   │       └── route.js     # Email confirmation handler
│   ├── dealer/
│   │   └── page.js          # Dealer dashboard (protected)
│   └── admin/
│       └── page.js          # Admin portal (protected)
├── components/
│   └── Navbar.js            # Auth-aware navigation bar
├── lib/
│   ├── supabase-browser.js  # Supabase client (browser)
│   ├── supabase-server.js   # Supabase client (server)
│   ├── car-data.js          # Shared constants (brands, cities, etc.)
│   └── pricing-engine.js    # Price estimation algorithm
├── supabase/
│   └── schema.sql           # Database schema (run in SQL Editor)
├── middleware.js             # Route protection (dealer/admin)
├── next.config.js
├── tailwind.config.js
├── postcss.config.js
├── package.json
└── .env.local.example       # Environment variables template
```

---

## How It All Connects

```
Consumer visits autoanalitika.mk
  → Sees price estimator (page.js)
  → Estimate queries Supabase for real data
  → Falls back to formula if not enough data
  → Can sign up as consumer or dealer

Dealer signs up & logs in
  → Middleware checks auth → redirects to /dealer
  → Onboards their salon (creates dealership record)
  → Adds cars → stored in Supabase 'cars' table
  → Edits/sells cars → updates same table
  → Every car they add improves the estimator for everyone

You log in as admin
  → Middleware checks role=admin → allows /admin
  → See all data from all sources
  → Add manual entries from Pazar3/Reklama5
  → View all registered dealers
  → Your manual entries + dealer data = pricing engine gets smarter
```

---

## Monthly Costs

| Service | Free Tier | When you'd upgrade |
|---------|-----------|-------------------|
| Supabase | 500MB DB, 50K auth users, unlimited API | 10,000+ records or need backups (~$25/mo) |
| Vercel | 100GB bandwidth, custom domain, SSL | Heavy traffic (~$20/mo) |
| Domain | — | ~€15/year for .mk domain |
| **Total** | **~€15/year** | **~€55/month at scale** |

---

## What To Do After Launch

### Week 1:
- Add 50-100 manual entries from Pazar3 and Reklama5
- Test the estimator with real data
- Share the consumer site in car-related Facebook groups

### Week 2-4:
- Approach 5-10 dealerships you know personally
- Offer free access for 6 months in exchange for using the portal
- Keep adding manual entries daily (target: 20-30/day)

### Month 2-3:
- You should have 500+ data points
- Estimator starts giving genuinely useful results
- Begin cold outreach to more dealerships
- Launch tiered pricing for new dealers

### Month 4+:
- Add the Market Intelligence page (price trends, compare tool)
- Build the import cost calculator
- Consider hiring 1-2 people for data entry
- Revenue should be covering costs

---

## Troubleshooting

**"Cannot read properties of null"**
→ Your Supabase environment variables aren't set. Check Vercel → Settings → Environment Variables.

**Login works but /dealer shows blank**
→ The user's profile might not have been created. Check Supabase → profiles table. If empty, the trigger didn't fire. Re-run the trigger creation SQL.

**Admin page redirects to /**
→ Your profile role isn't set to 'admin'. Go to Supabase → Table Editor → profiles → change your role.

**Estimator always shows formula-based results**
→ That's normal when you have < 3 data points for a make/model. Add more data via admin portal.

**Build fails on Vercel**
→ Check the build logs. Most common: missing dependency. Run `npm install` locally first to verify.

---

## Need Help?

The entire codebase is designed to be maintainable. Key files:
- Want to change the pricing algorithm? → `lib/pricing-engine.js`
- Want to add a new car brand? → `lib/car-data.js`
- Want to change the database structure? → `supabase/schema.sql`
- Want to modify the UI? → `app/page.js` (consumer), `app/dealer/page.js`, `app/admin/page.js`
