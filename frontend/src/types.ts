export interface ItineraryItem {
  place: string;
  category: string;
  start: string;
  end: string;
  transit: number;
  latitude: number;
  longitude: number;
};

export interface GenerateItineraryRequest {
  city: string;
  startTime: string;
  endTime: string;
  interests: string[];
  dayOfWeek?: string;
  startingLocation?: string;
  startingLat?: number;
  startingLon?: number;
}