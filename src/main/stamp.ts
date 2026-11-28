/** A sortable, collision-resistant name for session folders and backups. */
export function stamp(): string {
  return `${new Date().toISOString().replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 6)}`;
}
