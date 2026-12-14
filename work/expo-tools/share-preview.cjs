const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const { Snack } = require('snack-sdk');

async function main() {
  const project = path.resolve(__dirname, '../pulso-expo');
  const manifest = JSON.parse(await fs.readFile(path.join(project, 'package.json'), 'utf8'));
  const bundled = JSON.parse(await fs.readFile(path.join(project, 'node_modules/expo/bundledNativeModules.json'), 'utf8'));
  async function buildFiles() {
    let app = await fs.readFile(path.join(project, 'App.js'), 'utf8');
    for (const filename of ['Pedido.png', 'Pago.png', 'PulsoMark.png', 'ShopifyLogo.png', 'StripeLogo.png', 'RevolutLogo.png', 'SantanderLogo.png']) {
      const bytes = await fs.readFile(path.join(project, 'assets', filename));
      app = app.replace(`require('./assets/${filename}')`, JSON.stringify({
        uri: `data:image/png;base64,${bytes.toString('base64')}`,
      }));
    }
    return {
      'App.js': { type: 'CODE', contents: app },
      'pulso.js': { type: 'CODE', contents: await fs.readFile(path.join(project, 'pulso.js'), 'utf8') },
    };
  }
  const dependencies = Object.fromEntries([
    'expo-notifications', 'expo-image-picker', 'expo-haptics', 'expo-constants', 'expo-asset', 'expo-file-system',
    'react-native-safe-area-context', '@react-native-async-storage/async-storage',
  ].map(name => [name, { version: manifest.dependencies[name] ?? bundled[name] }]));
  const existing = await fs.readFile(path.join(__dirname, 'preview-link.json'), 'utf8')
    .then(JSON.parse).catch(() => null);
  const channel = existing ? new URL(existing.url).searchParams.get('snack-channel') : undefined;
  const initialFiles = await buildFiles();
  const snack = new Snack({
    name: 'Pulso',
    description: 'Avisos de prueba en Expo Go',
    sdkVersion: '58.0.0',
    channel: channel || undefined,
    files: initialFiles,
    dependencies,
  });
  const state = await snack.getStateAsync();
  const dependencyErrors = Object.entries(state.dependencies)
    .filter(([, dependency]) => dependency.error)
    .map(([name, dependency]) => [name, String(dependency.error)]);
  const fileErrors = Object.entries(state.files)
    .filter(([, file]) => file.error)
    .map(([name, file]) => [name, String(file.error)]);
  if (dependencyErrors.length || fileErrors.length) {
    throw new Error(JSON.stringify({ dependencyErrors, fileErrors }));
  }
  const missing = Object.keys(state.missingDependencies ?? {});
  if (missing.length) throw new Error('Unresolved modules: ' + missing.join(', '));
  let lastGoodFiles = initialFiles;
  snack.setOnline(true);
  const online = await snack.getStateAsync();
  if (!online.url?.startsWith('exp://')) throw new Error('Expo did not return an opening URL.');
  const shared = { url: online.url, sdk: online.sdkVersion, onlineName: online.onlineName };
  await fs.writeFile(path.join(__dirname, 'preview-link.json'), JSON.stringify(shared, null, 2));
  console.log(JSON.stringify(shared));
  snack.addLogListener(event => {
    const message = String(event.message);
    if (event.type === 'error' || event.type === 'warn' || message.includes('[Pulso aviso]')) {
      console.log('Runtime:', message.slice(0, 1000));
    }
  });
  snack.addStateListener(current => {
    const clients = Object.values(current.connectedClients ?? {});
    if (clients.length) console.log('Connected clients:', clients.map(client =>
      [client.platform, client.status, client.error?.message?.slice(0, 1100)]));
  });
  // Hot reload (bounded): only App.js, pulso.js and the seven PNG assets.
  const watchedFiles = new Set([
    'App.js', 'pulso.js',
    'assets/Pedido.png', 'assets/Pago.png', 'assets/PulsoMark.png',
    'assets/ShopifyLogo.png', 'assets/StripeLogo.png', 'assets/RevolutLogo.png',
    'assets/SantanderLogo.png',
  ]);
  let reloadTimer = null;
  let reloading = false;
  let reloadQueued = false;
  async function reloadFiles() {
    if (reloading) {
      reloadQueued = true;
      return;
    }
    reloading = true;
    try {
      reloadQueued = false;
      const nextFiles = await buildFiles();
      if (nextFiles['App.js'].contents === lastGoodFiles['App.js'].contents
        && nextFiles['pulso.js'].contents === lastGoodFiles['pulso.js'].contents) {
        return;
      }
      snack.updateFiles(nextFiles);
      const state = await snack.getStateAsync();
      const dependencyErrors = Object.entries(state.dependencies)
        .filter(([, dependency]) => dependency.error)
        .map(([name, dependency]) => [name, String(dependency.error)]);
      const fileErrors = Object.entries(state.files)
        .filter(([, file]) => file.error)
        .map(([name, file]) => [name, String(file.error)]);
      const missing = Object.keys(state.missingDependencies ?? {});
      if (dependencyErrors.length || fileErrors.length || missing.length) {
        console.error('Hot reload rejected; keeping the last good version:',
          JSON.stringify({ dependencyErrors, fileErrors, missingDependencies: missing }));
        snack.updateFiles(lastGoodFiles);
        return;
      }
      lastGoodFiles = nextFiles;
      // Verified in snack-sdk: Session.d.ts declares reloadConnectedClients(): void.
      if (typeof snack.reloadConnectedClients === 'function') snack.reloadConnectedClients();
    } catch (error) {
      console.error('Hot reload failed; keeping the last good version:', error);
    } finally {
      reloading = false;
      if (reloadQueued) void reloadFiles();
    }
  }
  const watcher = fsSync.watch(project, { recursive: true }, (_eventType, filename) => {
    try {
      const relative = String(filename ?? '').replaceAll('\\', '/');
      if (!watchedFiles.has(relative)) return;
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => { void reloadFiles(); }, 400);
    } catch (error) {
      console.error('Hot reload: fs.watch event failed:', error);
    }
  });
  watcher.on('error', error => console.error('Hot reload: fs.watch failed:', error));
  // Keep the live preview available without publishing a persistent Snack.
  setInterval(() => {}, 30_000);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
