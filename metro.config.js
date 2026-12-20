const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

// Web: open the sheets (passage, version picker, note, ...) as centered dialogs on wide screens
// and bottom sheets on phones, instead of full pages. Read by Expo CLI after this file loads.
process.env.EXPO_UNSTABLE_WEB_MODAL ??= '1';

const config = getDefaultConfig(__dirname);

// expo-sqlite's web worker loads SQLite as WebAssembly
config.resolver.assetExts.push('wasm');

// Web: replace expo-sqlite's OPFS-backed AccessHandlePoolVFS with MemoryVFS so the app works
// in private/incognito tabs and multiple tabs without OPFS lock/state errors.
const opfsVfsShim = path.resolve(__dirname, 'shims/AccessHandlePoolVFS.js');
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    platform === 'web' &&
    moduleName === './wa-sqlite/AccessHandlePoolVFS' &&
    context.originModulePath.includes(`${path.sep}expo-sqlite${path.sep}web${path.sep}`)
  ) {
    return { type: 'sourceFile', filePath: opfsVfsShim };
  }
  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

// Same isolation headers as vercel.json, for the dev server (expo-sqlite on the web needs them
// for its synchronous API).
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
