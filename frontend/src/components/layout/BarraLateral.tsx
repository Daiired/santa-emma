import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";

const baseLinks = [
  { to: "/dashboard", label: "Panel principal" },
  { to: "/orders", label: "Pedidos y reservas" },
  { to: "/products", label: "Productos" },
  { to: "/stock", label: "Stock" },
  { to: "/alerts", label: "Alertas" },
  { to: "/demand", label: "Prediccion demanda" },
  { to: "/reports", label: "Reportes" }
];

export function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const links =
    user?.rol.nombreRol === "Administrador"
      ? [...baseLinks, { to: "/users", label: "Usuarios" }]
      : baseLinks;

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  return (
    <aside className={isMenuOpen ? "sidebar sidebar--open" : "sidebar"}>
      <div className="sidebar__top">
        <div className="sidebar__brand">
          <span>Masas y Empanadas</span>
          <strong>Santa Emma</strong>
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
            onClick={() => setIsMenuOpen(false)}
          >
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
