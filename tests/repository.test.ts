import assert from 'node:assert/strict';
import test from 'node:test';
import { localCommunity } from '../src/repositories/localCommunity';
import { seed } from '../src/data/seed';

test('first launch returns seed data, and subsequent loads return the last saved snapshot', async () => {
  const store = new Map<string, string>();
  const repo = localCommunity({
    async getItem(key) {
      return store.get(key) ?? null;
    },
    async setItem(key, value) {
      store.set(key, value);
    },
  });
  const first = await repo.read();
  assert.equal(first.members.length, 14);
  const edited = { ...first, viewerId: 'mia', language: 'es' as const };
  await repo.write(edited);
  assert.deepEqual(await repo.read(), JSON.parse(JSON.stringify(edited)));
});

test('a slow save is ordered before the next save and a failed write can be retried', async () => {
  let unblock = () => {};
  const blocked = new Promise<void>(resolve => {
    unblock = resolve;
  });
  const calls: string[] = [];
  let stored: string | null = null;
  const repo = localCommunity({
    async getItem() {
      return stored;
    },
    async setItem(_key, value) {
      const id = JSON.parse(value).viewerId;
      calls.push(id);
      if (id === 'min') await blocked;
      if (id === 'ben') throw new Error('Storage unavailable');
      stored = value;
    },
  });
  const data = seed();
  const first = repo.write(data);
  const second = repo.write({ ...data, viewerId: 'mia' });
  await Promise.resolve();
  assert.deepEqual(calls, ['min']);
  unblock();
  await Promise.all([first, second]);
  assert.deepEqual(calls, ['min', 'mia']);
  assert.equal((await repo.read()).viewerId, 'mia');
  await assert.rejects(repo.write({ ...data, viewerId: 'ben' }));
  assert.equal((await repo.read()).viewerId, 'mia');
  await repo.write({ ...data, viewerId: 'dev' });
  assert.equal((await repo.read()).viewerId, 'dev');
});

test('a damaged or unsupported backup is never silently replaced on read', async () => {
  for (const raw of [
    '{',
    '{}',
    JSON.stringify({ ...seed(), version: 2 }),
    JSON.stringify({ ...seed(), viewerId: 'missing' }),
  ]) {
    let writes = 0;
    const repo = localCommunity({
      async getItem() {
        return raw;
      },
      async setItem() {
        writes++;
      },
    });
    await assert.rejects(repo.read());
    assert.equal(writes, 0);
  }
});
