import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { MapContainer, TileLayer, Marker, Popup, Circle, Rectangle, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "@/lib/leafletSetup";
import { createPetIcon, createUserLocationIcon, STATUS_COLORS } from "./petIcon";
import { useZonasCalientes, INTERVALO_ZONAS_MS } from "@/hooks/useZonasCalientes";
import { useAuth } from "@/context/AuthContext";
import { limitesGeohash } from "@/lib/geohash";

// Centro por defecto: región de Valparaíso, donde vive todo el dataset de
// ejemplo. Cuando haya reportes reales, conviene centrar según la comuna
// del usuario o el primer resultado en vez de este valor fijo.
const DEFAULT_CENTER = [-33.03, -71.55];
const DEFAULT_ZOOM = 11;

// Radio de alerta del MVP (ver ms-alertas: POST /alertas crea una alerta con
// este mismo radio recomendado alrededor del punto reportado) — se dibuja
// solo para reportes activos, una reunificación ya no genera alerta.
const RADIO_ALERTA_METROS = 1500;

export default function PetsMap({ pets, userLocation, radioBusquedaKm, mostrarZonasCalientes = false }) {
  const navigate = useNavigate();
  const { version } = useAuth();
  const [showAlertRadius, setShowAlertRadius] = useState(true);
  const [showZonasCalientes, setShowZonasCalientes] = useState(true);
  const { zonas } = useZonasCalientes(null, 1, mostrarZonasCalientes, mostrarZonasCalientes ? INTERVALO_ZONAS_MS : null);

  const center = useMemo(() => {
    if (userLocation) return [userLocation.lat, userLocation.lng];
    if (pets.length === 0) return DEFAULT_CENTER;
    const lat = pets.reduce((sum, p) => sum + p.lat, 0) / pets.length;
    const lng = pets.reduce((sum, p) => sum + p.lng, 0) / pets.length;
    return [lat, lng];
  }, [pets, userLocation]);

  const celdas = useMemo(() => {
    const maximo = Math.max(1, ...zonas.map((z) => z.conteo));
    return zonas.flatMap((zona) => {
      let limites;
      try {
        limites = limitesGeohash(zona.geohash);
      } catch {
        return [];
      }
      const [[sur, oeste], [norte, este]] = limites;
      const encontrado = zona.tipoReporte === "ENCONTRADO";
      // la de encontradas se dibuja más chica para que se vean las dos cuando comparten celda
      const dLat = encontrado ? (norte - sur) * 0.2 : 0;
      const dLng = encontrado ? (este - oeste) * 0.2 : 0;
      return [{
        clave: `${zona.geohash}-${zona.tipoReporte}`,
        bounds: [[sur + dLat, oeste + dLng], [norte - dLat, este - dLng]],
        color: STATUS_COLORS[encontrado ? "encontrada" : "extraviada"],
        opacidad: 0.2 + 0.5 * (zona.conteo / maximo),
        etiqueta: encontrado ? "Encontradas" : "Extraviadas",
        conteo: zona.conteo,
      }];
    });
  }, [zonas]);

  return (
    <div className="rounded-3xl overflow-hidden shadow-sm relative isolate" style={{ height: 480 }}>
      {version >= 2 && (<div className="absolute z-[1000] top-3 right-3 bg-white/95 backdrop-blur rounded-2xl shadow-md flex flex-col gap-2 p-3">
        <label className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showAlertRadius}
            onChange={(e) => setShowAlertRadius(e.target.checked)}
          />
          Zona de alerta (1,5 km)
        </label>
        {mostrarZonasCalientes && (<label className="text-xs font-semibold text-[var(--color-text)] flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showZonasCalientes}
            onChange={(e) => setShowZonasCalientes(e.target.checked)}
          />
          Zonas calientes
        </label>)}
      </div>)}

      <MapContainer
        center={center}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {userLocation && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={createUserLocationIcon()}>
              <Popup>Tú estás aquí</Popup>
            </Marker>
            {radioBusquedaKm && (
              <Circle
                center={[userLocation.lat, userLocation.lng]}
                radius={radioBusquedaKm * 1000}
                pathOptions={{ color: "#3B82F6", fillColor: "#3B82F6", fillOpacity: 0.04, weight: 1, dashArray: "6 6" }}
              />
            )}
          </>
        )}

        {mostrarZonasCalientes && showZonasCalientes && celdas.map((celda) => (
          <Rectangle
            key={celda.clave}
            bounds={celda.bounds}
            pathOptions={{ color: celda.color, fillColor: celda.color, fillOpacity: celda.opacidad, weight: 1 }}
          >
            <Tooltip sticky>
              <div className="text-xs font-semibold">
                {celda.etiqueta}: {celda.conteo} {celda.conteo === 1 ? "reporte activo" : "reportes activos"}
              </div>
            </Tooltip>
          </Rectangle>
        ))}

        {pets.map((pet) => (
          <div key={pet.id}>
            {version >= 2 && showAlertRadius && pet.status !== "reunificada" && (
              <Circle
                center={[pet.lat, pet.lng]}
                radius={RADIO_ALERTA_METROS}
                pathOptions={{
                  color: STATUS_COLORS[pet.status],
                  fillColor: STATUS_COLORS[pet.status],
                  fillOpacity: 0.06,
                  weight: 1,
                }}
              />
            )}
            <Marker
              position={[pet.lat, pet.lng]}
              icon={createPetIcon(pet)}
              eventHandlers={{ click: () => navigate(`/mascota/${pet.id}`) }}
            >
              <Popup>
                <div className="flex gap-2 items-center min-w-[160px]">
                  <img
                    src={pet.photo}
                    alt={pet.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <div className="font-bold text-sm text-[var(--color-text)]">{pet.name}</div>
                    <div className="text-xs text-[var(--color-muted)]">{[pet.sector, pet.comuna].filter(Boolean).join(", ")}</div>
                  </div>
                </div>
              </Popup>
            </Marker>
          </div>
        ))}
      </MapContainer>
    </div>
  );
}
