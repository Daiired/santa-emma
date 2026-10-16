import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/Boton";
import { Input } from "../components/ui/Campo";
import { useAuth } from "../hooks/useAuth";

type LocationState = {
  from?: {
    pathname?: string;
  };
};

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const state = location.state as LocationState | null;
  const redirectTo = state?.from?.pathname ?? "/dashboard";

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!correo.trim() || !contrasena.trim()) {
      setError("Ingresa correo y contrasena para continuar.");
      return;
    }

    setIsSubmitting(true);

    try {
      await login({
        correo,
        contrasena
      });
      navigate(redirectTo, { replace: true });
    } catch (loginError) {
      const message =
        loginError instanceof Error
          ? loginError.message
          : "No se pudo iniciar sesion";

      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-card__brand">
          <img
            alt="Masas y Empanadas Santa Emma"
            src="/logo-santa-emma-limpio.png"
          />
        </div>

        <div>
          <p className="eyebrow">Acceso interno</p>
          <h1 id="login-title">Sistema Web Santa Emma</h1>
          <p className="login-card__description">
            Ingresa con tus credenciales para gestionar pedidos, stock,
            reportes y alertas del local.
          </p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <Input
            autoComplete="email"
            label="Correo"
            name="correo"
            onChange={(event) => setCorreo(event.target.value)}
            placeholder="admin@santaemma.cl"
            type="email"
            value={correo}
          />

          <Input
            autoComplete="current-password"
            label="Contrasena"
            name="contrasena"
            onChange={(event) => setContrasena(event.target.value)}
            placeholder="Ingresa tu contrasena"
            type="password"
            value={contrasena}
          />

          {error ? <p className="form-error">{error}</p> : null}

          <Button disabled={isSubmitting} type="submit">
            {isSubmitting ? "Ingresando..." : "Ingresar"}
          </Button>
        </form>
      </section>
    </main>
  );
}
