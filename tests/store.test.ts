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

it('最高分只留在這次瀏覽，不存進瀏覽器', async () => {
  const storage = fakeStorage({});
  const { best } = await import('../src/lib/store');
  best.set('snake', 30);
  expect(best.get('snake')).toBe(30);
  expect(best.get('goldfish')).toBe(0);
  expect(Object.keys(storage)).toEqual([]);

  vi.resetModules();
  expect((await import('../src/lib/store')).best.get('snake')).toBe(0);
});

it('清掉以前存的最高分，其他資料留著', async () => {
  const storage = fakeStorage({ 'joytown-best-snake': '30', 'joytown-best-mochi-rope': '5', 'joytown-fav': '["snake"]', 'joytown-save-match-three': '2' });
  const { clearOldBest, favorites } = await import('../src/lib/store');
  clearOldBest();
  expect(Object.keys(storage)).toEqual(['joytown-fav', 'joytown-save-match-three']);
  expect(favorites.all()).toEqual(['snake']);
});
