import { describe, expect, it } from "vitest";
import { computeScore } from "../src/services/scoring/index.js";
import type { Place } from "../src/types.js";

const place: Place = {
  id: 1,
  name: "Test Place",
  category: "museum",
  latitude: 51.5,
  longitude: -0.1,
  rating: 5,
  avg_visit_duration: 60,
  city: "London",
  country: "UK",
};

describe("computeScore", () => {
  it("adds a strong bonus when a place matches an interest", () => {
    const score = computeScore(place, ["museum"], null);

    const scoreWithoutMatch = computeScore(place, ["park"], null);

    expect(score).toBeGreaterThan(scoreWithoutMatch);
  });

  it("returns a valid score when no interests match", () => {
    const score = computeScore(place, ["park"], null);

    expect(score).toBeGreaterThan(0);
    expect(Number.isFinite(score)).toBe(true);
  });
});