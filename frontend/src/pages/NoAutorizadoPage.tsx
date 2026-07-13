import { Link } from "react-router-dom";

import { Card } from "../components/ui/Tarjeta";

export function UnauthorizedPage() {
  return (
    <div className="center-page">
      <Card className="message-card">
        <p className="eyebrow">Permisos insuficientes</p>
        <h1>Acceso no autorizado</h1>
        <p>
          Tu perfil no tiene permisos para ingresar a esta seccion del sistema.
        </p>
        <Link className="button button--primary" to="/dashboard">
          Volver al panel principal
        </Link>
      </Card>
    </div>
  );
}
