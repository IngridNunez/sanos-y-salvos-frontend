import { useEffect, useState } from "react";
import { obtenerZonasCalientes } from "@/api/zonasCalientes";

export function useZonasCalientes(tipoReporte = null, umbral = 1, activo = true) {
  const [zonas, setZonas] = useState([]);

  useEffect(() => {
    if (!activo) return undefined;
    let vigente = true;

    obtenerZonasCalientes(tipoReporte, umbral)
      .then((data) => {
        if (vigente) setZonas(data);
      })
      .catch(() => {
        if (vigente) setZonas([]);
      });

    return () => {
      vigente = false;
    };
  }, [tipoReporte, umbral, activo]);

  return { zonas };
}
