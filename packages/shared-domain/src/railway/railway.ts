export const lines = ['up', 'down', 'both'] as const;
export type Line = (typeof lines)[number];

export const directions = ['up', 'down'] as const;
export type Direction = (typeof directions)[number];

export interface Location {
  code: string;
  name: string;
  // miles from London King's Cross along the route
  mileage: number;
  kind: 'station' | 'junction';
}

export const locations = [
  { code: 'KGX', name: "London King's Cross", mileage: 0, kind: 'station' },
  { code: 'PBO', name: 'Peterborough', mileage: 76, kind: 'station' },
  { code: 'GRA', name: 'Grantham', mileage: 105, kind: 'station' },
  { code: 'BKJ', name: 'Barkston Junction', mileage: 109, kind: 'junction' },
  { code: 'NNG', name: 'Newark North Gate', mileage: 120, kind: 'station' },
  { code: 'NOT', name: 'Nottingham', mileage: 128, kind: 'station' },
  { code: 'RET', name: 'Retford', mileage: 138, kind: 'station' },
  { code: 'DON', name: 'Doncaster', mileage: 156, kind: 'station' },
  { code: 'LDS', name: 'Leeds', mileage: 186, kind: 'station' },
  { code: 'YRK', name: 'York', mileage: 188, kind: 'station' },
  { code: 'NCL', name: 'Newcastle', mileage: 268, kind: 'station' },
  { code: 'EDB', name: 'Edinburgh', mileage: 393, kind: 'station' },
] as const satisfies readonly Location[];

export type LocationCode = (typeof locations)[number]['code'];

export const locationCodes = locations.map(({ code }) => code) as [
  LocationCode,
  ...LocationCode[],
];

export interface RouteSection {
  route: string;
  from: string;
  to: string;
}

const sections: (RouteSection & { codes: readonly LocationCode[] })[] = [
  {
    route: 'ECML',
    from: 'Peterborough',
    to: 'Doncaster',
    codes: ['PBO', 'GRA', 'BKJ', 'NNG', 'RET', 'DON'],
  },
  {
    route: 'Nottingham branch',
    from: 'Grantham',
    to: 'Nottingham',
    codes: ['NOT'],
  },
];

export function findLocation(nameOrCode: string): Location | undefined {
  const value = nameOrCode.trim().toLowerCase();
  return locations.find(
    ({ code, name }) =>
      code.toLowerCase() === value || name.toLowerCase() === value,
  );
}

export function getLocation(code: LocationCode): Location {
  const location = locations.find((location) => location.code === code);
  if (!location) throw new Error(`Unknown location ${code}`);
  return location;
}

export function getSection(code: LocationCode): RouteSection {
  const section = sections.find(({ codes }) => codes.includes(code));
  if (section) {
    const { route, from, to } = section;
    return { route, from, to };
  }
  return { route: 'ECML', from: "King's Cross", to: 'Edinburgh' };
}

export function distanceMiles(from: LocationCode, to: LocationCode): number {
  return Math.abs(getLocation(from).mileage - getLocation(to).mileage);
}
