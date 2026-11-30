# Android Mobile Application Production Deployment Guide (EAS & Google Play)

## 1. Overview
The DayFlow Mobile app (`@dayflow/app`) uses Expo SDK 52 with Expo Application Services (EAS) for cloud-based native compilation, automated credential signing, and Google Play Store distribution.

---

## 2. Prerequisites
1. **Expo CLI & EAS CLI**:
   ```bash
   npm install -g eas-cli
   ```
2. **Expo Account**: Log in via `eas login`.
3. **Google Play Console Developer Account**: Verified account with active merchant profile.
4. **Service Account JSON**: Google Cloud service account key with Google Play Developer API access.

---

## 3. Configuration Files

### `app/app.json`
Configures package name, permissions, version, and splash/icon assets:
```json
{
  "expo": {
    "name": "DayFlow",
    "slug": "dayflow",
    "version": "1.0.0",
    "android": {
      "package": "com.dayflow.app",
      "versionCode": 1,
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/adaptive-icon.png",
        "backgroundColor": "#09090b"
      },
      "permissions": [
        "RECEIVE_BOOT_COMPLETED",
        "SCHEDULE_EXACT_ALARM",
        "VIBRATE",
        "POST_NOTIFICATIONS"
      ]
    }
  }
}
```

### `app/eas.json`
Configures build profiles for preview APKs and production AABs (Android App Bundles):
```json
{
  "cli": { "version": ">= 12.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "android": { "buildType": "app-bundle" }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-services-key.json",
        "track": "internal"
      }
    }
  }
}
```

---

## 4. Building the Production Android App Bundle (.aab)

```bash
# Navigate to app workspace
cd app

# Build production Android App Bundle on EAS Cloud
eas build --platform android --profile production
```

EAS manages the Android upload keystore securely in the cloud.

---

## 5. Google Play Internal Testing & Store Release Checklist

1. **Target API Level**: Android 14+ (API Level 34+).
2. **EAS Submit to Internal Testing**:
   ```bash
   eas submit --platform android --profile production
   ```
3. Verify test APK/AAB installation on physical Android devices.
4. Promote from Internal Testing to Closed/Open Beta, then to Production track.
