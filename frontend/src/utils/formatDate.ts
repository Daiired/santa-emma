const dateFormatter = new Intl.DateTimeFormat("es-CL", {
  dateStyle: "short",
  timeStyle: "short"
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
    weekday: "long",
    year: "2-digit"
  }).format(new Date(value));
}

export function formatTime(value: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function toInputDate(value: Date = new Date()): string {
  return value.toISOString().slice(0, 10);
}
