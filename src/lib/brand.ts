
export const BRAND = { tile: '#1a1a17', line: '#f5f1e8', accent: '#0052ff' } as const;

// The mark: a hex nut (engineering hardware) around a live blue node (software).
export function markShapes(line: string, accent: string) {
  return [
    `<path d="M16 6.8 24 11.4V20.6L16 25.2 8 20.6V11.4Z" fill="none" stroke="${line}" stroke-width="2.4" stroke-linejoin="round"/>`,
    `<circle cx="16" cy="16" r="3.4" fill="${accent}"/>`,
  ].join('');
}

export function iconSvg({ rounded = true } = {}) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<rect width="32" height="32"${rounded ? ' rx="8"' : ''} fill="${BRAND.tile}"/>` +
    markShapes(BRAND.line, BRAND.accent) +
    `</svg>`
  );
}
