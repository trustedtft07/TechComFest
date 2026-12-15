export type Coordinates = { latitude: number; longitude: number };

const GPS_TIMEOUT_MS = 6000;

export function readDeviceCoordinates(fallback: Coordinates): Promise<Coordinates> {
  if (!("geolocation" in navigator)) return Promise.resolve(fallback);

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      () => resolve(fallback),
      { timeout: GPS_TIMEOUT_MS }
    );
  });
}
