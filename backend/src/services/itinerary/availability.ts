import type { Place, OpeningHours } from "../../types.js";
import { parseTime } from "../../utils/time.js";

// Checks if a place can be visited within the given time constraints.
export function canVisitPlace(
  place: Place,
  arrivalTime: number,
  departureTime: number,
  dayOfWeek?: keyof OpeningHours
): boolean {
  if (!dayOfWeek || !place.opening_hours) {
    return true;
  }

  const hours = place.opening_hours[dayOfWeek];
  if (!hours || hours.toLowerCase() === "closed") {
    return false;
  }

  const [openTime, closeTime] = hours.split("-");
  if (!openTime || !closeTime) {
    return true;
  }

  const openMinutes = parseTime(openTime);
  const closeMinutes = parseTime(closeTime);

  return arrivalTime >= openMinutes && departureTime <= closeMinutes;
}
