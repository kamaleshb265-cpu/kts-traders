// =====================================================
// MOCK FIREBASE FIRESTORE — stores data in localStorage
// =====================================================

const PREFIX = 'kts_col_';

// ---- Seed demo data on first load ----
function seed() {
  if (localStorage.getItem('kts_seeded')) return;

  // Users
  const users = [
    { _id: 'admin-uid-001',  name: 'Admin',           email: 'admin@ktstraders.com',  role: 'admin',  status: 'active', phone: '9999999999', createdAt: ts() },
    { _id: 'seller-uid-001', name: 'Sea Star Traders', email: 'seller@ktstraders.com', role: 'seller', status: 'active', phone: '8888888888', createdAt: ts() },
    { _id: 'seller-uid-002', name: 'Ocean Supplies',   email: 'seller2@ktstraders.com',role: 'seller', status: 'active', phone: '8777777777', createdAt: ts() },
    { _id: 'buyer-uid-001',  name: 'Kamalesh B',       email: 'buyer@ktstraders.com',  role: 'buyer',  status: 'active', phone: '7777777777', createdAt: ts() },
  ];
  save('users', users);

  // Categories
  const cats = [
    { _id: 'cat-vessel',   name: 'Vessel Equipment',  parentId: null },
    { _id: 'cat-rope',     name: 'Marine Rope',        parentId: 'cat-vessel' },
    { _id: 'cat-anchor',   name: 'Anchor',             parentId: 'cat-vessel' },
    { _id: 'cat-chain',    name: 'Chain',              parentId: 'cat-vessel' },
    { _id: 'cat-helmet',   name: 'Safety Helmet',      parentId: 'cat-vessel' },
    { _id: 'cat-jacket',   name: 'Life Jacket',        parentId: 'cat-vessel' },
    { _id: 'cat-paint',    name: 'Marine Paint',       parentId: 'cat-vessel' },
    { _id: 'cat-navlight', name: 'Navigation Light',   parentId: 'cat-vessel' },
    { _id: 'cat-plastic',  name: 'Plastic Products',   parentId: null },
    { _id: 'cat-bucket',   name: 'Plastic Bucket',     parentId: 'cat-plastic' },
    { _id: 'cat-drum',     name: 'Plastic Drum',       parentId: 'cat-plastic' },
    { _id: 'cat-can',      name: 'Water Can',          parentId: 'cat-plastic' },
    { _id: 'cat-box',      name: 'Storage Box',        parentId: 'cat-plastic' },
    { _id: 'cat-mug',      name: 'Plastic Mug',        parentId: 'cat-plastic' },
    { _id: 'cat-home',     name: 'Home Products',      parentId: null },
    { _id: 'cat-mat',      name: 'Door Mat',           parentId: 'cat-home' },
    { _id: 'cat-dustbin',  name: 'Dust Bin',           parentId: 'cat-home' },
    { _id: 'cat-broom',    name: 'Broom',              parentId: 'cat-home' },
    { _id: 'cat-brush',    name: 'Cleaning Brush',     parentId: 'cat-home' },
    { _id: 'cat-mop',      name: 'Floor Mop',          parentId: 'cat-home' },
    { _id: 'cat-cleaning', name: 'Cleaning Products',  parentId: null },
    { _id: 'cat-cleaner',  name: 'Floor Cleaner',      parentId: 'cat-cleaning' },
    { _id: 'cat-sponge',   name: 'Sponge',             parentId: 'cat-cleaning' },
    { _id: 'cat-soap',     name: 'Soap',               parentId: 'cat-cleaning' },
    { _id: 'cat-detergent',name: 'Detergent',          parentId: 'cat-cleaning' },
    { _id: 'cat-utility',  name: 'Utility Products',   parentId: null },
    { _id: 'cat-bottle',   name: 'Water Bottle',       parentId: 'cat-utility' },
    { _id: 'cat-container',name: 'Storage Container',  parentId: 'cat-utility' },
    { _id: 'cat-kitchen',  name: 'Kitchen Items',      parentId: 'cat-utility' },
  ];
  save('categories', cats);

  // Products — start empty, sellers add their own products
  save('products', []);

  // Orders — start empty
  save('orders', []);

  localStorage.setItem('kts_seeded', SEED_VERSION);
}

// ---- Helpers ----
function ts(date = new Date()) {
  return { _isTimestamp: true, _iso: date.toISOString() };
}

function load(name) {
  try { return JSON.parse(localStorage.getItem(PREFIX + name) || '[]'); }
  catch { return []; }
}

function save(name, docs) {
  localStorage.setItem(PREFIX + name, JSON.stringify(docs));
}

function genId() {
  return '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

function wrapDoc(raw) {
  const { _id, _pwd, ...rest } = raw;
  const data = {};
  for (const [k, v] of Object.entries(rest)) {
    if (v && typeof v === 'object' && v._isTimestamp) {
      const d = new Date(v._iso);
      data[k] = { toDate: () => d, seconds: Math.floor(d.getTime() / 1000) };
    } else {
      data[k] = v;
    }
  }
  return { id: _id, exists: () => true, data: () => data };
}

function processWrite(data) {
  const result = {};
  for (const [k, v] of Object.entries(data)) {
    result[k] = (v && typeof v === 'object' && v._isServerTimestamp) ? ts() : v;
  }
  return result;
}

// ---- Run seed on module load ----
// Clear old dmart_ keys if present (one-time migration)
if (localStorage.getItem('dmart_seeded') && !localStorage.getItem('kts_seeded')) {
  Object.keys(localStorage)
    .filter(k => k.startsWith('dmart_') || k.startsWith('kts_'))
    .forEach(k => localStorage.removeItem(k));
}
// Force re-seed if product structure changed (bump this number to reset)
const SEED_VERSION = 'v3';
if (localStorage.getItem('kts_seeded') !== SEED_VERSION) {
  Object.keys(localStorage)
    .filter(k => k.startsWith('kts_'))
    .forEach(k => localStorage.removeItem(k));
}
seed();

// ---- Firestore API ----
export function getFirestore() { return { _type: 'mockDb' }; }
export function collection(db, ...path) { return { _type: 'collection', _name: path.join('/') }; }

export function doc(dbOrRef, ...path) {
  if (dbOrRef && dbOrRef._type === 'collection') {
    return { _type: 'doc', _collection: dbOrRef._name, _id: path[0] };
  }
  const id = path[path.length - 1];
  const col = path.slice(0, -1).join('/');
  return { _type: 'doc', _collection: col, _id: id };
}

export async function getDoc(docRef) {
  const docs = load(docRef._collection);
  const found = docs.find(d => d._id === docRef._id);
  if (found) return wrapDoc(found);
  return { id: docRef._id, exists: () => false, data: () => null };
}

export async function getDocs(ref) {
  let docs = load(ref._name);
  for (const c of (ref._constraints || [])) {
    if (c.type === 'where') {
      docs = docs.filter(d => {
        if (c.op === '==') return d[c.field] === c.value;
        if (c.op === '!=') return d[c.field] !== c.value;
        if (c.op === 'array-contains') return Array.isArray(d[c.field]) && d[c.field].includes(c.value);
        if (c.op === '>') return d[c.field] > c.value;
        if (c.op === '<') return d[c.field] < c.value;
        return true;
      });
    } else if (c.type === 'orderBy') {
      docs = [...docs].sort((a, b) => {
        const cmp = a[c.field] > b[c.field] ? 1 : a[c.field] < b[c.field] ? -1 : 0;
        return c.dir === 'desc' ? -cmp : cmp;
      });
    } else if (c.type === 'limit') {
      docs = docs.slice(0, c.n);
    }
  }
  const wrapped = docs.map(wrapDoc);
  return { docs: wrapped, size: wrapped.length, forEach: fn => wrapped.forEach(fn) };
}

export async function addDoc(collRef, data) {
  const docs = load(collRef._name);
  const id = genId();
  docs.push({ _id: id, ...processWrite(data) });
  save(collRef._name, docs);
  return { id };
}

export async function setDoc(docRef, data) {
  const docs = load(docRef._collection);
  const idx = docs.findIndex(d => d._id === docRef._id);
  const processed = { _id: docRef._id, ...processWrite(data) };
  if (idx >= 0) docs[idx] = processed;
  else docs.push(processed);
  save(docRef._collection, docs);
}

export async function updateDoc(docRef, data) {
  const docs = load(docRef._collection);
  const idx = docs.findIndex(d => d._id === docRef._id);
  if (idx >= 0) {
    docs[idx] = { ...docs[idx], ...processWrite(data) };
    save(docRef._collection, docs);
  }
}

export async function deleteDoc(docRef) {
  const docs = load(docRef._collection).filter(d => d._id !== docRef._id);
  save(docRef._collection, docs);
}

export function query(collRef, ...constraints) { return { ...collRef, _constraints: constraints }; }
export function where(field, op, value) { return { type: 'where', field, op, value }; }
export function orderBy(field, dir = 'asc') { return { type: 'orderBy', field, dir }; }
export function limit(n) { return { type: 'limit', n }; }
export function serverTimestamp() { return { _isServerTimestamp: true }; }
