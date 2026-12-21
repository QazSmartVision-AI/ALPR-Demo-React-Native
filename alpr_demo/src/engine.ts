import { Alpr } from 'react-native-qsvalpr';
import { demoLicense } from './licenses';

// One engine for the app: loading the models takes a moment, so every screen shares it.
// A failed licence check leaves no engine, so the next call checks again.
let engine: Promise<Alpr> | null = null;

export function getEngine(): Promise<Alpr> {
  if (!engine) {
    engine = Alpr.create(demoLicense()).catch((e) => {
      engine = null;
      throw e;
    });
  }
  return engine;
}

/** The licence check for the Home screen's License card. */
export async function checkLicense(): Promise<{ ok: boolean; message: string }> {
  try {
    await getEngine();
    return { ok: true, message: '' };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}
