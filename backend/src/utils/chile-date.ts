const CHILE_TIME_ZONE = "America/Santiago";

type DateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const chileDateTimeFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: CHILE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  hourCycle: "h23"
});

const chileWeekdayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: CHILE_TIME_ZONE,
  weekday: "short"
});

const weekdayIndexByName = new Map([
  ["Sun", 0],
  ["Mon", 1],
  ["Tue", 2],
  ["Wed", 3],
  ["Thu", 4],
  ["Fri", 5],
  ["Sat", 6]
]);

function getChileParts(date: Date): DateParts {
  const parts = chileDateTimeFormatter.formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));

  return {
    year: Number(values.get("year")),
    month: Number(values.get("month")),
    day: Number(values.get("day")),
    hour: Number(values.get("hour")),
    minute: Number(values.get("minute")),
    second: Number(values.get("second"))
  };
}

function getChileOffsetMs(date: Date): number {
  const parts = getChileParts(date);
  const chileAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );

  return chileAsUtc - date.getTime();
}

export function chileLocalDateTimeToUtc(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}/.test(value) || /(?:Z|[+-]\d{2}:?\d{2})$/.test(value)) {
    return new Date(value);
  }

  const [datePart, timePart = "00:00:00"] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour = "0", minute = "0", secondWithMs = "0"] = timePart.split(":");
  const [secondText = "0", millisecondText = "0"] = String(secondWithMs).split(".");
  const localAsUtc = Date.UTC(
    year,
    month - 1,
    day,
    Number(hour),
    Number(minute),
    Number(secondText),
    Number(millisecondText.padEnd(3, "0").slice(0, 3))
  );
  const firstGuess = new Date(localAsUtc);
  const corrected = new Date(localAsUtc - getChileOffsetMs(firstGuess));

  return new Date(localAsUtc - getChileOffsetMs(corrected));
}

export function getChileDateKey(date: Date = new Date()): string {
  const parts = getChileParts(date);

  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function getChileDayRange(value: string | Date = new Date()) {
  const dateKey = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : getChileDateKey(typeof value === "string" ? new Date(value) : value);

  return {
    start: chileLocalDateTimeToUtc(`${dateKey}T00:00:00.000`),
    end: chileLocalDateTimeToUtc(`${dateKey}T23:59:59.999`),
    dateKey
  };
}

export function getChileWeekday(date: Date): number {
  return weekdayIndexByName.get(chileWeekdayFormatter.format(date)) ?? date.getUTCDay();
}

export function addChileDays(dateKey: string, days: number): string {
  const base = chileLocalDateTimeToUtc(`${dateKey}T12:00:00.000`);
  base.setUTCDate(base.getUTCDate() + days);

  return getChileDateKey(base);
}
