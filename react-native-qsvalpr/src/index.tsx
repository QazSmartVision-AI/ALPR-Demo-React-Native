// Vehicle and license plate recognition for React Native, on the device. The same SDK, models and results as the
// native Android and iOS libraries.
//
//   const alpr = await Alpr.create(license);
//   const result = await alpr.recognizePhoto(path, { color: true, score: 0.5 });
//   for (const plate of result.plates) console.log(plate.text);
//   await alpr.close();
import Native from './NativeQsvalpr';
import NativeCamera from './QsvalprCameraViewNative';
import { type ViewProps } from 'react-native';

/** Which optional analyses run, and where plates are read. */
export interface AlprOptions {
  color?: boolean;
  makeModel?: boolean;
  bodyStyle?: boolean;
  country?: boolean;
  /** Only plates whose centre is inside a detected vehicle. */
  inVehicleOnly?: boolean;
}

/** A rectangle to recognize in, as fractions (0 to 1) of the width and height. */
export interface AlprRegion {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Thresholds, each between 0 and 1. */
export interface AlprThresholds {
  /** Minimum detection score. Higher finds fewer objects. Default 0.5. */
  score?: number;
  /** Plates whose reading score is lower are dropped. Default 0.1. */
  minRecognitionScore?: number;
}

/** Everything a recognition takes, in one object. */
export type AlprSettings = AlprOptions & AlprThresholds & { region?: AlprRegion };

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** One classifier's best label. Make and model are set only for the make and model result. */
export interface AlprLabel {
  label: string;
  score: number;
  make?: string | null;
  model?: string | null;
}

export interface AlprVehicle {
  bounds: Box;
  score: number;
  color: AlprLabel | null;
  makeModel: AlprLabel | null;
  bodyStyle: AlprLabel | null;
}

export interface AlprPlate {
  bounds: Box;
  score: number;
  text: string;
  recognitionScore: number;
  needsReview: boolean;
  country: string | null;
  region: string | null;
  meanCharScore?: number;
  minCharScore?: number;
  originScore?: number;
}

/** The result of a recognition. Boxes are in the pixels of the image that was read. */
export interface AlprResult {
  width: number;
  height: number;
  processingMs: number;
  vehicles: AlprVehicle[];
  plates: AlprPlate[];
}

/** Raised when the licence is missing, invalid for this app, or expired. */
export class AlprLicenseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AlprLicenseError';
  }
}

/** One engine. Create it once and reuse it; close it when you no longer need it. */
export class Alpr {
  private constructor(private readonly handle: number) {}

  /** Checks the licence for this app and loads the models. Throws AlprLicenseError when the licence is not valid. */
  static async create(license: string, threads: number = 4): Promise<Alpr> {
    try {
      return new Alpr(await Native.create(license, threads));
    } catch (e) {
      throw toError(e);
    }
  }

  /** Recognizes the vehicles and plates in the photo at `path` (JPEG or PNG). */
  async recognizePhoto(path: string, settings: AlprSettings = {}): Promise<AlprResult> {
    try {
      return (await Native.recognizePhoto(this.handle, path, settings)) as AlprResult;
    } catch (e) {
      throw toError(e);
    }
  }

  /** Frees the engine. Do not use this Alpr afterwards. */
  async close(): Promise<void> {
    await Native.close(this.handle);
  }

  /** The handle the live camera view needs. */
  get nativeHandle(): number {
    return this.handle;
  }
}

function toError(e: unknown): Error {
  const err = e as { code?: string; message?: string };
  if (err?.code === 'license') return new AlprLicenseError(err.message ?? 'The licence is not valid.');
  return e instanceof Error ? e : new Error(err?.message ?? String(e));
}

/** Props of the live camera view: the engine, the settings, and whether it is running. */
export interface AlprCameraProps extends ViewProps {
  alpr: Alpr;
  settings: AlprSettings;
  active?: boolean;
  onResult?: (result: AlprResult) => void;
  onError?: (message: string) => void;
}

/** The live camera (Android): shows the back camera and reports the result of each frame through onResult. */
export function AlprCamera({ alpr, settings, active = true, onResult, onError, ...rest }: AlprCameraProps) {
  return (
    <NativeCamera
      {...rest}
      handle={alpr.nativeHandle}
      active={active}
      settings={settings}
      onResult={onResult ? (e) => onResult(e.nativeEvent as unknown as AlprResult) : undefined}
      onError={onError ? (e) => onError(e.nativeEvent.message) : undefined}
    />
  );
}
