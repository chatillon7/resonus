/** Search YouTube Music and add songs to the server's playlist (ytm-api). */
import { useQuery } from '@tanstack/react-query';
import { useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, TextInput, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { Message } from '@/components/Message';
import { SearchBox } from '@/components/SearchBox';
import { WebResultRow } from '@/components/WebResultRow';
import { useDebounce } from '@/hooks/useDebounce';
import { useScreenBottomPadding } from '@/hooks/useScreenBottomPadding';
import { centredPadding, useScreenSize } from '@/hooks/useScreenSize';
import { useT } from '@/i18n';
import { onTabReselect } from '@/lib/tabOrigin';
import { searchYtm, watchUrl, YtmError } from '@/lib/ytm';
import { useSettings } from '@/store/settings';
import { usePreview } from '@/store/preview';
import { useToast } from '@/store/toast';
import { useYtm } from '@/store/ytm';
import { colors, spacing, themed, useTheme } from '@/theme';

export default function WebScreen() {
  useTheme();
  useSettings((s) => s.appFont); // re-render when font changes
  const t = useT();
  const router = useRouter();
  const toast = useToast((s) => s.show);
  const insets = useSafeAreaInsets();
  const bottomPad = useScreenBottomPadding();
  const { width } = useScreenSize();
  const pagePad = centredPadding(width, spacing.lg);

  const { url, token, hydrated, added, hydrate, add } = useYtm();
  const ready = !!url && !!token;
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const [query, setQuery] = useState('');
  const debounced = useDebounce(query.trim(), 500);
  const searching = ready && debounced.length > 1;
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: ['ytmSearch', url, token, debounced],
    queryFn: () => searchYtm({ url, token }, debounced),
    enabled: searching,
    retry: false,
  });

  const preview = usePreview();
  const stopPreview = preview.stop;
  // A new search takes the playing row off the screen.
  useEffect(() => stopPreview(), [debounced, stopPreview]);

  // Pressing the tab you are on raises the keyboard, like Search.
  const navigation = useNavigation<{
    addListener: (event: 'tabPress' | 'blur', callback: () => void) => () => void;
    isFocused: () => boolean;
  }>();
  const inputRef = useRef<TextInput>(null);
  useEffect(() => {
    const focusBox = () => {
      if (navigation.isFocused()) inputRef.current?.focus();
    };
    const stopTabPress = navigation.addListener('tabPress', focusBox);
    const stopReselect = onTabReselect('web', focusBox);
    const stopBlur = navigation.addListener('blur', () => {
      inputRef.current?.blur();
      usePreview.getState().stop();
    });
    return () => {
      stopTabPress();
      stopReselect();
      stopBlur();
    };
  }, [navigation]);

  const errorText = (e: unknown): string => {
    if (e instanceof YtmError && e.kind === 'auth') return t('The token was rejected.');
    if (e instanceof YtmError && e.kind === 'server') return e.message;
    return t("Couldn't reach the server. Check your connection.");
  };

  const settingsAction = { label: t('Web search'), onPress: () => router.push('/settings/web') };

  return (
    <View style={[styles.safe, { paddingTop: insets.top }]}>
      <SearchBox
        style={{ margin: spacing.lg }}
        ref={inputRef}
        placeholder={t('Search YouTube Music')}
        value={query}
        onChangeText={setQuery}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomPad, paddingHorizontal: pagePad }}
        keyboardShouldPersistTaps="handled"
      >
        {!hydrated ? null : !ready ? (
          <EmptyState
            icon="sparkles-outline"
            title={t('Web search is not set up')}
            subtitle={t('Enter the address and token of your ytm-api server.')}
            action={settingsAction}
          />
        ) : !searching ? (
          <EmptyState
            icon="search-outline"
            title={t('Search YouTube Music')}
            subtitle={t('What you add is downloaded to your server.')}
          />
        ) : isFetching ? (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.accent} />
        ) : error instanceof YtmError && error.kind === 'auth' ? (
          <EmptyState
            icon="sparkles-outline"
            title={t('The token was rejected.')}
            action={settingsAction}
          />
        ) : error ? (
          <Message text={errorText(error)} onRetry={() => void refetch()} />
        ) : data && data.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title={t('No results')}
            subtitle={t('No results for “{q}”', { q: debounced })}
          />
        ) : (
          data?.map((song) => (
            <WebResultRow
              key={song.videoId}
              song={song}
              state={added[song.videoId]}
              preview={preview.videoId === song.videoId ? preview.status : undefined}
              progress={preview.videoId === song.videoId ? preview.progress : 0}
              onPreview={() =>
                void preview.toggle({ url, token }, song.videoId).catch((e) => {
                  toast(errorText(e));
                  // The server answered but could not cut a clip, which is what
                  // a change on YouTube's side looks like.
                  if (e instanceof YtmError && e.kind === 'server') {
                    void Linking.openURL(watchUrl(song.videoId)).catch(() => {});
                  }
                })
              }
              onAdd={() => void add(song.videoId).catch((e) => toast(errorText(e)))}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = themed((colors) => ({
  safe: { flex: 1, backgroundColor: colors.page },
}));
