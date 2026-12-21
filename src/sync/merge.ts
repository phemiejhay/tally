// Decides whether a record that arrived from the server should replace what's on this device.
export function shouldApply(
  mutable: boolean,
  local: { updatedAt: number } | undefined,
  incoming: { updatedAt: number },
): boolean {
  if (!local) return true; // new to this device
  if (!mutable) return false; // ledger rows never change once written
  return incoming.updatedAt >= local.updatedAt; // last edit wins; a tie goes to the server's copy
}
