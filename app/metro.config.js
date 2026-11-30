const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "..");

const config = getDefaultConfig(projectRoot);

// 1. Watch all files in monorepo
config.watchFolders = [workspaceRoot];

// 2. Resolve packages from app first, then root
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

// 3. Stub react-dom so Clerk and any other web-hybrid library does not crash on React 19
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  "react-dom": path.resolve(projectRoot, "react-dom-stub.js"),
};

module.exports = config;
