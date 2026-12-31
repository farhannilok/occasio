import type { Locale } from "./locale.js";

/** Events happen in Bangladesh, so times never follow the visitor's own time zone. */
const EVENT_TIME_ZONE = "Asia/Dhaka";
const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";
const PAISA_PER_TAKA = 100;

/** "en-IN" groups English numbers in lakh and crore: 12,34,567. */
const NUMBER_FORMAT: Record<Locale, string> = { bn: "bn-BD", en: "en-IN" };
const DATE_FORMAT: Record<Locale, string> = { bn: "bn-BD", en: "en-GB" };

/** For text that is not a quantity, such as phone numbers and the countdown. */
export function toLocaleDigits(text: string, locale: Locale): string {
  if (locale === "en") return text;
  return text.replace(/[0-9]/g, (digit) => BANGLA_DIGITS.charAt(Number(digit)));
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(NUMBER_FORMAT[locale]).format(value);
}

/**
 * Takes paisa, because that is how all money is stored: 150050 paisa is ৳১,৫০০.৫০.
 * Whole amounts drop the decimals: ৳১,৫০০ rather than ৳১,৫০০.০০.
 */
export function formatTaka(amountPaisa: number, locale: Locale): string {
  const decimals = amountPaisa % PAISA_PER_TAKA === 0 ? 0 : 2;
  const amount = new Intl.NumberFormat(NUMBER_FORMAT[locale], {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amountPaisa / PAISA_PER_TAKA);
  return `৳${amount}`;
}

export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(DATE_FORMAT[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: EVENT_TIME_ZONE,
  }).format(date);
}

/** The same without the weekday, for places with little room. */
export function formatShortDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(DATE_FORMAT[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: EVENT_TIME_ZONE,
  }).format(date);
}

/** Only the day and a short month, for the axis of a chart: "20 Jan". */
export function formatDayAndMonth(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(DATE_FORMAT[locale], {
    day: "numeric",
    month: "short",
    timeZone: EVENT_TIME_ZONE,
  }).format(date);
}

/**
 * Bangla puts the part of the day first: "সন্ধ্যা ৭:০০". The built-in formatter
 * gives "৭:০০ PM" instead, so the time is put together here.
 */
export function formatTime(date: Date, locale: Locale): string {
  const [hourText = "0", minutes = "00"] = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: EVENT_TIME_ZONE,
  })
    .format(date)
    .split(":");
  const hour = Number(hourText);
  const clock = `${hour % 12 || 12}:${minutes}`;

  if (locale === "en") return `${clock} ${hour < 12 ? "AM" : "PM"}`;
  return `${banglaPartOfDay(hour)} ${toLocaleDigits(clock, locale)}`;
}

/** A full hour for a list to choose from: "বিকাল ৫টা" or "5 PM". */
export function formatHour(hour: number, locale: Locale): string {
  const clock = String(hour % 12 || 12);
  if (locale === "en") return `${clock} ${hour < 12 ? "AM" : "PM"}`;
  return `${banglaPartOfDay(hour)} ${toLocaleDigits(clock, locale)}টা`;
}

function banglaPartOfDay(hour: number): string {
  if (hour < 4) return "রাত";
  if (hour < 6) return "ভোর";
  if (hour < 12) return "সকাল";
  if (hour < 15) return "দুপুর";
  if (hour < 18) return "বিকাল";
  if (hour < 20) return "সন্ধ্যা";
  return "রাত";
}

/** A short wait, such as "১:০৫". Hours appear only when there are any. */
export function formatDuration(totalSeconds: number, locale: Locale): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  const text =
    hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
  return toLocaleDigits(text, locale);
}

/** Bangladesh has had one fixed offset since 2009, with no summer time. */
const EVENT_TIME_OFFSET = "+06:00";

/** Fills a date and time box: "2027-01-20T17:30", in Dhaka time on every device. */
export function toDateTimeInput(date: Date): string {
  // Swedish writes dates the way the box needs them: "2027-01-20 17:30".
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: EVENT_TIME_ZONE,
  })
    .format(date)
    .replace(" ", "T");
}

/** Reads a date and time box back as a moment with its time zone. */
export function fromDateTimeInput(value: string): string {
  return `${value}:00${EVENT_TIME_OFFSET}`;
}
