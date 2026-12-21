import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { TitleBar } from './ResultScreen';
import { Brand } from './theme';

// The Quickstart text, with the React Native calls. The same steps as the other demos.
const STEPS: { title: string; body: string[]; code?: string }[] = [
  {
    title: 'Add the package',
    body: [
      'Add react-native-qsvalpr to your app. It includes the Android library and the iOS framework.',
      'Put your license in the app. It is checked when the engine is created, for this app\'s application ID (Android) or bundle identifier (iOS).',
    ],
    code: 'npm install ./react-native-qsvalpr',
  },
  {
    title: 'Recognize a photo',
    body: ['Create one engine and reuse it. Recognition runs off the UI thread.'],
    code: `import { Alpr } from 'react-native-qsvalpr';

const alpr = await Alpr.create(licenseText);      // checks the license, loads the models
const result = await alpr.recognizePhoto(path);

for (const plate of result.plates) {
  console.log(plate.text, plate.country ?? '-');
}`,
  },
  {
    title: 'Choose what to read',
    body: ['Detection and plate reading always run. The vehicle and plate details are optional.'],
    code: `const result = await alpr.recognizePhoto(path, {
  color: true,
  makeModel: true,
  inVehicleOnly: true,
});`,
  },
  {
    title: 'Live camera',
    body: ['On Android, <AlprCamera> shows the back camera and reports each frame through onResult. The frames stay on the device.'],
    code: `<AlprCamera
  alpr={alpr}
  settings={{ color: true }}
  onResult={(result) => setBoxes(result)}
  style={{ flex: 1 }}
/>`,
  },
  {
    title: 'Thresholds and region',
    body: [
      'score (default 0.5): minimum detection score. Higher finds fewer objects.',
      'minRecognitionScore (0.1): plates with a lower reading score are dropped.',
      'region: recognize only part of the image. Its four values are fractions (0 to 1) of the width and height.',
    ],
    code: `const part = await alpr.recognizePhoto(path, {
  region: { left: 0.2, top: 0.4, right: 0.8, bottom: 1.0 },
});`,
  },
  {
    title: 'Troubleshooting',
    body: [
      'License error (AlprLicenseError): the licence is missing, is for another application ID or bundle identifier, or has expired.',
      'The live camera is blank: allow the camera for the app, and use a device. Emulator cameras show a test scene.',
      'No plates found: lower score, or use a photo where the plate is larger.',
    ],
  },
];

export function QuickstartScreen({ onBack }: { onBack: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: Brand.background }}>
      <TitleBar title="Quickstart" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <Text style={{ color: Brand.muted, fontSize: 15 }}>
          Read vehicles and license plates on the device, in a photo or a camera frame.
        </Text>
        {STEPS.map((step, i) => (
          <View key={step.title} style={styles.step}>
            <View style={styles.stepHeader}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{i + 1}</Text>
              </View>
              <Text style={styles.stepTitle}>{step.title}</Text>
            </View>
            {step.body.map((line) => (
              <Text key={line} style={styles.body}>
                {line}
              </Text>
            ))}
            {step.code ? (
              <ScrollView horizontal style={styles.code} showsHorizontalScrollIndicator={false}>
                <Text style={styles.codeText}>{step.code}</Text>
              </ScrollView>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { backgroundColor: Brand.surfaceVariant, borderRadius: 16, padding: 16, gap: 8 },
  stepHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Brand.bright },
  badgeText: { color: '#fff', fontWeight: '700' },
  stepTitle: { fontSize: 17, fontWeight: '600', color: '#161A24' },
  body: { fontSize: 14, color: '#161A24', lineHeight: 20 },
  code: { backgroundColor: '#fff', borderRadius: 10 },
  codeText: { fontFamily: 'monospace', fontSize: 13, padding: 12, color: '#161A24' },
});
