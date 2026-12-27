import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

/** 跟瀏覽器一樣，存進去的東西會變成物件的屬性 */
const fakeStorage = (saved: Record<string, string>) => {
  const storage = Object.assign(
    Object.create({
      getItem: (key: string) => (storage[key] as string | undefined) ?? null,
      setItem: (key: string, value: string) => void (storage[key] = value),
      removeItem: (key: string) => void delete storage[key],
    }) as Record<string, unknown>,
    saved,
  );
  vi.stubGlobal('localStorage', storage);
  return storage;
};

it('最高分和靜音只留在這一頁，不存進瀏覽器', async () => {
  const storage = fakeStorage({});
  const { best, muted } = await import('../src/lib/store');
  best.set('snake', 30);
  muted.set(true);
  expect([best.get('snake'), best.get('goldfish'), muted.get()]).toEqual([30, 0, true]);
  expect(Object.keys(storage)).toEqual([]);

  vi.resetModules();
  const fresh = await import('../src/lib/store');
  expect([fresh.best.get('snake'), fresh.muted.get()]).toEqual([0, false]);
});

it('清掉以前存的資料，不動同網址下其他專案的', async () => {
  const storage = fakeStorage({ 'joytown-best-snake': '30', 'joytown-fav': '["snake"]', 'joytown-look': '{}', 'joytown-save-match-three': '2', 'other-app': '1' });
  (await import('../src/lib/store')).clearOldData();
  expect(Object.keys(storage)).toEqual(['other-app']);
});

it('整站的程式都不寫入瀏覽器儲存', () => {
  const files = import.meta.glob<string>('../src/**/*.{ts,astro}', { query: '?raw', import: 'default', eager: true });
  expect(Object.keys(files).length).toBeGreaterThan(200);
  const saves = /localStorage\s*(\.setItem|\[)|sessionStorage|document\.cookie|cookieStore|indexedDB/;
  expect(Object.keys(files).filter((x) => saves.test(files[x]!))).toEqual([]);
});
