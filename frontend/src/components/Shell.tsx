import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Kanban,
  CircleDollarSign,
  Users,
  Building2,
  Moon,
  Sun,
} from "lucide-react";
import { applyTheme, getInitialTheme, setTheme, toggleTheme, type Theme } from "../lib/theme";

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
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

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

  function handleToggle() {
    const next = toggleTheme(theme);
    setTheme(next);
    setThemeState(next);
  }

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
        <button
          type="button"
          className="theme-toggle"
          onClick={handleToggle}
          aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          title={theme === "light" ? "Dark mode" : "Light mode"}
        >
          {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
        </button>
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
