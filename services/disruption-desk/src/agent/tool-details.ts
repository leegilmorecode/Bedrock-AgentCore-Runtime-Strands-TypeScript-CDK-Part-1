import {
  affectedServicesResultSchema,
  availableUnitsResultSchema,
  getLocation,
  incidentRecordSchema,
  type ToolName,
} from '@gilmore-rail/shared-domain';

export function describeToolResult(tool: ToolName, result: unknown): string {
  switch (tool) {
    case 'findAffectedServices': {
      const { services, totalMatched } =
        affectedServicesResultSchema.parse(result);
      return `In-agent tool, seeded timetable. ${services.length} of ${totalMatched} services returned.`;
    }
    case 'findAvailableUnits': {
      const { units, near } = availableUnitsResultSchema.parse(result);
      return `In-agent tool, seeded fleet. ${units.length} ${units.length === 1 ? 'unit' : 'units'} within reach of ${near}.`;
    }
    case 'recordIncident': {
      const { reference, line, locationCode } =
        incidentRecordSchema.parse(result);
      return `Incident ${reference} opened against ${line === 'both' ? 'both lines' : `the ${line} line`} at ${getLocation(locationCode).name}.`;
    }
  }
}
