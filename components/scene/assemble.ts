/** Puts the still part of a set together, with its light. Kept apart from built.ts, which starts a helper that needs this. */
import type { Lamp, Pieces } from './kit.ts'
import { flatten, unpack } from './light.ts'

const sets = {
  street: () => import('../street/set.ts'),
  websites: () => import('../websites/set.ts'),
  market: () => import('../market/set.ts'),
  games: () => import('../games/set.ts'),
}
export type SetName = keyof typeof sets
/** Pieces nobody worked out light for: the city behind the street shines by itself, and what a player holds is always on the move. */
const unlit: Partial<Record<SetName, () => Promise<Pieces>>> = { street: async () => ({ towers: (await import('../street/city.ts')).skyline() }), games: async () => (await import('../games/set.ts')).loose() }
type Numbers = Float32Array | Int8Array | Uint8Array
/** One piece in a form that can be handed from one core to another. */
export type Parts = { lamps: Lamp[]; marks: number[]; index: Uint16Array | Uint32Array; columns: [name: string, array: Numbers, wide: number][]; ball: [x: number, y: number, z: number, r: number] }

export async function assemble(name: SetName, light: Promise<ArrayBuffer | null>): Promise<Record<string, Parts>> {
  const pieces: Pieces = (await sets[name]()).default()
  const file = await light
  const shines = file && unpack(await flatten(file), pieces)
  return Object.fromEntries(Object.entries({ ...pieces, ...(await unlit[name]?.()) }).map(([key, kit]) => {
    const g = kit.geometry(shines?.[key])
    g.computeBoundingSphere()
    const { center: c, radius } = g.boundingSphere!
    return [key, { lamps: kit.lamps, marks: kit.marks, index: g.index!.array as Uint16Array, columns: Object.entries(g.attributes).map(([n, a]) => [n, a.array as Numbers, a.itemSize]), ball: [c.x, c.y, c.z, radius] }]
  }))
}
