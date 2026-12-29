import type { Place, OpeningHours } from "../../types.js";
import { computeScore } from "../scoring/index.js";
import { formatTime } from "../../utils/time.js";
import { getTransitTimeMinutes } from "../../utils/geo.js";
import { canVisitPlace } from "./availability.js";

// Structure of a previously visited stop in the itinerary.
// E.g. "Eiffel Tower", 09:00-10:30, 15 min transit (to get there from the previous stop), ...
export type PlannedStop = {
  place: string;
  category: string;
  start: string;
  end: string;
  transit: number;
  latitude: number;
  longitude: number;
};

// Structure of the current search state during itinerary planning.
// Contains the current partial itinerary, the remaining places to consider, and the current time and location.
export type SearchState = {
  stops: PlannedStop[];
  selectedPlaces: Place[];
  remainingPlaces: Place[];
  currentTime: number;
  currentLat: number;
  currentLon: number;
  lastPlace: Place | null;
  score: number;
};

// Structure of the current candidate place being considered for addition to the itinerary.
export type Candidate = {
  place: Place;
  transit: number;
  arrivalTime: number;
  departureTime: number;
  score: number;
};

// Initialises a new search state with the given parameters, starting with an empty itinerary
// and starting from users current location or the first place in the list if no starting location is provided.
export function createInitialState(
  places: Place[],
  startTime: number,
  startingLat?: number,
  startingLon?: number
): SearchState {
  return {
    stops: [],
    selectedPlaces: [],
    remainingPlaces: [...places],
    currentTime: startTime,
    currentLat: startingLat ?? Number(places[0]?.latitude ?? 0),
    currentLon: startingLon ?? Number(places[0]?.longitude ?? 0),
    lastPlace: null,
    score: 0,
  };
}

// Returns list of all remaining places that can be visited within the given time constraints, 
// sorted by their computed scores.
export function getCandidates(
  state: SearchState,
  endTime: number,
  interests: string[],
  dayOfWeek?: keyof OpeningHours
): Candidate[] {
  const candidates: Candidate[] = [];

  for (const place of state.remainingPlaces) {
    const transit = getTransitTimeMinutes(
      state.currentLat,
      state.currentLon,
      Number(place.latitude),
      Number(place.longitude)
    );

    const arrivalTime = state.currentTime + transit;
    const departureTime = arrivalTime + place.avg_visit_duration;

    if (departureTime > endTime) continue;
    if (!canVisitPlace(place, arrivalTime, departureTime, dayOfWeek)) continue;

    const score = computeScore(place, {
      interests,
      currentTime: arrivalTime,
      transitMinutes: transit,
      lastPlace: state.lastPlace,
      selectedPlaces: state.selectedPlaces,
    });

    candidates.push({ place, transit, arrivalTime, departureTime, score });
  }

  return candidates.sort((a, b) => b.score - a.score);
}

// Adds a candidate place to the current search state, 
// updating the itinerary, current time and location, and score accordingly.
export function expandState(state: SearchState, candidate: Candidate): SearchState {
  const { place, transit, arrivalTime, departureTime, score } = candidate;

  const nextStop: PlannedStop = {
    place: place.name,
    category: place.category,
    start: formatTime(arrivalTime),
    end: formatTime(departureTime),
    transit,
    latitude: Number(place.latitude),
    longitude: Number(place.longitude),
  };

  return {
    stops: [...state.stops, nextStop],
    selectedPlaces: [...state.selectedPlaces, place],
    remainingPlaces: state.remainingPlaces.filter((p) => p.id !== place.id),
    currentTime: departureTime,
    currentLat: Number(place.latitude),
    currentLon: Number(place.longitude),
    lastPlace: place,
    score: state.score + score,
  };
}
