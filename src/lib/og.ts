// Renders 1200×630 social preview images with Satori (layout → SVG) and resvg (SVG → PNG), at build time.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const COLORS = {
  bg: '#fbfaf7',
  ink: '#1a1a17',
  muted: '#6b6a63',
  line: '#e6e3db',
  incident: '#c2410c',
  incidentSoft: '#fdeee4',
  accent: '#2f5bd3',
  accentSoft: '#e8eefc',
};

// Satori needs TTF/OTF/WOFF (not WOFF2), so these come from the static @fontsource packages.
const fontFile = (pkg: string, file: string) =>
  readFile(join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files', file));

let fonts: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;
function loadFonts() {
  fonts ??= Promise.all([
    fontFile('newsreader', 'newsreader-latin-500-normal.woff'),
    fontFile('inter', 'inter-latin-400-normal.woff'),
    fontFile('inter', 'inter-latin-600-normal.woff'),
  ]).then(([serif, sans, sansBold]) => [
    { name: 'Newsreader', data: serif, weight: 500, style: 'normal' as const },
    { name: 'Inter', data: sans, weight: 400, style: 'normal' as const },
    { name: 'Inter', data: sansBold, weight: 600, style: 'normal' as const },
  ]);
  return fonts;
}

type Node = { type: string; props: { style?: Record<string, unknown>; children?: unknown } };
const h = (style: Record<string, unknown>, children?: unknown): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});

export interface OgInput {
  siteName: string;
  /** Small label above the title, e.g. "Postmortem". */
  label: string;
  incident?: boolean;
  /** Company name, shown above the title. */
  kicker?: string;
  title: string;
  /** One or two lines under the title. */
  subtitle?: string;
  /** Short facts along the bottom, e.g. ["27 minutes", "Critical"]. */
  facts?: string[];
}

export async function renderOg(input: OgInput): Promise<Buffer> {
  const titleSize = input.title.length > 80 ? 52 : input.title.length > 50 ? 62 : 72;
  const tone = input.incident
    ? { fg: COLORS.incident, bg: COLORS.incidentSoft }
    : { fg: COLORS.accent, bg: COLORS.accentSoft };

  const tree = h(
    {
      width: 1200,
      height: 630,
      boxSizing: 'border-box',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '64px 72px',
      backgroundColor: COLORS.bg,
      fontFamily: 'Inter',
      color: COLORS.ink,
      borderTop: `12px solid ${COLORS.incident}`,
    },
    [
      h({ alignItems: 'center', justifyContent: 'space-between' }, [
        h({ alignItems: 'center', gap: 14, fontFamily: 'Newsreader', fontSize: 34 }, [
          h({ width: 16, height: 16, borderRadius: 16, backgroundColor: COLORS.incident }),
          input.siteName,
        ]),
        h(
          {
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: tone.fg,
            backgroundColor: tone.bg,
            padding: '8px 18px',
            borderRadius: 999,
          },
          input.label,
        ),
      ]),
      h({ flexDirection: 'column', gap: 18, width: 1056 }, [
        input.kicker ? h({ fontSize: 30, fontWeight: 600, color: COLORS.muted }, input.kicker) : null,
        h({ fontFamily: 'Newsreader', fontSize: titleSize, lineHeight: 1.08, letterSpacing: -1, width: 1056 }, input.title),
        input.subtitle ? h({ fontSize: 26, lineHeight: 1.4, color: COLORS.muted, width: 1000 }, input.subtitle) : null,
      ].filter(Boolean)),
      h(
        { gap: 14, borderTop: `1px solid ${COLORS.line}`, paddingTop: 24, fontSize: 22, color: COLORS.muted },
        (input.facts ?? []).map((f, i) =>
          h({ gap: 14, alignItems: 'center' }, i === 0 ? [f] : [h({ color: COLORS.line }, '·'), f]),
        ),
      ),
    ],
  );

  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: await loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}

/** Clamp text to a length at a word boundary. */
export const clamp = (s: string, n: number) =>
  s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n)).replace(/[,.;:]$/, '')}…`;
