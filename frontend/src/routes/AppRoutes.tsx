import { Navigate, Route, Routes } from "react-router-dom";

import { AlertsPage } from "../pages/AlertasPage";
import { PrivateLayout } from "../components/layout/PrivateLayout";
import { DashboardPage } from "../pages/PanelPage";
import { DemandPage } from "../pages/DemandaPage";
import { LoginPage } from "../pages/IniciarSesionPage";
import { NewOrderPage } from "../pages/NuevoPedidoPage";
import { OrderDetailPage } from "../pages/DetallePedidoPage";
import { OrdersPage } from "../pages/PedidosPage";
import { ProductsPage } from "../pages/ProductosPage";
import { ReportsPage } from "../pages/ReportesPage";
import { StockPage } from "../pages/InventarioPage";
import { UnauthorizedPage } from "../pages/NoAutorizadoPage";
import { UsersPage } from "../pages/UsuariosPage";
import { ProtectedRoute } from "./ProtectedRoute";
import { RoleRoute } from "./RoleRoute";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<PrivateLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/new" element={<NewOrderPage />} />
          <Route path="/orders/:orderId/edit" element={<NewOrderPage />} />
          <Route path="/orders/:orderId" element={<OrderDetailPage />} />
          <Route element={<RoleRoute allowedRoles={["Administrador"]} />}>
            <Route path="/products" element={<ProductsPage />} />
          </Route>
          <Route path="/stock" element={<StockPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/demand" element={<DemandPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route element={<RoleRoute allowedRoles={["Administrador"]} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
        </Route>
      </Route>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
