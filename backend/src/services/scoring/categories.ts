// Category keywords for classification
export const CATEGORY_KEYWORDS = {
  food: ["food", "restaurant", "street food", "food market"],
  snackOrDrink: [
    "cafe", "coffee", "tea", "bakery", "dessert",
    "ice cream", "icecream", "snack", "bite", "drink", "juice", "bar",
  ],
  outdoors: ["park", "garden", "nature", "green space", "botanical", "viewpoint"],
  culture: [
    "museum", "gallery", "history", "historic",
    "historical", "heritage", "art", "monument", "memorial",
  ],
  sightseeing: ["landmark", "sight", "attraction", "tower", "bridge", "palace", "castle"],
  shopping: ["shop", "shopping", "market"],
  entertainment: ["theatre", "theater", "cinema", "music", "entertainment"],
} as const;

// All keywords related to food
export const ALL_FOOD_KEYWORDS = [
  ...CATEGORY_KEYWORDS.food,
  ...CATEGORY_KEYWORDS.snackOrDrink,
];

// Mapping of interests to their associated keywords
const INTEREST_KEYWORDS: Record<string, readonly string[]> = {
  food: ALL_FOOD_KEYWORDS,
  drinks: CATEGORY_KEYWORDS.snackOrDrink,
  history: [...CATEGORY_KEYWORDS.culture, "castle", "palace"],
  museums: CATEGORY_KEYWORDS.culture,
  museum: CATEGORY_KEYWORDS.culture,
  parks: CATEGORY_KEYWORDS.outdoors,
  park: CATEGORY_KEYWORDS.outdoors,
  nature: CATEGORY_KEYWORDS.outdoors,
  culture: [...CATEGORY_KEYWORDS.culture, "theatre", "theater"],
};

// Utility functions for category and interest matching
export function normalize(text: string): string {
  return text.toLowerCase().trim().replace(/[_-]/g, " ");
}

// Check if a category contains any of the specified keywords
export function hasAnyKeyword(category: string, keywords: readonly string[]): boolean {
  const cleanCategory = normalize(category);
  return keywords.some((word) => new RegExp(`\\b${word}\\b`).test(cleanCategory));
}

// Check if a category matches a specific interest based on associated keywords
export function matchesInterest(category: string, interest: string): boolean {
  const cleanInterest = normalize(interest);
  const keywords = INTEREST_KEYWORDS[cleanInterest] ?? [cleanInterest];
  return hasAnyKeyword(category, keywords);
}

// Determine the experience family of a category based on predefined keywords
export function getExperienceFamily(category: string): string {
  if (hasAnyKeyword(category, ALL_FOOD_KEYWORDS)) return "food";
  if (hasAnyKeyword(category, CATEGORY_KEYWORDS.outdoors)) return "outdoors";
  if (hasAnyKeyword(category, CATEGORY_KEYWORDS.culture)) return "culture";
  if (hasAnyKeyword(category, CATEGORY_KEYWORDS.sightseeing)) return "sightseeing";
  if (hasAnyKeyword(category, CATEGORY_KEYWORDS.shopping)) return "shopping";
  if (hasAnyKeyword(category, CATEGORY_KEYWORDS.entertainment)) return "entertainment";
  return normalize(category);
}
