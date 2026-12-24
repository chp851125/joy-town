import type { APIRoute, GetStaticPaths } from 'astro';
import { svg } from '../../art/draw';
import { thumbs } from '../../art/thumbs';
import { allGames } from '../../lib/catalog';

export const getStaticPaths: GetStaticPaths = async () =>
  (await allGames())
    .filter((x) => !x.image || x.image === `thumbs/${x.id}.svg`)
    .map(({ id }) => {
      if (!thumbs[id]) throw new Error(`遊戲 ${id} 沒有縮圖，請在 src/art/thumbs.ts 加上，或在 JSON 填 image`);
      return { params: { id }, props: { art: thumbs[id] } };
    });

export const GET: APIRoute = ({ props }) =>
  new Response(svg(160, 120, props.art as string), { headers: { 'content-type': 'image/svg+xml' } });
