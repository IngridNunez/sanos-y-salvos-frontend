import { useEffect, useState } from "react";
import { obtenerZonasCalientes } from "@/api/zonasCalientes";

export const INTERVALO_ZONAS_MS = 15000;

// con intervaloMs vuelve a consultar solo, para que las zonas se actualicen sin recargar la página
export function useZonasCalientes(tipoReporte = null, umbral = 1, activo = true, intervaloMs = null) {
  const [zonas, setZonas] = useState([]);
  const [actualizadoEn, setActualizadoEn] = useState(null);

  useEffect(() => {
    if (!activo) return undefined;
    let vigente = true;

    const cargar = () => obtenerZonasCalientes(tipoReporte, umbral)
      .then((data) => {
        if (!vigente) return;
        setZonas(data);
        setActualizadoEn(new Date());
      })
      .catch(() => {
        // un fallo puntual al refrescar no vacía lo que ya se estaba mostrando
        if (vigente && !intervaloMs) setZonas([]);
      });

    cargar();
    const temporizador = intervaloMs ? setInterval(cargar, intervaloMs) : null;

    return () => {
      vigente = false;
      if (temporizador) clearInterval(temporizador);
    };
  }, [tipoReporte, umbral, activo, intervaloMs]);

  return { zonas, actualizadoEn };
}
