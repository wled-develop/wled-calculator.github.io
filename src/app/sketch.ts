/** colour of an automotive blade fuse by rating (ISO 8820-3), index = TABLES.fuses order */
export const FUSE_FILL = ['#9e9e9e', '#8e44ad', '#f48fb1', '#c8a77a', '#8d5524', '#e53935', '#1e88e5', '#fdd835', '#f5f5f5', '#43a047'];

/** relative position (0…1) of each injection along the strip, matching the current split of the core */
export function injectionPositions(count: number, noEnd: boolean): number[] {
  if (count === 1) return [0];
  if (noEnd) return Array.from({ length: count }, (_, k) => (k === 0 ? 0 : (2 * k) / (2 * count - 1)));
  return Array.from({ length: count }, (_, k) => k / (count - 1));
}
