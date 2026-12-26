// By default a browser may delete a site's data when the phone runs low on space.
// Asking for "persistent" storage protects the shop's records from that.
export function requestPersistentStorage(): void {
  if (!navigator.storage?.persist) return;

  navigator.storage
    .persisted()
    .then((already) => (already ? true : navigator.storage.persist()))
    .catch(() => {});
}
