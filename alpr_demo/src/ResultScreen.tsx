import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, Image, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import type { AlprResult } from 'react-native-qsvalpr';
import { getEngine } from './engine';
import { loadSettings, toAlprSettings } from './settings';
import { BoxOverlay } from './BoxOverlay';
import { summary } from './details';
import { Brand } from './theme';

/** Shows the photo chosen in the gallery, with its vehicles and plates recognized. */
export function ResultScreen({
  path,
  revision,
  onBack,
  onSettings,
}: {
  path: string;
  revision: number;
  onBack: () => void;
  onSettings: () => void;
}) {
  const [result, setResult] = useState<AlprResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setResult(null);
    setFailure(null);
    (async () => {
      try {
        const alpr = await getEngine();
        const settings = toAlprSettings(await loadSettings());
        const out = await alpr.recognizePhoto(path, settings);
        if (!cancelled) setResult(out);
      } catch (e) {
        if (!cancelled) setFailure(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [path, revision]);

  const uri = path.startsWith('file://') ? path : `file://${path}`;
  return (
    <View style={{ flex: 1, backgroundColor: Brand.background }}>
      <TitleBar title="Gallery" onBack={onBack} onSettings={onSettings} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {result ? (
          <View style={[styles.photo, { aspectRatio: result.width / result.height }]}>
            <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="stretch" />
            <BoxOverlay result={result} fill={false} />
          </View>
        ) : (
          <Image source={{ uri }} style={styles.preview} resizeMode="contain" />
        )}
        {failure ? (
          <Text style={{ color: '#C62828' }}>{failure}</Text>
        ) : result ? (
          <Text selectable style={styles.summary}>{summary(result)}</Text>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <ActivityIndicator />
            <Text style={{ color: Brand.muted }}>Recognizing…</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/** A title bar with a back button and an optional settings button. */
export function TitleBar({ title, onBack, onSettings }: { title: string; onBack: () => void; onSettings?: () => void }) {
  return (
    <View style={styles.bar}>
      <Pressable onPress={onBack} accessibilityLabel="Back" hitSlop={12} style={styles.barButton}>
        <Text style={styles.barIcon}>‹</Text>
      </Pressable>
      <Text style={styles.barTitle}>{title}</Text>
      <View style={{ flex: 1 }} />
      {onSettings ? (
        <Pressable onPress={onSettings} accessibilityLabel="Settings" hitSlop={12} style={styles.barButton}>
          <Text style={styles.barIcon}>⚙</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 44,
    paddingBottom: 12,
    paddingHorizontal: 8,
    backgroundColor: Brand.primary,
  },
  barButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  barIcon: { color: '#fff', fontSize: 26 },
  barTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  photo: { width: '100%', borderRadius: 12, overflow: 'hidden', backgroundColor: '#000' },
  preview: { width: '100%', height: 260, borderRadius: 12 },
  summary: { fontFamily: 'monospace', fontSize: 13, lineHeight: 19, color: '#161A24' },
});
