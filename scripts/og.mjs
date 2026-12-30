// 공유 그림(1200×630)과 앱 그림
import { readFile } from 'node:fs/promises';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
const dir = 'node_modules/@fontsource/song-myung/files';
const fonts = await Promise.all([['T', 'song-myung-korean-400-normal.woff'], ['L', 'song-myung-latin-400-normal.woff']].map(async ([name, f]) => ({ name, data: await readFile(`${dir}/${f}`), weight: 400, style: 'normal' })));
const box = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
export async function ogImage({ lead, big, tail, note }) {
  const tree = box({ width: 1200, height: 630, background: '#4A0D18', padding: '46px 70px', fontFamily: 'T, L', color: '#15181B' }, [
    box({ flex: 1, flexDirection: 'column', justifyContent: 'space-between', background: '#E8EEF0', padding: '44px 56px' }, [
      box({ fontSize: 52, maxHeight: 132, overflow: 'hidden' }, lead),
      box({ alignItems: 'baseline' }, [box({ fontSize: 170, lineHeight: 1.1 }, big), box({ fontSize: 84, color: '#8A1C31', marginLeft: 34 }, tail)]),
      box({ fontSize: 34 }, note)])]);
  return new Resvg(await satori(tree, { width: 1200, height: 630, fonts }), { font: { loadSystemFonts: false } }).render().asPng();
}
export const icon = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
