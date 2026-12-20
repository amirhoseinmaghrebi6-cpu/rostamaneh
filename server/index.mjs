/**
 * Rostamaneh (رستمانه: هفت‌خوان) — Ultra-lightweight Isolated Backend
 * Zero native C++ build steps (pure WASM SQLite via sql.js), <40MB RAM.
 * Designed to sit safely alongside existing VPS websites on 127.0.0.1:4173.
 */

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'rostamaneh.db');

// Load .env manually (zero extra dependencies)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);
const JWT_SECRET =
  process.env.JWT_SECRET || crypto.createHash('sha256').update('dev-only-rostamaneh-secret').digest('hex');
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const ANDROID_PACKAGE_NAME = process.env.ANDROID_PACKAGE_NAME || 'ir.rostamaneh.game';

const PRODUCT_CATALOG = {
  rescue_pack: { coins: 150, noshdaru: 2, simorghFeathers: 2 },
  khan_welcome_pack: { coins: 450, noshdaru: 2, simorghFeathers: 1 },
  khan_armory_chest: {
    coins: 250,
    noshdaru: 2,
    simorghFeathers: 2,
    grantGearIds: ['blade_azar', 'shield_bronze', 'helm_horned', 'armor_steel', 'boots_wind'],
  },
  hero_unlock_esfandiar: {
    coins: 300,
    noshdaru: 3,
    simorghFeathers: 0,
    unlockHeroId: 'esfandiar',
  },
  hero_unlock_zal: {
    coins: 400,
    noshdaru: 0,
    simorghFeathers: 4,
    unlockHeroId: 'zal_simorgh',
  },
  hero_pack: { coins: 1200, noshdaru: 5, simorghFeathers: 5 },
  coins_small: { coins: 600, noshdaru: 0, simorghFeathers: 0 },
  coins_medium: { coins: 1800, noshdaru: 0, simorghFeathers: 0 },
  coins_mega: { coins: 2200, noshdaru: 0, simorghFeathers: 0 },
};

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const SQL = await initSqlJs();
let db;
if (fs.existsSync(DB_PATH)) {
  const buf = fs.readFileSync(DB_PATH);
  db = new SQL.Database(buf);
} else {
  db = new SQL.Database();
}

// Initialize isolated schema
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    identifier TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL DEFAULT 'پهلوان گمنام',
    pin_salt TEXT NOT NULL,
    pin_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS player_saves (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL DEFAULT 'پهلوان گمنام',
    unlocked_level INTEGER NOT NULL DEFAULT 1,
    total_stars INTEGER NOT NULL DEFAULT 0,
    coins INTEGER NOT NULL DEFAULT 200,
    gear_khan INTEGER NOT NULL DEFAULT 1,
    noshdaru INTEGER NOT NULL DEFAULT 2,
    simorgh_feathers INTEGER NOT NULL DEFAULT 2,
    endless_best_wave INTEGER NOT NULL DEFAULT 0,
    save_payload TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS leaderboard_entries (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL DEFAULT 'پهلوان گمنام',
    total_stars INTEGER NOT NULL DEFAULT 0,
    highest_level INTEGER NOT NULL DEFAULT 1,
    endless_best_wave INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_leaderboard_rank
    ON leaderboard_entries (total_stars DESC, endless_best_wave DESC, highest_level DESC);

  CREATE TABLE IF NOT EXISTS purchase_receipts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    store TEXT NOT NULL CHECK (store IN ('cafebazaar', 'myket')),
    product_sku TEXT NOT NULL,
    purchase_token TEXT NOT NULL,
    order_id TEXT,
    coins_granted INTEGER NOT NULL DEFAULT 0,
    noshdaru_granted INTEGER NOT NULL DEFAULT 0,
    feathers_granted INTEGER NOT NULL DEFAULT 0,
    verified_at TEXT NOT NULL,
    UNIQUE (store, purchase_token)
  );
`);

function persistDb() {
  const tmpPath = `${DB_PATH}.tmp`;
  const data = db.export();
  fs.writeFileSync(tmpPath, Buffer.from(data));
  fs.renameSync(tmpPath, DB_PATH);
}
persistDb();

// Helpers
function hashPin(pin, salt) {
  return crypto.scryptSync(pin, salt, 32).toString('hex');
}

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function signToken(payload) {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64Url(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30, // 30 days
    })
  );
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 512 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function queryOne(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const row = stmt.step() ? stmt.getAsObject() : null;
  stmt.free();
  return row;
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

async function verifyWithCafeBazaar(sku, token) {
  const apiKey = process.env.BAZAAR_ACCESS_TOKEN;
  if (!apiKey) throw new Error('BAZAAR_ACCESS_TOKEN is not configured');
  const url = `https://pardakht.cafebazaar.ir/devapi/v2/api/validate/${encodeURIComponent(
    ANDROID_PACKAGE_NAME
  )}/inapp/${encodeURIComponent(sku)}/purchases/${encodeURIComponent(token)}/`;
  const res = await fetch(url, {
    headers: { 'CAFEBAZAAR-PISHKHAN-API-SECRET': apiKey },
  });
  if (!res.ok) return { valid: false };
  const data = await res.json();
  return { valid: data.purchaseState === 0, orderId: data.payload || null };
}

async function verifyWithMyket(sku, token) {
  const accessToken = process.env.MYKET_ACCESS_TOKEN;
  if (!accessToken) throw new Error('MYKET_ACCESS_TOKEN is not configured');
  const url = `https://developer.myket.ir/api/applications/${encodeURIComponent(
    ANDROID_PACKAGE_NAME
  )}/purchases/products/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(token)}`;
  const res = await fetch(url, {
    headers: { 'X-Access-Token': accessToken },
  });
  if (!res.ok) return { valid: false };
  const data = await res.json();
  return { valid: data.purchaseState === 0, orderId: data.developerPayload || null };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    });
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;

  try {
    // 1) Health check
    if (req.method === 'GET' && pathname === '/api/health') {
      const memMb = Math.round(process.memoryUsage().rss / 1024 / 1024);
      return sendJson(res, 200, { ok: true, service: 'rostamaneh-api', memoryMb: memMb });
    }

    // 2) Public Leaderboard (تالار پهلوانان)
    if (req.method === 'GET' && pathname === '/api/leaderboard') {
      const limit = Math.max(1, Math.min(100, Number(reqUrl.searchParams.get('limit') || 25)));
      const rows = queryAll(
        `SELECT user_id, display_name, total_stars, highest_level, endless_best_wave
         FROM leaderboard_entries
         ORDER BY total_stars DESC, endless_best_wave DESC, highest_level DESC
         LIMIT ?`,
        [limit]
      );
      return sendJson(res, 200, { rows });
    }

    // 3) Optional Hero Session (register or sign in with Identifier + PIN)
    if (req.method === 'POST' && pathname === '/api/auth/session') {
      const body = await readBody(req);
      const identifier = String(body.identifier || '').trim().toLowerCase();
      const pin = String(body.pin || '').trim();
      const displayName = String(body.displayName || 'پهلوان گمنام').trim().slice(0, 32) || 'پهلوان گمنام';

      if (identifier.length < 3 || identifier.length > 64) {
        return sendJson(res, 400, { error: 'شناسه باید حداقل ۳ کاراکتر باشد.' });
      }
      if (pin.length < 4 || pin.length > 20) {
        return sendJson(res, 400, { error: 'رمز عبور باید حداقل ۴ کاراکتر باشد.' });
      }

      const existing = queryOne('SELECT * FROM users WHERE identifier = ?', [identifier]);
      if (existing) {
        const computed = hashPin(pin, existing.pin_salt);
        if (computed !== existing.pin_hash) {
          return sendJson(res, 401, { error: 'رمز عبور برای این شناسه اشتباه است.' });
        }
        const token = signToken({
          sub: existing.id,
          identifier: existing.identifier,
          displayName: existing.display_name,
        });
        return sendJson(res, 200, {
          token,
          user: { id: existing.id, identifier: existing.identifier, displayName: existing.display_name },
          created: false,
        });
      }

      const userId = crypto.randomUUID();
      const salt = crypto.randomBytes(16).toString('hex');
      const pinHash = hashPin(pin, salt);
      const now = new Date().toISOString();
      db.run(
        `INSERT INTO users (id, identifier, display_name, pin_salt, pin_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, identifier, displayName, salt, pinHash, now]
      );
      persistDb();

      const token = signToken({ sub: userId, identifier, displayName });
      return sendJson(res, 201, {
        token,
        user: { id: userId, identifier, displayName },
        created: true,
      });
    }

    // Authenticated routes below
    if (pathname === '/api/save' && (req.method === 'GET' || req.method === 'PUT')) {
      const auth = verifyToken(req.headers.authorization);
      if (!auth) return sendJson(res, 401, { error: 'Unauthorized' });

      if (req.method === 'GET') {
        const row = queryOne('SELECT save_payload, updated_at FROM player_saves WHERE user_id = ?', [
          auth.sub,
        ]);
        if (!row) return sendJson(res, 404, { error: 'No cloud save found' });
        return sendJson(res, 200, {
          save: JSON.parse(row.save_payload || '{}'),
          updatedAt: row.updated_at,
        });
      }

      // PUT /api/save
      const body = await readBody(req);
      const save = body.save;
      const displayName =
        String(body.displayName || auth.displayName || 'پهلوان گمنام').trim().slice(0, 32) ||
        'پهلوان گمنام';

      if (!save || typeof save !== 'object') {
        return sendJson(res, 400, { error: 'Invalid save payload' });
      }

      const totalStars = Math.max(
        0,
        Math.min(
          315,
          Object.values(save.progress || {}).reduce((sum, p) => sum + (Number(p?.stars) || 0), 0)
        )
      );
      const unlockedLevel = Math.max(1, Math.min(105, Number(save.unlockedLevel) || 1));
      const coins = Math.max(0, Number(save.coins) || 0);
      const gearKhan = Math.max(1, Math.min(7, Number(save.gearKhan) || 1));
      const noshdaru = Math.max(0, Number(save.noshdaru) || 0);
      const feathers = Math.max(0, Number(save.simorghFeathers) || 0);
      const endlessBest = Math.max(0, Number(save.endlessBestWave) || 0);
      const now = new Date().toISOString();

      db.run('UPDATE users SET display_name = ? WHERE id = ?', [displayName, auth.sub]);
      db.run(
        `INSERT INTO player_saves
          (user_id, display_name, unlocked_level, total_stars, coins, gear_khan, noshdaru, simorgh_feathers, endless_best_wave, save_payload, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
          display_name = excluded.display_name,
          unlocked_level = excluded.unlocked_level,
          total_stars = excluded.total_stars,
          coins = excluded.coins,
          gear_khan = excluded.gear_khan,
          noshdaru = excluded.noshdaru,
          simorgh_feathers = excluded.simorgh_feathers,
          endless_best_wave = excluded.endless_best_wave,
          save_payload = excluded.save_payload,
          updated_at = excluded.updated_at`,
        [
          auth.sub,
          displayName,
          unlockedLevel,
          totalStars,
          coins,
          gearKhan,
          noshdaru,
          feathers,
          endlessBest,
          JSON.stringify(save),
          now,
        ]
      );

      db.run(
        `INSERT INTO leaderboard_entries
          (user_id, display_name, total_stars, highest_level, endless_best_wave, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
          display_name = excluded.display_name,
          total_stars = excluded.total_stars,
          highest_level = excluded.highest_level,
          endless_best_wave = excluded.endless_best_wave,
          updated_at = excluded.updated_at`,
        [auth.sub, displayName, totalStars, unlockedLevel, endlessBest, now]
      );

      persistDb();
      return sendJson(res, 200, { ok: true, updatedAt: now, totalStars });
    }

    // 4) Verified Cafe Bazaar / Myket Purchase Receipt Endpoint
    if (req.method === 'POST' && pathname === '/api/purchases/verify') {
      const auth = verifyToken(req.headers.authorization);
      if (!auth) return sendJson(res, 401, { error: 'Unauthorized' });

      const body = await readBody(req);
      const { store, productSku, purchaseToken } = body;

      if (store !== 'cafebazaar' && store !== 'myket') {
        return sendJson(res, 400, { error: 'Invalid store' });
      }
      if (!productSku || !(productSku in PRODUCT_CATALOG)) {
        return sendJson(res, 400, { error: 'Unknown product SKU' });
      }
      if (!purchaseToken || String(purchaseToken).trim().length < 6) {
        return sendJson(res, 400, { error: 'Invalid purchase token' });
      }

      const duplicate = queryOne(
        'SELECT id FROM purchase_receipts WHERE store = ? AND purchase_token = ?',
        [store, purchaseToken]
      );
      if (duplicate) {
        return sendJson(res, 409, { error: 'Purchase token already redeemed' });
      }

      const result =
        store === 'cafebazaar'
          ? await verifyWithCafeBazaar(productSku, purchaseToken)
          : await verifyWithMyket(productSku, purchaseToken);

      if (!result.valid) {
        return sendJson(res, 402, { error: 'Receipt verification failed' });
      }

      const reward = PRODUCT_CATALOG[productSku];
      const now = new Date().toISOString();

      db.run(
        `INSERT INTO purchase_receipts
          (user_id, store, product_sku, purchase_token, order_id, coins_granted, noshdaru_granted, feathers_granted, verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          auth.sub,
          store,
          productSku,
          purchaseToken,
          result.orderId,
          reward.coins,
          reward.noshdaru,
          reward.simorghFeathers,
          now,
        ]
      );

      const existing = queryOne(
        'SELECT coins, noshdaru, simorgh_feathers FROM player_saves WHERE user_id = ?',
        [auth.sub]
      );
      const newCoins = (existing ? Number(existing.coins) : 200) + reward.coins;
      const newNoshdaru = (existing ? Number(existing.noshdaru) : 2) + reward.noshdaru;
      const newFeathers = (existing ? Number(existing.simorgh_feathers) : 2) + reward.simorghFeathers;

      db.run(
        `INSERT INTO player_saves (user_id, coins, noshdaru, simorgh_feathers, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
          coins = excluded.coins,
          noshdaru = excluded.noshdaru,
          simorgh_feathers = excluded.simorgh_feathers,
          updated_at = excluded.updated_at`,
        [auth.sub, newCoins, newNoshdaru, newFeathers, now]
      );

      persistDb();
      return sendJson(res, 200, {
        verified: true,
        granted: reward,
        balance: { coins: newCoins, noshdaru: newNoshdaru, simorghFeathers: newFeathers },
      });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`rostamaneh-api listening on http://${HOST}:${PORT}`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    try {
      persistDb();
    } catch {}
    server.close(() => process.exit(0));
  });
}
