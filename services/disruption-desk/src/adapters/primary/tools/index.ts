import { findAffectedServicesTool } from './find-affected-services.tool';
import { findAvailableUnitsTool } from './find-available-units.tool';
import { recordIncidentTool } from './record-incident.tool';

// the same names, arguments and answers survive into article 2, served by the gateway instead
export const deskTools = [
  findAffectedServicesTool,
  findAvailableUnitsTool,
  recordIncidentTool,
];
