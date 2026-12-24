import { describe, expect, it } from 'vitest';
import { curly, kongkongArt, mayor, plop, plopHead } from '../src/art/characters';
import { hero, thumbs } from '../src/art/thumbs';

const drawings = { ...thumbs, hero, kongkong: kongkongArt(), kongkongDizzy: kongkongArt({ a: [-23, 27, 20] }, '#ffc4d6', '', true), curly: curly(), plop: plop(), plopHead: plopHead(false), mayor: mayor() };

/* 縮圖是獨立的 SVG 檔，屬性重複或標籤沒關，整張圖就會消失 */
describe.each(Object.entries(drawings))('插圖 %s', (_, svg) => {
  it('沒有重複的屬性', () => {
    for (const [, attributes] of svg.matchAll(/<\w+ ([^>]*?)\/?>/g)) {
      const keys = [...attributes!.matchAll(/([\w-]+)="/g)].map((x) => x[1]);
      expect(new Set(keys).size, attributes).toBe(keys.length);
    }
  });
  it('標籤成對，也沒有算壞的數字', () => {
    expect(svg.match(/<g[ >]/g)?.length ?? 0).toBe(svg.match(/<\/g>/g)?.length ?? 0);
    expect(svg).not.toMatch(/NaN|undefined/);
  });
});
