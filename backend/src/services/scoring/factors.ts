import type { Place } from "../../types.js";
import { WEIGHTS, MEAL_WINDOWS } from "./weights.js";
import {
  CATEGORY_KEYWORDS,
  normalize,
  hasAnyKeyword,
  matchesInterest,
  getExperienceFamily,
} from "./categories.js";

// Calculates the interest score for a given place based on user interests
export function getInterestScore(place: Place, interests: string[]): number {
  const isMatch = interests.some((interest) =>
    matchesInterest(place.category, interest)
  );
  return isMatch ? WEIGHTS.INTEREST_MATCH : 0;
}

// Calculates the variety score for a given place based on previously selected places
export function getVarietyScore(place: Place, selectedPlaces: Place[]): number {
  const category = normalize(place.category);
  const family = getExperienceFamily(place.category);

  const sameCategoryCount = selectedPlaces.filter(
    (p) => normalize(p.category) === category
  ).length;

  const sameFamilyCount = selectedPlaces.filter(
    (p) => getExperienceFamily(p.category) === family
  ).length;

  let score = 0;

  if (sameFamilyCount === 0) score += WEIGHTS.NEW_FAMILY_BONUS;
  else if (sameFamilyCount >= 2) score += WEIGHTS.CROWDED_FAMILY_PENALTY;

  if (sameCategoryCount === 1) score += WEIGHTS.REPEAT_CATEGORY_ONCE;
  else if (sameCategoryCount >= 2) score += WEIGHTS.REPEAT_CATEGORY_MANY;

  const previous = selectedPlaces.at(-1);
  if (previous) {
    if (normalize(previous.category) === category) {
      score += WEIGHTS.BACK_TO_BACK_SAME_CATEGORY;
    } else if (getExperienceFamily(previous.category) === family) {
      score += WEIGHTS.BACK_TO_BACK_SAME_FAMILY;
    }
  }

  return score;
}

// Calculates the time context score for a given place based on the current time and user interests
export function getTimeContextScore(
  place: Place,
  currentTime: number,
  interests: string[]
): number {
  if (getExperienceFamily(place.category) !== "food") return 0;

  const userLikesFood = interests.some((interest) =>
    matchesInterest(place.category, interest)
  );
  const mealBoost = userLikesFood ? WEIGHTS.MEAL_PREFERRED : WEIGHTS.MEAL_DEFAULT;

  if (currentTime >= MEAL_WINDOWS.LUNCH_START && currentTime <= MEAL_WINDOWS.LUNCH_END) {
    return mealBoost;
  }

  if (currentTime >= MEAL_WINDOWS.AFTERNOON_START && currentTime <= MEAL_WINDOWS.AFTERNOON_END) {
    return hasAnyKeyword(place.category, CATEGORY_KEYWORDS.snackOrDrink)
      ? WEIGHTS.AFTERNOON_SNACK
      : WEIGHTS.OFF_PEAK_FOOD;
  }

  if (currentTime >= MEAL_WINDOWS.DINNER_START && currentTime <= MEAL_WINDOWS.DINNER_END) {
    return hasAnyKeyword(place.category, CATEGORY_KEYWORDS.food)
      ? mealBoost
      : WEIGHTS.OFF_PEAK_FOOD;
  }

  return 0;
}

// Calculates the rating score for a given place based on its rating
export function getRatingScore(place: Place): number {
  const clampedRating = Math.max(0, Math.min(Number(place.rating) || 0, 5));
  return (clampedRating / 5) * WEIGHTS.MAX_RATING_BONUS;
}
