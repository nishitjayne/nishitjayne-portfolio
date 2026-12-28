/** The three screens in the gaming room. The games on them really run: seen through the window they play by themselves, from the chair the visitor plays. */
import { LinearMipmapLinearFilter, Mesh, PlaneGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera, type RawShaderMaterial, type Texture, type WebGLRenderer } from 'three'
import type { Game } from '../games/glass.ts'
import { hit } from '../scene/bits.ts'
import { built } from '../scene/built.ts'
import { calm } from '../scene/glide.ts'
import { smooth } from '../scene/path.ts'
import { air, soft } from '../scene/soft.ts'
import { GAMES, OPEN, POSTS } from './den.ts'
import type { Moment } from './moving.ts'
import { GAP, HOME } from './set.ts'
import { games as names, seat } from './stops.ts'

const X = GAP * HOME
/** Whoever pays for every byte gets the games only close to the house. */
const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
/** A new picture on a screen nobody sits at, this many times a second. */
const BEAT = 24
const canvas = (w: number, h: number) => new WebGLRenderTarget(w, h, { samples: 4, colorSpace: SRGBColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, anisotropy: 4 })

export function screens() {
  const far = GAMES.map(() => canvas(640, 360))
  const large = canvas(16, 9) // the one somebody sits at, as sharp as the window
  const faces = GAMES.map(({ at: [x, y, z], size }, i) => {
    const m = new Mesh(new PlaneGeometry(...size), soft({ picture: far[i].texture, tinted: false, own: true, glow: 0 }))
    m.position.set(X + x, y, z)
    m.visible = false
    return m
  })
  const parts = [OPEN[0], ...POSTS, OPEN[1]] // the window has a part for each
  const things = names.map((label, i) => ({ hit: hit([X + (parts[i] + parts[i + 1]) / 2, 4.42, 1.02], [parts[i + 1] - parts[i] - 0.06, 1.35, 0.2]), label, tap: () => { seat(i); return undefined } }))

  const games: Game[] = []
  const waits = GAMES.map(() => 1) // how long ago each screen had a new picture
  const draw = (gl: WebGLRenderer, i: number, to: WebGLRenderTarget, dt: number) => {
    games[i].frame(dt, i === sitting ? hand : undefined)
    air.film.value = 0
    gl.setRenderTarget(to)
    gl.render(games[i].scene, games[i].camera)
    gl.setRenderTarget(null)
    air.film.value = 1
    const { glow, picture } = faces[i].material.uniforms
    picture.value = to.texture
    glow.value += (1 - glow.value) * (calm() ? 1 : 0.12) // a screen that wakes up
    faces[i].visible = true
    waits[i] = 0
  }
  let asked = false
  let next: (() => void) | undefined
  /** The next moment in which nobody feels a short stop: when the visitor stands still in the street, or has sat down and waits for it. */
  const quiet = () => new Promise<void>((ready) => { next = ready })
  const load = async (gl: WebGLRenderer) => {
    asked = true
    const [{ shooter, TOWN, SQUARE }, { football }, shapes] = await Promise.all([import('../games/shooter.ts'), import('../games/football.ts'), built('games')])
    for (const make of [() => shooter(TOWN, shapes), () => shooter(SQUARE, shapes), () => football(shapes)]) {
      await quiet()
      const game = make()
      const pictures = new Set<Texture>()
      game.scene.traverse((o) => { const { picture } = ((o as Mesh).material as RawShaderMaterial | undefined)?.uniforms ?? {}; if (picture?.value) pictures.add(picture.value) })
      for (const p of pictures) { await quiet(); gl.initTexture(p) }
      if (games.length === sitting) game.sit(true)
      const n = games.push(game) - 1
      await quiet()
      draw(gl, n, far[n], 0) // the first picture takes the shapes to the graphics card
    }
  }

  let [sitting, last, near, soon, moves, was] = [-1, 0, false, false, false, 0]
  addEventListener('seat', (e) => {
    const n = (e as CustomEvent<number>).detail
    if (n === sitting) return
    games[sitting]?.sit(false)
    games[n]?.sit(true)
    sitting = n
    if (n >= 0) last = n
  })

  let [into, clock, passed, turn] = [0, 0, 0, 0]
  const [hand, reach, spot, size] = [new Vector2(), new Vector2(1, 1), new Vector3(), new Vector2()]
  return {
    objects: faces,
    things,
    frame({ at, walk, climb, time, dt }: Moment) {
      near = Math.abs(at - X) < 9 && climb < 0.3
      moves = Math.abs(walk - was) > 1e-5
      was = walk
      soon = Math.abs(at - X) < GAP * 1.6 || sitting >= 0 || (time > 3 && !moves && !saves)
      waits.forEach((_, i) => { waits[i] += dt })
      if (next && (!moves || sitting >= 0)) {
        if ('requestIdleCallback' in window) requestIdleCallback(next, { timeout: 60 }); else setTimeout(next, 30)
        next = undefined
      }
    },
    /** From the street to the chair. Returns how far the visitor has got, 0 to 1. */
    into(eye: Vector3, look: Vector3, camera: PerspectiveCamera) {
      const now = performance.now() / 1000
      passed = Math.min(0.05, now - clock)
      clock = now
      into = calm() ? +(sitting >= 0) : Math.min(1, Math.max(0, into + (sitting >= 0 ? passed / 0.95 : -passed / 0.7)))
      if (!into) return 0
      const { at: [x, y, z], size: [w, h] } = GAMES[last]
      // as close as the whole screen fits, with a little of the room round it
      const half = Math.tan((camera.fov * Math.PI) / 360)
      const back = Math.max(h / (half * 1.32), w / (half * camera.aspect * 1.84))
      reach.set(w / (2 * half * camera.aspect * back), h / (2 * half * back))
      const step = smooth(0, 1, into)
      eye.lerp(spot.set(X + x + hand.x * 0.02, y + hand.y * 0.012, z + back), step)
      look.lerp(spot.set(X + x, y, z), step)
      return step
    },
    /** While somebody plays, the mouse and every press belong to the game. Returns the cursor it wants, or nothing while nobody plays. */
    hand(at: Vector2, down: boolean) {
      if (sitting < 0) return
      hand.set(at.x / reach.x, at.y / reach.y)
      const inside = Math.max(Math.abs(hand.x), Math.abs(hand.y)) < 1
      hand.clampScalar(-1, 1)
      if (down && into > 0.7) games[sitting]?.press(hand)
      return inside && sitting < 2 ? 'none' : 'crosshair' // the first two have a cross of their own
    },
    /** Draws the games: the one the visitor is close to for every picture, the others in turns. */
    before(gl: WebGLRenderer) {
      if (soon && !asked) load(gl).catch(() => {}) // without them the screens stay dark
      const close = into ? last : -1
      if (!near && close < 0) return
      if (games[close]) {
        gl.getDrawingBufferSize(size)
        const w = Math.round(size.x * reach.x)
        large.setSize(w, Math.round((w * 9) / 16))
        draw(gl, close, large, passed)
      }
      turn = (turn + 1) % GAMES.length
      if (games[turn] && turn !== close && waits[turn] > 1 / BEAT) draw(gl, turn, far[turn], Math.min(0.05, waits[turn]))
    },
  }
}
