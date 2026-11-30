const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../account.js'), 'utf8');
const site = 'https://mikevotterlo.github.io/Stride/';
const callback = site + '?auth=stride-oauth';
const backend = 'https://troeznmuccuxvvnnhhtw.supabase.co';
const storageKey = 'stride-social-oauth';
const session = { user: { id: 'existing-account' }, access_token: 'access', refresh_token: 'refresh' };
const snapshot = { paces: { cols: [], rows: [] }, trainings: [{ id: 'saved' }], weights: [], importGroup: 'general' };

function storage(entries = []) {
  const values = new Map(entries);
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
}

function fixture({ href = site, enabled = true, pending = false, previous = null } = {}) {
  const calls = [];
  const nodes = new Map();
  function node(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {
      handlers: {}, open: false, value: '', querySelector: node,
      querySelectorAll: () => [], addEventListener(type, handler) { this.handlers[type] = handler; },
      showModal() { this.open = true; }, close() { this.open = false; }
    });
    return nodes.get(selector);
  }
  const main = {
    auth: {
      onAuthStateChange(fn) { main.notify = fn; },
      async getSession() { return { data: { session: previous } }; },
      async setSession(tokens) { calls.push(['setSession', tokens]); return { data: { session } }; },
      async signInWithPassword(details) { calls.push(['password', details.email]); return { data: { session } }; },
      async signUp(details) { calls.push(['register', details.options.emailRedirectTo]); return { data: { session: null } }; },
      async resetPasswordForEmail(email, options) { calls.push(['reset', options.redirectTo]); return {}; }
    },
    from() {
      return { select: () => ({ eq: (field, id) => ({ async maybeSingle() {
        calls.push(['read', id]); return { data: { snapshot, revision: 3 } };
      } }) }) };
    }
  };
  const social = { auth: {
    async signInWithOAuth({ provider, options }) {
      calls.push(['provider', provider, options.redirectTo, options.skipBrowserRedirect]);
      return { data: { url: backend + '/auth/v1/authorize' } };
    },
    async exchangeCodeForSession(code) {
      calls.push(['exchange', code]);
      return { data: { session } };
    }
  } };
  const sessionStorage = storage(pending ? [[storageKey + '-pending', 'google']] : []);
  const window = { addEventListener() {} };
  const context = {
    window, URL, URLSearchParams, AbortController, setTimeout, clearTimeout, setInterval() {},
    document: { querySelector: node, getElementById: node, addEventListener() {} },
    navigator: { onLine: true }, localStorage: storage(), sessionStorage,
    location: { href, assign: url => calls.push(['navigate', url]) },
    history: { replaceState: (state, title, url) => calls.push(['clean', url]) },
    fetch: async () => ({ ok: true, json: async () => ({ external: { google: enabled, apple: enabled } }) }),
    sdk: { createClient(url, key, { auth }) {
      calls.push(['client', auth.flowType, auth.detectSessionInUrl]);
      if (auth.flowType === 'pkce') assert.equal(auth.storage, sessionStorage);
      return auth.flowType === 'pkce' ? social : main;
    } }
  };
  vm.runInNewContext(source.replace(/await import\('https:[^']+'\)/, 'sdk'), context);
  let current = snapshot;
  const account = window.createStrideAccount({
    uid: () => 'device', get: () => current, valid: value => !!value?.paces,
    safeRefresh: () => false, switch(value, key) { current = value; calls.push(['switch', key, value.trainings[0]?.id]); }
  });
  const click = dataset => node('accountDialog').handlers.click({ target: { closest: () => ({ dataset, hasAttribute: () => false }) } });
  const open = () => node('accountBar').handlers.click({ target: { closest: selector => selector === '[data-account-open]' } });
  const submit = () => node('[data-auth-form]').handlers.submit({
    preventDefault() {}, stopPropagation() {},
    currentTarget: { querySelector: node, elements: { email: { value: 'runner@example.test' }, password: { value: 'password' } } }
  });
  return { account, calls, click, open, submit, node, sessionStorage };
}

for (const provider of ['google', 'apple']) {
  test(provider + ' uses tab-scoped PKCE and a fixed callback', async () => {
    const f = fixture();
    await f.account.start();
    f.open();
    await f.click({ authProvider: provider });
    assert.ok(f.calls.some(([event, flow, detect]) => event === 'client' && flow === 'pkce' && detect === false));
    assert.deepEqual(f.calls.find(([event]) => event === 'provider'), ['provider', provider, callback, true]);
    assert.deepEqual(f.calls.at(-1), ['navigate', backend + '/auth/v1/authorize']);
    assert.equal(f.sessionStorage.getItem(storageKey + '-pending'), provider);
  });
}

test('disabled provider leaves email sign-in available', async () => {
  const f = fixture({ enabled: false });
  await f.account.start();
  f.open();
  await f.click({ authProvider: 'google' });
  assert.match(f.node('[data-auth-message]').textContent, /nog niet geactiveerd/);
  assert.equal(f.calls.some(([event]) => event === 'navigate'), false);
  await f.submit();
  assert.ok(f.calls.some(([event]) => event === 'password'));
});

test('callback establishes the normal session and loads the existing account snapshot', async () => {
  const f = fixture({ href: callback + '&code=returned', pending: true });
  await f.account.start();
  assert.deepEqual(f.calls[0], ['client', undefined, false]);
  assert.deepEqual(f.calls.find(([event]) => event === 'clean'), ['clean', site]);
  assert.deepEqual(f.calls.find(([event]) => event === 'exchange'), ['exchange', 'returned']);
  assert.ok(f.calls.some(([event]) => event === 'setSession'));
  assert.ok(f.calls.some(([event, key, id]) => event === 'switch' && key.endsWith('-existing-account') && id === 'saved'));
  assert.equal(f.sessionStorage.getItem(storageKey + '-pending'), null);
});

for (const [label, suffix, pending, previous] of [
  ['cancelled', '&error=access_denied', true, null],
  ['unsolicited', '&code=returned', false, null],
  ['already signed in', '&code=returned', true, session]
]) {
  test(label + ' callback cannot replace the account session', async () => {
    const f = fixture({ href: callback + suffix, pending, previous });
    await f.account.start();
    assert.equal(f.calls.some(([event]) => event === 'exchange' || event === 'setSession'), false);
    assert.deepEqual(f.calls.find(([event]) => event === 'clean'), ['clean', site]);
    if (!previous) assert.match(f.node('[data-auth-message]').textContent, /afgebroken of verlopen/);
  });
}

test('email registration and reset preserve existing cross-device links', async () => {
  const f = fixture({ href: site + '#type=recovery' });
  await f.account.start();
  assert.deepEqual(f.calls[0], ['client', undefined, true]);
  f.open();
  await f.click({ authMode: 'register' });
  await f.submit();
  await f.click({ authMode: 'reset' });
  await f.submit();
  assert.deepEqual(f.calls.filter(([event]) => event === 'register' || event === 'reset'), [
    ['register', site], ['reset', site]
  ]);
});
