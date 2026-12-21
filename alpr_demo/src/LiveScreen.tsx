import React, { useEffect, useRef, useState } from 'react';
import { View, Text, PermissionsAndroid, Platform, StyleSheet, Pressable } from 'react-native';
import { AlprCamera, type Alpr, type AlprResult } from 'react-native-qsvalpr';
import { getEngine } from './engine';
import { loadSettings, toAlprSettings } from './settings';
import { BoxOverlay } from './BoxOverlay';
import { plateLine, vehicleTitle } from './details';
import { TitleBar } from './ResultScreen';
import { Brand } from './theme';

/** Live camera: the back camera, with the boxes drawn over the preview and a status line for each frame. */
export function LiveScreen({ onBack, onSettings, revision }: { onBack: () => void; onSettings: () => void; revision: number }) {
  const [alpr, setAlpr] = useState<Alpr | null>(null);
  const [settings, setSettings] = useState<ReturnType<typeof toAlprSettings> | null>(null);
  const [result, setResult] = useState<AlprResult | null>(null);
  const [status, setStatus] = useState('Starting camera…');
  const [granted, setGranted] = useState(Platform.OS !== 'android');
  const [error, setError] = useState<string | null>(null);
  const lastStatus = useRef('');

  useEffect(() => {
    (async () => {
      if (Platform.OS === 'android') {
        const ok = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
        setGranted(ok === PermissionsAndroid.RESULTS.GRANTED);
        if (ok !== PermissionsAndroid.RESULTS.GRANTED) setStatus('Camera permission is needed for the live view.');
      }
      try {
        setAlpr(await getEngine());
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, []);

  // The settings are read again when the Settings screen has closed.
  useEffect(() => {
    loadSettings().then((s) => setSettings(toAlprSettings(s)));
  }, [revision]);

  const onResult = (r: AlprResult) => {
    setResult(r);
    const lines = [
      `${r.width}x${r.height}  ·  ${r.vehicles.length} vehicles, ${r.plates.length} plates  (${Math.round(r.processingMs)} ms)`,
    ];
    if (r.vehicles.length) lines.push(vehicleTitle(r.vehicles[0]!));
    if (r.plates.length) lines.push(plateLine(r.plates[0]!));
    const text = lines.join('\n');
    if (text !== lastStatus.current) {
      lastStatus.current = text;
      setStatus(text);
    }
  };

  const showCamera = Platform.OS === 'android' && granted && alpr && settings && !error;
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <TitleBar title="Live camera" onBack={onBack} onSettings={onSettings} />
      <View style={{ flex: 1, overflow: 'hidden' }}>
        {showCamera ? (
          <>
            <AlprCamera
              style={StyleSheet.absoluteFill}
              alpr={alpr!}
              settings={settings!}
              active
              onResult={onResult}
              onError={(message) => setStatus(`Error: ${message}`)}
            />
            {result ? <BoxOverlay result={result} fill /> : null}
          </>
        ) : (
          <View style={styles.centre}>
            <Text style={styles.message}>
              {error ?? (Platform.OS !== 'android' ? 'The live camera is on Android in this version.' : status)}
            </Text>
          </View>
        )}
        <View style={styles.status}>
          <Text style={styles.statusText}>{error ? `Error: ${error}` : status}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  message: { color: '#fff', textAlign: 'center' },
  status: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', padding: 12 },
  statusText: { color: '#fff', fontSize: 14, lineHeight: 20 },
});
