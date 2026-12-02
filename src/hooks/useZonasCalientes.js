import { useEffect, useState } from "react";
import { obtenerZonasCalientes } from "@/api/zonasCalientes";

export function useZonasCalientes(tipoReporte = null, umbral = 1) {
  const [zonas, setZonas] = useState([]);

  useEffect(() => {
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
  }, [tipoReporte, umbral]);

  return { zonas };
}
