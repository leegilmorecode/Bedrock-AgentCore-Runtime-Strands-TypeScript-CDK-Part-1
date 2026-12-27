import { describe, expect, it } from 'vitest';
import { buildDeskPrompt, buildExtractionPrompt } from './prompts';

describe('buildExtractionPrompt', () => {
  it('leaves out the current time when the report states one', () => {
    const prompt = buildExtractionPrompt('Failure at 11:00', '10:48');
    expect(prompt).not.toContain('10:48');
  });

  it('gives the current time when the report states none', () => {
    const prompt = buildExtractionPrompt('Failure at Grantham', '10:48');
    expect(prompt).toContain('Current UK time: 10:48');
  });
});

describe('buildDeskPrompt', () => {
  it('names the failed train', () => {
    const prompt = buildDeskPrompt({
      report: 'Unit failure at Grantham at 11:00, 1A05 stopped',
      disruption: {
        locationCode: 'GRA',
        line: 'up',
        incidentType: 'unit-failure',
        reportedAt: '11:00',
        summary: 'Unit failure at Grantham',
      },
    });
    expect(prompt).toContain('- Failed train: 1A05');
  });
});
