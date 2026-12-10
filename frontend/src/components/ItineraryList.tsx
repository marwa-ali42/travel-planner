import type { ItineraryItem } from "@/types";
import { getStory } from "@/utils/StoryEngine";

// Props for the ItineraryList component
type Props = {
  itinerary: ItineraryItem[];
  selectedIndex: number | null;
  onSelectStop: (index: number) => void;
};

// Function to get an icon based on the category of the itinerary item
function getIcon(category: string) {
  const value = category.toLowerCase();

  if (value.includes("museum")) return "🏛️";
  if (value.includes("food")) return "🍜";
  if (value.includes("park")) return "🌳";
  if (value.includes("history")) return "📜";
  if (value.includes("landmark")) return "✨";

  return "✨";
}

// ItineraryList component that displays a list of itinerary items
export default function ItineraryList({
  itinerary,
  selectedIndex,
  onSelectStop,
}: Props) {
  // If there are no itinerary items, display a message indicating that
  if (!itinerary.length) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center">
        <div className="mb-2 text-3xl">🗺️</div>

        <h3 className="text-lg font-semibold text-gray-900">
          No itinerary yet
        </h3>

        <p className="mt-1 text-sm text-gray-500">
          Generate a trip and your adventure will appear here ✈️
        </p>
      </div>
    );
  }

  return (
    // Main container for the itinerary list
    <div className="p-4">
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
          Your journey
        </p>

        <h2 className="mt-1 text-2xl font-bold text-gray-900">
          Let the adventure begin ✨
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Follow your day from one memorable stop to the next.
        </p>
      </div>

      <div>
        {itinerary.map((item, i) => {
          const isSelected = selectedIndex === i;

          // Render each itinerary item with its details and timeline
          return (
            <div
              key={`${item.place}-${i}`}
              className="relative"
            >
              <div className="flex gap-4">

                {/* TIMELINE */}
                <div className="flex w-10 shrink-0 flex-col items-center">
                  <button
                    type="button"
                    onClick={() => onSelectStop(i)}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-lg transition ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow-lg ring-4 ring-indigo-100"
                        : "bg-indigo-100"
                    }`}
                    aria-label={`Show ${item.place} on map`}
                  >
                    {getIcon(item.category)}
                  </button>

                  {i < itinerary.length - 1 && (
                    <div className="mt-2 min-h-16 w-px bg-gray-200" />
                  )}
                </div>

                {/* STORY */}
                <div className="mb-8 flex-1">
                  <button
                    type="button"
                    onClick={() => onSelectStop(i)}
                    className="block w-full text-left"
                  >
                    <div
                      className={`rounded-2xl border p-4 shadow-sm transition-all ${
                        isSelected
                          ? "border-indigo-400 bg-indigo-50 shadow-md ring-1 ring-indigo-200"
                          : "border-gray-200 bg-white hover:border-indigo-200 hover:shadow-md"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">

                        <div>
                          <div className="text-sm font-semibold text-indigo-600">
                            {item.start}
                          </div>

                          <h3 className="mt-1 text-lg font-bold text-gray-900">
                            {item.place}
                          </h3>

                          <span className="mt-1 inline-block text-sm capitalize text-gray-500">
                            {item.category}
                          </span>
                        </div>

                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                          {item.start} – {item.end}
                        </span>

                      </div>

                      <p className="mt-3 text-sm leading-6 text-gray-600">
                        {getStory({
                          item,
                          index: i,
                          total: itinerary.length,
                          previous: itinerary[i - 1],
                          next: itinerary[i + 1],
                        })}
                      </p>

                      {isSelected && (
                        <div className="mt-4 text-xs font-semibold text-indigo-600">
                          📍 Showing on map
                        </div>
                      )}
                    </div>
                  </button>

                  {/* TRAVEL */}
                  {item.transit > 0 && (
                    <div className="mt-3 flex items-center gap-2 pl-2 text-sm text-gray-500">
                      <span>🚗</span>

                      <span>
                        {i === 0
                          ? `${item.transit} min from your starting point`
                          : `${item.transit} min from your previous stop`}
                      </span>
                    </div>
                  )}
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}