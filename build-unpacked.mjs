import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ID = 'com.steamai.disclosurefilter';
const DIST_SUBDIR = path.join(__dirname, '.millennium', 'Dist');
const STAGE_DIR = path.join(__dirname, 'dist', 'steam-ai-disclosure-filter');

const BACKEND_METHODS = [
  'getSettings',
  'setFilterMode',
  'setFilterFlag',
  'getStats',
  'incrementStats',
  'resetStats',
  'bumpCacheRevision',
  'getWarningIconSvg',
];

const millenniumGlobalsPlugin = {
  name: 'millennium-globals',
  setup(build) {
    const virtualMap = {
      millennium: 'window.MILLENNIUM_API',
      react: 'window.SP_REACT',
      'react-dom': 'window.SP_REACTDOM',
      'react/jsx-runtime': 'window.SP_JSX_FACTORY',
      'react/jsx-dev-runtime': 'window.SP_JSX_FACTORY',
    };
    build.onResolve({ filter: /^(millennium|react|react-dom|react\/jsx-runtime|react\/jsx-dev-runtime)$/ }, (args) => ({
      path: args.path,
      namespace: 'millennium-global',
    }));
    build.onLoad({ filter: /.*/, namespace: 'millennium-global' }, (args) => ({
      contents: `module.exports = ${virtualMap[args.path]};`,
      loader: 'js',
    }));
  },
};

function buildWrapperHeader(isClientModule) {
  const ffiEntries = BACKEND_METHODS.map(
    (m) => `${m}: (...args) => window.MILLENNIUM_API.ffi(pluginName, ${JSON.stringify(m)})(...args)`
  ).join(',\n      ');

  return [
    `const MILLENNIUM_IS_CLIENT_MODULE = ${isClientModule ? 'true' : 'false'};`,
    `const pluginName = ${JSON.stringify(PLUGIN_ID)};`,
    `function ExecutePluginModule() {`,
    `  (window.PLUGIN_LIST ||= {})[pluginName] ||= {};`,
    `  (window.MILLENNIUM_PLUGIN_SETTINGS_STORE ||= {})[pluginName] ||= {};`,
    `  window.MILLENNIUM_SIDEBAR_NAVIGATION_PANELS ||= {};`,
    `  const backend = {`,
    `      ${ffiEntries}`,
    `  };`,
  ].join('\n');
}

function buildWrapperFooter(isClientModule) {
  if (isClientModule) {
    return [
      `  Object.assign(window.PLUGIN_LIST[pluginName], {`,
      `    ...__slopPluginExports,`,
      `    __millennium_internal_plugin_name_do_not_use_or_change__: pluginName,`,
      `  });`,
      `  Promise.resolve(__slopPluginExports.default ? __slopPluginExports.default() : null).then((panel) => {`,
      `    if (panel && panel.content !== undefined && panel.icon !== undefined) {`,
      `      window.MILLENNIUM_SIDEBAR_NAVIGATION_PANELS[pluginName] = panel;`,
      `    }`,
      `    if (window.MILLENNIUM_BACKEND_IPC?.postMessage) {`,
      `      window.MILLENNIUM_BACKEND_IPC.postMessage(1, { pluginName });`,
      `    }`,
      `  });`,
      `}`,
      `ExecutePluginModule();`,
    ].join('\n');
  }

  return [
    `  Object.assign(window.PLUGIN_LIST[pluginName], {`,
    `    ...__slopPluginExports,`,
    `    __millennium_internal_plugin_name_do_not_use_or_change__: pluginName,`,
    `  });`,
    `  Promise.resolve(__slopPluginExports.default ? __slopPluginExports.default() : null).then((panel) => {`,
    `    if (panel && panel.content !== undefined && panel.icon !== undefined) {`,
    `      window.MILLENNIUM_SIDEBAR_NAVIGATION_PANELS[pluginName] = panel;`,
    `    }`,
    `  });`,
    `}`,
    `ExecutePluginModule();`,
  ].join('\n');
}

async function bundleEntry({ entryPoint, outfile, isClientModule, jsx }) {
  await esbuild.build({
    entryPoints: [entryPoint],
    outfile,
    bundle: true,
    format: 'iife',
    globalName: '__slopPluginExports',
    platform: 'browser',
    target: 'es2020',
    minify: true,
    jsx,
    plugins: [millenniumGlobalsPlugin],
    banner: { js: buildWrapperHeader(isClientModule) },
    footer: { js: buildWrapperFooter(isClientModule) },
  });
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function main() {
  fs.mkdirSync(DIST_SUBDIR, { recursive: true });

  const indexOut = path.join(DIST_SUBDIR, 'index.js');
  const webkitOut = path.join(DIST_SUBDIR, 'webkit.js');

  await bundleEntry({
    entryPoint: path.join(__dirname, 'frontend', 'index.tsx'),
    outfile: indexOut,
    isClientModule: true,
    jsx: 'automatic',
  });

  await bundleEntry({
    entryPoint: path.join(__dirname, 'webview', 'preload.ts'),
    outfile: webkitOut,
    isClientModule: false,
    jsx: 'transform',
  });

  if (fs.existsSync(STAGE_DIR)) {
    fs.rmSync(STAGE_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(path.join(STAGE_DIR, '.millennium', 'Dist'), { recursive: true });

  fs.copyFileSync(path.join(__dirname, 'plugin.json'), path.join(STAGE_DIR, 'plugin.json'));
  copyDirRecursive(path.join(__dirname, 'backend'), path.join(STAGE_DIR, 'backend'));
  copyDirRecursive(path.join(__dirname, 'resources'), path.join(STAGE_DIR, 'resources'));
  fs.copyFileSync(indexOut, path.join(STAGE_DIR, '.millennium', 'Dist', 'index.js'));
  fs.copyFileSync(webkitOut, path.join(STAGE_DIR, '.millennium', 'Dist', 'webkit.js'));

  const indexSize = (fs.statSync(indexOut).size / 1024).toFixed(2);
  const webkitSize = (fs.statSync(webkitOut).size / 1024).toFixed(2);
  console.log(`Built unpacked Millennium plugin -> ${STAGE_DIR}`);
  console.log(`  .millennium/Dist/index.js  (${indexSize} kB)`);
  console.log(`  .millennium/Dist/webkit.js (${webkitSize} kB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
