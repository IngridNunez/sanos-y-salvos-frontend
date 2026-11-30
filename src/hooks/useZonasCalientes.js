import { useEffect, useState } from "react";
import { obtenerZonasCalientes } from "@/api/zonasCalientes";

export function useZonasCalientes(tipoReporte = null, umbral = 1) {
  const [zonas, setZonas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    obtenerZonasCalientes(tipoReporte, umbral)
      .then((data) => {
        setZonas(data);
      })
      .catch((err) => {
        setError(err.message);
        setZonas([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [tipoReporte, umbral]);

  return { zonas, loading, error };
}
