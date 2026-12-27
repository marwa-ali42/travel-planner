import SearchPanel from "../components/SearchPanel";
import MapView from "../components/MapView";
import ItineraryList from "../components/ItineraryList";
import Summary from "../components/Summary";
import type { ItineraryItem } from "@/types";
import { useState } from "react";
import { generateItinerary } from "@/services/api";

export default function Home() {
  // User input variables
  const [city, setCity] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [interests, setInterests] = useState<string[]>([]);

  // Starting location variables
  const [startingLocation, setStartingLocation] = useState("");
  const [startingLat, setStartingLat] = useState<number | undefined>();
  const [startingLon, setStartingLon] = useState<number | undefined>();
  const [locationStatus, setLocationStatus] = useState("");

  // Itinerary and map variables
  const [itinerary, setItinerary] = useState<ItineraryItem[]>([]);
  const [resolvedStart, setResolvedStart] = useState<{ lat: number; lon: number} | null>(null);

  const [selectedStopIndex, setSelectedStopIndex] =
  useState<number | null>(null);

  // Loading state
  const [loading, setLoading] = useState(false);
  const hasItinerary = itinerary.length > 0;

  // Handle getting the user's current location
  function handleUseCurrentLocation() {
    if (!("geolocation" in navigator)) {
      setLocationStatus("Location is not supported by this browser.");
      return;
    }

    setLocationStatus("Getting your location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStartingLat(position.coords.latitude);
        setStartingLon(position.coords.longitude);
        setStartingLocation("Current location");
        setLocationStatus("✓ Current location detected");
      },
      (error) => {
        console.warn("Location unavailable:", error);

        setStartingLat(undefined);
        setStartingLon(undefined);

        setLocationStatus(
          "Could not get your location. Enter a starting place instead."
        );
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 600000,
      }
    );
  }

  // Generate the itinerary based on user input and starting location
  async function handleGenerate() {
    setLoading(true);

    try {

      // Call the API to generate the itinerary
      const result = await generateItinerary({
        city,
        startTime,
        endTime,
        interests,
        startingLocation: startingLocation || undefined,
        startingLat,
        startingLon,
      });

      // Set the itinerary state with the result from the API
      setItinerary(result.itinerary);

      // Set the resolved starting location if coordinates are provided
      // -- Needed for the map to center on the starting location
      setResolvedStart(
        result.startingLat != null && result.startingLon != null
          ? { lat: result.startingLat, lon: result.startingLon }
          : null
      );

    } catch (err) {
      console.error(
        "Failed to generate itinerary:",
        err
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* SEARCH */}
      <div className="border-b bg-white">
        <div className="mx-auto max-w-7xl p-4">
          <SearchPanel
            city={city}
            setCity={setCity}
            startTime={startTime}
            setStartTime={setStartTime}
            endTime={endTime}
            setEndTime={setEndTime}
            interests={interests}
            setInterests={setInterests}
            startingLocation={startingLocation}
            setStartingLocation={setStartingLocation}
            onUseCurrentLocation={handleUseCurrentLocation}
            locationStatus={locationStatus}
            onGenerate={handleGenerate}
            loading={loading}
          />
        </div>
      </div>

      {/* RESULTS */}
      {hasItinerary ? (
        <main className="mx-auto max-w-7xl p-4 md:p-6">

          {/* SUMMARY */}
          <Summary itinerary={itinerary} />

          {/* STORY + MAP */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">

            {/* STORY + LIST */}
            <div className="min-w-0 rounded-3xl bg-white shadow-sm">
              <ItineraryList
                itinerary={itinerary}
                selectedIndex={selectedStopIndex}
                onSelectStop={setSelectedStopIndex}
              />
            </div>

            {/* MAP */}
            <div className="h-[600px] overflow-hidden rounded-3xl shadow-sm">
              <MapView
                itinerary={itinerary}
                startingLat={resolvedStart?.lat ?? null}
                startingLon={resolvedStart?.lon ?? null}
                startingLocation={startingLocation}
                selectedIndex={selectedStopIndex}
                onSelectStop={setSelectedStopIndex}
              />
            </div>

          </div>
        </main>
      ) : (
        <div className="flex min-h-[60vh] items-center justify-center px-4 text-center">
          {/* Empty state when no itinerary is generated yet */}
          <div>
            <div className="mb-4 text-5xl">✈️</div>

            <h2 className="text-2xl font-bold text-gray-900">
              Your adventure is waiting
            </h2>

            <p className="mt-2 text-gray-500">
              Choose a destination and your interests to create your day.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}