const getJakartaDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
};

/** Sale closes when the first scheduled performance starts, falling back to event_date. */
export const getEventSaleStart = (event) => {
  const eventDate = event?.event_date;
  if (!eventDate) return Number.NaN;
  const datePart = getJakartaDate(eventDate);
  const scheduledTimes = [
    ...(Array.isArray(event.performances) ? event.performances.map((item) => item?.start_time) : []),
    event.start_time,
  ].filter((time) => typeof time === "string" && /^\d{2}:\d{2}(:\d{2})?$/.test(time));

  if (datePart && scheduledTimes.length) {
    const firstTime = scheduledTimes.sort()[0].slice(0, 5);
    return new Date(`${datePart}T${firstTime}:00+07:00`).getTime();
  }
  return new Date(eventDate).getTime();
};
