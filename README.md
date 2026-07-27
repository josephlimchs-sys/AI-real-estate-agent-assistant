# AI Real Estate Agent Assistant — project structure

This turns the earlier single-file prototype into something that actually works once deployed, by adding a small server layer (Vercel serverless functions) that holds your Anthropic API key. The browser never sees the key.

```
/
├── index.html              ← the frontend (what agents see)
├── api/
│   ├── generate-listing.js ← listing description tool
│   ├── match-buyer.js      ← buyer match + email tool
│   └── generate-report.js  ← market report tool
├── package.json
├── .env.example
└── .gitignore
```

## 1. Get an Anthropic API key

1. Go to **console.anthropic.com** and sign up (this is separate from your claude.ai login).
2. Add a payment method under **Billing** — the API is pay-as-you-go, priced per request, not a subscription. Costs for this prototype's usage will be small (cents per generation).
3. Go to **API Keys** → **Create Key**. Copy the key immediately — it starts with `sk-ant-` and Anthropic only shows it to you once.
4. Keep this key private. Never paste it into `index.html`, a commit, or anywhere in the frontend code.

## 2. Add the files to your existing repo

Copy `index.html`, the `api/` folder, `package.json`, `.env.example`, and `.gitignore` into your existing `landing-page-real-estate` repo, replacing the old single-file version. Then:

```bash
git add .
git commit -m "Add serverless backend for AI tools"
git push
```

## 3. Set the API key in Vercel (not in your code)

1. Open your project on **vercel.com**.
2. Go to **Settings → Environment Variables**.
3. Add a new variable:
   - Name: `ANTHROPIC_API_KEY`
   - Value: the `sk-ant-...` key from step 1
   - Environment: check all of Production, Preview, and Development
4. Save. Vercel will need a new deployment to pick this up — either push a new commit, or go to **Deployments** and hit **Redeploy** on the latest one.

## 4. Test it

Once deployed, open your live Vercel URL and try each tool:
- **Listing generator** — fill in the property fields and click Generate.
- **Buyer match** — fill in the buyer profile and listing, click Generate.
- **Market report** — fill in the area, click Generate. (Note: the transaction table is still placeholder data — see the `TODO` comment in `api/generate-report.js`.)

If something fails, the error will show inline in the output panel. Common causes:
- **"Server is missing ANTHROPIC_API_KEY"** → the environment variable isn't set, or you haven't redeployed since adding it.
- **"Anthropic API error: ..."** → usually means the key is invalid, or your Anthropic account needs billing set up before it can make requests.

## 5. Testing locally before pushing (optional but recommended)

If you install the Vercel CLI, you can test the serverless functions on your own machine before deploying:

```bash
npm install -g vercel
cp .env.example .env
# edit .env and paste your real key in place of the placeholder
vercel dev
```

This starts a local server (usually at `http://localhost:3000`) that behaves like production, including running the `/api` functions.

## What's still a placeholder

The market report's transaction table and stats (`api/generate-report.js`) are fixed sample data, not a live feed. Claude only writes the analysis paragraph around them — it's deliberately never allowed to invent the numbers itself. Wiring in real data means replacing the `transactions` and `stats` objects in that file with a live call to HDB's resale flat price API or URA Realis, made from the server (not the browser, since those government APIs aren't built for direct browser calls). That's a good next step once you're ready.
