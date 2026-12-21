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

```text
ALPR-Demo-React-Native/
├── react-native-qsvalpr/   Vehicle Recognition SDK package: TypeScript API, Android module, iOS module
└── alpr_demo/              ALPR Demo app (uses react-native-qsvalpr)
```

- **Live camera:** the back camera. Boxes and plate text are drawn over the preview, and a status line shows each frame.
- **Gallery:** pick a photo; the annotated image and the results are shown.
- **Settings:** which vehicle and plate details to read, and the thresholds.
- **Quickstart:** the steps to add the package and read a first result.

## React Native package

`react-native-qsvalpr` is the same Vehicle Recognition SDK as the native Android and iOS libraries, packaged for React Native. It uses the same models, licence and results. Only the calls are different: TypeScript instead of Kotlin or Swift. For the options, thresholds, regions and results, see the [SDK README](https://github.com/QazSmartVision-AI/ALPR-SDK-Android-iOS#readme).

### Add the package

Add `react-native-qsvalpr` to your app with a path to the package folder:

```sh
npm install ../react-native-qsvalpr
```

Then rebuild the app. The Android library and the iOS framework are included in the package.

### Use it

Create one engine, keep it, and close it when you no longer need it:

```ts
import { Alpr } from 'react-native-qsvalpr';

const alpr = await Alpr.create(licenseText);            // checks the licence, loads the models
const result = await alpr.recognizePhoto(path, {        // a JPEG or PNG file path
  color: true,
  makeModel: true,
  inVehicleOnly: true,
  score: 0.5,
});

for (const plate of result.plates) {
  console.log(plate.text, plate.country ?? '-');
}

await alpr.close();
```

On Android, the live camera is a view. It shows the back camera and reports each frame through `onResult`:

```tsx
import { AlprCamera } from 'react-native-qsvalpr';

<AlprCamera
  style={{ flex: 1 }}
  alpr={alpr}
  settings={{ color: true }}
  active
  onResult={(result) => setBoxes(result)}
  onError={(message) => console.warn(message)}
/>
```

Camera permission is requested by the app (`PermissionsAndroid` on Android). The frames are converted and read on the device; they are not sent anywhere.

### Platform setup

- **Android:** minimum SDK 24 (Android 7.0). The package declares the camera permission.
- **iOS:** minimum deployment target 16.0. The live camera is Android-only in this version; photo recognition works on both. Add a camera usage description to `Info.plist` when you use the camera.

## Requirements

**Android**

- Node 22.11 or later, Android Studio with JDK 17 and an Android SDK
- An Android 7.0 (API 24) or later device or emulator. The emulator's camera shows a test scene, so test the live camera on a device.

**iOS**

- Node 22.11 or later, Xcode 16 or later, CocoaPods
- An iPhone or iPad with iOS 16 or later

## Build and run

1. Clone the repository and install the app's packages:

   ```sh
   cd alpr_demo
   npm install
   ```

2. Start Metro, then run the app on a device or simulator:

   ```sh
   npx react-native start
   npx react-native run-android      # or: npx react-native run-ios
   ```

For a device connected over USB, forward the Metro port so the app can reach it: `adb reverse tcp:8081 tcp:8081`.

## Licenses

The SDK needs a license to run. Get a license for your app (below), then pass it to `Alpr.create` as a string that starts with `QSVL1.`. On Android the license is for your app's application ID; on iOS it is for your app's bundle identifier. The sample app includes a development license for its identifiers (`ai.qazsmartvision.alpr.demo` on Android and `ai.qazsmartvision.alpr.demo.ios` on iOS), so it runs as soon as you build it. Set your own in `alpr_demo/src/licenses.ts`.

**Free 30-day trial (self-service).** Sign up at [lic.qazsmartvision.com](https://lic.qazsmartvision.com/) with your company name and work email. The sign-in code arrives by email. Then:

1. Choose **ALPR SDK**, and **Android** or **iOS**.
2. Enter your application ID or bundle identifier, for example `com.yourcompany.yourapp`. You can enter several, one per line or separated by commas, or a prefix ending in `.*` to cover every ID under it.
3. Click **Generate trial license**. The key appears in a dialog. Copy it, and it stays under **License history**. Download the `.txt` file if you prefer.

**Perpetual license (paid).** For a license with no expiry date, or for longer terms, email [info@qazsmartvision.com](mailto:info@qazsmartvision.com) with your company, the platforms you need, and your application IDs or bundle identifiers. Our team issues the license after payment.

## Support

Questions about the SDK, licenses or the samples: [info@qazsmartvision.com](mailto:info@qazsmartvision.com).
