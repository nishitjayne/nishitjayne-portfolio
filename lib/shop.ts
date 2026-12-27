/** /for/Chai-Point is a page made for Chai Point. Letters, digits and what a sign needs; as long as fits on the board. */
export function shopName(slug: string) {
  let name = ''
  try { name = decodeURIComponent(slug).replace(/[-_\s]+/g, ' ').trim() } catch { /* a broken address is no name */ }
  return /^[\p{Script=Latin}\d &'.+!]{2,28}$/u.test(name) ? name : ''
}
