import { TurboModuleRegistry, type TurboModule } from 'react-native';

// The native TurboModule. Settings and results cross as plain objects; the engine is referred to by a handle.
export interface Spec extends TurboModule {
  /** Checks the license for this app and loads the models. Resolves with the engine handle. */
  create(license: string, threads: number): Promise<number>;
  close(handle: number): Promise<void>;
  /** Recognizes the photo at `path` (EXIF orientation applied). `settings` holds the options, thresholds and region. */
  recognizePhoto(handle: number, path: string, settings: Object): Promise<Object>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Qsvalpr');
