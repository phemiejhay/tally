import { NavLink, Outlet, useLocation } from "react-router-dom";
import { NAV } from "../app/nav";
import { SyncBadge } from "./SyncBadge";

function NavLinks() {
  return (
    <>
      {NAV.map(({ path, label, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          end={path === "/"}
          className={({ isActive }: { isActive: boolean }) =>
            isActive ? "on" : ""
          }
        >
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const current = NAV.find((n) =>
    n.path === "/" ? pathname === "/" : pathname.startsWith(n.path),
  );

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <svg
            viewBox="0 0 28 28"
            width="28"
            height="28"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M7 5v18M12 5v18M17 5v18M22 5v18M3 20L26 8" />
          </svg>
          Tally
        </div>
        <nav aria-label="Main">
          <NavLinks />
        </nav>
      </aside>

      <div className="main">
        <header className="top">
          <div>
            <h1>{current?.label ?? "Tally"}</h1>
            <small>Daddy Johnson Stores</small>
          </div>
          <SyncBadge />
        </header>

        <div className="view">
          <Outlet />
        </div>
      </div>

      <nav className="tabs" aria-label="Main">
        <NavLinks />
      </nav>
    </div>
  );
}
