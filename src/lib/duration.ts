// An incident's `duration` is written as a sentence ("about 14.5 hours (DynamoDB itself about 3 hours)").
// The generated cover card only has room for the headline figure, so this keeps the part before any
// aside, and drops it altogether when even that is too long to read at a glance.

const ASIDE = /\s*[(;,]|\s+(?:with|plus|then|until|and)\s/;
export const SHORT_DURATION_MAX = 32;

export function shortDuration(duration: string | undefined): string | undefined {
  const head = duration?.split(ASIDE)[0]?.trim();
  return head && head.length <= SHORT_DURATION_MAX ? head : undefined;
}
