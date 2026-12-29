import type { Place } from "../../types.js";
import { WEIGHTS, MEAL_WINDOWS } from "./weights.js";
import { matchesInterest } from "./categories.js";
import {
  getInterestScore,
  getVarietyScore,
  getTimeContextScore,
  getRatingScore,
} from "./factors.js";

// Defines the context for scoring a place, including user interests, 
// current time, transit time, last visited place, and selected places
export type ScoringContext = {
  interests: string[];
  currentTime: number;
  transitMinutes: number;
  lastPlace: Place | null;
  selectedPlaces: Place[];
};

export { getInterestScore };

// Computes the overall score for a given place based on various factors and context
export function computeScore(
  place: Place,
  contextOrInterests: ScoringContext | string[],
  legacyLastPlace: Place | null = null
): number {
  const context: ScoringContext = Array.isArray(contextOrInterests)
    ? {
        interests: contextOrInterests,
        currentTime: MEAL_WINDOWS.DEFAULT_START,
        transitMinutes: 0,
        lastPlace: legacyLastPlace,
        selectedPlaces: legacyLastPlace ? [legacyLastPlace] : [],
      }
    : contextOrInterests;

  const travelPenalty = Math.min(
    context.transitMinutes * WEIGHTS.TRANSIT_PENALTY_PER_MIN,
    WEIGHTS.MAX_TRANSIT_PENALTY
  );

  return (
    WEIGHTS.BASE_STOP +
    getInterestScore(place, context.interests) +
    getTimeContextScore(place, context.currentTime, context.interests) +
    getVarietyScore(place, context.selectedPlaces) +
    getRatingScore(place) -
    travelPenalty
  );
}

// Calculates the day balance bonus based on the number of interests covered by selected places
export function getDayBalanceBonus(
  selectedPlaces: Place[],
  interests: string[]
): number {
  const coveredCount = interests.filter((interest) =>
    selectedPlaces.some((place) => matchesInterest(place.category, interest))
  ).length;

  return coveredCount * WEIGHTS.DAY_INTEREST_COVERED;
}

// Calculates the potential interest coverage score based on remaining places and uncovered interests
export function getPotentialInterestCoverageScore(
  remainingPlaces: Place[],
  selectedPlaces: Place[],
  interests: string[]
): number {
  const uncoveredInterests = interests.filter(
    (interest) =>
      !selectedPlaces.some((place) => matchesInterest(place.category, interest))
  );

  const stillReachableCount = uncoveredInterests.filter((interest) =>
    remainingPlaces.some((place) => matchesInterest(place.category, interest))
  ).length;

  return stillReachableCount * WEIGHTS.POTENTIAL_INTEREST;
}
