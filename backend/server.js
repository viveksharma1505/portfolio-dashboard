const express = require('express');
const cors = require('cors');
const axios = require('axios');
const NodeCache = require('node-cache');

const app = express();
const cache = new NodeCache({ stdTTL: 60 }); // 60s cache

app.use(cors());
app.use(express.json());

// ── NSE Symbol Map ──────────────────────────────────────────────────────────
const NSE_SYMBOLS = {
  'Anant Raj':     'ANANTRAJ',
  'Anup Engg':     'ANUPENG',
  'Atlanta Electricals': 'ATLANTA',
  'Awfis Space Soln': 'AWFIS',
  'Balu Forge':    'BALUFORGE',
  'BEL':           'BEL',
  'Blackbuck':     'BLACKBUCK',
  'BLS Int':       'BLS',
  'BSE':           'BSE',
  'Car trade':     'CARTRADE',
  'Coforge':       'COFORGE',
  'Crizac':        'CRIZAC',
  'Dixon Tech':    'DIXON',
  'Emmvee':        'EMMVEE',
  'Garuda Cons':   'GARUDACNS',
  'Geojit FS':     'GEOJITFSL',
  'Gold Fund':     'GOLDBEES',
  'Gravita India': 'GRAVITA',
  'Indigo':        'INDIGO',
  'Interarch Build': 'INTERARCH',
  'Ixigo':         'IXIGO',
  'Jain Resource Rec': 'JAINRES',
  'KPI Green':     'KPIGREEN',
  'Liquid Fund':   'LIQUIDBEES',
  'MCX':           'MCX',
  'MO FS':         'MOTILALOFS',
  'Paytm':         'PAYTM',
  'Persistent':    'PERSISTENT',
  'PGEL':          'PGEL',
  'Polycab':       'POLYCAB',
  'Shailey Engg':  'SHAILEYENG',
  'TARIL':         'TARIL',
  'Triveni Turbine': 'TRITURBINE',
  'Vintage Coffee': 'VINTCOFFEE',
  'Vishal Mega Mart': 'VISHAL',
  'Waree Energies': 'WAAREEENER',
  'Yatharth Hosp': 'YATHARTH',
  'Zaggle':        'ZAGGLE',
  'Zomato':        'ZOMATO',
};

// ── Fetch single stock price from Yahoo Finance ─────────────────────────────
async function fetchYahooPrice(symbol) {
  const yfSym = `${symbol}.NS`;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${yfSym}?interval=1d&range=5d`;
  try {
    const { data } = await axios.get(url, {
      timeout: 6000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const result = data?.chart?.result?.[0];
    if (!result) return null;
    const closes = result.indicators?.quote?.[0]?.close || [];
    const validCloses = closes.filter(Boolean);
    if (!validCloses.length) return null;
    const price = validCloses[validCloses.length - 1];
    const prevClose = validCloses.length > 1 ? validCloses[validCloses.length - 2] : price;
    const meta = result.meta || {};
    return {
      symbol,
      price: parseFloat(price.toFixed(2)),
      prevClose: parseFloat(prevClose.toFixed(2)),
      change: parseFloat((price - prevClose).toFixed(2)),
      changePct: parseFloat(((price - prevClose) / prevClose * 100).toFixed(2)),
      high52w: meta.fiftyTwoWeekHigh || null,
      low52w: meta.fiftyTwoWeekLow || null,
      source: 'yahoo',
    };
  } catch (e) {
    return null;
  }
}

// ── GET /api/prices — batch price fetch ────────────────────────────────────
app.get('/api/prices', async (req, res) => {
  const names = Object.keys(NSE_SYMBOLS);
  const results = {};
  const BATCH = 8;

  for (let i = 0; i < names.length; i += BATCH) {
    const batch = names.slice(i, i + BATCH);
    await Promise.all(batch.map(async (name) => {
      const sym = NSE_SYMBOLS[name];
      const cacheKey = `price_${sym}`;
      const cached = cache.get(cacheKey);
      if (cached) { results[name] = cached; return; }
      const data = await fetchYahooPrice(sym);
      if (data) {
        results[name] = data;
        cache.set(cacheKey, data);
      }
    }));
  }
  res.json({ success: true, prices: results, fetchedAt: new Date().toISOString() });
});

// ── GET /api/price/:symbol — single stock ──────────────────────────────────
app.get('/api/price/:symbol', async (req, res) => {
  const sym = req.params.symbol.toUpperCase();
  const cacheKey = `price_${sym}`;
  const cached = cache.get(cacheKey);
  if (cached) return res.json({ success: true, data: cached, fromCache: true });
  const data = await fetchYahooPrice(sym);
  if (!data) return res.status(404).json({ success: false, error: 'Price not found' });
  cache.set(cacheKey, data);
  res.json({ success: true, data, fromCache: false });
});

// ── GET /api/market-status ─────────────────────────────────────────────────
app.get('/api/market-status', (req, res) => {
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const h = ist.getHours(), m = ist.getMinutes(), d = ist.getDay();
  const mins = h * 60 + m;
  const isOpen = d >= 1 && d <= 5 && mins >= 555 && mins <= 930; // 9:15–15:30
  res.json({
    isOpen,
    time: ist.toLocaleTimeString('en-IN'),
    nextOpen: isOpen ? null : 'Next trading day 9:15 AM IST',
  });
});

// ── Portfolio save/load (file-based, swap for DB in production) ────────────
const fs = require('fs');
const PORTFOLIO_FILE = './portfolio_data.json';

app.get('/api/portfolio', (req, res) => {
  try {
    if (fs.existsSync(PORTFOLIO_FILE)) {
      const data = JSON.parse(fs.readFileSync(PORTFOLIO_FILE, 'utf8'));
      return res.json({ success: true, portfolio: data });
    }
    res.json({ success: true, portfolio: [] });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.post('/api/portfolio', (req, res) => {
  try {
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(req.body.portfolio, null, 2));
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Portfolio API running on http://localhost:${PORT}`));
