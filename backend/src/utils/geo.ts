/**
 * Estimate driving time using straight-line distance.
 * Assumes an average speed of 20 mph and a route detour factor.
 */
export function getTransitTimeMinutes(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const EARTH_RADIUS_KM = 6371;
  const AVERAGE_SPEED_MPH = 20;
  const ROUTE_DETOUR_FACTOR = 1.3;

  const toRadians = (degrees: number) =>
    (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c =
    2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const straightLineDistanceKm = EARTH_RADIUS_KM * c;
  const estimatedRoadDistanceKm =
    straightLineDistanceKm * ROUTE_DETOUR_FACTOR;

  const distanceMiles = estimatedRoadDistanceKm * 0.621371;
  const drivingMinutes = (distanceMiles / AVERAGE_SPEED_MPH) * 60;

  return Math.max(2, Math.ceil(drivingMinutes));
}