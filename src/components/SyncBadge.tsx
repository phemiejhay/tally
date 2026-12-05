import { useOnlineStatus } from "../hooks/useOnlineStatus";

export function SyncBadge() {
  const online = useOnlineStatus();

  return (
    <div className={"sync" + (online ? "" : " off")} role="status">
      <i />
      <span>{online ? "Online" : "Offline"}</span>
    </div>
  );
}
