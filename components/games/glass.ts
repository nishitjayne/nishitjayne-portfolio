/** What all three games share: the light of their own small world, and what is written on the glass in front of it. */
import { CanvasTexture, Color, Group, Mesh, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Vector2, Vector3, type BufferGeometry, type RawShaderMaterial, type Scene } from 'three'
import type { Lamp, Point } from '../scene/kit.ts'
import { letters } from '../scene/print.ts'
import { soft, type Look } from '../scene/soft.ts'
import { SUN } from './set.ts'

/** Dots of a plate for each of the 1280 across the picture. */
const SHARP = 1.5
export type Pen = CanvasRenderingContext2D
export type Shapes = Record<string, { geometry: BufferGeometry; lamps: Lamp[]; marks: number[] }>
/** One game: what the camera sees, what happens in `dt` seconds, and what a press at a spot of the picture does. `hand` is where the visitor points, or nothing while the game plays by itself. */
export type Game = { scene: Scene; camera: PerspectiveCamera; frame: (dt: number, hand?: Vector2) => void; press: (at: Vector2) => void; /** somebody sits down, or gets up */ sit: (down: boolean) => void; /** how large the letters are */ fit: (big?: number) => void }

/** The air of a small world: no evening and no haze, only its own sky and its own sun. */
export function world(sky: string, much: number) {
  const light = new Color(sky).multiplyScalar(much)
  const own = { day: { value: 0 }, rain: { value: 0 }, indoors: { value: 1 }, hall: { value: light }, sky: { value: light }, who: { value: 0 }, dim: { value: 1 }, lift: { value: new Vector3() }, near: { value: 0 }, posts: { value: Array(7).fill(-999) }, film: { value: 0 } }
  const paint = (look: Look): RawShaderMaterial => { const m = soft({ both: true, ...look }); Object.assign(m.uniforms, own); return m }
  return {
    still: paint({ baked: true }),
    /** for what moves: the same sun, without shadows */
    moving: (look: Look = {}) => paint({ lamps: [[SUN.map((v) => v * 100) as Point, '#ffefd2', 31000]], ...look }),
  }
}

/** Letters and signs on the glass. Every plate hangs on an edge of the picture: `side` says on which (-1, 0 or 1 across and up), `gap` how far from it. */
export function glass(camera: PerspectiveCamera) {
  const all = new Group()
  camera.add(all)
  const plates: { mesh: Mesh; size: [number, number]; side: [number, number]; gap: [number, number]; spare: boolean }[] = []
  let big = 1
  const lay = () => {
    all.position.z = -1
    all.scale.setScalar(((2 * Math.tan((camera.fov * Math.PI) / 360)) / 720) * big)
    for (const { mesh, size, side, gap, spare } of plates) {
      mesh.visible = !spare || big < 1.4
      mesh.position.set(side[0] * (640 / big - gap[0] - size[0] / 2) + (side[0] ? 0 : gap[0]), side[1] * (360 / big - gap[1] - size[1] / 2), 0)
    }
  }
  const glass = {
    /** Paints a plate now, and again whenever it is called. A `spare` one steps aside where the letters have to be large. */
    plate<T extends unknown[]>(size: [number, number], side: [number, number], gap: [number, number], draw: (c: Pen, ...told: T) => void, spare = false) {
      const canvas = document.createElement('canvas')
      canvas.width = size[0] * SHARP
      canvas.height = size[1] * SHARP
      const c = canvas.getContext('2d', { willReadFrequently: true })!
      const picture = new CanvasTexture(canvas)
      picture.colorSpace = SRGBColorSpace
      const paint = soft({ picture, tinted: false, clear: true, glow: 1 })
      Object.assign(paint.uniforms, { sky: { value: new Color(0) }, day: { value: 0 }, near: { value: 0 }, film: { value: 0 }, indoors: { value: 1 }, hall: { value: new Color(0) } })
      paint.depthTest = false
      const mesh = new Mesh(new PlaneGeometry(...size), paint)
      mesh.renderOrder = 10 + plates.length
      mesh.frustumCulled = false
      all.add(mesh)
      plates.push({ mesh, size, side, gap, spare })
      lay()
      return Object.assign((...told: T) => {
        c.setTransform(SHARP, 0, 0, SHARP, 0, 0)
        c.clearRect(0, 0, ...size)
        draw(c, ...told)
        picture.needsUpdate = true
      }, { mesh })
    },
    /** Letters of another size, or the same ones again after the camera has looked elsewhere. */
    fit(to = big) { big = to; lay() },
    /** Puts something where the visitor points. */
    point(mesh: Mesh, at: Vector2) { mesh.position.set((at.x * 640) / big, (at.y * 360) / big, 0) },
    /** What Nishit types down there. Whoever plays has it out of the way a few seconds later. */
    talk(first: string, up: number) {
      const words = glass.plate([560, 74], [-1, -1], [22, up], chat)
      const { fade } = words.mesh.material.uniforms
      const lines = [first]
      let age = 0
      words(lines)
      return {
        say(line: string) { lines.push(line); age = 0; words(lines) },
        pass(dt: number, played: boolean) { age += dt; fade.value = played ? Math.min(1, Math.max(0, 6.5 - age)) : 1 },
      }
    },
  }
  return glass
}

export const write = (c: Pen, text: string, x: number, y: number, size: number, ink: string, { weight = 700, side = 'left' as CanvasTextAlign, wide = 0 } = {}) => {
  c.font = `${weight} ${size}px ${letters()}`
  if (wide) { const w = c.measureText(text).width; if (w > wide) c.font = `${weight} ${(size * wide) / w}px ${letters()}` }
  c.textAlign = side
  c.textBaseline = 'middle'
  c.fillStyle = ink
  c.fillText(text, x, y + size * 0.06)
  return c.measureText(text).width
}
export const slab = (c: Pen, x: number, y: number, w: number, h: number, r: number, ink: string) => { c.fillStyle = ink; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
/** Two lines somebody typed: who, and what. */
export const chat = (c: Pen, said: readonly string[]) => said.slice(-2).forEach((line, i, all) => {
  const y = 24 + (2 - all.length + i) * 36
  c.shadowColor = 'rgba(0,0,0,.9)'
  c.shadowBlur = 5
  const w = write(c, 'nishit: ', 12, y, 25, '#ffd27a')
  const long = 12 + w + write(c, line, 12 + w, y, 25, '#ffffff', { weight: 600, wide: 536 - w })
  c.shadowBlur = 0
  c.globalCompositeOperation = 'destination-over' // the strip behind the words, now that it is known how long they are
  slab(c, 0, y - 17, long + 12, 34, 6, 'rgba(8,12,20,.72)')
  c.globalCompositeOperation = 'source-over'
})
export const clock = (left: number) => `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`
