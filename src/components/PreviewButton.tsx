/** Play/pause over a result's artwork, with the preview's progress around it. */
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import Icon from '@/components/Icon';

const SIZE = 30;
const RING = 2.5;
const WHITE = '#fff';

/**
 * One half of the ring: a full circle with two sides colored, turned inside a
 * box that only shows that half. Plain views, as the app has no SVG library.
 */
function Half({ side, turned }: { side: 'left' | 'right'; turned: number }) {
  return (
    <View style={[styles.half, side === 'left' ? styles.halfLeft : styles.halfRight]}>
      <View
        style={[
          styles.circle,
          side === 'left' ? styles.circleLeft : styles.circleRight,
          { transform: [{ rotate: `${turned - 135}deg` }] },
        ]}
      />
    </View>
  );
}

export function PreviewButton({
  status,
  progress,
}: {
  /** `undefined` when this row's preview is not the current one. */
  status: 'loading' | 'playing' | 'paused' | undefined;
  progress: number;
}) {
  const degrees = Math.max(0, Math.min(1, progress)) * 360;
  return (
    <View style={styles.button}>
      {status === 'loading' ? (
        <ActivityIndicator size="small" color={WHITE} />
      ) : (
        <Icon name={status === 'playing' ? 'pause' : 'play'} size={16} color={WHITE} />
      )}
      {status === 'playing' || status === 'paused' ? (
        <View style={StyleSheet.absoluteFill}>
          <Half side="right" turned={Math.min(degrees, 180)} />
          <Half side="left" turned={Math.max(degrees - 180, 0)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  half: { position: 'absolute', top: 0, width: SIZE / 2, height: SIZE, overflow: 'hidden' },
  halfLeft: { left: 0 },
  halfRight: { right: 0 },
  circle: {
    position: 'absolute',
    top: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: RING,
    borderColor: 'transparent',
  },
  circleLeft: { left: 0, borderBottomColor: WHITE, borderLeftColor: WHITE },
  circleRight: { right: 0, borderTopColor: WHITE, borderRightColor: WHITE },
});
