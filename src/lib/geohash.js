const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";

// Bordes de la celda: [[sur, oeste], [norte, este]]
export function limitesGeohash(geohash) {
  let esLongitud = true;
  const lat = [-90, 90];
  const lon = [-180, 180];

  for (const letra of geohash) {
    const idx = BASE32.indexOf(letra);
    if (idx === -1) throw new Error(`Geohash inválido: ${geohash}`);

    for (let mask = 16; mask > 0; mask >>= 1) {
      const rango = esLongitud ? lon : lat;
      const medio = (rango[0] + rango[1]) / 2;
      if (idx & mask) rango[0] = medio;
      else rango[1] = medio;
      esLongitud = !esLongitud;
    }
  }

  return [[lat[0], lon[0]], [lat[1], lon[1]]];
}
