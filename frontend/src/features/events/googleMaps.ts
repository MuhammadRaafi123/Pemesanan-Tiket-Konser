import type { Event } from "./types";

export function getEventGoogleMapsUrl(event: Pick<Event, "location" | "venue" | "address" | "location_detail">) {
  const location = event.location_detail;
  const query = [event.venue, location?.name, event.address, location?.address, event.location, location?.city, location?.province]
    .filter(Boolean)
    .join(", ") || (location?.latitude != null && location?.longitude != null
      ? `${location.latitude},${location.longitude}`
      : "");

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}
