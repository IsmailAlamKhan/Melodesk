import type { Item, Shelf } from '@melodesk/adapter';

export interface Bento {
  /** Songs to start right away, shown large. */
  quickPicks: Shelf | null;
  albums: Shelf | null;
  artists: Shelf | null;
  /** Everything else, in YouTube's order. */
  rest: Shelf[];
}

/** Whether most of a shelf is of one kind (action tiles such as "Shuffle all" do not count). */
function mostly(shelf: Shelf, kind: Item['kind']): boolean {
  const items = shelf.items.filter((i) => i.kind !== 'action');
  return items.length >= 2 && items.filter((i) => i.kind === kind).length * 2 > items.length;
}

/**
 * Picks the shelves of the home feed that make up the bento at the top: the first shelf of songs,
 * of albums and of artists. Nothing is requested or reordered beyond that, and a kind the feed does
 * not have simply gets no tile. Only the first page of the feed is arranged, so that tiles do not
 * jump about as more of it loads.
 */
export function arrangeHome(shelves: readonly Shelf[]): Bento {
  const take = (kind: Item['kind'], not: (Shelf | null)[]): Shelf | null =>
    shelves.find((s) => !not.includes(s) && mostly(s, kind)) ?? null;
  const quickPicks = take('song', []);
  const albums = take('album', [quickPicks]);
  const artists = take('artist', [quickPicks, albums]);
  const used = new Set([quickPicks, albums, artists]);
  return { quickPicks, albums, artists, rest: shelves.filter((s) => !used.has(s)) };
}
