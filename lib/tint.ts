/** A translucent wash of any CSS colour, tokens included. */
export function tint(color: string, percent = 13): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}
