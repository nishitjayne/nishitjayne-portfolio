/**
 * The one place that draws. A page asks for a set by name, the stage builds it, shows it, moves the camera with the
 * scroll, and tells the page which thing the visitor points at. It stops completely when nobody is looking.
 */
import { ACESFilmicToneMapping, HalfFloatType, Raycaster, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Mesh, type Object3D, type PerspectiveCamera, type Scene } from 'three'
import type { Box } from './beside.ts'
import { calm, glide } from './glide.ts'
import { air } from './soft.ts'

export type Frame = {
  /** seconds since the last picture, and since the stage first opened */
  dt: number
  time: number
  /** how far down the page the visitor is, 0 to 1 */
  walk: number
  /** the mouse, -1 to 1 */
  mouse: Vector2
}

/**
 * Something that can be clicked. `label` shows beside the mouse; what `tap` returns is said in a small bubble. It is
 * words or `undefined`, never `void`: `void` lets anything through, and the bubble once said "[object Promise]".
 */
export type Thing = { hit: Mesh; label?: string; tap: () => string | undefined; hover?: (on: boolean) => void }

export type Scenery = {
  scene: Scene
  camera: PerspectiveCamera
  things: Thing[]
  resize: (w: number, h: number) => void
  frame: (f: Frame) => void
  /** extra pictures taken before the real one, such as the reflection */
  before?: (gl: WebGLRenderer) => void
  /** nothing moves for now, and something on the page needs the computer more */
  rest?: () => boolean
  /** the camera stands still, and something on the page needs most of the computer: fewer pictures will do */
  easy?: () => boolean
  /** the visitor is back: everything where it belongs */
  wake?: () => void
}

/** Leaves for another page, behind a cover of this colour. */
export type Go = (href: string, cover?: string) => undefined
export type Make = (go: Go) => Promise<Scenery>
type On = { point: (label: string | undefined, x: number, y: number) => void; say: (line: string) => void; move: (thing: Box) => void }

export class Stage {
  private gl: WebGLRenderer
  private made = new Map<string, Scenery>()
  private now?: Scenery
  private raf = 0
  private last = 0
  private drawn = 0
  private time = 0
  private mouse = new Vector2()
  private soft = new Vector2()
  private pointed?: Thing
  private spoke?: Thing
  private ray = new Raycaster()
  private slow = 0
  private blur = 1
  private size = ''
  private makers: Record<string, Make>
  private go: Go
  private on: On

  constructor(canvas: HTMLCanvasElement, makers: Record<string, Make>, go: Go, on: On) {
    this.makers = makers
    this.go = go
    this.on = on
    this.gl = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
    this.gl.toneMapping = ACESFilmicToneMapping
    this.gl.info.autoReset = false
    this.gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production' // asking makes the page wait
    addEventListener('resize', this.resize)
    document.addEventListener('visibilitychange', this.turn)
    canvas.addEventListener('pointermove', this.point)
    canvas.addEventListener('pointerleave', this.leave)
    canvas.addEventListener('click', this.click)
  }

  has(name: string) {
    return this.made.has(name)
  }

  /** Builds a set, ready to show. */
  async make(name: string) {
    if (this.made.has(name)) return
    const set = await this.makers[name](this.go)
    this.fit(set)
    await this.warm(set)
    this.made.set(name, set)
  }

  /**
   * Gets everything ready behind the shutter, so nothing is built during the walk. The reflection needs programs of its
   * own, because it is drawn into a picture and not onto the screen: each is prepared, and drawn once with nothing left out.
   */
  private async warm({ scene, camera, things }: Scenery) {
    const gl = this.gl
    const small = new WebGLRenderTarget(1, 1, { type: HalfFloatType })
    const targets = [small, null]
    for (const t of targets) { gl.setRenderTarget(t); gl.compile(scene, camera) }
    while (!gl.info.programs!.every((p) => (p as unknown as { isReady(): boolean }).isReady())) await new Promise((next) => setTimeout(next, 10))
    const [far, hidden]: Object3D[][] = [[], []]
    scene.traverse((o) => { if (o.frustumCulled) far.push(o); if (!o.visible && !things.some((t) => t.hit === o)) hidden.push(o) })
    far.forEach((o) => { o.frustumCulled = false })
    hidden.forEach((o) => { o.visible = true })
    for (const t of targets) { gl.setRenderTarget(t); gl.render(scene, camera) }
    far.forEach((o) => { o.frustumCulled = true })
    hidden.forEach((o) => { o.visible = false })
    gl.setRenderTarget(null)
    small.dispose()
  }

  show(name: string) {
    this.now = this.made.get(name)
    this.spoke = undefined
    air.day.value = air.rain.value = 0 // the street sets them again
    this.now?.wake?.()
    this.resize()
    this.turn()
    this.draw(performance.now())
  }

  hide() {
    this.now = this.spoke = undefined
    this.leave()
    this.turn()
  }

  private fit(set: Scenery) {
    const el = this.gl.domElement
    const [w, h] = [el.clientWidth || innerWidth, el.clientHeight || innerHeight]
    // sharp on phones and laptops; a very large screen gets no more dots than it can fill in time
    const sharp = Math.max(0.75, Math.min(devicePixelRatio, 2, Math.sqrt(4.6e6 / (w * h))) * this.blur)
    // a phone says its size changed whenever its address bar moves, and a new canvas costs a picture
    const size = `${w} ${h} ${sharp}`
    if (size !== this.size) { this.size = size; this.gl.setPixelRatio(sharp); this.gl.setSize(w, h, false) }
    set.camera.aspect = w / h
    set.resize(w, h)
  }

  private resize = () => { if (this.now) this.fit(this.now) }

  private turn = () => {
    cancelAnimationFrame(this.raf)
    this.last = 0
    if (this.now && !document.hidden) this.raf = requestAnimationFrame(this.tick)
  }

  private tick = (at: number) => {
    this.raf = requestAnimationFrame(this.tick)
    if (this.now?.rest?.()) { this.last = 0; return }
    // a slow computer gets a slightly softer picture instead of a jerky one
    const took = this.last ? at - this.last : 16
    this.slow = took > 24 && took < 200 ? this.slow + 1 : Math.max(0, this.slow - 0.5)
    if (this.slow > 30 && this.blur > 0.55) { this.blur -= 0.15; this.slow = 0; this.resize() }
    this.draw(at)
  }

  private draw(at: number) {
    const set = this.now
    if (!set) return
    const still = calm()
    const dt = still ? 0 : Math.min(0.05, this.last ? (at - this.last) / 1000 : 0.016)
    this.last = at
    this.time += dt
    const walk = glide(at)
    this.soft.lerp(this.mouse, 1 - Math.exp(-dt * 3))
    air.time.value = this.time
    set.frame({ dt, time: this.time, walk, mouse: this.soft })
    if (set.easy?.() && at - this.drawn < 40) return
    this.drawn = at
    set.camera.updateMatrixWorld()
    set.before?.(this.gl)
    this.gl.info.reset()
    this.gl.render(set.scene, set.camera)
    if (this.spoke) this.on.move(this.box(this.spoke.hit, set.camera))
  }

  /** The part of the screen a thing takes up. */
  private box(hit: Mesh, camera: PerspectiveCamera): Box {
    const el = this.gl.domElement
    hit.updateMatrixWorld()
    if (!hit.geometry.boundingBox) hit.geometry.computeBoundingBox()
    const { min, max } = hit.geometry.boundingBox!
    const v = new Vector3()
    const [xs, ys]: number[][] = [[], []]
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(hit.matrixWorld).project(camera)
      xs.push((v.x * 0.5 + 0.5) * el.clientWidth)
      ys.push((0.5 - v.y * 0.5) * el.clientHeight)
    }
    const [x, y] = [Math.min(...xs), Math.min(...ys)]
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
  }

  private find(e: MouseEvent) {
    const el = this.gl.domElement
    const spot = new Vector2((e.offsetX / el.clientWidth) * 2 - 1, 1 - (e.offsetY / el.clientHeight) * 2)
    if ((e as PointerEvent).pointerType !== 'touch') this.mouse.copy(spot) // a tap must not swing the camera
    if (!this.now) return
    this.ray.setFromCamera(spot, this.now.camera)
    const hits = this.ray.intersectObjects(this.now.things.map((t) => t.hit), false)
    return this.now.things.find((t) => t.hit === hits[0]?.object)
  }

  private point = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const thing = this.find(e)
    if (thing !== this.pointed) { this.pointed?.hover?.(false); thing?.hover?.(true); this.pointed = thing }
    this.gl.domElement.style.cursor = thing ? 'pointer' : ''
    this.on.point(thing?.label, e.clientX, e.clientY)
  }

  private leave = () => {
    this.pointed?.hover?.(false)
    this.pointed = undefined
    this.on.point(undefined, 0, 0)
  }

  /** One click, one answer: a thing without words also clears away what the last one said. */
  private click = (e: MouseEvent) => {
    const thing = this.find(e)
    const line = thing?.tap() ?? ''
    this.spoke = line ? thing : undefined
    this.on.say(line)
    if (this.spoke && this.now) this.on.move(this.box(this.spoke.hit, this.now.camera))
  }

  /** Numbers for the speed checks. */
  get cost() {
    const { calls, triangles } = this.gl.info.render
    return { calls, triangles, programs: this.gl.info.programs?.length, geometries: this.gl.info.memory.geometries, sharp: this.gl.getPixelRatio() }
  }
}
