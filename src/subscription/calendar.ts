/** Add calendar months in UTC. Day 31 clamps to the last day of the target month. */
export function addCalendarMonths(instant: Date, months: number): Date {
  if (!Number.isInteger(months)) {
    throw new RangeError("months must be an integer");
  }
  const year = instant.getUTCFullYear();
  const monthIndex = instant.getUTCMonth() + months;
  const day = instant.getUTCDate();
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  return new Date(
    Date.UTC(
      year,
      monthIndex,
      clampedDay,
      instant.getUTCHours(),
      instant.getUTCMinutes(),
      instant.getUTCSeconds(),
      instant.getUTCMilliseconds(),
    ),
  );
}
