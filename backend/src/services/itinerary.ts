
import type { Place, OpeningHours } from "../types.js";
import {
  computeScore,
  getDayBalanceBonus,
  getPotentialInterestCoverageScore,
} from "./scoring/index.js";
import { formatTime, parseTime } from "../utils/time.js";
import { getTransitTimeMinutes } from "../utils/geo.js";

const BEAM_WIDTH = 40;
const MAX_STOPS = 12;

type PlannedStop = {
  place: string;
  category: string;
  start: string;
  end: string;
  transit: number;
  latitude: number;
  longitude: number;
};

type SearchState = {
  stops: PlannedStop[];
  selectedPlaces: Place[];
  remainingPlaces: Place[];
  currentTime: number;
  currentLat: number;
  currentLon: number;
  lastPlace: Place | null;
  score: number;
};

type Candidate = {
  place: Place;
  transit: number;
  arrivalTime: number;
  departureTime: number;
  score: number;
};

function isPlaceAvailable(
  place: Place,
  arrivalTime: number,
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

  return (
    arrivalTime >= openMinutes &&
    arrivalTime < closeMinutes
  );
}

function canFinishBeforeClosing(
  place: Place,
  arrivalTime: number,
  dayOfWeek?: keyof OpeningHours
): boolean {
  if (!dayOfWeek || !place.opening_hours) {
    return true;
  }

  const hours = place.opening_hours[dayOfWeek];

  if (!hours || hours.toLowerCase() === "closed") {
    return false;
  }

  const [, closeTime] = hours.split("-");

  if (!closeTime) {
    return true;
  }

  const closeMinutes = parseTime(closeTime);

  return (
    arrivalTime + place.avg_visit_duration <= closeMinutes
  );
}

function createInitialState(
  places: Place[],
  startingLat?: number,
  startingLon?: number
): SearchState {
  return {
    stops: [],
    selectedPlaces: [],
    remainingPlaces: [...places],
    currentTime: 0,
    currentLat:
      startingLat ?? Number(places[0]?.latitude ?? 0),
    currentLon:
      startingLon ?? Number(places[0]?.longitude ?? 0),
    lastPlace: null,
    score: 0,
  };
}

function getCandidates(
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

    const departureTime =
      arrivalTime + place.avg_visit_duration;

    // Do not exceed the user's available time.
    if (departureTime > endTime) {
      continue;
    }

    if (
      !isPlaceAvailable(
        place,
        arrivalTime,
        dayOfWeek
      )
    ) {
      continue;
    }

    if (
      !canFinishBeforeClosing(
        place,
        arrivalTime,
        dayOfWeek
      )
    ) {
      continue;
    }

    const score = computeScore(place, {
      interests,
      currentTime: arrivalTime,
      transitMinutes: transit,
      lastPlace: state.lastPlace,
      selectedPlaces: state.selectedPlaces,
    });

    candidates.push({
      place,
      transit,
      arrivalTime,
      departureTime,
      score,
    });
  }

  return candidates.sort(
    (a, b) => b.score - a.score
  );
}

function expandState(
  state: SearchState,
  candidate: Candidate
): SearchState {
  const { place, transit, arrivalTime, departureTime, score } =
    candidate;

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
    remainingPlaces: state.remainingPlaces.filter(
      (remaining) => remaining.id !== place.id
    ),
    currentTime: departureTime,
    currentLat: Number(place.latitude),
    currentLon: Number(place.longitude),
    lastPlace: place,
    score: state.score + score,
  };
}

function getSearchRank(
  state: SearchState,
  interests: string[]
): number {
  // Keep paths that still have a realistic chance
  // of covering interests not yet represented.
  return (
    state.score +
    getPotentialInterestCoverageScore(
      state.remainingPlaces,
      state.selectedPlaces,
      interests
    )
  );
}

function getFinalScore(
  state: SearchState,
  interests: string[]
): number {
  return (
    state.score +
    getDayBalanceBonus(
      state.selectedPlaces,
      interests
    )
  );
}

export function generateDistanceAwareItinerary(
  places: Place[],
  startTimeStr: string,
  endTimeStr: string,
  interests: string[],
  startingLat?: number,
  startingLon?: number,
  dayOfWeek?: keyof OpeningHours
): PlannedStop[] {
  const startTime = parseTime(startTimeStr || "09:00");
  const endTime = parseTime(endTimeStr || "18:00");

  if (
    places.length === 0 ||
    endTime <= startTime
  ) {
    return [];
  }

  const initialState = createInitialState(
    places,
    startingLat,
    startingLon
  );

  initialState.currentTime = startTime;

  let beam: SearchState[] = [initialState];

  // Keep every promising partial itinerary as a possible
  // finished day. This allows the planner to stop when
  // adding another place would make the day worse.
  const completedStates: SearchState[] = [];

  for (
    let depth = 0;
    depth < MAX_STOPS && beam.length > 0;
    depth++
  ) {
    const nextBeam: SearchState[] = [];

    for (const state of beam) {
      completedStates.push(state);

      const candidates = getCandidates(
        state,
        endTime,
        interests,
        dayOfWeek
      );

      for (const candidate of candidates) {
        nextBeam.push(
          expandState(state, candidate)
        );
      }
    }

    if (nextBeam.length === 0) {
      break;
    }

    // Keep the best alternative sequences rather than
    // committing to a single locally attractive stop.
    nextBeam.sort(
      (a, b) =>
        getSearchRank(b, interests) -
        getSearchRank(a, interests)
    );

    beam = nextBeam.slice(0, BEAM_WIDTH);
  }

  completedStates.push(...beam);

  completedStates.sort(
    (a, b) =>
      getFinalScore(b, interests) -
      getFinalScore(a, interests)
  );

  return completedStates[0]?.stops ?? [];
}
