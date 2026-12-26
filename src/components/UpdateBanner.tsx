import { applyUpdate, dismissUpdate, useUpdateReady } from "../pwa/update";

export function UpdateBanner() {
  const ready = useUpdateReady();
  if (!ready) return null;

  return (
    <div className="update-banner" role="status">
      <span>A new version of Tally is ready.</span>
      <button className="update-now" onClick={applyUpdate}>
        Update now
      </button>
      <button className="update-later" onClick={dismissUpdate}>
        Later
      </button>
    </div>
  );
}
