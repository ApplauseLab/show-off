import type { ShowOffStorage } from '@applauselab/show-off';

export const storage: ShowOffStorage = {
  get: (key) => localStorage.getItem(key),
  set: (key, value) => localStorage.setItem(key, value),
};
