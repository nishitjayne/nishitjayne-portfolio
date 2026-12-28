/**
 * Takes every still picture of the site from the finished sets, so none of them shows a street that is gone: the rooms
 * on the About page, the four layers of /how, the plot in the footer, the cards for shared links, and what a device
 * without 3D gets to see.
 *
 *   npm run pictures             all of them, from the built site
 *   npm run pictures about/      only those with this in their name
 *
 * Every picture carries the mark of the light it was taken in, and npm test notices one that is older than its set.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import sharp from 'sharp'

type Point = [number, number, number]
type Picture = {
  file: string
  set: 'street' | 'websites' | 'market'
  /** the window it is taken in, and the size it has in the end, unless `out` says something else */
  size: [number, number]
  out?: [number, number]
  /** the stop it is taken at; the beginning without one */
  at?: string
  /** from a place beside the walk: the eye, what it looks at, and how many degrees it sees */
  from?: [Point, Point, number]
  /** what is cut out of it: from which line, and how many */
  cut?: [number, number]
  /** the words of the page stay in it */
  words?: true
  /** only one layer of the street: 1 its lines, 2 its paint, 3 its light */
  layer?: number
  /** the board of the plot without its words: app/for/[name]/opengraph-image.tsx paints a name on it */
  empty?: true
  quality?: number
}

const layers: Picture[] = [1, 2, 3, 4].map((layer) => ({ file: `how/${layer}.webp`, set: 'street', size: [2000, 860], from: [[6.2, 3.3, 19], [6.2, 3.35, 0], 26.5], layer, quality: layer === 1 ? 42 : 76 }))
const flat = (['street', 'websites', 'market'] as const).flatMap((set): Picture[] => [
  { file: `flat/${set}-wide.webp`, set, size: [1600, 1000], quality: 72 },
  { file: `flat/${set}-tall.webp`, set, size: [390, 844], out: [780, 1688], quality: 70 },
])
const pictures: Picture[] = [
  { file: 'about/study.webp', set: 'street', at: 'house', size: [1920, 1440], from: [[64.4, 1.95, 0.7], [64.4, 1.84, -2.5], 47] },
  { file: 'about/den.webp', set: 'street', at: 'house', size: [1600, 920], from: [[66, 4.85, -0.12], [64.45, 4.33, -2.2], 52] },
  { file: 'about/garage.webp', set: 'street', at: 'house', size: [1200, 960], from: [[65.3, 1.2, 7.3], [60.9, 1.05, 0], 39] },
  { file: 'plot-wide.webp', set: 'street', at: 'start', size: [1920, 1080], cut: [170, 760] },
  { file: 'plot-tall.webp', set: 'street', at: 'start', size: [900, 1500], cut: [290, 760] },
  { file: 'share/plot.jpg', set: 'street', at: 'start', size: [1200, 630], from: [[78, 3.15, 9.6], [78, 3.15, 0], 23], empty: true, quality: 88 },
  { file: 'share/street.jpg', set: 'street', size: [1200, 630], words: true },
  { file: 'share/house.jpg', set: 'street', at: 'house', size: [1200, 630], from: [[61.6, 2.4, 13.5], [61.6, 2.47, 0], 30], quality: 82 },
  { file: 'share/websites.jpg', set: 'websites', size: [1200, 630], words: true },
  { file: 'share/mall.jpg', set: 'market', size: [1200, 630], words: true },
  ...layers,
  ...flat,
]

/** The mark of a set's light. It changes with everything that stands still in the set. */
export const mark = (set: string) => createHash('sha1').update(readFileSync(`public/light/${set}.gz`)).digest('hex').slice(0, 12)

/** Runs inside the page: sets the camera down somewhere else, and takes away what does not belong in the picture. */
function arrange({ from, layer, empty }: Pick<Picture, 'from' | 'layer' | 'empty'>) {
  const { stage } = window as any
  const set = stage.now
  set.blur = 1 // as sharp as can be, however slow this computer is
  stage.resize()
  const gone: any[] = []
  const each = (attribute: any, to: number[]) => { attribute.array.forEach((_: number, i: number, all: Uint8Array) => { if (to[i % 4] >= 0) all[i] = to[i % 4] }); attribute.needsUpdate = true }
  set.scene.traverse((o: any) => {
    const { tint, light } = o.geometry?.attributes ?? {}
    if (o.name === 'auto' || (empty && o.geometry?.parameters?.width === 4.1)) gone.push(o) // nobody drives through a picture
    if (layer === 1 && o.geometry && !(tint && light)) gone.push(o)
    if (!tint || !light) return
    if (layer === 1) { each(tint, [150, 175, 235, 0]); each(light, [140, 140, 140, 0]); o.material.wireframe = true }
    if (layer === 2) each(light, [118, 118, 118, 0])
    if (layer === 3) each(tint, [205, 205, 205, -1])
  })
  if (layer === 1) stage.gl.setClearColor('#3b4b6c') // the canvas shows it without a curve, which makes it the dark blue of the site
  const { camera, frame } = set
  set.frame = (f: any) => {
    frame(f)
    for (const o of gone) o.visible = false
    if (!from) return
    const [eye, look, wide] = from
    camera.clearViewOffset()
    Object.assign(camera, { near: 0.05, fov: wide, aspect: innerWidth / innerHeight })
    camera.position.set(...eye)
    camera.lookAt(...look)
    camera.updateProjectionMatrix()
  }
}

if (import.meta.main) {
  const { stop, visit } = await import('../test/edge.ts')
  const paths = { street: '/', websites: '/websites', market: '/mall' }
  const still = 'html { scrollbar-gutter: auto !important; scrollbar-width: none }'
  const bare = `${still} .words, .line, .top, .walk::before { display: none !important } .walk::before { content: none !important }`
  const poster = `${still} .ways, .line, .top > div { display: none !important }`
  const wanted = pictures.filter(({ file }) => file.includes(process.argv[2] ?? ''))
  const next = async () => {
    for (let one; (one = wanted.shift());) {
      const { file, set, size: [width, height], out = [width, height], at = '', cut, words, quality = 80, ...how } = one
      const page = await visit(`${paths[set]}?sky=night`, [width, height])
      // twice as sharp as it has to be, and then made smaller: that smooths every edge
      await page.tell('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 900 })
      await page.do((css, id) => { document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`); scrollTo({ top: document.getElementById(id)?.offsetTop ?? 0, behavior: 'instant' }) }, words ? poster : bare, at)
      await page.do(arrange, how)
      await wait(6000) // the walk ends, and the screens upstairs light up
      const { data } = await page.tell('Page.captureScreenshot', { optimizeForSpeed: true })
      let picture = sharp(Buffer.from(data, 'base64')).resize(...out)
      if (cut) picture = sharp(await picture.toBuffer()).extract({ left: 0, top: cut[0], width, height: cut[1] })
      picture = file.endsWith('.jpg') ? picture.jpeg({ quality, mozjpeg: true }) : picture.webp({ quality, effort: 6 })
      mkdirSync(`public/${dirname(file)}`, { recursive: true })
      const { size } = await picture.withExif({ IFD0: { ImageDescription: `${set} ${mark(set)}` } }).toFile(`public/${file}`)
      console.log(`${file} ${Math.round(size / 1024)} KB ${page.wrong()}`)
      await page.close()
    }
  }
  await Promise.all([next(), next(), next(), next()])
  await stop()
}
