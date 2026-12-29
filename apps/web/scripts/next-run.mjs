import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const nextPkgDir = path.dirname(require.resolve('next/package.json'));
const nextBin = path.join(nextPkgDir, 'dist', 'bin', 'next');

function shouldUseWasmFallback() {
  const pkgSuffix =
    process.platform === 'win32' && process.arch === 'x64'
      ? '@next/swc-win32-x64-msvc/next-swc.win32-x64-msvc.node'
      : process.platform === 'linux' && process.arch === 'x64'
        ? '@next/swc-linux-x64-gnu/next-swc.linux-x64-gnu.node'
        : process.platform === 'darwin' && process.arch === 'arm64'
          ? '@next/swc-darwin-arm64/next-swc.darwin-arm64.node'
          : null;

  if (!pkgSuffix) return false;

  let nativeBinPath;
  try {
    nativeBinPath = require.resolve(pkgSuffix);
  } catch {
    // Native package absent; let Next handle platform default
    return false;
  }

  try {
    process.dlopen({ exports: {} }, nativeBinPath);
    return false;
  } catch {
    return true;
  }
}

const subcommand = process.argv[2] ?? 'dev';
const extraArgs = process.argv.slice(3);
const env = { ...process.env };

if (shouldUseWasmFallback()) {
  try {
    const wasmDir = path.dirname(require.resolve('@next/swc-wasm-nodejs/package.json'));
    if (fs.existsSync(path.join(wasmDir, 'wasm.js'))) {
      env.NEXT_TEST_WASM = '1';
      env.NEXT_TEST_WASM_DIR = wasmDir;
      if (
        (subcommand === 'dev' || subcommand === 'build') &&
        !extraArgs.includes('--webpack') &&
        !extraArgs.includes('--turbopack')
      ) {
        extraArgs.push('--webpack');
      }
    }
  } catch {
    // Let Next handle standard fallback error reporting
  }
}

const child = spawn(process.execPath, [nextBin, subcommand, ...extraArgs], {
  stdio: 'inherit',
  env,
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (!child.killed) {
      child.kill(signal);
    }
  });
}

child.on('exit', (code, signal) => {
  if (signal) {
    process.exit(1);
  }
  process.exit(code ?? 0);
});
