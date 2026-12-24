import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { addYtm, normalizeYtmUrl, searchYtm, YtmError } from '@/lib/ytm';

const config = { url: 'https://ytm.example', token: 't' };
const realFetch = globalThis.fetch;
const answer = (status: number, body: unknown) => {
  globalThis.fetch = (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
};

describe('web search client', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('takes an address as typed and refuses anything but https', () => {
    assert.equal(normalizeYtmUrl(' ytm.example/ '), 'https://ytm.example');
    assert.equal(normalizeYtmUrl('https://ytm.example/api/'), 'https://ytm.example/api');
    assert.equal(normalizeYtmUrl('http://ytm.example'), null);
    assert.equal(normalizeYtmUrl('https://user@ytm.example'), null);
    assert.equal(normalizeYtmUrl(''), null);
  });

  it('reads results and both answers to an add', async () => {
    answer(200, { results: [{ videoId: 'a' }] });
    assert.equal((await searchYtm(config, 'x'))[0].videoId, 'a');
    answer(200, { status: 'exists' });
    assert.equal(await addYtm(config, 'a'), 'exists');
  });

  it('says why it failed', async () => {
    answer(401, { detail: 'no' });
    await assert.rejects(addYtm(config, 'a'), (e: YtmError) => e.kind === 'auth');
    answer(429, { detail: 'quota' });
    await assert.rejects(addYtm(config, 'a'), (e: YtmError) => e.kind === 'server' && e.message === 'quota');
    globalThis.fetch = (async () => {
      throw new TypeError('offline');
    }) as typeof fetch;
    await assert.rejects(searchYtm(config, 'x'), (e: YtmError) => e.kind === 'network');
  });
});
