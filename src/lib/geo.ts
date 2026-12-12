const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

export function checkProjectRadius(
  programLat: number,
  programLng: number,
  reportLat: number,
  reportLng: number,
  maxRadiusMeters = 250
): { distanceMeters: number; isWithinRadius: boolean } {
  const distanceMeters = calculateDistanceMeters(
    programLat,
    programLng,
    reportLat,
    reportLng
  );
  return {
    distanceMeters,
    isWithinRadius: distanceMeters <= maxRadiusMeters,
  };
}
