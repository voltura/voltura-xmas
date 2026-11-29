import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sharePostcard } from '../public/samples/postcard-share.js';

const file = new File(['postcard image'], 'julkort.png', { type: 'image/png' });

test('passes the prepared image to the share sheet during the original tap', async t => {
  const canShare = t.mock.fn(() => true);
  const share = t.mock.fn(async () => {});
  t.mock.getter(globalThis, 'navigator', () => ({ canShare, share }));

  const sharing = sharePostcard(file);
  // An await before navigator.share can lose the tap's transient activation.
  assert.equal(share.mock.callCount(), 1);
  assert.deepEqual(canShare.mock.calls[0].arguments[0].files, [file]);
  assert.deepEqual(share.mock.calls[0].arguments[0].files, [file]);
  assert.equal(await sharing, 'shared');
});

test('offers the save path when native file sharing is unavailable', async t => {
  const share = t.mock.fn();
  let api = {};
  t.mock.getter(globalThis, 'navigator', () => api);
  assert.equal(await sharePostcard(file), 'save');
  api = { canShare: () => false, share };
  assert.equal(await sharePostcard(file), 'save');
  api = { canShare() { throw new TypeError('Unsupported file data'); }, share };
  assert.equal(await sharePostcard(file), 'save');
  assert.equal(share.mock.callCount(), 0);
});

test('dismissing the share sheet cancels without starting a download', async t => {
  t.mock.getter(globalThis, 'navigator', () => ({
    canShare: () => true,
    share: async () => { throw new DOMException('Dismissed', 'AbortError'); },
  }));
  assert.equal(await sharePostcard(file), 'cancelled');
});

test('a rejected native handoff offers the save path', async t => {
  t.mock.getter(globalThis, 'navigator', () => ({
    canShare: () => true,
    share: async () => { throw new DOMException('Unavailable', 'NotAllowedError'); },
  }));
  assert.equal(await sharePostcard(file), 'save');
});
