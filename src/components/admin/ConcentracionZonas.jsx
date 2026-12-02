import { useMemo } from "react";
import { limitesGeohash } from "@/lib/geohash";
import { useZonasCalientes, INTERVALO_ZONAS_MS } from "@/hooks/useZonasCalientes";

const MAX_ZONAS_VISIBLES = 8;
// ms-mascotas entrega la ubicación redondeada a 2 decimales (~1 km) por privacidad: un reporte puede
// quedar apenas fuera de su celda, así que al buscarlo se amplían los bordes por ese error de redondeo
const MARGEN_REDONDEO_GRADOS = 0.006;

// nombre legible de la zona: la comuna más frecuente entre los reportes que caen dentro de la celda
function nombreZona(geohash, pets) {
  let limites;
  try {
    limites = limitesGeohash(geohash);
  } catch {
    return "Zona sin identificar";
  }
  const [[sur, oeste], [norte, este]] = limites;
  const comunas = new Map();
  pets.forEach((p) => {
    if (p.lat == null || p.lng == null || !p.comuna) return;
    if (p.lat < sur - MARGEN_REDONDEO_GRADOS || p.lat > norte + MARGEN_REDONDEO_GRADOS) return;
    if (p.lng < oeste - MARGEN_REDONDEO_GRADOS || p.lng > este + MARGEN_REDONDEO_GRADOS) return;
    comunas.set(p.comuna, (comunas.get(p.comuna) ?? 0) + 1);
  });
  const [mejor] = [...comunas.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  return mejor ? `Sector de ${mejor}` : "Zona sin reportes visibles";
}

function Cifra({ valor, etiqueta }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border)] px-4 py-3">
      <p className="text-2xl font-black text-[var(--color-text)]">{valor}</p>
      <p className="text-xs text-[var(--color-muted)]">{etiqueta}</p>
    </div>
  );
}

export default function ConcentracionZonas({ pets }) {
  const { zonas, actualizadoEn } = useZonasCalientes(null, 1, true, INTERVALO_ZONAS_MS);

  const { filas, totalExtraviadas, totalEncontradas } = useMemo(() => {
    const porCelda = new Map();
    zonas.forEach((z) => {
      const fila = porCelda.get(z.geohash) ?? { geohash: z.geohash, extraviadas: 0, encontradas: 0 };
      if (z.tipoReporte === "ENCONTRADO") fila.encontradas += z.conteo;
      else fila.extraviadas += z.conteo;
      porCelda.set(z.geohash, fila);
    });
    const lista = [...porCelda.values()]
      .map((f) => ({ ...f, total: f.extraviadas + f.encontradas, nombre: nombreZona(f.geohash, pets) }))
      .sort((a, b) => b.total - a.total);

    // varias celdas pueden quedar en la misma comuna: se numeran para distinguirlas
    const repeticiones = new Map();
    lista.forEach((f) => repeticiones.set(f.nombre, (repeticiones.get(f.nombre) ?? 0) + 1));
    const usados = new Map();
    lista.forEach((f) => {
      if (repeticiones.get(f.nombre) < 2) return;
      const numero = (usados.get(f.nombre) ?? 0) + 1;
      usados.set(f.nombre, numero);
      f.nombre = `${f.nombre} (${numero})`;
    });

    return {
      filas: lista,
      totalExtraviadas: lista.reduce((suma, f) => suma + f.extraviadas, 0),
      totalEncontradas: lista.reduce((suma, f) => suma + f.encontradas, 0),
    };
  }, [zonas, pets]);

  const maximo = Math.max(1, ...filas.map((f) => f.total));
  const visibles = filas.slice(0, MAX_ZONAS_VISIBLES);

  return (
    <section className="mt-6 rounded-3xl bg-white shadow-sm p-5 sm:p-7" aria-label="Concentración de reportes por zona">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h3 className="font-black text-lg text-[var(--color-text)]">Concentración de reportes por zona</h3>
          <p className="text-sm text-[var(--color-muted)]">
            Se actualiza sola a medida que llegan reportes nuevos, sin recargar la página.
          </p>
        </div>
        <p className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-secondary)] opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--color-secondary)]" />
          </span>
          {actualizadoEn ? `En vivo · actualizado a las ${actualizadoEn.toLocaleTimeString("es-CL")}` : "Conectando…"}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <Cifra valor={filas.length} etiqueta="Zonas con reportes" />
        <Cifra valor={totalExtraviadas} etiqueta="Extraviadas activas" />
        <Cifra valor={totalEncontradas} etiqueta="Encontradas activas" />
      </div>

      {visibles.length === 0 ? (
        <p className="text-sm text-[var(--color-muted)] py-4 text-center">Aún no hay zonas con reportes activos.</p>
      ) : (
        <ul className="space-y-4">
          {visibles.map((fila) => (
            <li key={fila.geohash}>
              <div className="flex items-baseline justify-between gap-3 mb-1">
                <span className="text-sm font-semibold text-[var(--color-text)]">{fila.nombre}</span>
                <span className="text-xs text-[var(--color-muted)]">
                  {fila.extraviadas} extraviadas · {fila.encontradas} encontradas
                </span>
              </div>
              <div
                className="flex h-3 overflow-hidden rounded-full bg-[var(--color-border)]"
                style={{ width: `${Math.max(8, (fila.total / maximo) * 100)}%` }}
              >
                <div style={{ width: `${(fila.extraviadas / fila.total) * 100}%`, background: "var(--color-primary)" }} />
                <div style={{ width: `${(fila.encontradas / fila.total) * 100}%`, background: "var(--color-secondary)" }} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {filas.length > MAX_ZONAS_VISIBLES && (
        <p className="mt-4 text-xs text-[var(--color-muted)]">
          Se muestran las {MAX_ZONAS_VISIBLES} zonas con más reportes de {filas.length}.
        </p>
      )}
    </section>
  );
}
