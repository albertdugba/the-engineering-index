import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { iconSvg } from './brand';

const MARK = `data:image/svg+xml;base64,${Buffer.from(iconSvg()).toString('base64')}`;

const COLORS = {
  bg: '#fbfaf7',
  ink: '#1a1a17',
  muted: '#6b6a63',
  line: '#e6e3db',
  incident: '#c2410c',
  incidentSoft: '#fdeee4',
  brand: '#0000c8',
  brandSoft: '#e6eeff',
};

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
  label: string;
  incident?: boolean;
  kicker?: string;
  /** A company logo as a data: URI, shown before the kicker. */
  logo?: string;
  title: string;
  subtitle?: string;
  facts?: string[];
  /** Short line at the bottom right, such as where the link goes. */
  footer?: string;
}

export async function renderOg(input: OgInput): Promise<Buffer> {
  const titleSize = input.title.length > 80 ? 52 : input.title.length > 50 ? 62 : 72;
  const tone = input.incident
    ? { fg: COLORS.incident, bg: COLORS.incidentSoft }
    : { fg: COLORS.brand, bg: COLORS.brandSoft };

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
      borderTop: `12px solid ${COLORS.brand}`,
    },
    [
      h({ alignItems: 'center', justifyContent: 'space-between' }, [
        h({ alignItems: 'center', gap: 14, fontFamily: 'Newsreader', fontSize: 34 }, [
          { type: 'img', props: { src: MARK, width: 40, height: 40 } },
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
      h(
        { flexDirection: 'column', gap: 18, width: 1056 },
        [
          input.kicker
            ? h(
                { alignItems: 'center', gap: 14, fontSize: 30, fontWeight: 600, color: COLORS.muted },
                [
                  input.logo
                    ? h(
                        {
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          border: `1px solid ${COLORS.line}`,
                          backgroundColor: '#fff',
                          alignItems: 'center',
                          justifyContent: 'center',
                        },
                        [{ type: 'img', props: { src: input.logo, width: 30, height: 30 } }],
                      )
                    : null,
                  input.kicker,
                ].filter(Boolean),
              )
            : null,
          h(
            { fontFamily: 'Newsreader', fontSize: titleSize, lineHeight: 1.08, letterSpacing: -1, width: 1056 },
            input.title,
          ),
          input.subtitle
            ? h({ fontSize: 26, lineHeight: 1.4, color: COLORS.muted, width: 1000 }, input.subtitle)
            : null,
        ].filter(Boolean),
      ),
      h(
        {
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 24,
          borderTop: `1px solid ${COLORS.line}`,
          paddingTop: 24,
          fontSize: 22,
          color: COLORS.muted,
        },
        [
          h(
            { gap: 14, alignItems: 'center' },
            (input.facts ?? []).map((f, i) =>
              h({ gap: 14, alignItems: 'center' }, i === 0 ? [f] : [h({ color: COLORS.line }, '·'), f]),
            ),
          ),
          input.footer ? h({ color: COLORS.brand, fontWeight: 600, flexShrink: 0 }, input.footer) : null,
        ].filter(Boolean),
      ),
    ],
  );

  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: await loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}

/** A company's logo from public/favicons, as a data: URI, if we have one. */
export async function companyLogo(slug: string): Promise<string | undefined> {
  try {
    const png = await readFile(join(process.cwd(), 'public', 'favicons', `${slug}.png`));
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch {
    return undefined;
  }
}

export const clamp = (s: string, n: number) =>
  s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n)).replace(/[,.;:]$/, '')}…`;
