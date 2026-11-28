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

/** SDKs that ship their native binaries as one optional package per platform and arch. */
const PLATFORM_PACKAGE_PREFIXES = ["@cursor/sdk", "@anthropic-ai/claude-agent-sdk"];

/**
 * The platform packages for the target that are not installed: @cursor/sdk (ripgrep, sandbox
 * helper, tree-sitter) and @anthropic-ai/claude-agent-sdk (the Claude Code binary).
 * npm installs only the host's optional platform packages, so a cross-arch build lacks them.
 * @param {string} projectDir
 * @param {string} platform
 * @param {string} arch
 * @returns {string[]}
 */
export function missingPlatformPackages(projectDir, platform, arch) {
  return PLATFORM_PACKAGE_PREFIXES.map((prefix) => `${prefix}-${platform}-${arch}`)
    .filter((name) => !existsSync(path.join(projectDir, "node_modules", name, "package.json")));
}

/**
 * electron-builder `beforePack` hook: refuses to package an app whose agent SDKs would miss
 * their native binaries for the target platform and arch.
 * @param {{ electronPlatformName: string, arch: number, packager: { projectDir: string } }} context
 * @returns {Promise<void>}
 */
export default async function assertPlatformPackage({ electronPlatformName, arch, packager }) {
  const missing = missingPlatformPackages(packager.projectDir, electronPlatformName, archName(arch));
  if (missing.length > 0) {
    throw new Error(`${missing.join(", ")} not installed. Build on a ${electronPlatformName}-${archName(arch)} host after npm ci.`);
  }
}
