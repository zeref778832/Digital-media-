'use strict';
// قاعدة البيانات (SQLite المدمجة في Node 22 — بدون أي حزم خارجية)
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'waseet.db'));
db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE, phone TEXT, city TEXT, address TEXT,
  pass TEXT, role TEXT DEFAULT 'customer', status TEXT DEFAULT 'active',
  referral_code TEXT UNIQUE, referred_by INTEGER, reward_balance REAL DEFAULT 0,
  lat REAL, lng REAL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS customer_addresses(
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, phone TEXT NOT NULL, city TEXT NOT NULL, details TEXT NOT NULL,
  lat REAL, lng REAL, is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_user ON customer_addresses(user_id,is_default,id);
CREATE TABLE IF NOT EXISTS stores(
  id INTEGER PRIMARY KEY, user_id INTEGER UNIQUE, name TEXT, description TEXT, cover TEXT, logo TEXT,
  phone TEXT, whatsapp TEXT, socials TEXT, wallets TEXT DEFAULT '{}', status TEXT DEFAULT 'pending',
  pro_until TEXT, pending REAL DEFAULT 0, available REAL DEFAULT 0, total_earned REAL DEFAULT 0,
  total_commission REAL DEFAULT 0, withdrawn REAL DEFAULT 0, rating REAL DEFAULT 5,
  ad_until TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS store_follows(
  store_id INTEGER NOT NULL, user_id INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(store_id,user_id)
);
CREATE INDEX IF NOT EXISTS idx_store_follows_user ON store_follows(user_id,store_id);
CREATE TABLE IF NOT EXISTS categories(
  id INTEGER PRIMARY KEY, name TEXT, commission REAL, icon TEXT DEFAULT 'grid'
);
CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY, store_id INTEGER, category_id INTEGER, name TEXT, description TEXT, brand TEXT,
  cond TEXT DEFAULT 'new', price REAL, currency TEXT DEFAULT 'YER', discount_pct REAL DEFAULT 0,
  qty INTEGER DEFAULT 0, shipping_fee REAL DEFAULT 0, specs TEXT DEFAULT '[]', images TEXT DEFAULT '[]',
  status TEXT DEFAULT 'active', sold INTEGER DEFAULT 0, views INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY, code TEXT UNIQUE, customer_id INTEGER, store_id INTEGER,
  status TEXT DEFAULT 'pending', items TEXT, subtotal REAL, shipping REAL, discount REAL DEFAULT 0,
  total REAL, commission REAL DEFAULT 0, vendor_net REAL DEFAULT 0, coupon TEXT,
  pay_method TEXT, pay_ref TEXT, receipt TEXT, pay_status TEXT DEFAULT 'unverified',
  address TEXT, timeline TEXT DEFAULT '[]', released INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS wallet_tx(
  id INTEGER PRIMARY KEY, store_id INTEGER, user_id INTEGER, order_code TEXT, type TEXT, title TEXT,
  amount REAL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS withdrawals(
  id INTEGER PRIMARY KEY, store_id INTEGER, user_id INTEGER, kind TEXT DEFAULT 'store', amount REAL,
  method TEXT, account TEXT, status TEXT DEFAULT 'pending', note TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS coupons(
  id INTEGER PRIMARY KEY, code TEXT UNIQUE, type TEXT, value REAL, store_id INTEGER, max_uses INTEGER DEFAULT 0,
  used INTEGER DEFAULT 0, expires TEXT, active INTEGER DEFAULT 1, created_by INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS currencies(code TEXT PRIMARY KEY, name TEXT, rate REAL);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS pro_subs(
  id INTEGER PRIMARY KEY, store_id INTEGER, plan TEXT, amount REAL, method TEXT, ref TEXT, receipt TEXT,
  status TEXT DEFAULT 'pending', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS ads(
  id INTEGER PRIMARY KEY, store_id INTEGER, plan TEXT, amount REAL, method TEXT, ref TEXT, receipt TEXT,
  status TEXT DEFAULT 'pending', starts TEXT, ends TEXT, free INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS refunds(
  id INTEGER PRIMARY KEY, order_id INTEGER, user_id INTEGER, reason TEXT, status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS disputes(
  id INTEGER PRIMARY KEY, order_id INTEGER, user_id INTEGER, text TEXT, status TEXT DEFAULT 'open',
  resolution TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS wishlist(user_id INTEGER, product_id INTEGER, PRIMARY KEY(user_id, product_id));
CREATE TABLE IF NOT EXISTS messages(
  id INTEGER PRIMARY KEY, from_id INTEGER, to_id INTEGER, product_id INTEGER, text TEXT, read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notifications(
  id INTEGER PRIMARY KEY, user_id INTEGER, title TEXT, body TEXT, read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS push_subs(id INTEGER PRIMARY KEY, user_id INTEGER, endpoint TEXT UNIQUE, p256dh TEXT, auth TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY, product_id INTEGER, user_id INTEGER, order_id INTEGER, rating INTEGER, text TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(product_id,user_id));
CREATE TABLE IF NOT EXISTS email_codes(email TEXT, code TEXT, expires INTEGER);
CREATE TABLE IF NOT EXISTS auth_codes(
  email TEXT NOT NULL, purpose TEXT NOT NULL, code_hash TEXT NOT NULL,
  expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL,
  PRIMARY KEY(email, purpose)
);
CREATE TABLE IF NOT EXISTS referral_rewards(id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
function addColumnIfMissing(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((entry) => entry.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
addColumnIfMissing('products', 'colors', "TEXT DEFAULT '[]'");
addColumnIfMissing('orders', 'reward_used', 'REAL DEFAULT 0');
addColumnIfMissing('orders', 'pay_token', 'TEXT');
addColumnIfMissing('orders', 'payer_name', 'TEXT');
addColumnIfMissing('orders', 'cancel_reason', 'TEXT');
addColumnIfMissing('orders', 'canceled_by', 'TEXT');
addColumnIfMissing('notifications', 'url', 'TEXT');
addColumnIfMissing('users', 'staff_of', 'INTEGER');
addColumnIfMissing('stores', 'free_ship_at', 'TEXT');
addColumnIfMissing('users', 'phone_verified', 'INTEGER DEFAULT 0');
addColumnIfMissing('users', 'avatar', 'TEXT');
addColumnIfMissing('users', 'bio', 'TEXT');
addColumnIfMissing('stores', 'verified', 'INTEGER DEFAULT 0');
addColumnIfMissing('stores', 'city', 'TEXT');
addColumnIfMissing('orders', 'note', 'TEXT');
addColumnIfMissing('stores', 'views', 'INTEGER DEFAULT 0');
addColumnIfMissing('stores', 'handle', 'TEXT');
addColumnIfMissing('users', 'pubkey', 'TEXT');
db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_stores_handle ON stores(handle) WHERE handle IS NOT NULL");
addColumnIfMissing('stores', 'wa_clicks', 'INTEGER DEFAULT 0');
db.exec(`
CREATE TABLE IF NOT EXISTS store_reviews(
  id INTEGER PRIMARY KEY, store_id INTEGER NOT NULL, user_id INTEGER NOT NULL, rating INTEGER NOT NULL, text TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(store_id,user_id)
);
CREATE TABLE IF NOT EXISTS reports(
  id INTEGER PRIMARY KEY, user_id INTEGER, target TEXT NOT NULL, target_id INTEGER NOT NULL, reason TEXT,
  status TEXT DEFAULT 'open', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone ON users(phone) WHERE phone IS NOT NULL AND phone<>'';
`);
addColumnIfMissing('store_reviews', 'reply', 'TEXT');
db.exec(`
  INSERT INTO customer_addresses(user_id,name,phone,city,details,lat,lng,is_default)
  SELECT u.id, COALESCE(NULLIF(u.name,''),'عنواني'), COALESCE(u.phone,''), COALESCE(u.city,''),
    u.address, u.lat, u.lng, 1
  FROM users u
  WHERE length(trim(COALESCE(u.address,''))) > 0
    AND NOT EXISTS (SELECT 1 FROM customer_addresses a WHERE a.user_id=u.id)
`);

// ---------- أدوات ----------
const q = {
  all: (sql, ...p) => db.prepare(sql).all(...p),
  get: (sql, ...p) => db.prepare(sql).get(...p),
  run: (sql, ...p) => db.prepare(sql).run(...p),
};
const tx = (fn) => {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
};

const DEFAULTS = {
  commission_pct: 5, pro_commission_pct: 2, delivery_fee: 0, base_currency: 'YER',
  free_product_limit: 10, hold_days: 0, staff_limit: 5, images_free: 5, images_pro: 10,
  pro_plans: { trial: { days: 7, price: 0 }, monthly: { days: 30, price: 1500 }, yearly: { days: 365, price: 15000 } },
  ad_prices: { weekly: 5000, monthly: 15000 },
  central_wallets: { jawwali: 'اضبط رقم محفظة المنصة من لوحة الإدارة › الإعدادات' },
  pro_wallet_method: 'jawwali',
  default_country_code: '967', auto_approve_stores: true, platform_whatsapp: '',
  referral_target: 10, referral_reward: 2500,
  terms: 'صفقة منصة تعرض منتجات وخدمات التجار وتربطهم بالمشترين. تتم عملية الشراء والدفع والتسليم مباشرة بين المشتري والتاجر عبر واتساب، والمنصة ليست طرفاً في الدفع ولا تضمن التسليم، فاحرص على التعامل مع المتاجر الموثّقة وذات التقييم الجيد. يُمنع عرض أي منتج أو خدمة مخالفة للقانون.',
};
function getSetting(k) {
  const r = q.get('SELECT v FROM settings WHERE k=?', k);
  return r ? JSON.parse(r.v) : DEFAULTS[k];
}
function setSetting(k, v) { q.run('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, JSON.stringify(v)); }
function allSettings() { const o = {}; for (const k of Object.keys(DEFAULTS)) o[k] = getSetting(k); return o; }

// وسائل الدفع (محافظ يمنية)
const PAY_METHODS = [
  { id: 'jawwali', ar: 'جوالي', en: 'Jawali', color: '#f59e0b' },
  { id: 'jeeb', ar: 'جيب', en: 'JEEB', color: '#e11d48' },
  { id: 'yemenwallet', ar: 'يمن والت', en: 'Yemen Wallet', color: '#84cc16' },
  { id: 'tamkeen', ar: 'تمكين', en: 'Tamkeen', color: '#0f766e' },
  { id: 'bcash', ar: 'بي كاش', en: 'B Cash', color: '#3b82f6' },
  { id: 'onecash', ar: 'ون كاش', en: 'OneCash', color: '#f97316' },
  { id: 'mobilemoney', ar: 'موبايل موني', en: 'Mobile Money', color: '#6366f1' },
  { id: 'cash', ar: 'كاش', en: 'Cash', color: '#14b8a6' },
  { id: 'sabacash', ar: 'سباكاش', en: 'SabaCash', color: '#ef4444' },
  { id: 'qurooshi', ar: 'قروشي', en: 'Qurooshi', color: '#d4a574' },
  { id: 'bank', ar: 'حوالة مباشرة – بنكية', en: 'Bank', color: '#22c55e' },
];

// ---------- تجهيز أولي ----------
function hashPass(p) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(p, salt, 32).toString('hex');
}
function checkPass(p, h) {
  const [salt, hash] = (h || '').split(':');
  if (!salt) return false;
  const t = crypto.scryptSync(p, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(t, 'hex'));
}
function newRefCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let c = 'SFQ-';
    for (let i = 0; i < 6; i++) c += A[crypto.randomInt(A.length)];
    if (!q.get('SELECT 1 FROM users WHERE referral_code=?', c)) return c;
  }
}

function seed() {
  if (!q.get('SELECT 1 FROM currencies LIMIT 1')) {
    q.run("INSERT INTO currencies VALUES('YER','ريال يمني',1)");
    q.run("INSERT INTO currencies VALUES('SAR','ريال سعودي',140)");
    q.run("INSERT INTO currencies VALUES('USD','دولار أمريكي',530)");
  }
  if (!q.get('SELECT 1 FROM categories LIMIT 1')) {
    const CATS = [['بطاقات الهدايا', 'gift'], ['شحن الألعاب', 'gamepad'], ['حسابات وعناصر ألعاب', 'user'], ['تصميم وإبداع', 'sparkles'],
      ['مواقع وتطبيقات', 'laptop2'], ['اشتراكات رقمية', 'ticket'], ['دورات وكتب', 'file'], ['خدمات التسويق', 'mega'], ['خدمات أخرى', 'grid']];
    tx(() => { for (const [n, icon] of CATS) q.run('INSERT INTO categories(name,commission,icon) VALUES(?,0,?)', n, icon); });
  }
  const email = (process.env.ADMIN_EMAIL || 'admin@safqa.local').trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD || '';
  const target = q.get('SELECT id,email,pass,role FROM users WHERE lower(email)=?', email);
  const defaultAdmin = q.get("SELECT id,email FROM users WHERE email=? AND role='admin'", 'admin@safqa.local');
  if (target && target.role !== 'admin') {
    if (!configuredPassword) throw new Error('ADMIN_PASSWORD is required to promote an existing account.');
    const passwordHash = checkPass(configuredPassword, target.pass) ? target.pass : hashPass(configuredPassword);
    tx(() => {
      if (defaultAdmin && defaultAdmin.id !== target.id) {
        q.run("UPDATE users SET role='customer' WHERE id=? AND role='admin'", defaultAdmin.id);
      }
      q.run("UPDATE users SET role='admin',pass=? WHERE id=?", passwordHash, target.id);
    });
    console.log(`[seed] تم ترقية الحساب إلى مدير المنصة: ${email}`);
  } else {
    const admin = target || q.get('SELECT id,email,pass FROM users WHERE role=? ORDER BY id LIMIT 1', 'admin');
    if (!admin) {
      const pw = configuredPassword || (process.env.NODE_ENV === 'production' ? '' : 'admin12345');
      if (!pw) throw new Error('ADMIN_PASSWORD is required in production to initialize the admin account.');
      q.run('INSERT INTO users(name,email,phone,pass,role,referral_code) VALUES(?,?,?,?,?,?)',
        'مدير المنصة', email, '777000000', hashPass(pw), 'admin', newRefCode());
      console.log(`[seed] تم إنشاء حساب المدير: ${email} (غيّر كلمة المرور عبر ADMIN_PASSWORD)`);
    } else if (process.env.ADMIN_EMAIL || configuredPassword) {
      const passwordHash = configuredPassword && !checkPass(configuredPassword, admin.pass)
        ? hashPass(configuredPassword)
        : admin.pass;
      tx(() => {
        if (defaultAdmin && defaultAdmin.id !== admin.id) {
          q.run("UPDATE users SET role='customer' WHERE id=? AND role='admin'", defaultAdmin.id);
        }
        q.run('UPDATE users SET email=?,pass=? WHERE id=? AND role=?', email, passwordHash, admin.id, 'admin');
      });
      console.log(`[seed] تم تحديث حساب المدير: ${email}`);
    }
  }
  if (process.env.SEED_DEMO !== '0' && !q.get('SELECT 1 FROM stores LIMIT 1')) {
    const uid = Number(q.run('INSERT INTO users(name,email,phone,city,pass,role,referral_code,phone_verified) VALUES(?,?,?,?,?,?,?,1)',
      'تاجر تجريبي', 'vendor@safqa.local', '700000001', 'صنعاء', hashPass('vendor12345'), 'vendor', newRefCode()).lastInsertRowid);
    const sid = Number(q.run("INSERT INTO stores(user_id,name,description,phone,whatsapp,wallets,status,rating,pro_until,city) VALUES(?,?,?,?,?,?,'approved',5,?,?)",
      uid, 'متجر تجريبي', 'متجر تجريبي لعرض شكل التطبيق — احذفه قبل الإطلاق', '700000001', '967700000001', '{}',
      new Date(Date.now() + 30 * 864e5).toISOString(), 'صنعاء').lastInsertRowid);
    const cats = q.all('SELECT id,name FROM categories'); const cid = (n) => cats.find((c) => c.name === n).id;
    const P = [
      ['بطاقة هدايا 10$', 'بطاقات الهدايا', 'Gift Card', 5400, 0, 0],
      ['شحن 600 شدة', 'شحن الألعاب', 'PUBG Mobile', 3500, 0, 10],
      ['تصميم شعار احترافي', 'تصميم وإبداع', 'Logo', 15000, 0, 0],
    ];
    for (const [n, c, b, p, qty, d] of P)
      q.run('INSERT INTO products(store_id,category_id,name,description,brand,cond,price,qty,discount_pct) VALUES(?,?,?,?,?,?,?,?,?)',
        sid, cid(c), n, 'منتج تجريبي — يُسلَّم رقمياً عبر واتساب', b, 'new', p, qty, d);
    console.log('[seed] بيانات تجريبية: vendor@safqa.local / vendor12345 (SEED_DEMO=0 لتعطيلها)');
  }
}

module.exports = { db, q, tx, getSetting, setSetting, allSettings, PAY_METHODS, hashPass, checkPass, newRefCode, seed, DATA_DIR };
