'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = process.env.AUTH_DATA_DIR
  ? path.resolve(process.env.AUTH_DATA_DIR)
  : path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const USERNAME_RE = /^[\p{L}\p{N}_-]{3,24}$/u;

// shortcut: 会话与失败计数在内存中，进程重启即失效；多实例部署时改存 Redis。
const sessions = new Map();
const attempts = new Map();

function readUsers() {
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return {};
    throw err;
  }
}

function writeUsers(users) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = USERS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, USERS_FILE);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') };
}

function verifyPassword(password, salt, hash) {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function validate(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return '用户名或密码格式不正确';
  if (!USERNAME_RE.test(username)) return '用户名需为 3-24 位中文、字母、数字、下划线或短横线';
  if (password.length < 8 || password.length > 200) return '密码长度需为 8-200 位';
  return null;
}

function recordFailure(ip) {
  const now = Date.now();
  attempts.set(ip, (attempts.get(ip) || []).filter((t) => now - t < ATTEMPT_WINDOW_MS).concat(now));
}

function tooManyAttempts(ip) {
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((t) => now - t < ATTEMPT_WINDOW_MS);
  if (recent.length) attempts.set(ip, recent);
  else attempts.delete(ip);
  return recent.length >= MAX_ATTEMPTS;
}

function register(username, password) {
  const invalid = validate(username, password);
  if (invalid) return { ok: false, error: invalid };

  const users = readUsers();
  const key = username.toLowerCase();
  if (users[key]) return { ok: false, error: '该用户名已被注册' };

  const { salt, hash } = hashPassword(password);
  users[key] = { username, salt, hash, createdAt: new Date().toISOString() };
  writeUsers(users);
  return { ok: true, username };
}

function login(username, password, ip = 'unknown') {
  if (tooManyAttempts(ip)) return { ok: false, rateLimited: true, error: '尝试次数过多，请稍后再试' };
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return { ok: false, error: '请输入用户名和密码' };
  }

  const user = readUsers()[username.trim().toLowerCase()];
  if (!user) {
    hashPassword(password); // 同样耗时，避免靠响应时间判断用户名是否存在
    recordFailure(ip);
    return { ok: false, error: '用户名或密码错误' };
  }
  if (!verifyPassword(password, user.salt, user.hash)) {
    recordFailure(ip);
    return { ok: false, error: '用户名或密码错误' };
  }

  attempts.delete(ip);
  return { ok: true, username: user.username, token: createSession(user.username) };
}

function createSession(username) {
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, { username, expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000 });
  return token;
}

function getSession(token) {
  const session = token && sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function destroySession(token) {
  if (token) sessions.delete(token);
}

module.exports = {
  validate,
  register,
  login,
  createSession,
  getSession,
  destroySession,
  SESSION_TTL_SECONDS,
};
