import type { TextKey } from '../i18n/text';

/** Things customers buy. Prices in US dollars (the store and city are fictional). */

export interface Item {
  id: string;
  name: TextKey;
  price: number;
  /** Texture (`item-<art>`); items that look alike share one. */
  art: string;
}

export const ITEMS: Record<string, Item> = {
  gum: { id: 'gum', name: 'item.gum', price: 1.2, art: 'gum' },
  coffee: { id: 'coffee', name: 'item.coffee', price: 1.75, art: 'coffee' },
  catfood: { id: 'catfood', name: 'item.catfood', price: 2.1, art: 'catfood' },
  oranges: { id: 'oranges', name: 'item.oranges', price: 1.6, art: 'oranges' },
  newspaper: { id: 'newspaper', name: 'item.newspaper', price: 1.5, art: 'newspaper' },
  noodles: { id: 'noodles', name: 'item.noodles', price: 1.95, art: 'noodles' },
  energy: { id: 'energy', name: 'item.energy', price: 2.4, art: 'energy' },
  energy2: { id: 'energy2', name: 'item.energy', price: 2.4, art: 'energy' },
  bandages: { id: 'bandages', name: 'item.bandages', price: 6.4, art: 'bandages' },
  flashlight: { id: 'flashlight', name: 'item.flashlight', price: 7.25, art: 'flashlight' },
  water: { id: 'water', name: 'item.water', price: 1.2, art: 'water' },
};

export function total(itemIds: readonly string[]): number {
  return Math.round(itemIds.reduce((sum, id) => sum + (ITEMS[id]?.price ?? 0), 0) * 100) / 100;
}
