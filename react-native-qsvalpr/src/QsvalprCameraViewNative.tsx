import { requireNativeComponent, type ViewProps } from 'react-native';

export interface NativeCameraProps extends ViewProps {
  handle: number;
  active: boolean;
  settings: Object;
  onResult?: (event: { nativeEvent: Object }) => void;
  onError?: (event: { nativeEvent: { message: string } }) => void;
}

// The native live camera (Android). Old-architecture view name, used through the interop layer.
export default requireNativeComponent<NativeCameraProps>('QsvalprCameraView');
