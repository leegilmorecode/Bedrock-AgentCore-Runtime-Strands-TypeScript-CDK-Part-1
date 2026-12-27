import type { FleetUnit } from '@domain/fleet';
import fleet from '@fixtures/fleet.json';

// article 1 reads a seeded fleet; article 2 replaces this with the fleet team's api
export async function getFleetUnits(): Promise<FleetUnit[]> {
  return fleet.units as FleetUnit[];
}
