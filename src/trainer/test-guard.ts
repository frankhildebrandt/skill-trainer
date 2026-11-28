import { changedSinceBase, restoreFromBase, type Isolation } from "./isolate";

const TEST_FILE = /(?:\.test\.|\.spec\.|_test\.)[^/]+$/;
const TEST_DIR = /(?:^|\/)(?:test|tests|__tests__|spec)\//;

/** True for paths that follow common test file or test folder conventions. */
export function isTestPath(file: string): boolean {
  return TEST_FILE.test(file) || TEST_DIR.test(file);
}

/**
 * Restores test files the agent modified or deleted to the copy's base snapshot, so
 * a run cannot pass by weakening the project's tests. New test files stay. Paths at
 * or below an `excluded` prefix (the placed skill folders) are left alone.
 * Returns the restored paths.
 */
export async function restoreTestFiles(iso: Isolation, excluded: string[]): Promise<string[]> {
  const tampered = (await changedSinceBase(iso)).filter(
    (file) => isTestPath(file) && !excluded.some((prefix) => file === prefix || file.startsWith(`${prefix}/`)),
  );
  if (tampered.length > 0) await restoreFromBase(iso, tampered);
  return tampered;
}
