import { existsSync } from "node:fs";
import path from "node:path";

/** Names of electron-builder's numeric `Arch` enum, in enum order. */
const ARCH_NAMES = ["ia32", "x64", "armv7l", "arm64", "universal"];

/**
 * Maps electron-builder's numeric `Arch` value to the Node.js arch name.
 * @param {number} arch
 * @returns {string}
 */
export function archName(arch) {
  return ARCH_NAMES[arch] ?? String(arch);
}

/**
 * The @cursor/sdk platform package for the target, or null when it is installed.
 * npm installs only the host's optional platform package, so a cross-arch build lacks it.
 * @param {string} projectDir
 * @param {string} platform
 * @param {string} arch
 * @returns {string | null}
 */
export function missingPlatformPackage(projectDir, platform, arch) {
  const name = `@cursor/sdk-${platform}-${arch}`;
  return existsSync(path.join(projectDir, "node_modules", name, "package.json")) ? null : name;
}

/**
 * electron-builder `beforePack` hook: refuses to package an app whose Cursor SDK would miss
 * ripgrep, the sandbox helper and tree-sitter for the target platform and arch.
 * @param {{ electronPlatformName: string, arch: number, packager: { projectDir: string } }} context
 * @returns {Promise<void>}
 */
export default async function assertPlatformPackage({ electronPlatformName, arch, packager }) {
  const missing = missingPlatformPackage(packager.projectDir, electronPlatformName, archName(arch));
  if (missing) {
    throw new Error(`${missing} is not installed. Build on a ${electronPlatformName}-${archName(arch)} host after npm ci.`);
  }
}
