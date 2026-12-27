import type { Pieces } from './kit.ts'

/** How bright the brightest stored value is. Light is stored as a square root, so the darks keep their steps. */
export const LAMP_MAX = 6
export const SKY_MAX = 1.6

export const corners = (pieces: Pieces) => Object.values(pieces).reduce((sum, k) => sum + k.count, 0)

export const flatten = async (file: ArrayBuffer) => new Uint8Array(await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())

/** The calculated light of a set (scripts/bake.ts), one part for each piece. Null when it does not belong to these pieces. Each value is stored as the step from the one before it, which packs smaller. */
export function unpack(flat: Uint8Array, pieces: Pieces) {
  if (flat.length !== corners(pieces) * 4) return null
  for (let i = 4; i < flat.length; i++) flat[i] += flat[i - 4]
  let from = 0
  return Object.fromEntries(Object.entries(pieces).map(([name, k]) => [name, flat.subarray(from, (from += k.count * 4))]))
}

export function pack(flat: Uint8Array) {
  const out = flat.slice()
  for (let i = flat.length - 1; i >= 4; i--) out[i] = flat[i] - flat[i - 4]
  return out
}
