/**
 * Web search: where ytm-api is, and what has been added since the app opened.
 *
 * Kept apart from the settings store on purpose: the token is a secret, so it
 * stays in secure storage and never goes into an exported settings file, and it
 * is the same whichever profile is signed in.
 */
import { create } from 'zustand';

import { addYtm, type YtmConfig } from '@/lib/ytm';
import { getItem, setItem } from '@/lib/storage';

const KEY = 'resonus.ytm';

export type AddState = 'adding' | 'added' | 'exists' | 'error';

interface YtmState extends YtmConfig {
  hydrated: boolean;
  added: Record<string, AddState>;
  hydrate: () => Promise<void>;
  save: (config: YtmConfig) => Promise<void>;
  /** Rejects with what went wrong, after marking the row. */
  add: (videoId: string) => Promise<void>;
}

export const useYtm = create<YtmState>((set, get) => ({
  url: '',
  token: '',
  hydrated: false,
  added: {},

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const raw = await getItem(KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<YtmConfig>) : null;
      if (get().hydrated) return;
      set({ url: saved?.url ?? '', token: saved?.token ?? '', hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },

  save: async ({ url, token }) => {
    // Another server or token: the old marks say nothing about this one.
    set({ url, token, hydrated: true, added: {} });
    await setItem(KEY, JSON.stringify({ url, token }));
  },

  add: async (videoId) => {
    const current = get().added[videoId];
    if (current && current !== 'error') return;
    const mark = (state: AddState) => set((s) => ({ added: { ...s.added, [videoId]: state } }));
    mark('adding');
    try {
      mark(await addYtm(get(), videoId));
    } catch (e) {
      mark('error');
      throw e;
    }
  },
}));
