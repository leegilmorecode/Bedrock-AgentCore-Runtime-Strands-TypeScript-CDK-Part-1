import { ValidationError } from '@errors/index';
import {
  findLocation,
  type LocationCode,
  locations,
} from '@gilmore-rail/shared-domain';

const validLocations = locations
  .map(({ name, code }) => `${name} (${code})`)
  .join(', ');

// the model reads this error and retries, so it names every valid value
export function requireLocation(nameOrCode: string): LocationCode {
  const location = findLocation(nameOrCode);
  if (!location) {
    throw new ValidationError(
      `Unknown location "${nameOrCode}". Valid locations are: ${validLocations}`,
    );
  }
  return location.code as LocationCode;
}
