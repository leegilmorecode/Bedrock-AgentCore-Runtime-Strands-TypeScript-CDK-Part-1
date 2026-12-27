const MINUTES_PER_DAY = 24 * 60;

export const toMinutes = (clock: string): number => {
  const [hours, minutes] = clock.split(':').map(Number);
  return hours * 60 + minutes;
};

const normalise = (minutes: number): number =>
  ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;

export const toClock = (minutes: number): string => {
  const normalised = normalise(minutes);
  const hours = Math.floor(normalised / 60);
  return `${String(hours).padStart(2, '0')}:${String(normalised % 60).padStart(2, '0')}`;
};

// signed, and assumes the two times are within 12 hours of each other
export const minutesBetween = (from: string, to: string): number => {
  const difference = normalise(toMinutes(to) - toMinutes(from));
  return difference >= MINUTES_PER_DAY / 2
    ? difference - MINUTES_PER_DAY
    : difference;
};

export const getUkClockTime = (date: Date = new Date()): string =>
  date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Europe/London',
  });
