/**
 * The one place that draws. A page asks for a set by name, the stage builds it, shows it, moves the camera with the
 * scroll, and tells the page which thing the visitor points at. It stops completely when nobody is looking.
 */
import { Group, HalfFloatType, LinearSRGBColorSpace, PerspectiveCamera, Raycaster, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Mesh, type Object3D, type Scene } from 'three'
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
  /** something in here is being played: the mouse (`down` when it presses) belongs to it. Returns the cursor it wants, or nothing while nobody plays */
  hand?: (at: Vector2, down: boolean) => string | undefined
  /** extra pictures taken before the real one, such as the reflection */
  before?: (gl: WebGLRenderer) => void
  /** nothing moves for now, and something on the page needs the computer more */
  rest?: () => boolean
  /** how fast time goes by in here: 1 as usual, 0 when the set stands still. Then it is not drawn, and the page has the whole computer */
  pace?: () => number
  /** the visitor is back: everything where it belongs */
  wake?: () => void
}

/** A set, how sharp this computer can draw it in time, from 1 down, and the part of each picture's time that takes. */
type Shown = Scenery & { blur: number; share: number }

/** The part of each picture's time the 3D may take. The rest is for the page, and for the websites on the ride. */
const SHARE = 0.5
/** No picture is drawn softer than this. */
const SOFTEST = 0.55
/** How sharp to draw, from 1 down, when one full picture takes `cost` and the screen shows a new one every `beat`. */
export const sharpness = (cost: number, beat: number) => Math.min(1, Math.max(SOFTEST, Math.sqrt((SHARE * beat) / cost)))

/**
 * How many milliseconds the screen takes from one picture to the next: the shortest gap that was heard twice while the
 * page loaded. A single short one only follows a picture that was late.
 */
export const rhythm = (gaps: number[]) => Math.max(4, Math.min(17, [...gaps].sort((a, b) => a - b).find((gap, i, all) => all[i + 1] - gap < 0.2) ?? 17))

/**
 * What one picture asks of the graphics card, when `times` of them took `sending` to send and were ready `waiting` later.
 * If it was nearly done by then, the processor is the slow one, and a softer picture would not help that.
 */
export const burden = (sending: number, waiting: number, times: number) => (waiting < sending / times ? waiting : (sending + waiting) / times)

/** Leaves for another page, behind a cover of this colour. */
export type Go = (href: string, cover?: string) => undefined
/** `soon` lets the graphics card get ready for surfaces to come. It needs a moment for each, so a set shows them before it builds anything. */
export type Make = (go: Go, soon: (...things: Object3D[]) => void) => Promise<Scenery>
type On = { point: (label: string | undefined, x: number, y: number) => void; press: (x: number, y: number) => void; say: (line: string) => void; move: (thing: Box) => void }

export class Stage {
  private gl: WebGLRenderer
  private made = new Map<string, Shown>()
  private now?: Shown
  private raf = 0
  private last = 0
  private still = false
  private time = 0
  private mouse = new Vector2()
  private soft = new Vector2()
  private pointed?: Thing
  private spoke?: Thing
  private ray = new Raycaster()
  private slow = 0
  private size = ''
  private beats: number[] = []
  private makers: Record<string, Make>
  private go: Go
  private on: On

  constructor(canvas: HTMLCanvasElement, makers: Record<string, Make>, go: Go, on: On) {
    this.makers = makers
    this.go = go
    this.on = on
    this.gl = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
    this.gl.outputColorSpace = LinearSRGBColorSpace // every surface puts itself on film (soft.ts)
    this.gl.info.autoReset = false
    this.gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production' // asking makes the page wait
    // asked and sized while the graphics card is idle: later it has to finish everything else first
    this.gl.capabilities.getMaxAnisotropy()
    this.dots()
    this.listen()
    addEventListener('resize', this.resize)
    document.addEventListener('visibilitychange', this.turn)
    canvas.addEventListener('pointermove', this.point)
    canvas.addEventListener('pointerdown', this.press)
    canvas.addEventListener('pointerleave', this.leave)
    canvas.addEventListener('click', this.click)
  }

  /** Hears how quickly this screen shows one picture after another, in the moments the page has nothing else to do while it loads. */
  private listen(was = 0) {
    requestAnimationFrame((at) => { if (was) this.beats.push(at - was); if (this.beats.length < 60) this.listen(at) })
  }

  has(name: string) {
    return this.made.has(name)
  }

  /** Builds a set, ready to show. */
  async make(name: string) {
    if (this.made.has(name)) return
    this.hide() // nobody sees the last set behind the shutter, and the next one needs the computer
    const set = Object.assign(await this.makers[name](this.go, (...things) => { this.gl.compile(new Group().add(...things), new PerspectiveCamera()) }), { blur: 1, share: 0 })
    this.fit(set)
    await this.warm(set)
    await this.weigh(set)
    this.made.set(name, set)
  }

  /**
   * Gets everything ready behind the shutter, so nothing is built during the walk: every program, and then one picture with
   * nothing left out, on the screen and into a picture, as the reflection is.
   */
  private async warm({ scene, camera, things }: Scenery) {
    const gl = this.gl
    gl.compile(scene, camera)
    while (!gl.info.programs!.every((p) => (p as unknown as { isReady(): boolean }).isReady())) await new Promise((next) => setTimeout(next, 10))
    const [far, hidden]: Object3D[][] = [[], []]
    scene.traverse((o) => { if (o.frustumCulled) far.push(o); if (!o.visible && !things.some((t) => t.hit === o)) hidden.push(o) })
    far.forEach((o) => { o.frustumCulled = false })
    hidden.forEach((o) => { o.visible = true })
    const small = new WebGLRenderTarget(1, 1, { type: HalfFloatType })
    for (const t of [small, null]) { gl.setRenderTarget(t); gl.render(scene, camera) }
    far.forEach((o) => { o.frustumCulled = true })
    hidden.forEach((o) => { o.visible = false })
    small.dispose()
  }

  /**
   * Draws a few pictures behind the shutter and takes the time, so the sharpness is right from the first step. Finding out
   * on the way meant jerks first and then a picture that suddenly turned soft.
   */
  private async weigh(set: Shown) {
    for (const end = performance.now() + 300; this.beats.length < 6 && performance.now() < end;) await new Promise((next) => setTimeout(next, 10))
    const beat = rhythm(this.beats)
    set.frame({ dt: 0, time: 0, walk: 0, mouse: this.soft })
    const gl = this.gl.getContext()
    const done = () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() } // waits for everything sent so far
    const draw = (times: number) => {
      const start = done()
      for (let i = 0; i < times; i++) this.render(set)
      const sent = performance.now()
      return burden(sent - start, done() - sent, times)
    }
    // a graphics card that slept needs a moment to get going, so the best of a few counts
    let cost = Infinity
    for (let i = 0; i < 6 && cost > SHARE * beat; i++) cost = Math.min(cost, draw(i ? 2 : 1))
    set.blur = sharpness(cost, beat)
    set.share = (cost * set.blur ** 2) / beat
  }

  show(name: string) {
    this.now = this.made.get(name)
    this.spoke = undefined
    air.day.value = air.rain.value = 0 // the street sets them again
    air.sun.value.setScalar(0)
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

  /** As many dots as the window and its sharpness need. */
  private dots(blur = 1) {
    const el = this.gl.domElement
    const [w, h] = [el.clientWidth || innerWidth, el.clientHeight || innerHeight]
    // sharp on phones and laptops; a very large screen gets no more dots than it can fill in time
    const sharp = Math.max(0.75, Math.min(devicePixelRatio, 2, Math.sqrt(4.6e6 / (w * h))) * blur)
    // a phone says its size changed whenever its address bar moves, and a new canvas costs a picture
    const size = `${w} ${h} ${sharp}`
    if (size !== this.size) { this.size = size; this.gl.setDrawingBufferSize(w, h, sharp) }
    return [w, h]
  }

  private fit(set: Shown) {
    const [w, h] = this.dots(set.blur)
    this.still = false
    set.camera.aspect = w / h
    set.resize(w, h)
  }

  private resize = () => { if (this.now) this.fit(this.now) }

  private turn = () => {
    cancelAnimationFrame(this.raf)
    this.last = this.slow = 0 // what was slow before is not the fault of what is shown now
    if (this.now && !document.hidden) this.raf = requestAnimationFrame(this.tick)
  }

  private tick = (at: number) => {
    this.raf = requestAnimationFrame(this.tick)
    const set = this.now
    if (!set || set.rest?.()) { this.last = 0; return }
    // a slow computer gets a slightly softer picture instead of a jerky one
    const took = this.last ? at - this.last : 16
    this.slow = took > 24 && took < 200 ? this.slow + 1 : Math.max(0, this.slow - 0.5)
    if (this.still) this.slow = 0 // whatever holds the page up, it is not the 3D
    if (this.slow > 30 && set.blur > SOFTEST) { set.blur = Math.max(SOFTEST, set.blur - 0.15); this.slow = 0; this.resize() }
    this.draw(at)
  }

  private draw(at: number) {
    const set = this.now
    if (!set) return
    const dt = calm() ? 0 : Math.min(0.05, this.last ? (at - this.last) / 1000 : 0.016)
    this.last = at
    const pace = set.pace?.() ?? 1
    this.time += dt * pace
    this.soft.lerp(this.mouse, 1 - Math.exp(-dt * 3))
    air.time.value = this.time
    set.frame({ dt, time: this.time, walk: glide(at), mouse: this.soft })
    const still = !set.pace?.() && !!set.pace
    if (still && this.still) return
    this.still = still
    this.render(set)
    if (this.spoke) this.on.move(this.box(this.spoke.hit, set.camera))
  }

  private render(set: Scenery) {
    set.camera.updateMatrixWorld()
    set.before?.(this.gl)
    this.gl.info.reset()
    this.gl.render(set.scene, set.camera)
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

  private spot(e: MouseEvent) {
    const el = this.gl.domElement
    return new Vector2((e.offsetX / el.clientWidth) * 2 - 1, 1 - (e.offsetY / el.clientHeight) * 2)
  }

  private find(e: MouseEvent) {
    const spot = this.spot(e)
    if ((e as PointerEvent).pointerType !== 'touch') this.mouse.copy(spot) // a tap must not swing the camera
    if (!this.now) return
    this.ray.setFromCamera(spot, this.now.camera)
    const hits = this.ray.intersectObjects(this.now.things.map((t) => t.hit), false)
    return this.now.things.find((t) => t.hit === hits[0]?.object)
  }

  private press = (e: PointerEvent) => { this.now?.hand?.(this.spot(e), true) }

  private point = (e: PointerEvent) => {
    const cursor = this.now?.hand?.(this.spot(e), false)
    if (cursor) { this.leave(); this.gl.domElement.style.cursor = cursor; return }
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
    if (this.now?.hand?.(this.spot(e), false)) return
    const thing = this.find(e)
    if (thing) this.on.press(e.clientX, e.clientY)
    const line = thing?.tap() ?? ''
    this.spoke = line ? thing : undefined
    this.on.say(line)
    if (this.spoke && this.now) this.on.move(this.box(this.spoke.hit, this.now.camera))
  }

  /** Numbers for the speed checks. */
  get cost() {
    const { calls, triangles } = this.gl.info.render
    return { calls, triangles, programs: this.gl.info.programs?.length, geometries: this.gl.info.memory.geometries, sharp: this.gl.getPixelRatio(), blur: this.now?.blur, share: this.now?.share }
  }
}
