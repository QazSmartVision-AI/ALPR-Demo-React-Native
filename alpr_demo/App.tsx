/**
 * ALPR Demo: vehicle and license plate recognition on the device. Home, live camera, gallery, settings and quickstart.
 * Screens are kept in state, without a navigation library.
 */
import React, { useEffect, useState } from 'react';
import { SafeAreaView, StatusBar, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { HomeScreen, type LicenseStatus } from './src/HomeScreen';
import { LiveScreen } from './src/LiveScreen';
import { ResultScreen } from './src/ResultScreen';
import { SettingsScreen } from './src/SettingsScreen';
import { QuickstartScreen } from './src/QuickstartScreen';
import { checkLicense } from './src/engine';
import { Brand } from './src/theme';

type Screen = 'home' | 'live' | 'result' | 'settings' | 'quickstart';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [photo, setPhoto] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [license, setLicense] = useState<LicenseStatus>({ state: 'checking', message: '' });

  useEffect(() => {
    checkLicense().then((r) => setLicense({ state: r.ok ? 'active' : 'failed', message: r.message }));
  }, []);

  const pickPhoto = async () => {
    const res = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
    const uri = res.assets?.[0]?.uri;
    if (uri) {
      setPhoto(uri.replace(/^file:\/\//, ''));
      setScreen('result');
    }
  };

  // Settings may have changed: the live and photo screens read them again when they are shown.
  const closeSettings = (back: Screen) => {
    setRevision((r) => r + 1);
    setScreen(back);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Brand.background }}>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1 }}>
        {screen === 'home' && (
          <HomeScreen
            license={license}
            onLive={() => setScreen('live')}
            onGallery={pickPhoto}
            onQuickstart={() => setScreen('quickstart')}
            onSettings={() => setScreen('settings')}
          />
        )}
        {screen === 'live' && (
          <LiveScreen
            revision={revision}
            onBack={() => setScreen('home')}
            onSettings={() => setScreen('settings')}
          />
        )}
        {screen === 'result' && photo && (
          <ResultScreen
            path={photo}
            revision={revision}
            onBack={() => setScreen('home')}
            onSettings={() => setScreen('settings')}
          />
        )}
        {screen === 'settings' && <SettingsScreen onBack={() => closeSettings('home')} />}
        {screen === 'quickstart' && <QuickstartScreen onBack={() => setScreen('home')} />}
      </View>
    </SafeAreaView>
  );
}
