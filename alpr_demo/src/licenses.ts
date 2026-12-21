import { Platform } from 'react-native';

// The sample apps' development licences, valid through December 31, 2027. Each covers one application id
// (Android) or bundle identifier (iOS). Replace them with your own license.
const ANDROID: Record<string, string> = {
  'ai.qazsmartvision.alpr.demo':
    'QSVL1.bGljZW5zZWU9QUxQUiBEZW1vIChBbmRyb2lkKQpwcm9kdWN0PWxwcgpwbGF0Zm9ybT1hbmRyb2lkCmFwcD1haS5xYXpzbWFydHZpc2lvbi5hbHByLmRlbW8KZXhwaXJlcz0yMDI3LTEyLTMxCg==.hkFgDKQev+GMwx6Vw5VsC2q7KkEg96g2Vt1zn5Xiws4O7e9BDlLxcLqWO0WbSDcqnhyfOUDKaOoZAHk6fknWAA==',
};
const IOS: Record<string, string> = {
  'ai.qazsmartvision.alpr.demo.ios':
    'QSVL1.bGljZW5zZWU9QUxQUiBEZW1vIChpT1MpCnByb2R1Y3Q9bHByCnBsYXRmb3JtPWlvcwphcHA9YWkucWF6c21hcnR2aXNpb24uYWxwci5kZW1vLmlvcwpleHBpcmVzPTIwMjctMTItMzEK.z0E4hGnNqxnwi3Q48KrZrHJyvvZJUIsDVyFOmQDuP12gWl0eGEhqRM3xJ4HG9E2Tsn9t6wuZstC1w8SrjiCRDw==',
};

/** The license for this app's id on this platform, or '' when none is set. */
export function demoLicense(appId: string = Platform.OS === 'ios' ? 'ai.qazsmartvision.alpr.demo.ios' : 'ai.qazsmartvision.alpr.demo'): string {
  const table = Platform.OS === 'ios' ? IOS : ANDROID;
  return table[appId] ?? '';
}
