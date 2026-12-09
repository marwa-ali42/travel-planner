
import type { Place } from "../types.js";

export type ScoringContext = {
  interests: string[];
  currentTime: number;
  transitMinutes: number;
  lastPlace: Place | null;
  selectedPlaces: Place[];
};

const INTEREST_AFFINITY: Record<string, string[]> = {
  food: [
    "food", "restaurant", "cafe", "coffee", "tea",
    "bakery", "dessert", "ice cream", "icecream",
    "snack", "bite", "drink", "juice", "bar",
    "market", "street food",
  ],
  drinks: [
    "drink", "cafe", "coffee", "tea", "juice", "bar",
  ],
  history: [
    "history", "historic", "historical", "museum",
    "monument", "heritage", "memorial", "castle",
    "palace",
  ],
  museums: [
    "museum", "gallery", "history", "historic",
    "heritage",
  ],
  museum: [
    "museum", "gallery", "history", "historic",
    "heritage",
  ],
  parks: [
    "park", "garden", "nature", "green space",
    "botanical", "viewpoint",
  ],
  park: [
    "park", "garden", "nature", "green space",
    "botanical", "viewpoint",
  ],
  nature: [
    "nature", "park", "garden", "green space",
    "botanical", "viewpoint",
  ],
  culture: [
    "museum", "gallery", "art", "theatre",
    "history", "heritage", "monument",
  ],
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[_-]/g, " ");
}

function matchesInterest(
  category: string,
  interest: string
): boolean {
  const normalizedCategory = normalize(category);
  const normalizedInterest = normalize(interest);

  const patterns =
    INTEREST_AFFINITY[normalizedInterest];

  if (!patterns) {
    return (
      normalizedCategory === normalizedInterest ||
      normalizedCategory.includes(normalizedInterest)
    );
  }

  return patterns.some((pattern) =>
    normalizedCategory.includes(pattern)
  );
}

export function getInterestScore(
  place: Place,
  interests: string[]
): number {
  if (interests.length === 0) {
    return 0;
  }

  const matchingInterests = interests.filter(
    (interest) =>
      matchesInterest(place.category, interest)
  );

  if (matchingInterests.length === 0) {
    return 0;
  }

  return 50;
}

function getExperienceFamily(category: string): string {
  const value = normalize(category);

  if (
    /food|restaurant|cafe|coffee|bakery|dessert|ice cream|icecream|snack|bite|drink|juice|bar|market/.test(value)
  ) {
    return "food";
  }

  if (
    /park|garden|nature|green space|botanical|viewpoint/.test(value)
  ) {
    return "outdoors";
  }

  if (
    /museum|gallery|history|historic|heritage|art|monument/.test(value)
  ) {
    return "culture";
  }

  if (
    /landmark|sight|attraction|tower|bridge|palace|castle/.test(value)
  ) {
    return "sightseeing";
  }

  if (
    /shop|shopping|market/.test(value)
  ) {
    return "shopping";
  }

  if (
    /theatre|theater|cinema|music|entertainment/.test(value)
  ) {
    return "entertainment";
  }

  return value;
}

function getVarietyScore(
  place: Place,
  selectedPlaces: Place[]
): number {
  const category = normalize(place.category);
  const family = getExperienceFamily(place.category);

  const sameCategoryCount = selectedPlaces.filter(
    (selected) =>
      normalize(selected.category) === category
  ).length;

  const sameFamilyCount = selectedPlaces.filter(
    (selected) =>
      getExperienceFamily(selected.category) === family
  ).length;

  let score = 0;

  // Reward introducing a new type of experience.
  if (sameFamilyCount === 0) {
    score += 8;
  } else if (sameFamilyCount >= 2) {
    score -= 6;
  }

  // Gently discourage repeating the exact category.
  if (sameCategoryCount === 1) {
    score -= 4;
  } else if (sameCategoryCount >= 2) {
    score -= 10;
  }

  // Extra penalty for consecutive similar experiences.
  const previous =selectedPlaces[selectedPlaces.length - 1];

  if (previous) {
    if (
      normalize(previous.category) === category
    ) {
      score -= 4;
    } else if (
      getExperienceFamily(previous.category) === family
    ) {
      score -= 2;
    }
  }

  return score;
}

function getTimeContextScore(
  place: Place,
  currentTime: number,
  interests: string[]
): number {
  const category = normalize(place.category);

  const isFood = getExperienceFamily(category) === "food";

  if (!isFood) {
    return 0;
  }

  const foodIsSelected = interests.some((interest) =>
    matchesInterest(category, interest)
  );

  const mealWeight = foodIsSelected ? 20 : 8;

  // Lunch: 11:30–13:30.
  if (currentTime >= 690 && currentTime <= 810) {
    return mealWeight;
  }

  const isSnackOrDrink =
    /cafe|coffee|tea|bakery|dessert|ice cream|icecream|snack|bite|drink|juice/.test(category);

  // Afternoon coffee, drinks, snacks and ice cream.
  if (currentTime >= 840 && currentTime <= 1020) {
    return isSnackOrDrink ? 16 : 5;
  }

  // Dinner: 17:30–19:30.
  if (currentTime >= 1050 && currentTime <= 1170) {
    const isRestaurant =
      /restaurant|food|street food/.test(category);

    return isRestaurant ? mealWeight : 5;
  }

  return 0;
}

function getRatingScore(place: Place): number {
  const rating = Number(place.rating) || 0;

  // Keep ratings useful without allowing them to dominate.
  return Math.max(0, Math.min(rating, 5)) * 2;
}


export function computeScore(
  place: Place,
  contextOrInterests: ScoringContext | string[],
  legacyLastPlace: Place | null = null
): number {
  // Support the previous function signature for existing tests
  // and any other code that still calls it.
  const context: ScoringContext =
    Array.isArray(contextOrInterests)
      ? {
          interests: contextOrInterests,
          currentTime: 600,
          transitMinutes: legacyLastPlace
            ? 0
            : 0,
          lastPlace: legacyLastPlace,
          selectedPlaces: legacyLastPlace
            ? [legacyLastPlace]
            : [],
        }
      : contextOrInterests;

  const interestScore = getInterestScore(
    place,
    context.interests
  );

  const timeScore = getTimeContextScore(
    place,
    context.currentTime,
    context.interests
  );

  const varietyScore = getVarietyScore(
    place,
    context.selectedPlaces
  );

  const ratingScore = getRatingScore(place);

  const stopReward = 5;

  const travelPenalty = Math.min(
    context.transitMinutes * 0.25,
    12
  );

  return (
    stopReward +
    interestScore +
    timeScore +
    varietyScore +
    ratingScore -
    travelPenalty
  );
}


export function getDayBalanceBonus(
  selectedPlaces: Place[],
  interests: string[]
): number {
  if (interests.length === 0) {
    return 0;
  }

  const coveredInterests = interests.filter((interest) =>
    selectedPlaces.some((place) =>
      matchesInterest(place.category, interest)
    )
  );

  return coveredInterests.length * 15;
}

export function getPotentialInterestCoverageScore(
  remainingPlaces: Place[],
  selectedPlaces: Place[],
  interests: string[]
): number {
  const uncoveredInterests = interests.filter(
    (interest) =>
      !selectedPlaces.some((place) =>
        matchesInterest(place.category, interest)
      )
  );

  return uncoveredInterests.filter((interest) =>
    remainingPlaces.some((place) =>
      matchesInterest(place.category, interest)
    )
  ).length * 10;
}
