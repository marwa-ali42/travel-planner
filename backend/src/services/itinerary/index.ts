import type { Place, OpeningHours } from "../../types.js";
import {
  getDayBalanceBonus,
  getPotentialInterestCoverageScore,
} from "../scoring/index.js";
import { parseTime } from "../../utils/time.js";
import {
  type PlannedStop,
  type SearchState,
  createInitialState,
  getCandidates,
  expandState,
} from "./state.js";

export type { PlannedStop };

const BEAM_WIDTH = 40;
const MAX_STOPS = 12;

// Calculates score of partial itinerary after new candidate has been added, 
// combining the current score (state.score) with temporary lookahead bonus 
// based on potential interest coverage and day balance.
function getSearchRank(state: SearchState, interests: string[]): number {
  return (
    state.score +
    getDayBalanceBonus(state.selectedPlaces, interests) +
    getPotentialInterestCoverageScore(
      state.remainingPlaces,
      state.selectedPlaces,
      interests
    )
  );
}

// Calculates the final score of a completed itinerary, 
// combining the current score (state.score) with day balance bonus.
function getFinalScore(state: SearchState, interests: string[]): number {
  return state.score + getDayBalanceBonus(state.selectedPlaces, interests);
}

// Generates a distance-aware itinerary based on the provided parameters.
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

  if (places.length === 0 || endTime <= startTime) {
    return [];
  }

  let beam: SearchState[] = [
    createInitialState(places, startTime, startingLat, startingLon),
  ];
  const completedStates: SearchState[] = [];

  for (let depth = 0; depth < MAX_STOPS && beam.length > 0; depth++) {
    const nextBeam: SearchState[] = [];

    for (const state of beam) {
      completedStates.push(state);

      for (const candidate of getCandidates(state, endTime, interests, dayOfWeek)) {
        nextBeam.push(expandState(state, candidate));
      }
    }

    if (nextBeam.length === 0) break;

    nextBeam.sort((a, b) => getSearchRank(b, interests) - getSearchRank(a, interests));
    beam = nextBeam.slice(0, BEAM_WIDTH);
  }

  completedStates.push(...beam);
  completedStates.sort((a, b) => getFinalScore(b, interests) - getFinalScore(a, interests));

  return completedStates[0]?.stops ?? [];
}
