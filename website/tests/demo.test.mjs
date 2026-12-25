import assert from 'node:assert/strict';
import test from 'node:test';
import { CALL, emailFrom, LIMITS, phoneFrom, progress, request } from '../api/demo.mjs';

const ID = '3f0c7a4e-8d1b-4c55-9a55-2f1f0f6f0a11';
const env = { TELEBEE_API_KEY: 'test-telebee', RESEND_API_KEY: 'test-resend', SUPABASE_SECRET_KEY: 'test-store' };
const PHONE = '(415) 736-4821';
const quiet = console.error; const quietLog = console.log;
let logged = [];
test.beforeEach(() => { logged = []; console.error = console.log = (...a) => logged.push(a.join(' ')); });
test.afterEach(() => { console.error = quiet; console.log = quietLog; });

function world({ claim = { id: ID }, answers = [{ status: 201, body: { call_id: 'call_1' } }], row, leadFails } = {}) {
  const seen = { sent: [], released: [], placed: [], claims: [], leads: [] };
  return {
    seen,
    env,
    store: {
      claim: async a => { seen.claims.push(a); if (claim instanceof Error) throw claim; return claim; },
      lead: async (...a) => { if (leadFails) throw new Error('lead store down'); seen.leads.push(a); },
      release: async id => { seen.released.push(id); },
      placed: async (...a) => { seen.placed.push(a); },
      call: async () => row ?? null,
    },
    fetch: async (url, init) => {
      seen.sent.push({ url, init, body: init.body && JSON.parse(init.body) });
      const next = answers.shift();
      if (next instanceof Error) throw next;
      return Response.json(next.body ?? {}, { status: next.status });
    },
  };
}
const post = (body, headers = {}) => new Request('https://www.trymozart.ai/api/demo', { method: 'POST', headers: { origin: 'https://www.trymozart.ai', 'content-type': 'application/json', 'x-real-ip': '203.0.113.9', ...headers }, body: JSON.stringify(body) });

test('a phone number becomes one call with the fixed script', async () => {
  const w = world();
  const r = await request(post({ channel: 'phone', contact: PHONE }), w);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { id: ID });
  assert.equal(w.seen.sent.length, 1);
  const { url, body } = w.seen.sent[0];
  assert.equal(url, 'https://api.telebee.ai/call');
  assert.equal(body.to, '+14157364821');
  assert.equal(body.goal, CALL.goal);
  assert.equal(body.idempotency_key, `website-demo-${ID}`);
  assert.deepEqual(body.voicemail, { kind: 'end' });
  assert.deepEqual(w.seen.placed, [[ID, 'call_1']]);
  assert.match(CALL.goal, /AI assistant.*recorded and transcribed. Is it okay to continue/);
});

test('an email address becomes one email', async () => {
  const w = world({ answers: [{ status: 200, body: { id: 'em_1' } }] });
  const r = await request(post({ channel: 'email', contact: ' Dana@Example.com ' }), w);
  assert.equal(r.status, 200);
  const { url, body, init } = w.seen.sent[0];
  assert.equal(url, 'https://api.resend.com/emails');
  assert.deepEqual(body.to, ['dana@example.com']);
  assert.equal(init.headers['idempotency-key'], `website-demo-${ID}`);
  assert.match(body.text, /demo you asked for/);
});

test('nothing goes out past a limit, and the answer says which', async () => {
  for (const refused of ['contact', 'visitor', 'full']) {
    const w = world({ claim: { refused } });
    const r = await request(post({ channel: 'phone', contact: PHONE }), w);
    assert.equal(r.status, 429);
    assert.deepEqual(await r.json(), { error: refused });
    assert.equal(w.seen.sent.length, 0);
  }
});

test('nothing goes out when limits cannot be checked or a key is missing', async () => {
  for (const change of [w => { w.store = undefined; }, w => { w.env = { ...env, TELEBEE_API_KEY: ' ' }; }]) {
    const w = world(); change(w);
    assert.equal((await request(post({ channel: 'phone', contact: PHONE }), w)).status, 503);
    assert.equal(w.seen.sent.length, 0);
  }
  const w = world({ claim: new Error('store unreachable') });
  assert.equal((await request(post({ channel: 'phone', contact: PHONE }), w)).status, 503);
  assert.equal(w.seen.sent.length, 0);
});

test('other sites, bots and bad input are refused before a claim', async () => {
  const w = world();
  assert.equal((await request(post({ channel: 'phone', contact: PHONE }, { origin: 'https://evil.example' }), w)).status, 403);
  assert.equal((await request(post({ channel: 'phone', contact: PHONE, website: 'x' }), w)).status, 400);
  assert.equal((await request(post({ channel: 'fax', contact: PHONE }), w)).status, 400);
  assert.equal((await request(post({ channel: 'phone', contact: '911' }), w)).status, 400);
  assert.equal(w.seen.claims.length, 0);
});

test('a refused send gives the place back; an unanswered one keeps it', async () => {
  const no = world({ answers: [{ status: 402 }] });
  assert.equal((await request(post({ channel: 'phone', contact: PHONE }), no)).status, 503);
  assert.deepEqual(no.seen.released, [ID]);
  const lost = world({ answers: [new Error('timeout'), { status: 402 }] });
  assert.equal((await request(post({ channel: 'phone', contact: PHONE }), lost)).status, 502);
  assert.deepEqual(lost.seen.released, []);
  assert.equal(lost.seen.sent[0].body.idempotency_key, lost.seen.sent[1].body.idempotency_key);
});

test('who asked is kept for follow-up, except past the visitor limit, and never stops the demo', async () => {
  const w = world();
  await request(post({ channel: 'phone', contact: PHONE }), w);
  assert.deepEqual(w.seen.leads, [['phone', '+14157364821']]);
  for (const [refused, kept] of [['contact', 1], ['full', 1], ['visitor', 0]]) {
    const no = world({ claim: { refused } });
    await request(post({ channel: 'email', contact: 'dana@example.com' }), no);
    assert.equal(no.seen.leads.length, kept, refused);
  }
  assert.equal((await request(post({ channel: 'phone', contact: PHONE }), world({ leadFails: true }))).status, 200);
});

test('the limits and the logs never hold the number or address', async () => {
  const w = world();
  await request(post({ channel: 'phone', contact: PHONE }), w);
  await request(post({ channel: 'phone', contact: PHONE }), world({ answers: [{ status: 400 }] }));
  assert.doesNotMatch(JSON.stringify([w.seen.claims, logged]), /4157364821|736-4821|203\.0\.113/);
  assert.equal(w.seen.claims[0].p_channel_day, LIMITS.perDay.phone);
});

test('one inbox is one contact however it is spelled', async () => {
  const w = world({ answers: [{ status: 200, body: { id: 'a' } }, { status: 200, body: { id: 'b' } }] });
  await request(post({ channel: 'email', contact: 'd.ana+1@gmail.com' }), w);
  await request(post({ channel: 'email', contact: 'dana@gmail.com' }), w);
  assert.equal(w.seen.claims[0].p_contact, w.seen.claims[1].p_contact);
});

test('only US and Canadian numbers a person can answer', () => {
  assert.equal(phoneFrom('+1 415.736.4821'), '+14157364821');
  for (const bad of ['911', '900-555-1234', '415-976-1234', '411-555-1234', '876-555-1234', '415-555-0134', '+44 20 7946 0958', '4157364821 ext 5', null]) assert.equal(phoneFrom(bad), undefined, String(bad));
  for (const bad of ['a@b', 'a b@c.com', 'x@y.com, z@y.com', 'x@y.com\r\nbcc: q@y.com', '<x@y.com>', null]) assert.equal(emailFrom(bad), undefined, String(bad));
});

test('progress says the stage and nothing that was said', async () => {
  const get = id => new Request(`https://www.trymozart.ai/api/demo?id=${id}`);
  const row = { provider_id: 'call_1', created_at: new Date().toISOString() };
  for (const [wire, stage] of [[{ lifecycle: 'queued' }, 'ringing'], [{ lifecycle: 'answered' }, 'talking'], [{ lifecycle: 'finalized', outcome: 'answered', transcript: [{ text: 'secret' }] }, 'done'], [{ lifecycle: 'finalized', outcome: 'busy' }, 'missed']]) {
    const r = await progress(get(ID), world({ row, answers: [{ status: 200, body: wire }] }));
    assert.deepEqual(await r.json(), { stage });
  }
  assert.equal((await progress(get('nope'), world({ row }))).status, 400);
  assert.equal((await progress(get(ID), world())).status, 404);
  assert.equal((await progress(get(ID), world({ row: { ...row, created_at: '2026-01-01T00:00:00Z' } }))).status, 404);
});
