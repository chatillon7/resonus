/** Reactive i18n bindings for the current app language. */
import { useCallback } from 'react';

import { useSettings } from '@/store/settings';
import { countWord, translate, type CountKind, type Vars } from './messages';

export {
  albumsLabel,
  artistsLabel,
  countWord,
  downloadsLabel,
  episodesLabel,
  minutesLabel,
  playlistsLabel,
  secondsLabel,
  songsLabel,
} from './messages';
export type { CountKind } from './messages';

/**
 * The fork's name, put over upstream's in every translated string, so that no
 * locale file has to change. The donation lines still say Resonus: that money
 * goes to its author.
 */
function brand(source: string, text: string): string {
  if (source === 'Support Resonus' || source.includes('Ko-fi')) return text;
  // Turkish takes "da" after the new name where the old one took "ta".
  return text.replaceAll("Resonus'ta", "Escalator'da").replaceAll('Resonus', 'Escalator');
}

/** Translation outside components (e.g. in stores). Reads the current language. */
export function tg(text: string, vars?: Vars): string {
  return brand(text, translate(text, useSettings.getState().language, vars));
}

export type TFunction = (text: string, vars?: Vars) => string;

/** Reactive hook: returns `t` bound to the current language. */
export function useT(): TFunction {
  const lang = useSettings((s) => s.language);
  return useCallback((text: string, vars?: Vars) => brand(text, translate(text, lang, vars)), [lang]);
}

/** `countWord`, bound to the current language. */
export function useCountWord(): (kind: CountKind, n: number) => string {
  const lang = useSettings((s) => s.language);
  return useCallback((kind: CountKind, n: number) => countWord(kind, n, lang), [lang]);
}
