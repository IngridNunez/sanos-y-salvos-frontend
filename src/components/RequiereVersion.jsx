import { Navigate } from "react-router";
import { useAuth } from "@/context/AuthContext";

/* Deja pasar solo a quien tiene la versión mínima de la experiencia; a los demás los manda al inicio. */
export default function RequiereVersion({ minima, children }) {
  const { version, cargandoSesion } = useAuth();

  if (cargandoSesion) return null;
  if (version < minima) return <Navigate to="/" replace />;
  return children;
}
