import type { Community } from '../domain/models';
import { seed } from '../data/seed';

export interface CommunityRepository {
  read(): Promise<Community>;
  write(snapshot: Community): Promise<void>;
  demo(): Community;
}

interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
const key = '@music-angels/community/v1';

export function localCommunity(storage: KeyValueStore): CommunityRepository {
  let pending = Promise.resolve();
  return {
    async read() {
      await pending;
      const stored = await storage.getItem(key);
      if (stored === null) return seed();
      const snapshot: Community = JSON.parse(stored);
      if (
        snapshot.version !== 1 ||
        !Array.isArray(snapshot.members) ||
        !snapshot.members.some(m => m.id === snapshot.viewerId) ||
        !snapshot.members.some(m => m.role === 'Admin') ||
        ![snapshot.groups, snapshot.events, snapshot.posts, snapshot.pairs].every(Array.isArray)
      ) {
        throw new Error('Unknown Music Angels data format');
      }
      return snapshot;
    },
    write(snapshot) {
      // Serialize writes. A slow previous save must never replace a newer snapshot.
      const write = pending.then(() => storage.setItem(key, JSON.stringify(snapshot)));
      pending = write.catch(() => undefined);
      return write;
    },
    demo: seed,
  };
}
