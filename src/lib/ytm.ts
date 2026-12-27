/**
 * Client for ytm-api: searches YouTube Music and adds a song to the playlist the
 * server's downloader watches. The address and token come from Settings ›
 * Connected services › Web search; nothing is built into the app.
 */

export interface YtmConfig {
  url: string;
  token: string;
}

export interface YtmSong {
  videoId: string;
  title: string;
  artist: string;
  album: string | null;
  duration: string | null;
  durationSeconds: number | null;
  thumbnail: string | null;
}

export class YtmError extends Error {
  readonly kind: 'auth' | 'network' | 'server';

  constructor(kind: 'auth' | 'network' | 'server', message = '') {
    super(message);
    this.kind = kind;
  }
}

const TIMEOUT_MS = 20_000;

/**
 * The address as typed, made usable; `null` when it cannot be. Only https: the
 * token travels with every request.
 */
export function normalizeYtmUrl(input: string): string | null {
  let url = input.trim();
  if (!url) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = `https://${url}`;
  url = url.replace(/\/+$/, '');
  return /^https:\/\/[^/\s?#@]+(\/[^\s?#]*)?$/i.test(url) ? url : null;
}

async function request<T>(config: YtmConfig, path: string, init?: RequestInit): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    let res: Response;
    try {
      res = await fetch(`${config.url}${path}`, {
        ...init,
        signal: abort.signal,
        headers: { ...(init?.headers as Record<string, string>), Authorization: `Bearer ${config.token}` },
      });
    } catch {
      throw new YtmError('network');
    }
    const body = (await res.json().catch(() => null)) as (T & { detail?: unknown }) | null;
    if (res.status === 401) throw new YtmError('auth');
    if (!res.ok || !body) {
      throw new YtmError('server', typeof body?.detail === 'string' ? body.detail : `HTTP ${res.status}`);
    }
    return body;
  } finally {
    clearTimeout(timer);
  }
}

export async function searchYtm(config: YtmConfig, query: string): Promise<YtmSong[]> {
  const body = await request<{ results?: YtmSong[] }>(config, `/search?q=${encodeURIComponent(query)}`);
  return body.results ?? [];
}

/** A short clip of the song, as audio; asked for with the same token. */
export function previewUrl(config: YtmConfig, videoId: string): string {
  return `${config.url}/preview?videoId=${encodeURIComponent(videoId)}`;
}

/**
 * The song on YouTube Music itself: where a preview that the server cannot make
 * is heard instead. The official APIs hand out no audio to clip.
 */
export function watchUrl(videoId: string): string {
  return `https://music.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export async function addYtm(config: YtmConfig, videoId: string): Promise<'added' | 'exists'> {
  const body = await request<{ status?: string }>(config, '/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ videoId }),
  });
  if (body.status !== 'added' && body.status !== 'exists') throw new YtmError('server', 'Invalid response');
  return body.status;
}
