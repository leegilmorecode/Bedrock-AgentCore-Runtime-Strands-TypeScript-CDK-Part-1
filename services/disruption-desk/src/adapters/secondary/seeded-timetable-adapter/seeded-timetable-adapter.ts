import {
  expandPatterns,
  type ScheduledService,
  type ServicePattern,
} from '@domain/timetable';
import timetable from '@fixtures/timetable.json';

// article 1 reads a seeded working timetable; article 2 replaces this with the timetable team's api
const services = expandPatterns(timetable.patterns as ServicePattern[]);

export async function getScheduledServices(): Promise<ScheduledService[]> {
  return services;
}
