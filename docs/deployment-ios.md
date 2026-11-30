# iOS Mobile Application Production Deployment Guide (EAS & App Store)

## 1. Overview
The DayFlow Mobile app (`@dayflow/app`) uses Expo SDK 52 with Expo Application Services (EAS) for iOS cloud compilation, Apple Developer credential management, TestFlight distribution, and App Store submission.

---

## 2. Prerequisites
1. **Apple Developer Program Account**: Individual or Organization ($99/year).
2. **App Store Connect App Record**: Created with bundle identifier `com.dayflow.app`.
3. **EAS CLI**: Logged in via `eas login`.

---

## 3. Configuration Files

### `app/app.json`
```json
{
  "expo": {
    "name": "DayFlow",
    "slug": "dayflow",
    "version": "1.0.0",
    "ios": {
      "bundleIdentifier": "com.dayflow.app",
      "buildNumber": "1",
      "supportsTablet": true,
      "infoPlist": {
        "UIBackgroundModes": ["remote-notification"]
      }
    }
  }
}
```

### `app/eas.json`
```json
{
  "build": {
    "production": {
      "ios": {
        "simulator": false
      }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "developer@dayflow.dev",
        "ascAppId": "6441234567"
      }
    }
  }
}
```

---

## 4. Building the Production iOS Archive (.ipa)

```bash
# Navigate to app workspace
cd app

# Build production iOS IPA with EAS
eas build --platform ios --profile production
```

EAS automatically generates or imports Apple Distribution Certificates and Provisioning Profiles.

---

## 5. TestFlight & App Store Release Process

1. **Automated Submission to TestFlight**:
   ```bash
   eas submit --platform ios --profile production
   ```
2. Open **App Store Connect** > **TestFlight**.
3. Add internal and external QA testers.
4. Prepare App Store metadata (screenshots, privacy policy, support URL).
5. Submit for App Store Review.
