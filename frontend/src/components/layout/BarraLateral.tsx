import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";

type SidebarIconName =
  | "dashboard"
  | "orders"
  | "products"
  | "stock"
  | "alerts"
  | "demand"
  | "reports"
  | "users";

type SidebarLink = {
  to: string;
  label: string;
  icon: SidebarIconName;
};

const baseLinks: SidebarLink[] = [
  { to: "/dashboard", label: "Panel principal", icon: "dashboard" },
  { to: "/orders", label: "Pedidos y reservas", icon: "orders" },
  { to: "/products", label: "Productos", icon: "products" },
  { to: "/stock", label: "Stock", icon: "stock" },
  { to: "/alerts", label: "Alertas", icon: "alerts" },
  { to: "/demand", label: "Prediccion demanda", icon: "demand" },
  { to: "/reports", label: "Reportes", icon: "reports" }
];

const iconPaths: Record<SidebarIconName, string[]> = {
  dashboard: [
    "M3 3h8v8H3z",
    "M14 3h7v5h-7z",
    "M14 11h7v10h-7z",
    "M3 14h8v7H3z"
  ],
  orders: [
    "M8 4H5v17h14V4h-3",
    "M9 3h6v4H9z",
    "M9 12h6",
    "M9 16h6"
  ],
  products: [
    "m4 7 8-4 8 4v10l-8 4-8-4z",
    "m4 7 8 4 8-4",
    "M12 11v10"
  ],
  stock: [
    "m3 7 9-4 9 4-9 4z",
    "m3 12 9 5 9-5",
    "m3 17 9 5 9-5"
  ],
  alerts: [
    "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9",
    "M10 21h4"
  ],
  demand: [
    "M3 3v18h18",
    "M8 16v-4",
    "M13 16V8",
    "M18 16v-7"
  ],
  reports: [
    "M6 3h9l4 4v14H6z",
    "M14 3v5h5",
    "M9 12h7",
    "M9 16h7"
  ],
  users: [
    "M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2",
    "M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    "M20 21v-2a4 4 0 0 0-3-3.87",
    "M16 3.13a4 4 0 0 1 0 7.75"
  ]
};

export function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDesktopSidebarExpanded, setIsDesktopSidebarExpanded] = useState(false);
  const links =
    user?.rol.nombreRol === "Administrador"
      ? [...baseLinks, { to: "/users", label: "Usuarios", icon: "users" as const }]
      : baseLinks;

  useEffect(() => {
    setIsMenuOpen(false);
    setIsDesktopSidebarExpanded(false);
  }, [location.pathname]);

  return (
    <aside
      className={`${isMenuOpen ? "sidebar sidebar--open" : "sidebar"}${
        isDesktopSidebarExpanded ? " sidebar--desktop-expanded" : ""
      }`}
      onMouseEnter={() => setIsDesktopSidebarExpanded(true)}
      onMouseLeave={() => setIsDesktopSidebarExpanded(false)}
    >
      <div className="sidebar__top">
        <div aria-label="Masas y Empanadas Santa Emma" className="sidebar__brand">
          <img alt="Masas y Empanadas Santa Emma" src="/logo-santa-emma-limpio.png" />
        </div>
        <button
          aria-expanded={isMenuOpen}
          className="sidebar__toggle"
          type="button"
          onClick={() => setIsMenuOpen((current) => !current)}
        >
          Menu
        </button>
      </div>

      <nav className="sidebar__nav" aria-label="Navegacion principal">
        {links.map((link) => (
          <NavLink
            className={({ isActive }) =>
              isActive ? "sidebar__link sidebar__link--active" : "sidebar__link"
            }
            key={link.to}
            to={link.to}
            onClick={() => {
              setIsMenuOpen(false);
              setIsDesktopSidebarExpanded(false);
            }}
          >
            <svg
              aria-hidden="true"
              className="sidebar__icon"
              focusable="false"
              viewBox="0 0 24 24"
            >
              {iconPaths[link.icon].map((path) => (
                <path d={path} key={path} />
              ))}
            </svg>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__footer">
        Acceso interno
        <strong>Administrador / Trabajador</strong>
      </div>
    </aside>
  );
}
