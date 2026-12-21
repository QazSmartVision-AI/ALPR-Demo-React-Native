import React from 'react';
import { ScrollView, View, Text, Pressable, Image, StyleSheet } from 'react-native';
import { Brand } from './theme';

export interface LicenseStatus {
  state: 'checking' | 'active' | 'failed';
  message: string;
}

/** Home: live camera, a photo from the gallery, the quickstart, the settings and the licence state. */
export function HomeScreen({
  license,
  onLive,
  onGallery,
  onQuickstart,
  onSettings,
}: {
  license: LicenseStatus;
  onLive: () => void;
  onGallery: () => void;
  onQuickstart: () => void;
  onSettings: () => void;
}) {
  return (
    <ScrollView style={{ backgroundColor: Brand.background }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={require('./logo.png')} style={styles.logo} />
          <Text style={styles.brand}>QazSmartVision.AI</Text>
          <View style={{ flex: 1 }} />
          <Pressable onPress={onSettings} accessibilityLabel="Settings" hitSlop={12}>
            <Text style={styles.gear}>⚙</Text>
          </Pressable>
        </View>
        <Text style={styles.title}>ALPR Demo</Text>
        <Text style={styles.subtitle}>On-device vehicle and license plate recognition</Text>
      </View>
      <View style={{ padding: 20, gap: 12 }}>
        <Card icon="📷" title="Live camera" subtitle="Read vehicles and plates from the camera" onPress={onLive} />
        <Card icon="🖼" title="Gallery" subtitle="Choose a photo with vehicles or plates" onPress={onGallery} />
        <Card icon="📖" title="Quickstart" subtitle="How to add the SDK and read a first result" onPress={onQuickstart} />
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Text style={styles.icon}>{license.state === 'active' ? '✔' : license.state === 'failed' ? '✖' : '…'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>License</Text>
            <Text
              style={[
                styles.cardSub,
                { color: license.state === 'active' ? '#2E7D32' : license.state === 'failed' ? '#C62828' : Brand.muted },
              ]}
            >
              {license.state === 'active'
                ? 'Activated'
                : license.state === 'failed'
                  ? `Not activated · ${license.message}`
                  : 'Checking…'}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function Card({ icon, title, subtitle, onPress }: { icon: string; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
      <View style={styles.iconCircle}>
        <Text style={styles.icon}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSub}>{subtitle}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Brand.primary,
    paddingTop: 48,
    paddingHorizontal: 24,
    paddingBottom: 32,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 40, height: 40, borderRadius: 10 },
  brand: { color: '#fff', fontWeight: '700', fontSize: 17 },
  gear: { color: '#fff', fontSize: 24 },
  title: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: 16 },
  subtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 16, marginTop: 6 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 20,
    borderRadius: 20,
    backgroundColor: Brand.surfaceVariant,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.primaryContainer,
  },
  icon: { fontSize: 22, color: Brand.primary },
  cardTitle: { fontSize: 17, fontWeight: '600', color: '#161A24' },
  cardSub: { fontSize: 14, color: Brand.muted, marginTop: 2 },
  chevron: { fontSize: 26, color: Brand.muted },
});
