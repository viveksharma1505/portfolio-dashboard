# 📊 Portfolio Monitor — Indian Equities Dashboard

A production-grade, fund-manager-level portfolio dashboard for Indian equities with live NSE/BSE prices, AI-powered stock analysis, and full portfolio management.

---

## 🚀 Features

| Feature | Details |
|--------|---------|
| **Live Prices** | Yahoo Finance NSE feed (`.NS` suffix) with CORS proxy |
| **AI Analyst** | Claude Sonnet powers per-stock Buy/Hold/Sell/Trim recommendations |
| **39 Holdings** | Pre-loaded with your portfolio from the Excel file |
| **6 Dashboard Sections** | Overview, Holdings, Sectors, Risk, Opportunities, AI Analyst |
| **Risk Metrics** | Beta, Sharpe ratio, concentration, correlation heatmap |
| **Sector Analysis** | Vs Nifty 50 benchmark with rebalancing signals |
| **Export** | One-click CSV download |
| **Responsive** | Desktop + mobile |

---

## 📁 Project Structure

```
portfolio-dashboard/
├── frontend/
│   └── index.html          ← Full single-file dashboard (deploy this)
├── backend/
│   ├── server.js           ← Express API with caching (optional)
│   └── package.json
├── README.md
└── .gitignore
```

---

## ⚡ Quickstart — No Backend Needed

The `frontend/index.html` is **fully self-contained** and runs without any backend.

1. **Open directly in a browser:**
   ```
   open frontend/index.html
   ```

2. **Or deploy to Netlify (30 seconds):**
   - Go to [netlify.com/drop](https://app.netlify.com/drop)
   - Drag and drop the `frontend/` folder
   - Your live URL is ready instantly

3. **Or deploy to Vercel:**
   ```bash
   npx vercel --cwd frontend
   ```

---

## 🔧 Backend Setup (Optional — Improves Price Reliability)

The backend adds server-side caching and bypasses browser CORS restrictions for more reliable price fetching.

```bash
cd backend
npm install
npm start        # Runs on http://localhost:3001
```

**Endpoints:**
- `GET /api/prices` — Batch fetch all 39 holdings
- `GET /api/price/:symbol` — Single stock price
- `GET /api/market-status` — Is NSE open?
- `GET /api/portfolio` — Load saved portfolio (JSON file)
- `POST /api/portfolio` — Save portfolio changes

To connect frontend to backend, in `index.html` find:
```js
const proxy = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
```
Replace with:
```js
const proxy = `http://localhost:3001/api/price/${sym}`;
```

---

## 🤖 AI Analyst Setup

The AI Analyst section uses **Claude Sonnet** via the Anthropic API.

When using the dashboard inside **claude.ai**, the API key is automatically provided.

For standalone deployment, add your API key:

1. In `frontend/index.html`, find the fetch call:
   ```js
   const resp = await fetch('https://api.anthropic.com/v1/messages', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
   ```

2. Add your key to the headers:
   ```js
   headers: {
     'Content-Type': 'application/json',
     'x-api-key': 'YOUR_ANTHROPIC_API_KEY',
     'anthropic-version': '2023-06-01',
   },
   ```

   ⚠️ **Do not commit API keys to git.** Use environment variables in production.

---

## 📡 Live Data Sources

### Current (Free)
- **Yahoo Finance** via `allorigins.win` CORS proxy
- Symbols: `ZOMATO.NS`, `COFORGE.NS`, etc.
- Refreshes on demand; ~60s cached on backend

### Upgrade Options (Production)

| Provider | Cost | Rate Limit | Quality |
|---------|------|-----------|---------|
| [Upstox API](https://upstox.com/developer/api-documentation/) | Free | Generous | ⭐⭐⭐⭐ |
| [Zerodha Kite Connect](https://kite.trade/) | ₹2,000/mo | WebSocket | ⭐⭐⭐⭐⭐ |
| [Alpha Vantage](https://www.alphavantage.co/) | Free / $50/mo | 25/day free | ⭐⭐⭐ |
| [NSE Official](https://www.nseindia.com/) | Enterprise | Unlimited | ⭐⭐⭐⭐⭐ |

---

## 🌐 Deployment Options

### Netlify (Recommended — Free)
```bash
# Option 1: Drag and drop frontend/ folder at netlify.com/drop

# Option 2: CLI
npm install -g netlify-cli
netlify deploy --dir=frontend --prod
```

### Vercel (Free)
```bash
npm install -g vercel
vercel --cwd frontend
```

### GitHub Pages (Free)
```bash
# Push to GitHub, then:
# Settings → Pages → Source: main branch, /frontend folder
```

### Self-hosted (VPS)
```bash
# Install nginx
sudo apt install nginx

# Copy frontend
sudo cp frontend/index.html /var/www/html/

# Start backend
cd backend && npm install && pm2 start server.js --name portfolio-api

# Nginx config: proxy /api/* to localhost:3001
```

---

## 🛠 Customising Your Portfolio

### Update Holdings
Edit the `PORTFOLIO` array in `frontend/index.html`:

```js
let PORTFOLIO = [
  {
    name: 'Infosys',        // Display name
    sym: 'INFY',            // NSE symbol (no .NS suffix)
    qty: 500,               // Number of shares
    entry: 1480,            // Average buy price ₹
    sector: 'Technology',   // Sector for grouping
    beta: 1.1,              // Beta vs Nifty 50 (optional)
  },
  // ... more stocks
];
```

### Update Entry Prices
Edit `PRICE_ESTIMATES` in the same file for initial/fallback prices:
```js
const PRICE_ESTIMATES = {
  'Infosys': 1650,
  // ...
};
```

### Add New Sectors
Add to `SECTOR_TAG`, `SECTOR_HEX`, and the CSS sector tag classes.

---

## 📊 Signal Logic

| Signal | Condition | Action |
|--------|-----------|--------|
| **BUY** | < –10% from entry, fundamentals intact | Accumulate |
| **HOLD** | –10% to +30% from entry | Maintain position |
| **TRIM** | > +50% OR > 13% portfolio weight | Book partial profits |
| **SELL** | < –25% from entry, thesis broken | Exit position |

AI Analyst overrides these with deeper fundamental analysis per stock.

---

## 🔒 Security Notes

- No authentication in this version (add HTTP Basic Auth in nginx for protection)
- API keys should never be committed to version control
- Use environment variables or a secrets manager for production
- CORS proxy (allorigins.win) is for development — use your own backend in production

---

## 📱 Mobile Support

The dashboard is responsive. On mobile:
- Sidebar navigation is hidden (navigate via tabs)
- Metrics stack in 2-column grid
- Tables scroll horizontally

---

## 📝 License

Personal use only. Not financial advice.

---

*Built with ❤️ for Indian equity investors · Data via Yahoo Finance · AI via Anthropic Claude*
