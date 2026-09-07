const CHILE_TIME_ZONE = "America/Santiago";

const dateFormatter = new Intl.DateTimeFormat("es-CL", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: CHILE_TIME_ZONE
});

const inputDateFormatter = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  month: "2-digit",
  timeZone: CHILE_TIME_ZONE,
  year: "numeric"
});

export function formatDateTime(value: string): string {
  return dateFormatter.format(new Date(value));
}

export function formatDateTimeWithWeekday(value: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
    timeZone: CHILE_TIME_ZONE,
    weekday: "long",
    year: "2-digit"
  }).format(new Date(value));
}

export function formatTime(value: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: CHILE_TIME_ZONE
  }).format(new Date(value));
}

export function toInputDate(value: Date = new Date()): string {
  const parts = inputDateFormatter.formatToParts(value);
  const values = new Map(parts.map((part) => [part.type, part.value]));

  return `${values.get("year")}-${values.get("month")}-${values.get("day")}`;
}
