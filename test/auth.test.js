'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.AUTH_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'auth-test-'));
const auth = require('../lib/auth');
const { server } = require('../index.js');

let seq = 0;
const uniqueName = () => 'user' + Date.now().toString(36) + (seq++);

test('注册后可登录，密码错误被拒绝', () => {
  const name = uniqueName();
  assert.deepEqual(auth.register(name, 'correct-horse'), { ok: true, username: name });

  const ok = auth.login(name, 'correct-horse', 'ip-ok');
  assert.equal(ok.ok, true);
  assert.equal(ok.username, name);
  assert.ok(auth.getSession(ok.token));

  assert.equal(auth.login(name, 'wrong-password', 'ip-ok').ok, false);
});

test('重复注册、弱密码、非法用户名被拒绝', () => {
  const name = uniqueName();
  auth.register(name, 'correct-horse');

  assert.equal(auth.register(name, 'another-pass').ok, false);
  assert.equal(auth.register(uniqueName(), 'short').ok, false);
  assert.equal(auth.register('a b', 'correct-horse').ok, false);
});

test('用户名大小写不敏感，展示名保留原样', () => {
  const name = 'Case' + seq++;
  auth.register(name, 'correct-horse');
  const result = auth.login(name.toLowerCase(), 'correct-horse', 'ip-case');
  assert.equal(result.ok, true);
  assert.equal(result.username, name);
});

test('连续失败 5 次后临时封禁', () => {
  const name = uniqueName();
  auth.register(name, 'correct-horse');
  const ip = 'ip-limit-' + seq++;

  for (let i = 0; i < 5; i++) auth.login(name, 'nope-nope-nope', ip);
  const blocked = auth.login(name, 'correct-horse', ip);
  assert.equal(blocked.rateLimited, true);
  assert.equal(blocked.ok, false);
});

test('会话可销毁，伪造 token 无效', () => {
  const token = auth.createSession('nobody');
  assert.equal(auth.getSession(token).username, 'nobody');
  auth.destroySession(token);
  assert.equal(auth.getSession(token), null);
  assert.equal(auth.getSession('forged-token'), null);
});

test('HTTP 接口：注册、me、退出全流程', async (t) => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const name = uniqueName();

  const registered = await fetch(base + '/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: name, password: 'correct-horse' }),
  });
  assert.equal(registered.status, 201);
  const cookie = registered.headers.get('set-cookie').split(';')[0];
  assert.match(registered.headers.get('set-cookie'), /HttpOnly/);

  const me = await fetch(base + '/api/auth/me', { headers: { cookie } });
  assert.deepEqual(await me.json(), { user: { username: name } });

  const anonymous = await fetch(base + '/api/auth/me');
  assert.deepEqual(await anonymous.json(), { user: null });

  const badLogin = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: name, password: 'wrong-password' }),
  });
  assert.equal(badLogin.status, 401);

  const logged = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: name, password: 'correct-horse' }),
  });
  assert.equal(logged.status, 200);

  const loggedOut = await fetch(base + '/api/auth/logout', {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(loggedOut.status, 200);
  const afterLogout = await fetch(base + '/api/auth/me', { headers: { cookie } });
  assert.deepEqual(await afterLogout.json(), { user: null });

  const loginPage = await fetch(base + '/login', { redirect: 'follow' });
  assert.equal(loginPage.status, 200);
  assert.match(await loginPage.text(), /登入卷籍/);
});

test('HTTP 接口：非法请求体、内容类型和 Cookie 返回明确错误', async (t) => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;

  for (const body of ['null', '[]', '{']) {
    const response = await fetch(base + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
    assert.equal(response.status, 400);
  }

  const wrongType = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'text/plain; application/json' },
    body: '{}',
  });
  assert.equal(wrongType.status, 415);

  const tooLarge = await fetch(base + '/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'tester', password: 'x'.repeat(11 * 1024) }),
  });
  assert.equal(tooLarge.status, 413);

  const badCookie = await fetch(base + '/api/auth/me', { headers: { cookie: 'sid=%ZZ' } });
  assert.equal(badCookie.status, 200);
  assert.deepEqual(await badCookie.json(), { user: null });
});
