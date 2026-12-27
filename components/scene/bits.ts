/** Little things every set needs. */
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, Mesh, PlaneGeometry, Sprite, SpriteMaterial, Texture, type ShaderMaterial } from 'three'
import { Kit, type Point } from './kit.ts'
import { print } from './print.ts'
import { air, FILM, soft, type Look } from './soft.ts'

/** Any shape at all, for a surface whose own shape is still on its way. */
export const bit = new PlaneGeometry()
export const PAINTED: Look = { picture: new Texture(), tinted: false }
/** A bit of each of these surfaces, to show to the graphics card ahead of time. */
export const swatches = (...looks: Look[]) => looks.map((look) => new Mesh(bit, soft(look)))

let unseen: ShaderMaterial | undefined
/** A box nobody sees, a little larger than the thing, so it is easy to hit with a finger. */
export const hit = (at: Point, size: Point) => { const m = new Mesh(new BoxGeometry(...size), (unseen ??= soft())); m.position.set(...at); m.visible = false; return m }

let round: Texture | undefined
/** A soft round glow round a lamp. */
export function halo(at: Point, color: string, size: number, strength: number) {
  round ??= print(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    for (const [stop, a] of [[0, 0.9], [0.08, 0.5], [0.22, 0.2], [0.5, 0.05], [1, 0]]) g.addColorStop(stop, `rgba(255,255,255,${a})`)
    c.fillStyle = g
    c.fillRect(0, 0, w, w)
  })
  const s = new Sprite(new SpriteMaterial({ map: round, color: new Color(color).multiplyScalar(strength), blending: AdditiveBlending, depthWrite: false, transparent: true }))
  s.material.onBeforeCompile = (made) => {
    made.uniforms.film = air.film
    made.fragmentShader = made.fragmentShader.replace('void main', `${FILM}void main`).replace('#include <colorspace_fragment>', 'gl_FragColor = filmed(gl_FragColor);')
  }
  s.position.set(...at)
  s.scale.setScalar(size)
  return s
}

let dark: Texture | undefined
/** The soft shadow under something that moves over the ground: without one it floats. */
export function under(w: number, d: number) {
  dark ??= print(64, 64, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    for (const [stop, a] of [[0, 0.72], [0.35, 0.5], [0.7, 0.14], [1, 0]]) g.addColorStop(stop, `rgba(6,8,18,${a})`)
    c.fillStyle = g
    c.fillRect(0, 0, s, s)
  })
  return new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), soft({ picture: dark, tinted: false, clear: true }))
}

/** The shape of something small that moves. */
export const kit = (build: (k: Kit) => void) => { const k = new Kit(); build(k); return k.geometry() }
/** The next line on every call, and from the start again after the last. */
export const turns = (list: readonly string[]) => { let i = 0; return () => list[i++ % list.length] }

/** Flat pictures cut out of one sheet, joined into a single mesh. */
export function sheet(parts: { at: Point; turn?: number; size: [number, number]; view: [number, number, number, number] }[]) {
  const [at, face, uv, index]: number[][] = [[], [], [], []]
  parts.forEach(({ at: [x, y, z], turn = 0, size: [w, h], view: [u0, v0, u1, v1] }, i) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
      at.push(x + a * w * c, y + b * h, z - a * w * s)
      face.push(s, 0, c)
      uv.push(a < 0 ? u0 : u1, b < 0 ? v0 : v1)
    }
    index.push(...[0, 1, 2, 2, 1, 3].map((n) => n + i * 4))
  })
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(face), 3)).setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)).setIndex(index)
}
