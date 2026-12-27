const API_BASE = import.meta.env.VITE_API_URL;
import type { GenerateItineraryRequest } from "../types";

export async function generateItinerary(
  data: GenerateItineraryRequest
) {
  console.log("API CALL", data);

  const response = await fetch(`${API_BASE}/itinerary/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.error || "Failed to generate itinerary");
  }

  return body;
}