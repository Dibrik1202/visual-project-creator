/**
 * Minimal optional backend for Visual Project Creator
 * Zero dependencies (Node 18+). File-based JSON storage.
 *
 *   node server.js
 *   → http://127.0.0.1:8787
 *
 * Point the app's "Опциональный сервер" to this URL.
 */
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '127.0.0.1';
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const SHARES_FILE = path.join(DATA_DIR, 'shares.json');
const TOKENS_FILE = path.join(DATA_DIR, 'tokens.json');
const PUBLIC_BASE = process.env.PUBLIC_BASE || `http://${HOST}:${PORT}`;

// ---------- storage helpers ----------
function ensureData() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const f of [USERS_FILE, PROJECTS_FILE, SHARES_FILE, TOKENS_FILE]) {
    if (!fs.existsSync(f)) fs.writeFileSync(f, '{}\n', 'utf8');
  }
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function writeJson(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

// ---------- crypto ----------
function hashPassword(password, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return { hash, salt };
}

function verifyPassword(password, salt, expectedHash) {
  const { hash } = hashPassword(password, salt);
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
  } catch {
    return false;
  }
}

function newId(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + crypto.randomBytes(4).toString('hex');
}

function newToken() {
  return crypto.randomBytes(32).toString('hex');
}

// ---------- auth ----------
function getUserFromRequest(req) {
  const auth = req.headers['authorization'] || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const tokens = readJson(TOKENS_FILE);
  const entry = tokens[m[1]];
  if (!entry) return null;
  const users = readJson(USERS_FILE);
  return users[entry.email] || null;
}

function publicUser(u) {
  return { id: u.id, email: u.email, name: u.name };
}

// ---------- HTTP helpers ----------
function send(res, status, body, extraHeaders) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  const headers = Object.assign(
    {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(payload),
      'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept, x-api-key',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store'
    },
    extraHeaders || {}
  );
  res.writeHead(status, headers);
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const LIMIT = 8 * 1024 * 1024; // 8MB
    req.on('data', (c) => {
      size += c.length;
      if (size > LIMIT) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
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

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ---------- routes ----------
async function handle(req, res) {
  const url = new URL(req.url, PUBLIC_BASE);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  const method = req.method.toUpperCase();

  // CORS preflight
  if (method === 'OPTIONS') {
    return send(res, 204, undefined);
  }

  // Health
  if (method === 'GET' && (pathname === '/' || pathname === '/api/health')) {
    return send(res, 200, {
      ok: true,
      name: 'vpc-server',
      version: '1.0.0',
      message: 'Optional backend for Visual Project Creator'
    });
  }

  // ----- Auth register -----
  if (method === 'POST' && pathname === '/api/auth/register') {
    try { rateLimitAuth(req.socket.remoteAddress || 'x'); } catch (e) { return send(res, e.status || 429, { error: e.message }); }
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const name = String(body.name || '').trim();

    if (!isValidEmail(email)) return send(res, 400, { error: 'Некорректный email' });
    if (password.length < 8) return send(res, 400, { error: 'Пароль не короче 8 символов' });
    if (name.length < 2) return send(res, 400, { error: 'Укажите имя' });

    const users = readJson(USERS_FILE);
    if (users[email]) return send(res, 409, { error: 'Email уже зарегистрирован' });

    const { hash, salt } = hashPassword(password);
    const user = {
      id: newId('u'),
      email,
      name: name.slice(0, 60),
      passHash: hash,
      salt,
      created: new Date().toISOString()
    };
    users[email] = user;
    writeJson(USERS_FILE, users);

    const token = newToken();
    const tokens = readJson(TOKENS_FILE);
    tokens[token] = { email, created: Date.now() };
    writeJson(TOKENS_FILE, tokens);

    return send(res, 201, { user: publicUser(user), token });
  }

  // ----- Auth login -----
  if (method === 'POST' && pathname === '/api/auth/login') {
    try { rateLimitAuth(req.socket.remoteAddress || 'x'); } catch (e) { return send(res, e.status || 429, { error: e.message }); }
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    const users = readJson(USERS_FILE);
    const user = users[email];
    if (!user || !verifyPassword(password, user.salt, user.passHash)) {
      return send(res, 401, { error: 'Неверный email или пароль' });
    }

    const token = newToken();
    const tokens = readJson(TOKENS_FILE);
    tokens[token] = { email, created: Date.now() };
    writeJson(TOKENS_FILE, tokens);

    return send(res, 200, { user: publicUser(user), token });
  }

  // ----- Projects list -----
  if (method === 'GET' && pathname === '/api/projects') {
    const user = getUserFromRequest(req);
    if (!user) return send(res, 401, { error: 'Требуется авторизация' });

    const all = readJson(PROJECTS_FILE);
    const list = Object.values(all)
      .filter((p) => p.ownerId === user.id)
      .map((p) => ({
        id: p.id,
        name: p.name,
        updated: p.updated,
        nodesCount: Array.isArray(p.nodes) ? p.nodes.length : 0
      }))
      .sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));

    return send(res, 200, { projects: list });
  }

  // ----- Project get -----
  const getMatch = pathname.match(/^\/api\/projects\/([^/]+)$/);
  if (method === 'GET' && getMatch) {
    const user = getUserFromRequest(req);
    if (!user) return send(res, 401, { error: 'Требуется авторизация' });
    const id = decodeURIComponent(getMatch[1]);
    const all = readJson(PROJECTS_FILE);
    const p = all[id];
    if (!p || p.ownerId !== user.id) return send(res, 404, { error: 'Проект не найден' });
    return send(res, 200, { project: p });
  }

  // ----- Project put -----
  if (method === 'PUT' && getMatch) {
    const user = getUserFromRequest(req);
    if (!user) return send(res, 401, { error: 'Требуется авторизация' });
    const id = decodeURIComponent(getMatch[1]);
    const body = await readBody(req);
    const all = readJson(PROJECTS_FILE);
    const existing = all[id];
    if (existing && existing.ownerId !== user.id) {
      return send(res, 403, { error: 'Чужой проект' });
    }

    const project = {
      id,
      ownerId: user.id,
      name: String(body.name || existing?.name || 'Проект').slice(0, 120),
      nodes: Array.isArray(body.nodes) ? body.nodes.slice(0, 500) : [],
      connections: Array.isArray(body.connections) ? body.connections.slice(0, 500) : [],
      nextId: Number(body.nextId) || 1,
      view: body.view || { offsetX: 0, offsetY: 0, scale: 1 },
      updated: new Date().toISOString(),
      schemaVersion: body.schemaVersion || 4
    };
    all[id] = project;
    writeJson(PROJECTS_FILE, all);
    return send(res, 200, { ok: true, project: { id: project.id, name: project.name, updated: project.updated } });
  }

  // ----- Share create -----
  if (method === 'POST' && pathname === '/api/share') {
    const user = getUserFromRequest(req); // optional but recommended
    const body = await readBody(req);
    const project = body.project;
    if (!project || !Array.isArray(project.nodes)) {
      return send(res, 400, { error: 'Нужен body.project с nodes' });
    }
    const id = newId('share');
    const shares = readJson(SHARES_FILE);
    shares[id] = {
      id,
      ownerId: user ? user.id : null,
      project: {
        name: project.name || 'Снимок',
        nodes: project.nodes.slice(0, 500),
        connections: Array.isArray(project.connections) ? project.connections.slice(0, 500) : [],
        nextId: project.nextId || 1,
        view: project.view || null
      },
      created: new Date().toISOString()
    };
    writeJson(SHARES_FILE, shares);
    const shareUrl = `${PUBLIC_BASE}/api/share/${id}`;
    return send(res, 201, { id, url: shareUrl });
  }

  // ----- Share get (public) -----
  const shareMatch = pathname.match(/^\/api\/share\/([^/]+)$/);
  if (method === 'GET' && shareMatch) {
    const id = decodeURIComponent(shareMatch[1]);
    const shares = readJson(SHARES_FILE);
    const s = shares[id];
    if (!s) return send(res, 404, { error: 'Ссылка не найдена' });
    return send(res, 200, { id: s.id, project: s.project, created: s.created });
  }

  // ----- AI proxy -----
  if (method === 'POST' && pathname === '/api/ai/messages') {
    // Prefer authenticated users; allow anonymous if CORS locked down + key provided
    const body = await readBody(req);
    return handleAiProxy(req, res, body);
  }

  return send(res, 404, { error: 'Not found', path: pathname });
}


// ---------- simple rate limit (auth) ----------
const authAttempts = new Map();
function rateLimitAuth(ip) {
  const now = Date.now();
  let rec = authAttempts.get(ip) || { n: 0, reset: now + 15 * 60 * 1000 };
  if (now > rec.reset) rec = { n: 0, reset: now + 15 * 60 * 1000 };
  rec.n += 1;
  authAttempts.set(ip, rec);
  if (rec.n > 30) {
    const err = new Error('Слишком много попыток, подождите');
    err.status = 429;
    throw err;
  }
}

// ---------- AI proxy (optional: keep Anthropic key on server) ----------
// POST /api/ai/messages  body: { system, messages, model?, max_tokens? }
// Header: Authorization: Bearer <user token>  OR  x-api-key: sk-ant-...
// Env: ANTHROPIC_API_KEY — if set, used as default (users don't need to send key)

async function handleAiProxy(req, res, body) {
  const userKey = (req.headers['x-api-key'] || '').trim();
  const envKey = (process.env.ANTHROPIC_API_KEY || '').trim();
  const apiKey = userKey || envKey;
  if (!apiKey) {
    return send(res, 400, {
      error: 'Нет API-ключа. Передайте x-api-key или задайте ANTHROPIC_API_KEY на сервере.'
    });
  }
  const model = body.model || process.env.AI_MODEL || 'claude-sonnet-4-20250514';
  const max_tokens = Math.min(Number(body.max_tokens) || 1024, 4096);
  const payload = {
    model,
    max_tokens,
    system: body.system || '',
    messages: Array.isArray(body.messages) ? body.messages : []
  };
  if (!payload.messages.length) return send(res, 400, { error: 'messages required' });

  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(payload)
  });
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    return send(res, upstream.status, {
      error: (data.error && data.error.message) || ('Anthropic HTTP ' + upstream.status)
    });
  }
  return send(res, 200, data);
}


// ---------- start ----------
ensureData();
const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    console.error(err);
    send(res, 500, { error: err.message || 'Server error' });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`VPC server listening on ${PUBLIC_BASE}`);
  console.log(`Health: ${PUBLIC_BASE}/api/health`);
  console.log(`In the app: set optional server URL to ${PUBLIC_BASE}`);
});
