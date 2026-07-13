import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { Button } from "../ui/Boton";

const routeTitles: Record<string, string> = {
  "/dashboard": "Panel principal / Dashboard operativo",
  "/orders": "Pedidos y reservas",
  "/orders/new": "Registro de pedido o reserva",
  "/products": "Gestion de productos",
  "/stock": "Control de stock",
  "/alerts": "Alertas operativas",
  "/demand": "Prediccion de demanda",
  "/reports": "Reporte diario",
  "/users": "Gestion de usuarios",
  "/unauthorized": "Acceso no autorizado"
};

function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/orders/") && pathname !== "/orders/new") {
    return "Detalle de pedido";
  }

  return routeTitles[pathname] ?? "Sistema Web Santa Emma";
}

export function Header() {
  const { logout, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="header">
      <div>
        <strong className="header__system">Sistema Web Santa Emma</strong>
        <span className="header__page">{getPageTitle(location.pathname)}</span>
      </div>

      <div className="header__actions">
        <span className="header__user">
          {user?.rol.nombreRol}: {user?.nombre}
        </span>
        <Button variant="secondary" onClick={handleLogout}>
          Salir
        </Button>
      </div>
    </header>
  );
}
