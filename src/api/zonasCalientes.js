const API_URL = import.meta.env.VITE_API_URL ?? "";

export async function obtenerZonasCalientes(tipoReporte = null, umbral = null) {
  const params = new URLSearchParams();
  if (tipoReporte) params.append("tipoReporte", tipoReporte);
  if (umbral) params.append("umbral", umbral);

  const queryString = params.toString();
  const url = queryString ? `${API_URL}/api/v1/mascotas/zonas-calientes?${queryString}` : `${API_URL}/api/v1/mascotas/zonas-calientes`;

  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) {
    throw new Error(`Error fetching zonas calientes: ${response.statusText}`);
  }

  const zonas = await response.json();
  return zonas || [];
}
