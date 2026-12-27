/**
 * Plays a short preview of a web search result (ytm-api `/preview`), apart from
 * the app's player: nothing here touches the queue, history or lock screen.
 */
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import { create } from 'zustand';

import { previewUrl, YtmError, type YtmConfig } from '@/lib/ytm';
import { ensureAudioMode, usePlayerStore } from '@/store/player';

interface PreviewState {
  videoId: string | null;
  status: 'loading' | 'playing' | 'paused';
  /** 0 to 1. */
  progress: number;
  /** Starts this song's preview, or pauses and resumes it. */
  toggle: (config: YtmConfig, videoId: string) => Promise<void>;
  stop: () => void;
}

let player: AudioPlayer | null = null;
/** Bumped on every start and stop, so a late download is dropped. */
let generation = 0;

function release() {
  generation++;
  if (!player) return;
  try {
    player.pause();
    player.remove();
  } catch {
    // already gone
  }
  player = null;
}

async function fetchClip(config: YtmConfig, videoId: string): Promise<string> {
  const target = `${FileSystem.cacheDirectory}ytm-preview-${videoId}.m4a`;
  if ((await FileSystem.getInfoAsync(target)).exists) return target;
  // Under another name until whole, so a cut-off download is never played.
  const partial = `${target}.part`;
  let status: number;
  try {
    ({ status } = await FileSystem.downloadAsync(previewUrl(config, videoId), partial, {
      headers: { Authorization: `Bearer ${config.token}` },
    }));
  } catch {
    throw new YtmError('network');
  }
  if (status !== 200) {
    await FileSystem.deleteAsync(partial, { idempotent: true });
    throw new YtmError(status === 401 ? 'auth' : 'server', `HTTP ${status}`);
  }
  await FileSystem.moveAsync({ from: partial, to: target });
  return target;
}

export const usePreview = create<PreviewState>((set, get) => ({
  videoId: null,
  status: 'loading',
  progress: 0,

  toggle: async (config, videoId) => {
    const current = get();
    if (current.videoId === videoId) {
      // A second press while it loads calls it off.
      if (!player) return get().stop();
      if (current.status === 'playing') {
        player.pause();
        set({ status: 'paused' });
      } else {
        pauseMainPlayer();
        player.play();
        set({ status: 'playing' });
      }
      return;
    }
    release();
    const mine = generation;
    set({ videoId, status: 'loading', progress: 0 });
    pauseMainPlayer();
    try {
      const uri = await fetchClip(config, videoId);
      await ensureAudioMode();
      if (mine !== generation) return;
      const next = createAudioPlayer({ uri }, { updateInterval: 100 });
      next.addListener('playbackStatusUpdate', (s) => {
        if (mine !== generation) return;
        if (s.didJustFinish) get().stop();
        else if (s.duration > 0) set({ progress: Math.min(1, s.currentTime / s.duration) });
      });
      player = next;
      next.play();
      set({ status: 'playing' });
    } catch (e) {
      if (mine !== generation) return;
      get().stop();
      throw e;
    }
  },

  stop: () => {
    release();
    set({ videoId: null, status: 'loading', progress: 0 });
  },
}));

function pauseMainPlayer() {
  const main = usePlayerStore.getState();
  if (main.isPlaying) main.toggle();
}

// Music started from the mini player or the lock screen ends the preview.
usePlayerStore.subscribe((state, previous) => {
  if (state.isPlaying && !previous.isPlaying && usePreview.getState().videoId) {
    usePreview.getState().stop();
  }
});
