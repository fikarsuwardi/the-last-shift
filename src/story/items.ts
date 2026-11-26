/** Things customers buy. Prices in US dollars (the store and city are fictional). */

export interface Item {
  id: string;
  name: string;
  price: number;
  /** Texture (`item-<art>`); items that look alike share one. */
  art: string;
}

export const ITEMS: Record<string, Item> = {
  gum: { id: 'gum', name: 'Mint gum', price: 1.2, art: 'gum' },
  coffee: { id: 'coffee', name: 'Hot coffee', price: 1.75, art: 'coffee' },
  catfood: { id: 'catfood', name: 'Cat food', price: 2.1, art: 'catfood' },
  oranges: { id: 'oranges', name: 'Two oranges', price: 1.6, art: 'oranges' },
  newspaper: { id: 'newspaper', name: 'Newspaper', price: 1.5, art: 'newspaper' },
  noodles: { id: 'noodles', name: 'Extra spicy noodles', price: 1.95, art: 'noodles' },
  energy: { id: 'energy', name: 'Energy drink', price: 2.4, art: 'energy' },
  energy2: { id: 'energy2', name: 'Energy drink', price: 2.4, art: 'energy' },
  bandages: { id: 'bandages', name: 'Bandages', price: 6.4, art: 'bandages' },
  flashlight: { id: 'flashlight', name: 'Flashlight', price: 7.25, art: 'flashlight' },
  water: { id: 'water', name: 'Bottled water', price: 1.2, art: 'water' },
};

export function money(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function total(itemIds: readonly string[]): number {
  return Math.round(itemIds.reduce((sum, id) => sum + (ITEMS[id]?.price ?? 0), 0) * 100) / 100;
}
