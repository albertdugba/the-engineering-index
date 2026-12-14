import { describe, expect, it } from 'vitest';
import { shortDuration } from './duration';

describe('shortDuration', () => {
  it('keeps the headline figure and drops the aside', () => {
    expect(shortDuration('about 14.5 hours (DynamoDB itself about 3 hours)')).toBe('about 14.5 hours');
    expect(shortDuration('about 6.5 hours, plus about 6 hours of Managed Identity impact')).toBe('about 6.5 hours');
    expect(shortDuration('about 47 minutes, with some services affected longer')).toBe('about 47 minutes');
    expect(shortDuration('31 hours of downtime, then five days to full recovery')).toBe('31 hours of downtime');
    expect(shortDuration('about 48 hours until historical data was fully backfilled')).toBe('about 48 hours');
    expect(shortDuration('about 3 hours for most regions, with some products affected for 7 hours')).toBe(
      'about 3 hours for most regions',
    );
  });

  it('leaves short durations alone', () => {
    expect(shortDuration('about 2 hours')).toBe('about 2 hours');
  });

  it('drops a duration that is still too long to scan', () => {
    expect(shortDuration('unauthorised access from 16 to 22 December 2022; customers alerted 4 January 2023')).toBe(
      undefined,
    );
    expect(shortDuration(undefined)).toBe(undefined);
  });
});
