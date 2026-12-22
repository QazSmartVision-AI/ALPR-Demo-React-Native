<div align="center">

<img src="https://github.com/user-attachments/assets/68c41b0f-2298-420b-b847-31165faaa502" alt="QazSmartVision.AI" width="480">

# Vehicle Recognition SDK — React Native sample

**Vehicle and license plate recognition for React Native, on Android and iOS.**<br>
Everything runs on the device, with no network connection.

![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![Android 7.0+](https://img.shields.io/badge/Android-7.0%2B%20(API%2024)-3DDC84?logo=android&logoColor=white)
![iOS 16+](https://img.shields.io/badge/iOS-16%2B-000000?logo=apple&logoColor=white)
![On-device](https://img.shields.io/badge/runs-100%25%20on--device-success)

[Sample app](#sample-app) · [React Native package](#react-native-package) · [Requirements](#requirements) · [Build and run](#build-and-run) · [Licenses](#licenses)

</div>

## Sample app

This repository contains the Vehicle Recognition SDK as a React Native package (`react-native-qsvalpr`, which wraps the Android AAR and the iOS XCFramework) and one sample app, **ALPR Demo** (`alpr_demo`). Use the live camera or choose a photo to detect vehicles and read license plates.

<p align="center">
  <a href="https://github.com/user-attachments/assets/62a6afdd-3490-4a59-b95b-03ffbf43e574"><img src="https://github.com/user-attachments/assets/62a6afdd-3490-4a59-b95b-03ffbf43e574" width="640" alt="Live Camera mode detecting vehicles and reading license plates in highway traffic"></a><br>
  <em>Recorded in the sample app’s Live Camera mode.</em>
</p>

<p align="center">
  <a href="https://github.com/user-attachments/assets/3ea1dfca-6fab-4c61-8358-170954630c66"><img src="https://github.com/user-attachments/assets/3ea1dfca-6fab-4c61-8358-170954630c66" width="24%" alt="ALPR Demo home screen with live camera and gallery options"></a>
  <a href="https://github.com/user-attachments/assets/7126ef1e-97a5-4157-a2dd-5fd7d959c130"><img src="https://github.com/user-attachments/assets/7126ef1e-97a5-4157-a2dd-5fd7d959c130" width="24%" alt="Gallery result showing three vehicles and plate 7497"></a>
  <a href="https://github.com/user-attachments/assets/639e7b2e-a6b6-441c-80f9-9356434dc7e5"><img src="https://github.com/user-attachments/assets/639e7b2e-a6b6-441c-80f9-9356434dc7e5" width="24%" alt="Vehicle and plate settings with confidence thresholds"></a>
  <a href="https://github.com/user-attachments/assets/bbc2896d-34e2-47ff-9ee7-43f50241f29e"><img src="https://github.com/user-attachments/assets/bbc2896d-34e2-47ff-9ee7-43f50241f29e" width="24%" alt="Quickstart guide with Swift integration code"></a><br>
  <em>The sample app’s Home, Gallery, Settings, and Quickstart screens.</em>
</p>

```text
ALPR-Demo-React-Native/
├── react-native-qsvalpr/   Vehicle Recognition SDK package: TypeScript API, Android and iOS modules
└── alpr_demo/              ALPR Demo app (uses react-native-qsvalpr)
```

- **Live camera:** the back camera, in landscape, as in the Flutter sample. Boxes and plate text are drawn over the preview.
- **Gallery:** pick a photo; the annotated image and the results are shown.
- **Settings:** which vehicle and plate details to read, and the thresholds.
- **Quickstart:** the steps to add the package and read a first result.

## React Native package

`react-native-qsvalpr` is the same Vehicle Recognition SDK as the native Android and iOS libraries, packaged for React Native. It uses the same models, the same licence and the same results. Only the calls are different: TypeScript instead of Kotlin or Swift. For the options, thresholds, regions and results, see the [SDK README](https://github.com/QazSmartVision-AI/ALPR-SDK-Android-iOS#readme).

### Add the package

Add `react-native-qsvalpr` to your app with a path to the package folder:

```sh
npm install ../react-native-qsvalpr
```

Then rebuild the app. The Android library and the iOS framework are included in the package. On iOS, install the pods (`cd ios && pod install`).

### Platform setup

- **Android:** minimum SDK 24 (Android 7.0). For the live camera, the package declares the camera permission; your app asks the user for it at run time (`PermissionsAndroid`).
- **iOS:** minimum deployment target 16.0. For the live camera, add a camera usage description to `Info.plist`, and allow landscape orientations (the live camera turns the app to landscape while it runs):

  ```xml
  <key>NSCameraUsageDescription</key>
  <string>The camera reads vehicles and license plates in live view.</string>
  ```

### Use it

Create one `Alpr`, keep it, and close it when you no longer need it. Recognition runs in the background, off the JavaScript thread:

```ts
import { Alpr } from 'react-native-qsvalpr';

const alpr = await Alpr.create(licenseText);          // checks the licence and loads the models; throws AlprLicenseError if not valid

const result = await alpr.recognizePhoto(path, {       // path to a JPEG or PNG file
  color: true,
  makeModel: true,
  inVehicleOnly: true,
  score: 0.5,
  minRecognitionScore: 0.1,
});

for (const vehicle of result.vehicles) {
  console.log(vehicle.bounds, vehicle.makeModel?.label ?? 'Vehicle');
}
for (const plate of result.plates) {
  console.log(plate.text, plate.country ?? '-', Math.round(plate.recognitionScore * 100) + '%');
}

await alpr.close();                                   // when you no longer need the engine
```

To read only part of the image, pass a region. Its values are fractions (0 to 1) of the width and height:

```ts
const part = await alpr.recognizePhoto(path, {
  region: { left: 0.2, top: 0.4, right: 0.8, bottom: 1.0 },
});
```

### Live camera

`AlprCamera` shows the back camera in landscape, on Android and iOS, and reports each frame through `onResult`. The frames are converted and read on the device; the plugin passes the YUV planes to the SDK, which converts them natively, so no bitmap is made.

```tsx
import { AlprCamera } from 'react-native-qsvalpr';

<AlprCamera
  style={{ flex: 1 }}
  alpr={alpr}
  settings={{ color: true, makeModel: true }}
  active
  onResult={(result) => setBoxes(result)}
  onError={(message) => console.warn(message)}
/>
```

Send the next frame only when the previous result is back, so the boxes stay current. The sample app's live screen does this.

### Errors

- `AlprLicenseError`: the licence is missing, is for another application ID or bundle identifier, or has expired. The message says which.
- `Error` from `recognizePhoto`: the image could not be read, or the engine was closed.
- Invalid thresholds or regions are rejected by the SDK with an error that names the value.

## Requirements

**Android**

- Node 22.11 or later, Android Studio with JDK 17 and an Android SDK
- An Android 7.0 (API 24) or later device or emulator. The emulator's camera shows a test scene, so test the live camera on a device.

**iOS**

- Node 22.11 or later, Xcode 16 or later, CocoaPods
- An iPhone or iPad with iOS 16 or later

## Build and run

1. Clone the repository. Get the packages for the sample app:

   ```sh
   cd alpr_demo
   npm install
   ```

2. Start Metro, then run the app on a device:

   ```sh
   npx react-native start
   npx react-native run-android      # or: npx react-native run-ios
   ```

For a device connected over USB, forward the Metro port so the app can reach it: `adb reverse tcp:8081 tcp:8081`.

## Licenses

The SDK needs a license to run. Get a license for your app (below), then pass it to `Alpr.create` as a string that starts with `QSVL1.`. On Android the license is for your app's application ID; on iOS it is for your app's bundle identifier. The sample app includes a development license for its identifiers (`ai.qazsmartvision.alpr.demo` on Android and `ai.qazsmartvision.alpr.demo.ios` on iOS), so it runs as soon as you build it. Set your own in `alpr_demo/src/licenses.ts`.

**Free 30-day trial (self-service).** Sign up at [lic.qazsmartvision.com](https://lic.qazsmartvision.com/) with your company name and work email. The sign-in code arrives by email. Then:

1. Choose **ALPR SDK**, and **Android** or **iOS**.
2. Enter your application ID, for example `com.yourcompany.yourapp`. You can enter several, one per line or separated by commas, or a prefix ending in `.*` to cover every ID under it.
3. Click **Generate trial license**. The key appears in a dialog. Copy it, and it stays under **License history**. Download the `.txt` file if you prefer.

**Perpetual license (paid).** For a license with no expiry date, or for longer terms, email [info@qazsmartvision.com](mailto:info@qazsmartvision.com) with your company, the platforms you need, and your application IDs. Our team issues the license after payment.

## Support

Questions about the SDK, licenses or the samples: [info@qazsmartvision.com](mailto:info@qazsmartvision.com).
