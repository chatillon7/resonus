/** Settings › Connected services › Web search: where ytm-api is, and its token. */
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';

import { SettingsGroup, SettingsPage, SettingsScroll, TextRow } from '@/components/SettingsUI';
import { useAccent } from '@/hooks/useAccent';
import { useT } from '@/i18n';
import { normalizeYtmUrl } from '@/lib/ytm';
import { useToast } from '@/store/toast';
import { useYtm } from '@/store/ytm';
import { colors, fontSize, spacing, themed, useTheme } from '@/theme';

export default function WebSettings() {
  useTheme();
  const t = useT();
  const router = useRouter();
  const accent = useAccent();
  const toast = useToast((s) => s.show);
  const { url, token, hydrated, hydrate, save } = useYtm();
  const [draftUrl, setDraftUrl] = useState(url);
  const [draftToken, setDraftToken] = useState(token);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  // The saved values arrive after the first render on a cold start.
  useEffect(() => {
    setDraftUrl(url);
    setDraftToken(token);
  }, [url, token]);

  const submit = async () => {
    // Both empty is how it is switched off.
    const next = draftUrl.trim() ? normalizeYtmUrl(draftUrl) : '';
    if (next === null) {
      setError(t('Enter an https address.'));
      return;
    }
    await save({ url: next, token: draftToken.trim() });
    toast(t('Saved'));
    router.back();
  };

  return (
    <SettingsPage title={t('Web search')}>
      <SettingsScroll>
        <SettingsGroup>
          <TextRow
            label={t('Server address')}
            value={draftUrl}
            onChange={(v) => {
              setDraftUrl(v);
              setError(null);
            }}
            placeholder="https://"
            maxLength={256}
            keyboardType="url"
            autoCapitalize="none"
          />
          <TextRow label={t('Token')} value={draftToken} onChange={setDraftToken} maxLength={256} secure />
        </SettingsGroup>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={!hydrated}
          onPress={() => void submit()}
          style={({ pressed }) => [styles.button, { backgroundColor: accent }, pressed && { opacity: 0.5 }]}
        >
          <Text style={[styles.buttonText, { color: colors.onAccent }]}>{t('Save')}</Text>
        </Pressable>
      </SettingsScroll>
    </SettingsPage>
  );
}

const styles = themed((colors) => ({
  error: {
    color: colors.danger,
    fontSize: fontSize.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  button: {
    height: 52,
    borderRadius: 26,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: fontSize.md, fontWeight: '700' },
}));
