import type { Random } from './random';

/** 棋類電腦共用的搜尋（alpha-beta）。score 是對「輪到走的人」有利的分數。 */
export interface Board<S, M> {
  moves(state: S): M[];
  play(state: S, move: M): S;
  score(state: S): number;
  /** 走完還是同一個人（跳棋連跳、黑白棋跳過）時回傳 true */
  same?(before: S, after: S): boolean;
}
export const bestMove = <S, M>(game: Board<S, M>, state: S, depth: number, random: Random, slack = 0): M | undefined => {
  const value = (s: S, left: number, alpha: number, beta: number): number => {
    const moves = left ? game.moves(s) : [];
    if (!moves.length) return game.score(s) * (1 + left * 0.01);
    let best = -Infinity;
    for (const m of moves) {
      const next = game.play(s, m);
      const v = game.same?.(s, next) ? value(next, left - 1, alpha, beta) : -value(next, left - 1, -beta, -alpha);
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
      if (alpha >= beta) break;
    }
    return best;
  };
  let best = -Infinity;
  const rated = game.moves(state).map((move) => {
    const next = game.play(state, move);
    const floor = best === -Infinity ? -Infinity : best - slack - 1e-6;
    const v = game.same?.(state, next) ? value(next, depth - 1, floor, Infinity) : -value(next, depth - 1, -Infinity, -floor);
    best = Math.max(best, v);
    return { move, v };
  });
  /* 差不多好的走法隨機挑，每盤才不會一樣 */
  const good = rated.filter((x) => x.v >= best - slack);
  return good[Math.floor(random() * good.length)]?.move;
};
