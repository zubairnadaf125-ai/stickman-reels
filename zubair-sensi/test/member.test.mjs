import test from 'node:test';
import assert from 'node:assert/strict';
const { subtle } = globalThis.crypto, pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), k = await subtle.exportKey('jwk', pair.privateKey);
globalThis.window ??= globalThis;
globalThis.zsPlan = { price: 29, days: 30, qr: 'x', contact: 'https://example.com', key: { x: k.x, y: k.y } };
const m = await import('../web/js/member.js'), { store } = await import('../web/js/store.js');

test('membership is locked until a right code comes', async () => {
  await m.start(); const me = await m.phoneCode(); assert.match(me, /^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/); assert.equal(m.member(), false);
  for (const x of ['', 'hello', 'SX1.20991231.' + 'A'.repeat(86), 'OWNER.' + 'A'.repeat(43)]) assert.equal(await m.enter(x), 'bad', x); assert.equal(m.member(), false);
  assert.equal(await m.enter('OWNER.' + k.d), 'owner'); assert.equal(m.owner(), true);
  const mine = await m.issue(me, 1), other = await m.issue('ABCD-2345', 1), old = await m.issue(me, -2);
  assert.equal(await m.enter(other.code), 'bad'); assert.equal(await m.enter(old.code), 'old');
  assert.equal(await m.enter(mine.code.replace(/^SX1\.\d{8}/, 'SX1.20991231')), 'bad');       // a later date breaks the signature
  assert.equal(await m.enter('Unlock code:\n' + mine.code + '\n'), 'ok'); assert.equal(m.till(), mine.day);
  store.set('seen', 20991231); assert.equal(await m.enter(mine.code), 'old');
});
test('phone codes are read from a whole message', () => { assert.equal(m.cleanPhone(' abcd 2345 '), 'ABCD-2345'); assert.equal(m.cleanPhone('hello'), ''); });
