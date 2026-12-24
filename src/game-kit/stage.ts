import { icon, icons } from '../lib/html';
import { best, muted } from '../lib/store';
import { playSound } from './sound';
import { FULL, arrange, locate, type Layout, type Placed } from './arrange';
import { H, TALL, W, type CreateGame, type Point, type Sprite } from './types';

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
export const mountStage = async (root: HTMLElement, id: string, module: { default: CreateGame; tall?: boolean }, layout?: Layout) => {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const overlay = find('overlay');
  const [title, message, action] = [find('title'), find('message'), find<HTMLButtonElement>('action')];
  const [scoreText, statusText, bestText] = [find('score'), find('status'), find('best')];
  const restart = find<HTMLButtonElement>('restart');
  const turnButton = find<HTMLButtonElement>('turn');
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

  /** 手機直拿時遊戲佔滿整個螢幕，見 play.css */
  const upright = matchMedia('(max-width: 700px) and (orientation: portrait)');
  const tall = Boolean(module.tall && upright.matches);
  const game = await module.default({
    ctx,
    tall,
    w: tall ? TALL.w : W,
    h: tall ? TALL.h : H,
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

  /** 畫面分成哪幾塊、各放在哪裡（單位是畫布的 CSS 像素） */
  let parts: Placed[] = [];
  let used: Layout | undefined;
  let turned = false;
  const whole: Layout = tall ? [0, 0, TALL.w, TALL.h] : FULL;
  const wanted = () => (upright.matches && !tall && !turned ? (game.phone?.() ?? layout ?? whole) : whole);
  const place = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    showTurn();
    used = wanted();
    parts = arrange(used, turned ? h : w, turned ? w : h);
  };
  const point = (event: PointerEvent): Point => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    return { ...(turned ? locate(parts, y, box.width - x) : locate(parts, x, y)), touch: event.pointerType === 'touch' };
  };
  const fingers = new Map<number, Point>();
  const touch = (event: PointerEvent, down: boolean) => {
    if (!game.fingers) return;
    if (down) fingers.set(event.pointerId, point(event));
    else fingers.delete(event.pointerId);
    if (state === 'playing') game.fingers([...fingers.values()]);
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (state !== 'playing') return;
    if (!event.button) touch(event, true);
    if (!event.isPrimary) return;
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
      touch(event, false);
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

  /** 遊戲畫面上下剩下的地方，塗成緊鄰那一邊的顏色，看起來就像天空和地板延伸出去 */
  let [above, below] = ['', ''];
  let sampled = 0;
  const dot = document.createElement('canvas');
  dot.width = dot.height = 1;
  const probe = dot.getContext('2d', { willReadFrequently: true })!;
  const colorAt = (x: number, y: number) => {
    probe.drawImage(canvas, Math.round(x), Math.round(y), 1, 1, 0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return `rgb(${r} ${g} ${b})`;
  };
  const paint = () => {
    if (!canvas.width || !canvas.clientWidth) return;
    if (used !== wanted()) place();
    const dpr = canvas.width / canvas.clientWidth;
    const [w, h] = turned ? [canvas.clientHeight, canvas.clientWidth] : [canvas.clientWidth, canvas.clientHeight];
    const base = () => (turned ? ctx.setTransform(0, dpr, -dpr, 0, canvas.width, 0) : ctx.setTransform(dpr, 0, 0, dpr, 0, 0));
    base();
    ctx.globalAlpha = 1;
    const [top, last] = [parts[0]!, parts.at(-1)!];
    const [start, end] = [top.y, last.y + last.piece[3] * last.scale];
    const roomy = start > 1 || w - top.piece[2] * top.scale > 2;
    if (roomy) {
      ctx.fillStyle = above || '#8886';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = below || '#8886';
      ctx.fillRect(0, (start + end) / 2, w, h);
    }
    for (const { piece: [x, y, pw, ph], x: left, y: at, scale } of parts) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, at, pw * scale + 0.5, ph * scale + 0.5);
      ctx.clip();
      ctx.translate(left - x * scale, at - y * scale);
      ctx.scale(scale, scale);
      game.draw();
      ctx.restore();
    }
    if (roomy && !turned && performance.now() - sampled > 400) {
      sampled = performance.now();
      const seen = [above, below].join();
      above = colorAt((top.x + 8) * dpr, (start + 3) * dpr);
      below = colorAt((last.x + 8) * dpr, (end - 4) * dpr);
      if (seen !== [above, below].join()) paint();
    }
  };
  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const [w, h] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
    if (!w || !h) return;
    canvas.width = w;
    canvas.height = h;
    place();
    sampled = 0;
    paint();
  };
  const showTurn = () => {
    turnButton.hidden = !upright.matches || tall || Boolean(layout ?? game.phone?.());
    if (turnButton.hidden) turned = false;
    turnButton.setAttribute('aria-pressed', String(turned));
  };
  turnButton.addEventListener('click', () => {
    turned = !turned;
    resize();
  });
  upright.addEventListener('change', resize);
  new ResizeObserver(resize).observe(canvas);

  game.start();
  resize();
  showOverlay(title.textContent!, upright.matches ? message.dataset.touch! : message.textContent!, '開始玩');

  let last = performance.now();
  const frame = (now: number) => {
    /* 卡頓時最多只補 0.05 秒，避免一回神就輸了 */
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (state === 'playing') {
      game.update(dt);
      paint();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
