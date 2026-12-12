import Storage from 'expo-sqlite/kv-store';
import type { ShowOffStorage } from '@applauselab/show-off';

export const storage: ShowOffStorage = {
  get: (key) => Storage.getItem(key),
  set: (key, value) => Storage.setItem(key, value),
};
