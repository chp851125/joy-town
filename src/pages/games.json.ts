import type { APIRoute } from 'astro';
import { allGames } from '../lib/catalog';

/** 搜尋、篩選、隨機玩用的遊戲清單 */
export const GET: APIRoute = async () => Response.json(await allGames());
