const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";

export function decodificarGeohash(geohash) {
  let isLon = true;
  let lat = [-90, 90];
  let lon = [-180, 180];

  for (let i = 0; i < geohash.length; i++) {
    const idx = BASE32.indexOf(geohash[i]);
    if (idx === -1) throw new Error(`Geohash inválido: ${geohash}`);

    for (let mask = 16; mask > 0; mask >>= 1) {
      if (isLon) {
        const mid = (lon[0] + lon[1]) / 2;
        if (idx & mask) lon[0] = mid;
        else lon[1] = mid;
      } else {
        const mid = (lat[0] + lat[1]) / 2;
        if (idx & mask) lat[0] = mid;
        else lat[1] = mid;
      }
      isLon = !isLon;
    }
  }

  return {
    lat: (lat[0] + lat[1]) / 2,
    lng: (lon[0] + lon[1]) / 2,
  };
}
