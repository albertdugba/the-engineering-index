import { writeFile } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';
import { iconSvg } from '../src/lib/brand.ts';

const png = (svg: string, size: number) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();

await writeFile('public/favicon.svg', iconSvg() + '\n');
await writeFile('public/apple-touch-icon.png', png(iconSvg({ rounded: false }), 180));
await writeFile('public/icon-512.png', png(iconSvg(), 512));
console.log('Wrote public/favicon.svg, apple-touch-icon.png and icon-512.png');
