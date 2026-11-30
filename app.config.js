const fs = require("fs");
const path = require("path");

// Load app/.env if running Expo from monorepo root
const appEnvPath = path.resolve(__dirname, "app", ".env");
if (fs.existsSync(appEnvPath)) {
  const lines = fs.readFileSync(appEnvPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex > 0) {
      const key = trimmed.slice(0, eqIndex).trim();
      const val = trimmed.slice(eqIndex + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const appJson = require("./app/app.json");
const expoConfig = { ...appJson.expo };

// Remap relative asset paths from ./assets to ./app/assets when running from root
if (expoConfig.icon && expoConfig.icon.startsWith("./assets")) {
  expoConfig.icon = expoConfig.icon.replace("./assets", "./app/assets");
}
if (expoConfig.splash?.image?.startsWith("./assets")) {
  expoConfig.splash = {
    ...expoConfig.splash,
    image: expoConfig.splash.image.replace("./assets", "./app/assets"),
  };
}
if (expoConfig.android?.adaptiveIcon?.foregroundImage?.startsWith("./assets")) {
  expoConfig.android = {
    ...expoConfig.android,
    adaptiveIcon: {
      ...expoConfig.android.adaptiveIcon,
      foregroundImage: expoConfig.android.adaptiveIcon.foregroundImage.replace(
        "./assets",
        "./app/assets"
      ),
    },
  };
}
if (expoConfig.web?.favicon?.startsWith("./assets")) {
  expoConfig.web = {
    ...expoConfig.web,
    favicon: expoConfig.web.favicon.replace("./assets", "./app/assets"),
  };
}

// Point expo-router to ./app/app when running from monorepo root
expoConfig.plugins = (expoConfig.plugins || []).map((plugin) => {
  if (plugin === "expo-router") {
    return ["expo-router", { root: "./app/app" }];
  }
  if (Array.isArray(plugin) && plugin[0] === "expo-router") {
    return ["expo-router", { ...(plugin[1] || {}), root: "./app/app" }];
  }
  if (Array.isArray(plugin) && plugin[0] === "expo-notifications" && plugin[1]?.icon?.startsWith("./assets")) {
    return [
      "expo-notifications",
      { ...plugin[1], icon: plugin[1].icon.replace("./assets", "./app/assets") },
    ];
  }
  return plugin;
});

module.exports = {
  expo: expoConfig,
};
