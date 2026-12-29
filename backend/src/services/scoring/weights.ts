export function toMinutes(time: string): number {
  const [hours = 0, mins = 0] = time.split(":").map(Number);
  return hours * 60 + mins;
}

// Weights and scoring constants used in the scoring system
export const WEIGHTS = {
  BASE_STOP: 5,
  INTEREST_MATCH: 50,
  MAX_RATING_BONUS: 10,
  MAX_TRANSIT_PENALTY: 12,
  TRANSIT_PENALTY_PER_MIN: 0.25,

  // Variety adjustments
  NEW_FAMILY_BONUS: 8,
  CROWDED_FAMILY_PENALTY: -6,
  REPEAT_CATEGORY_ONCE: -4,
  REPEAT_CATEGORY_MANY: -10,
  BACK_TO_BACK_SAME_CATEGORY: -4,
  BACK_TO_BACK_SAME_FAMILY: -2,

  // Meal-time boosts
  MEAL_PREFERRED: 20,
  MEAL_DEFAULT: 8,
  AFTERNOON_SNACK: 16,
  OFF_PEAK_FOOD: 5,

  // Whole-day bonuses
  DAY_INTEREST_COVERED: 15,
  POTENTIAL_INTEREST: 10,
}

export const MEAL_WINDOWS = {
  DEFAULT_START: toMinutes("10:00"),
  LUNCH_START: toMinutes("11:30"),
  LUNCH_END: toMinutes("13:30"),
  AFTERNOON_START: toMinutes("14:00"),
  AFTERNOON_END: toMinutes("17:00"),
  DINNER_START: toMinutes("17:30"),
  DINNER_END: toMinutes("19:30"),
}
