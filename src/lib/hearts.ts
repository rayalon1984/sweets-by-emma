/** Hearts live only on the visitor's phone (localStorage); there is no backend and no public count. */
export const HEARTS_KEY = 'sbe:hearts';

export function parseHearts(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export const toggleHeart = (list: string[], id: string): string[] =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
