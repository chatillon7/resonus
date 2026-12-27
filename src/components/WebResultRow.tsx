/**
 * A YouTube Music result: drawn like `TrackRow`, which cannot be used here
 * because it expects a song of the server's (menu, queue, favorites, downloads).
 */
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Cover } from '@/components/Cover';
import { PreviewButton } from '@/components/PreviewButton';
import { useT } from '@/i18n';
import type { YtmSong } from '@/lib/ytm';
import type { AddState } from '@/store/ytm';
import { useAccent } from '@/hooks/useAccent';
import { useSettings } from '@/store/settings';
import { CHIP_PAD_H, CHIP_PAD_V, colors, fontSize, radius, spacing, themed, useTheme } from '@/theme';

export function WebResultRow({
  song,
  state,
  onAdd,
  preview,
  progress,
  onPreview,
}: {
  song: YtmSong;
  state: AddState | undefined;
  onAdd: () => void;
  preview: 'loading' | 'playing' | 'paused' | undefined;
  progress: number;
  onPreview: () => void;
}) {
  useTheme();
  const t = useT();
  const accent = useAccent();
  const showArtwork = useSettings((s) => s.showListArtwork);
  const showDuration = useSettings((s) => s.showSongDuration);
  const density = useSettings((s) => s.listDensity);
  const art = density === 'compact' ? 40 : density === 'spacious' ? 56 : 48;
  // A failed row can be pressed again.
  const open = !state || state === 'error';
  const label =
    state === 'added'
      ? t('Added')
      : state === 'exists'
        ? t('Already in list')
        : state === 'error'
          ? t('Error')
          : t('Add');

  return (
    <Pressable
      accessible={false}
      onPress={onPreview}
      style={[
        styles.row,
        density === 'compact' && styles.rowCompact,
        density === 'spacious' && styles.rowSpacious,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${preview === 'playing' ? t('Pause') : t('Play')}: ${song.title}`}
        onPress={onPreview}
        style={[styles.art, { width: art, height: art }]}
      >
        {showArtwork ? (
          <View style={StyleSheet.absoluteFill}>
            <Cover uri={song.thumbnail ?? undefined} size={art} />
          </View>
        ) : null}
        <PreviewButton status={preview} progress={progress} />
      </Pressable>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {song.title}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {[song.artist, song.album].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {showDuration && song.duration ? <Text style={styles.duration}>{song.duration}</Text> : null}
      <Pressable
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ disabled: !open, busy: state === 'adding' }}
        accessibilityLabel={`${state === 'adding' ? t('Adding…') : label}: ${song.title}`}
        disabled={!open}
        onPress={onAdd}
        style={[styles.button, open && { backgroundColor: accent }]}
      >
        {state === 'adding' ? (
          <ActivityIndicator size="small" color={colors.textSecondary} />
        ) : (
          <Text style={[styles.buttonText, open && styles.buttonTextOpen]}>{label}</Text>
        )}
      </Pressable>
    </Pressable>
  );
}

const styles = themed((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  rowCompact: { paddingVertical: spacing.xs },
  rowSpacious: { paddingVertical: spacing.md },
  art: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  title: { color: colors.text, fontSize: fontSize.md },
  artist: { color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 },
  duration: { color: colors.textMuted, fontSize: fontSize.xs },
  button: {
    minWidth: 64,
    alignItems: 'center',
    paddingVertical: CHIP_PAD_V,
    paddingHorizontal: CHIP_PAD_H,
    borderRadius: radius.pill,
    backgroundColor: colors.cardHighlight,
  },
  buttonText: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: '500' },
  buttonTextOpen: { color: colors.onAccent },
}));
