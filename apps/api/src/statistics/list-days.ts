const ONE_DAY_MS = 24 * 60 * 60 * 1000;
/** Bangladesh has had one fixed offset since 2009, with no summer time. */
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

/** The last days up to the given moment, such as "2027-01-20", in Bangladesh time. */
export function listDays(lastMoment: Date, count: number): string[] {
  const lastDay = lastMoment.getTime() + DHAKA_OFFSET_MS;
  return Array.from({ length: count }, (_, index) =>
    new Date(lastDay - (count - 1 - index) * ONE_DAY_MS).toISOString().slice(0, 10),
  );
}
