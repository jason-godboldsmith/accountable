import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { LayoutDashboard, Kanban, CircleDollarSign, Users, Building2 } from "lucide-react";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/pipeline", label: "Pipeline", icon: Kanban },
  { to: "/deals", label: "Deals", icon: CircleDollarSign },
  { to: "/contacts", label: "Contacts", icon: Users },
  { to: "/organizations", label: "Orgs", icon: Building2, full: "Organizations" },
];

export default function Shell() {
  const location = useLocation();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const response = await fetch("/api/meta");
        setOffline(!response.ok);
      } catch {
        setOffline(true);
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  const current = links.find((link) =>
    link.to === "/dashboard"
      ? location.pathname === "/dashboard"
      : location.pathname.startsWith(link.to)
  );

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo" aria-hidden="true">
          <span className="logo-mark">A</span>
        </div>
        <nav>
          {links.map((link) => {
            const Icon = link.icon;
            const active = current === link;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`nav-item${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                title={link.full ?? link.label}
              >
                <Icon aria-hidden="true" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="content">
        {offline && (
          <div className="banner" role="alert">
            Can't reach Accountable. Check that <code>npm run dev</code> is still running, then
            refresh.
          </div>
        )}
        <Outlet />
      </div>
    </div>
  );
}
