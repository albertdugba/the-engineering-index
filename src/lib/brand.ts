
export const BRAND = { tile: '#1a1a17', line: '#f5f1e8', accent: '#ea580c' } as const;

export function markShapes(line: string, accent: string) {
  return [
    `<line x1="11" y1="6.5" x2="11" y2="25.5" stroke="${line}" stroke-width="2.4" stroke-linecap="round"/>`,
    `<path d="M11 22 Q11 16 21 13.5" fill="none" stroke="${line}" stroke-opacity="0.6" stroke-width="2.4" stroke-linecap="round"/>`,
    `<circle cx="11" cy="9" r="2.6" fill="${line}"/>`,
    `<circle cx="21.5" cy="12.5" r="3.4" fill="${accent}"/>`,
    `<circle cx="11" cy="23.5" r="2.6" fill="${line}"/>`,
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
