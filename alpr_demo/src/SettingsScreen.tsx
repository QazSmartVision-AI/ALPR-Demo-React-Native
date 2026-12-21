import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, Switch, Pressable, StyleSheet } from 'react-native';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type AppSettings } from './settings';
import { TitleBar } from './ResultScreen';
import { Brand } from './theme';

/** Settings: which vehicle and plate details to read, and the recognition thresholds. Saved as they change. */
export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const [s, setS] = useState<AppSettings | null>(null);

  useEffect(() => {
    loadSettings().then(setS);
  }, []);

  const change = (patch: Partial<AppSettings>) => {
    if (!s) return;
    const next = { ...s, ...patch };
    setS(next);
    saveSettings(next);
  };

  if (!s) return null;
  return (
    <View style={{ flex: 1, backgroundColor: Brand.background }}>
      <TitleBar title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Header text="Vehicle" />
        <Toggle label="Colour" value={s.color} onChange={(v) => change({ color: v })} />
        <Toggle label="Make and model" value={s.makeModel} onChange={(v) => change({ makeModel: v })} />
        <Toggle label="Body style" value={s.bodyStyle} onChange={(v) => change({ bodyStyle: v })} />
        <Footer text="Details read for each vehicle. Detection of vehicles and plates always runs." />
        <Header text="Plate" />
        <Toggle label="Country" value={s.country} onChange={(v) => change({ country: v })} />
        <Toggle
          label="Only plates on a vehicle"
          value={s.inVehicleOnly}
          onChange={(v) => change({ inVehicleOnly: v })}
          note="Drops plates that are not inside a detected vehicle."
        />
        <Header text="Thresholds" />
        <Choice
          label="Vehicle and plate detection"
          value={s.score}
          options={[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]}
          onChange={(v) => change({ score: v })}
        />
        <Choice
          label="Minimum reading confidence"
          value={s.minRecognitionScore}
          options={[0, 0.1, 0.2, 0.3, 0.4, 0.5]}
          onChange={(v) => change({ minRecognitionScore: v })}
        />
        <Footer text="Higher detection values find fewer objects. Higher reading values hide uncertain plate text." />
        <Pressable onPress={() => { setS({ ...DEFAULT_SETTINGS }); saveSettings(DEFAULT_SETTINGS); }} style={styles.reset}>
          <Text style={{ color: '#C62828', fontWeight: '600' }}>Reset to defaults</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Header({ text }: { text: string }) {
  return <Text style={styles.header}>{text}</Text>;
}

function Footer({ text }: { text: string }) {
  return <Text style={styles.footer}>{text}</Text>;
}

function Toggle({ label, value, onChange, note }: { label: string; value: boolean; onChange: (v: boolean) => void; note?: string }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
}

function Choice({ label, value, options, onChange }: { label: string; value: number; options: number[]; onChange: (v: number) => void }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { flex: 1 }]}>{`${label}: ${value.toFixed(2)}`}</Text>
      <View style={styles.choices}>
        {options.map((o) => (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            style={[styles.choice, o === value && { backgroundColor: Brand.primary }]}
          >
            <Text style={[styles.choiceText, o === value && { color: '#fff' }]}>{o.toFixed(1)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: 20, marginBottom: 4, fontWeight: '700', color: Brand.primary },
  footer: { fontSize: 12, color: Brand.muted, marginTop: 4, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, backgroundColor: '#fff', paddingHorizontal: 14, borderRadius: 12, marginBottom: 8 },
  label: { fontSize: 15, color: '#161A24' },
  note: { fontSize: 12, color: Brand.muted, marginTop: 2 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end', maxWidth: 170 },
  choice: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: Brand.surfaceVariant },
  choiceText: { fontSize: 12, color: '#161A24' },
  reset: { alignItems: 'center', marginTop: 16, padding: 12 },
});
