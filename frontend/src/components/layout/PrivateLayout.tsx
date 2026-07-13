import { Outlet } from "react-router-dom";

import { Header } from "./Encabezado";
import { Sidebar } from "./BarraLateral";

export function PrivateLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-shell__content">
        <Header />
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
