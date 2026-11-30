const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const appRoot = path.resolve(projectRoot, "app");

const config = getDefaultConfig(projectRoot);

// Watch all files in monorepo
config.watchFolders = [projectRoot, appRoot];

// Resolve from app first, then root
config.resolver.nodeModulesPaths = [
  path.resolve(appRoot, "node_modules"),
  path.resolve(projectRoot, "node_modules"),
];

// Stub react-dom so Clerk does not crash on React 19
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  "react-dom": path.resolve(appRoot, "react-dom-stub.js"),
};

module.exports = config;
