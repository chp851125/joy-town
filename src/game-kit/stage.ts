import { icon, icons } from '../lib/html';
import { best, muted } from '../lib/store';
import { playSound } from './sound';
import { H, W, type CreateGame, type Point, type Sprite } from './types';

const loadImage = (svg: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('圖片載入失敗'));
    image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  });

/**
 * 每款遊戲共用的外殼：畫布縮放、主迴圈、滑鼠／觸控／鍵盤、
 * 暫停、音效開關、最高分，以及開始和結束畫面。
 */
export const mountStage = async (root: HTMLElement, id: string, create: CreateGame) => {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const overlay = find('overlay');
  const [title, message, action] = [find('title'), find('message'), find<HTMLButtonElement>('action')];
  const [scoreText, statusText, bestText] = [find('score'), find('status'), find('best')];
  const restart = find<HTMLButtonElement>('restart');
  const [pauseButton, muteButton] = [find<HTMLButtonElement>('pause'), find<HTMLButtonElement>('mute')];

  let state: 'ready' | 'playing' | 'paused' | 'over' = 'ready';
  const held = new Set<string>();
  const showBest = () => (bestText.textContent = String(best.get(id)));
  const showOverlay = (heading: string, text: string, label: string) => {
    title.textContent = heading;
    message.textContent = text;
    action.textContent = label;
    overlay.hidden = false;
    held.clear();
    restart.hidden = state !== 'paused';
    pauseButton.disabled = true;
    /* 先鎖一下，避免連點或連按空白鍵不小心直接跳過結果 */
    action.disabled = true;
    setTimeout(() => {
      action.disabled = false;
      action.focus({ preventScroll: true });
    }, 450);
  };

  const game = await create({
    ctx,
    async sprite(svg, half, scale) {
      const size = half * 2;
      const pixels = Math.ceil(size * scale * 2);
      const image = await loadImage(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-half} ${-half} ${size} ${size}" width="${pixels}" height="${pixels}">${svg}</svg>`,
      );
      const cache = document.createElement('canvas');
      cache.width = cache.height = pixels;
      cache.getContext('2d')!.drawImage(image, 0, 0);
      const draw: Sprite = (x, y, s = 1, angle = 0, sx = 1, sy = 1) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(s * sx, s * sy);
        ctx.drawImage(cache, -half, -half, size, size);
        ctx.restore();
      };
      return draw;
    },
    sound: playSound,
    held,
    best: () => best.get(id),
    hud(score, status) {
      scoreText.textContent = String(score);
      statusText.textContent = status;
    },
    end(score, heading, text) {
      state = 'over';
      const record = score > best.get(id);
      if (record) best.set(id, score);
      showBest();
      playSound(record ? 'great' : 'over');
      showOverlay(heading, `${record ? '新紀錄！' : ''}${text}`, '再玩一次');
    },
  });

  const play = () => {
    if (state !== 'paused') game.start();
    state = 'playing';
    overlay.hidden = true;
    pauseButton.disabled = false;
    canvas.focus({ preventScroll: true });
  };
  const pause = () => {
    if (state !== 'playing') return;
    state = 'paused';
    showOverlay('暫停中', '準備好再繼續。', '繼續');
  };
  action.addEventListener('click', play);
  restart.addEventListener('click', () => {
    state = 'ready';
    play();
  });
  pauseButton.addEventListener('click', pause);
  document.addEventListener('visibilitychange', () => document.hidden && pause());

  const showMute = () => {
    const off = muted.get();
    muteButton.innerHTML = icon(off ? icons.mute : icons.sound);
    muteButton.setAttribute('aria-pressed', String(off));
  };
  muteButton.addEventListener('click', () => {
    muted.set(!muted.get());
    showMute();
    if (state === 'playing') canvas.focus({ preventScroll: true });
  });
  showMute();
  showBest();

  const point = (event: PointerEvent): Point => {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * W,
      y: ((event.clientY - box.top) / box.height) * H,
      touch: event.pointerType === 'touch',
    };
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (state !== 'playing' || !event.isPrimary) return;
    if (event.button === 2) game.alt?.(point(event));
    if (event.button) return;
    canvas.setPointerCapture(event.pointerId);
    game.down?.(point(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    if (state === 'playing' && event.isPrimary) game.move?.(point(event));
  });
  for (const type of ['pointerup', 'pointercancel'] as const)
    canvas.addEventListener(type, (event) => {
      if (state === 'playing' && event.isPrimary) game.up?.(point(event));
    });
  /* 整個遊戲視窗都不跳右鍵選單、不反白、不能拖曳，玩到一半才不會被打斷 */
  for (const type of ['contextmenu', 'selectstart', 'dragstart'])
    root.addEventListener(type, (event) => event.preventDefault());
  document.addEventListener('keydown', (event) => {
    if (state !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
    if ((event.target as Element).closest('button, a, input, select')) return;
    if (event.code === 'KeyP' || event.code === 'Escape') pause();
    else {
      held.add(event.code);
      /* 按住不放時遊戲只收到一次，但仍要擋住方向鍵和空白鍵捲動頁面 */
      if ((!event.repeat && game.key?.(event.code)) || /^(Arrow|Space)/.test(event.code)) event.preventDefault();
    }
  });
  document.addEventListener('keyup', (event) => held.delete(event.code));
  addEventListener('blur', () => held.clear());

  const resize = () => {
    const width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2));
    if (!width) return;
    canvas.width = width;
    canvas.height = Math.round((width * H) / W);
    ctx.setTransform(width / W, 0, 0, width / W, 0, 0);
    game.draw();
  };
  new ResizeObserver(resize).observe(canvas);

  game.start();
  resize();
  showOverlay(title.textContent!, message.textContent!, '開始玩');

  let last = performance.now();
  const frame = (now: number) => {
    /* 卡頓時最多只補 0.05 秒，避免一回神就輸了 */
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (state === 'playing') {
      game.update(dt);
      game.draw();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
