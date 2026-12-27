// Opens the built site in the Edge or Chrome on this computer and checks what only a browser can tell. Runs before every
// push: npm run check. Set CHROME to the browser's path if it is somewhere unusual, SITE to check a site that already runs.
import test, { after, describe } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { createServer, type AddressInfo } from 'node:net'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import sharp from 'sharp'
import { HOME } from '../lib/me.ts'
import { everything, sites } from '../lib/projects.ts'
import { glued, misses } from './lines.ts'

const { env } = process
const program = [env.CHROME, `${env['ProgramFiles(x86)']}/Microsoft/Edge/Application/msedge.exe`, `${env.ProgramFiles}/Google/Chrome/Application/chrome.exe`, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((path) => path && existsSync(path))
assert.ok(program, 'No Edge or Chrome found. Set CHROME to its path.')

const started: ChildProcess[] = []
const room = mkdtempSync(join(tmpdir(), 'check-'))
after(async () => { for (const p of started) p.kill(); await rm(room, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {}) })

const port = await new Promise<number>((done) => { const s = createServer().listen(0, () => { const { port } = s.address() as AddressInfo; s.close(() => done(port)) }) })
const site = env.SITE ?? `http://localhost:${port}`
if (!env.SITE) started.push(spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', `${port}`], { stdio: 'ignore' }))
for (let i = 0; !(await fetch(site).then((r) => r.ok, () => false)); i++) { assert.ok(i < 100, 'the site did not start: npm run build first'); await wait(200) }

type Message = { id?: number; method?: string; sessionId?: string; params?: any; result?: any; error?: { message: string } }
/** A browser with nothing in it yet. */
async function browser(name: string, ...more: string[]) {
  const app = spawn(program!, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions', '--disable-component-update', '--disable-features=msImplicitSignin', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), ...more, `--user-data-dir=${join(room, name)}`, 'about:blank'], { env: { ...env, TEMP: room, TMP: room, TMPDIR: room }, stdio: ['ignore', 'ignore', 'pipe'] })
  started.push(app)
  const line = new WebSocket(await new Promise<string>((found) => { let said = ''; app.stderr!.on('data', (more) => { const at = /ws:\S+/.exec(said += more); if (at) found(at[0]) }) }))
  await new Promise((open) => { line.onopen = open })
  const asked = new Map<number, (m: Message) => void>()
  const heard: Message[] = []
  const replies = new Map<string, (params: any) => void>()
  let count = 0
  line.onmessage = ({ data }) => { const m: Message = JSON.parse(data); if (m.id) asked.get(m.id)!(m); else { heard.push(m); replies.get(`${m.sessionId} ${m.method}`)?.(m.params) } }
  const send = (method: string, params: object = {}, sessionId?: string) => new Promise<any>((done, failed) => {
    asked.set(++count, ({ error, result }) => (error ? failed(new Error(`${method}: ${error.message}`)) : done(result)))
    line.send(JSON.stringify({ id: count, method, params, sessionId }))
  })
  return { heard, replies, send }
}
const usual = await browser('user')

/** Stands in for the real websites, so the checks need no internet: a tall page that listens to the ride and says where it is, also when asked, and on request how many pictures it has drawn. */
const elsewhere = '<body style="height:9000px;margin:0;background:linear-gradient(red,blue)"><script>if (parent !== window) { let drew = 0; const draw = () => { drew++; requestAnimationFrame(draw) }; draw(); onmessage = (e) => { if (e.data === "drew") parent.postMessage({ drew }, "*"); if (e.data === "where") parent.postMessage(scrollY, "*"); if (typeof e.data?.ride === "number") scrollTo(0, e.data.ride * (9000 - innerHeight)) }; onscroll = () => parent.postMessage(scrollY, "*"); onload = () => parent.postMessage("ride", "*") }</script>'
type Kind = { flat?: boolean; calm?: boolean; scripts?: boolean; sky?: object; sights?: string; by?: typeof usual }
/** A page in a window of its own. do(function, ...arguments) runs in it and returns what it returns. The websites on the ride can have sights to show. */
async function visit(path: string, [width, height]: readonly number[], { flat, calm, scripts = true, sky = { degrees: 29, rain: 0, haze: 0, cloud: 0 }, sights = '', by: { heard, replies, send } = usual }: Kind = {}) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const tell = (method: string, params?: object) => send(method, params, sessionId)
  await Promise.all(['Page', 'Runtime', 'Network', 'Log'].map((part) => tell(`${part}.enable`)))
  /** The window it is seen in, and the size of letters the visitor asks the browser for: 16 is usual, 20 is "large". */
  const fit = ([width, height]: readonly number[], letters = 16) => Promise.all([
    tell('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 900 }),
    tell('Emulation.setTouchEmulationEnabled', { enabled: width < 900 }),
    tell('Page.setFontSizes', { fontSizes: { standard: letters } }),
  ])
  await fit([width, height])
  if (calm) await tell('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  if (!scripts) await tell('Emulation.setScriptExecutionDisabled', { value: true })
  // a device without 3D; and links to other places are written down, not opened
  await tell('Page.addScriptToEvaluateOnNewDocument', { source: `window.left = []; window.open = (to) => { left.push(to); return null };${flat ? 'const { getContext } = HTMLCanvasElement.prototype; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return kind === "2d" ? getContext.call(this, kind, ...more) : null };' : ''}` })
  const page = {
    tell,
    fit,
    async do<T, A extends unknown[]>(run: (...given: A) => T, ...given: A): Promise<Awaited<T>> { return page.get(`(${run})(...${JSON.stringify(given)})`) },
    async get(expression: string) {
      const { result, exceptionDetails: oops } = await tell('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      assert.ok(!oops, oops?.exception?.description)
      return result.value
    },
    async until(run: () => unknown, what: string) { for (let i = 0, oops: unknown = ''; !(await page.get(`!!(${run})()`).catch((e) => { oops = e })); i++) { assert.ok(i < 100, `${path} at ${width}: ${what} ${oops || ''} ${page.wrong()}`); await wait(100) } },
    ready: () => page.until(() => document.readyState === 'complete' && document.querySelector('.theatre') && (!document.querySelector('.theatre[data-set]') || document.querySelector('.shutter[data-up]')), 'never opened'),
    /** What went wrong on it so far. */
    wrong: () => heard.filter((m) => m.sessionId === sessionId).flatMap(({ method, params: p }) => method === 'Runtime.exceptionThrown' ? [p.exceptionDetails.exception?.description ?? p.exceptionDetails.text] : method === 'Log.entryAdded' && p.entry.level === 'error' ? [`${p.entry.text} ${p.entry.url ?? ''}`] : []),
    weight: () => heard.reduce((sum, m) => sum + (m.sessionId === sessionId && m.method === 'Network.loadingFinished' ? m.params.encodedDataLength : 0), 0),
    answer: (method: string, run: (params: any) => void) => { replies.set(`${sessionId} ${method}`, run) },
    close: () => send('Target.closeTarget', { targetId }),
  }
  await tell('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }, { urlPattern: '*/weather' }] })
  page.answer('Fetch.requestPaused', ({ requestId, resourceType, request: { url } }) => {
    const [value, body] = url.endsWith('/weather') ? ['application/json', JSON.stringify(sky)] : resourceType === 'Document' ? ['text/html', elsewhere.replace('<script>', `${sights}<script>`)] : ['text/css', '']
    tell('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value }], body: Buffer.from(body).toString('base64') }).catch(() => {})
  })
  await tell('Page.navigate', { url: `${site}${path}` })
  if (scripts) await page.ready(); else await wait(1500)
  return page
}
type Page = Awaited<ReturnType<typeof visit>>
const [laptop, phone] = [[1440, 900], [390, 844]] as const
const jump = async (page: Page, id: string) => { await page.do((id) => scrollTo({ top: id ? document.getElementById(id)!.offsetTop : 0, behavior: 'instant' }), id); await wait(1300) }

const inside = ['/projects', '/about', '/how', '/for/The-Very-Long-Tea-Company', '/work/mezvo', '/work/dispatch-desk', '/work/invitations', '/nothing-here']
const sets = ['/', '/websites', '/mall']

const windows = [[320, 568], [360, 640], [375, 812], [390, 844], [844, 390], [768, 1024], [1024, 768], [1440, 900], [2560, 1300]]
describe('every page fits every window, and everything stands on its line', { concurrency: 5 }, () => {
  for (const path of [...sets, ...inside]) test(path, async () => {
    const page = await visit(path, laptop, { flat: true })
    if (path.startsWith('/for/')) await page.do(() => { for (let i = Number(setTimeout(() => {})); i; i--) clearTimeout(i) }) // it moves on by itself, and has to stay to be measured
    await page.do(() => document.head.insertAdjacentHTML('beforeend', '<style>* { transition: none !important }</style>')) // measured at rest
    for (const letters of [16, 20]) for (const size of windows) {
      const where = `at ${size.join(' by ')} with letters of ${letters}`
      await page.fit(size, letters)
      await page.do(async () => { scrollTo({ top: 0, behavior: 'instant' }); for (const w of document.querySelectorAll('.words')) w.toggleAttribute('data-on', w === document.querySelector('.words')); await new Promise((next) => setTimeout(next, 60)); await new Promise(requestAnimationFrame) })
      assert.deepEqual([...await page.do(misses), ...await page.do(glued)], [], where)
      const found = await page.do(async () => {
        const bad: string[] = []
        const box = (e: Element) => e.getBoundingClientRect()
        const seen = (e: Element) => { const r = box(e); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === 'visible' }
        const name = (e: Element) => `<${e.tagName.toLowerCase()}> ${(e.textContent || (e as HTMLImageElement).src || '').slice(0, 40)}`
        const ink = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect() } // the letters, which can spill out of their box
        const over = (a: Element, b: Element, get = box) => { const [p, q] = [get(a), get(b)]; return p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1 }
        const lines = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter((c) => c.width > 1).map((c) => Math.round(c.top / 8))).size }
        if (document.documentElement.scrollWidth > innerWidth) bad.push(`the page is ${document.documentElement.scrollWidth} wide`)
        const bar = [...document.querySelectorAll('.top :is(a, button, summary):not(.quick ul *)')].filter(seen)
        bar.forEach((a, i) => bar.slice(i + 1).forEach((b) => { if (over(a, b) || over(a, b, ink)) bad.push(`${name(a)} runs into ${name(b)}`) }))
        if (!bar.some((e) => e.textContent === 'Nishit Jain')) bad.push('the name is missing in the bar')
        const check = (all: Element[]) => { for (const e of all) {
          const r = box(e)
          if (r.left < -1 || r.right > innerWidth + 1) bad.push(`${name(e)} hangs over the side`)
          if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push(`${name(e)} is cut off`)
          if (e.matches('.btn') && lines(e) > 1) bad.push(`${name(e)} breaks into two lines`)
        } }
        const text = '.top :is(a, button, summary), .btn, h1, h2, h3, h4, p, li, dd, label, input, address a, strong'
        const words = [...document.querySelectorAll('.words')]
        const tent = document.querySelector('.walk[data-set=websites]') && !matchMedia('(max-width: 640px), (max-aspect-ratio: 9/10)').matches ? innerWidth * 0.385 : 0 // the brim of the merry-go-round begins there, whatever the window
        check([...document.querySelectorAll(text)].filter((e) => seen(e) && !e.closest('.shots, .quick ul')))
        // every stop in turn, the way it stands there while the visitor is at it
        for (const w of words) {
          for (const o of words) o.toggleAttribute('data-on', o === w)
          check([...w.querySelectorAll(text)])
          const [top, end, first, last] = [box(document.querySelector('.top')!), box(document.querySelector('.line')!), box(w.children[0]), box(w.children[w.children.length - 1])]
          if (first.top < top.bottom - 12) bad.push(`${name(w)} is under the bar`)
          if (last.bottom > end.top + 1) bad.push(`${name(w)} runs into the line below by ${Math.round(last.bottom - end.top)}`)
          if (tent) for (const p of w.querySelectorAll('p')) if (ink(p).right > tent) bad.push(`${name(p)} runs into the tent by ${Math.round(ink(p).right - tent)}`)
        }
        for (const e of document.querySelectorAll('.foot-say > *, .foot address > *')) for (const o of document.querySelectorAll('.foot address > *')) if (e !== o && !e.contains(o) && over(e, o)) bad.push(`${name(e)} runs into ${name(o)}`)
        const still = document.querySelector<HTMLImageElement>('.theatre img')
        for (let i = 0; still && !still.complete && i < 100; i++) await new Promise((next) => setTimeout(next, 30)) // a narrow window asks for another picture; a missing one is complete too, and has no width
        if (document.querySelector('.theatre[data-set]') && !still?.naturalWidth) bad.push('no picture in place of the 3D')
        return bad
      })
      assert.deepEqual(found, [], where)
    }
    await page.close()
  })
})

/** Presses everything in a set that can be pressed, stop by stop. In one go inside the page, because half of it moves. */
async function press(path: string, size: readonly number[]) {
  const page = await visit(path, size)
  const ids = await page.do(() => [...document.querySelectorAll('.stop')].map((s) => s.id))
  const [met, said, doors] = [new Set<string>(), new Map<string, string>(), new Map<string, string>()]
  for (const id of ['', ...ids]) {
    await jump(page, id)
    const count = await page.do(() => (window as any).stage.now.things.length as number)
    for (let i = 0; i < count; i++) {
      const got = await page.do(async (i, met) => {
        const stage = (window as any).stage
        const canvas = document.querySelector('canvas')!
        const thing = stage.now.things[i]
        const label: string = thing.label ?? ''
        if (met.includes(`${i} ${label}`)) return null
        const r = stage.box(thing.hit, stage.now.camera)
        for (const fy of [0.5, 0.3, 0.7, 0.12, 0.88]) for (const fx of [0.5, 0.3, 0.7, 0.12, 0.88]) {
          const [x, y] = [r.x + r.w * fx, r.y + r.h * fy].map(Math.floor) // the browser cuts a click to whole dots: aim at those, or something small and far is missed
          if (x < 6 || y < 6 || x > innerWidth - 6 || y > innerHeight - 6 || document.elementFromPoint(x, y) !== canvas || stage.find({ offsetX: x, offsetY: y }) !== thing) continue
          const at = { clientX: x, clientY: y, bubbles: true, pointerType: 'mouse' }
          canvas.dispatchEvent(new PointerEvent('pointermove', at))
          const shown = document.querySelector('.point[data-on]')?.textContent ?? ''
          canvas.dispatchEvent(new MouseEvent('click', at))
          const bubble = document.querySelector<HTMLElement>('.bubble[data-on]')
          const b = bubble && { x: bubble.offsetLeft + parseFloat(bubble.style.translate), y: parseFloat(bubble.style.translate.split(' ')[1]), w: bubble.offsetWidth, h: bubble.offsetHeight }
          const t = stage.box(thing.hit, stage.now.camera)
          const over = b && b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h
          await new Promise((done) => setTimeout(done, 60))
          const box = document.querySelector('dialog')!
          const mail = box.open
          box.close()
          return { label, shown, text: bubble?.textContent ?? '', over, big: b ? b.w * b.h : 0, mail, door: !!document.querySelector('.cover[data-on]'), left: (window as any).left.splice(0) as string[] }
        }
        return null
      }, i, [...met])
      if (!got) continue
      met.add(`${i} ${got.label}`)
      assert.equal(got.shown, got.label, `${path}: the label beside the mouse`)
      assert.doesNotMatch(got.text, /\[object|undefined/, `${path}: ${got.label}`)
      assert.ok(!got.over, `${path}: the bubble covers "${got.label}"`)
      assert.ok(got.big < 15000, `${path}: the bubble of "${got.label}" is too big`)
      said.set(got.label, got.text || (got.mail ? 'mail' : got.left[0] ?? ''))
      if (!got.door) continue
      await page.until(() => location.pathname.startsWith('/work') || ['/websites', '/mall', '/about'].includes(location.pathname) && !document.querySelector('.cover[data-on]'), `the door "${got.label}" leads nowhere`)
      doors.set(got.label, await page.do(() => location.pathname))
      await page.do((home) => { Object.assign(window, { home }); history.back() }, path)
      await page.until(() => location.pathname === (window as any).home && (window as any).stage.now && !document.querySelector('.cover[data-on]'), 'the set did not come back')
      await jump(page, id)
    }
  }
  assert.deepEqual(page.wrong(), [], path)
  await page.close()
  return { said, doors }
}
const street = { '/work/mezvo': 'Mezvo Scan', '/work/spacegrow': 'SpaceGrow Media', '/work/dispatch-desk': 'Dispatch Desk', '/websites': 'Website Mall', '/mall': 'Stall Market', '/about': 'My house' }

describe('pressing everything', { concurrency: 3 }, () => {
  for (const size of [laptop, phone]) {
    test(`everything on the street answers at ${size[0]}`, async () => {
      const { said, doors } = await press('/', size)
      for (const [to, label] of Object.entries(street)) assert.equal(doors.get(label), to)
      assert.equal(said.get('Email me'), 'mail')
      for (const toy of ['Fly the kite', 'Pet the cat', ...(size === laptop ? ['Order a chai', 'Order a vada pav', 'The taxi', 'The telescope', 'Wind the clock', 'Make it rain', 'Kick the ball', 'Ring the bell', 'The flame tree'] : [])]) assert.ok(said.get(toy), `${toy} says nothing`)
      if (size === laptop) assert.equal(said.get('Order a chai'), '29 degrees out, and you want hot chai.')
    })
    test(`everything in the market answers at ${size[0]}`, async () => {
      const { said, doors } = await press('/mall', size)
      assert.equal(doors.size, 6, [...doors].join(' | '))
      for (const toy of ['Ring for help', 'Ask the card', 'Look into the camera', 'Spin the ball', 'Ask the robots', 'Answer the question', 'Play the levels']) assert.ok(said.get(toy), `${toy} says nothing`)
    })
    test(`every website on the ride opens at ${size[0]}`, async () => {
      const page = await visit('/websites', size)
      for (const s of sites) {
        await jump(page, s.slug)
        await page.do(() => { const g = (window as any).stage; const t = g.now.things.find((t: any) => t.label === 'Step inside'); const r = g.box(t.hit, g.now.camera); document.querySelector('canvas')!.dispatchEvent(new MouseEvent('click', { clientX: r.x + r.w / 2, clientY: r.y + r.h * 0.4 })) })
        await page.until(() => document.querySelector('.live[data-inside] [data-front]'), `${s.slug} does not open`)
        assert.equal(await page.do(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.live-bar b')!); return r.getClientRects().length }), 1, `the name of ${s.slug} breaks into two lines beside the buttons`)
        assert.deepEqual(await page.do(glued), [])
        await page.do(() => document.querySelector<HTMLElement>('.live-bar button')!.click())
        await page.until(() => !document.querySelector('.live[data-inside]'), `${s.slug} has no way out`)
      }
      assert.deepEqual(page.wrong(), [])
      await page.close()
    })
  }
})

test('arrow keys, a swipe, the menu and the way back', async () => {
  const [page, small] = await Promise.all([visit('/', laptop), visit('/', phone)])
  const lit = () => document.querySelector('.line a[data-on]')?.textContent
  const key = (code: string) => page.tell('Input.dispatchKeyEvent', { type: 'keyDown', key: code, code })
  await key('ArrowRight'); await page.until(() => document.querySelector('.line a[data-on]')?.textContent === 'Mezvo Scan', 'the arrow does not walk')
  await wait(900); await key('ArrowRight'); await page.until(() => document.querySelector('.line a[data-on]')?.textContent === 'SpaceGrow Media', 'the arrow stops')
  assert.equal(await page.do(lit), 'SpaceGrow Media')
  for (const [type, x] of [['touchStart', 330], ['touchMove', 200], ['touchMove', 90], ['touchEnd']] as const) { await small.tell('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 400 }] : [] }); await wait(16) }
  await small.until(() => document.querySelector('.line a[data-on]')?.textContent === 'Mezvo Scan', 'a swipe does nothing')
  await page.do(() => { document.querySelector<HTMLElement>('.quick summary')!.click(); document.querySelector<HTMLElement>('.quick a[href="/mall"]')!.click() })
  await page.until(() => location.pathname === '/mall' && !document.querySelector('.quick[open]') && document.querySelector('.shutter[data-up]') && (window as any).stage.now, 'the menu does not lead to the market')
  await page.do(() => history.back())
  await page.until(() => location.pathname === '/' && document.querySelector('.shutter[data-up]') && (window as any).stage.now, 'no way back')
  assert.deepEqual([...page.wrong(), ...small.wrong()], [])
  await Promise.all([page.close(), small.close()])
})

test('the visitor writes a name on the free plot, and the mail box knows it', async () => {
  const page = await visit('/?shop=Chai%20Point', laptop)
  await jump(page, 'start')
  assert.equal(await page.do(() => document.querySelector<HTMLInputElement>('#shop')!.value), 'Chai Point')
  await page.do(() => document.querySelector<HTMLElement>('.plot .btn')!.click())
  await page.until(() => document.querySelector('dialog[open]') && decodeURIComponent(document.querySelector<HTMLAnchorElement>('dialog a')!.href).includes('A shop for Chai Point'), 'the mail box forgot the name')
  await page.close()
})

test('the front screen of the ride is the real website: it scrolls along, and whoever steps inside has it to themselves', async () => {
  await Promise.all([laptop, phone].map(async (size) => {
    const page = await visit('/websites', size)
    const went = () => page.do(() => (window as any).went ?? 0)
    await page.do(() => addEventListener('message', (e) => { if (typeof e.data === 'number') Object.assign(window, { went: e.data }) }))
    await jump(page, 'kali-house')
    await page.until(() => document.querySelector('.live-pane[data-here]:not([data-off]) [data-front][data-slug=kali-house]'), 'the website never came')
    // it lies on its screen, wherever the camera is
    const [pane, screen] = await page.do(() => { const g = (window as any).stage, b = document.querySelector('.live-pane')!.getBoundingClientRect(), s = g.box(g.now.things.find((t: any) => t.label === 'Step inside').hit, g.now.camera); return [[b.x + b.width / 2, b.width], [s.x + s.w / 2, s.w]] })
    assert.ok(Math.abs(pane[0] - screen[0]) < 8 && Math.abs(pane[1] / screen[1] - 1) < 0.08, `the website is at ${pane}, its screen at ${screen}`)
    await page.do(() => scrollBy({ top: innerHeight * 0.6, behavior: 'instant' }))
    await page.until(() => (window as any).went > 1000, 'it does not scroll along')
    // inside
    await page.do(() => { document.querySelector<any>('[data-front]').same = true; document.querySelector<HTMLElement>('#live-kali-house')!.focus(); document.querySelector<HTMLElement>('#live-kali-house')!.click() })
    await page.until(() => document.querySelector('.live[data-inside]'), 'no way in')
    await wait(1500)
    const [was, at] = [await page.do(() => scrollY), await went()]
    const [x, y, below] = await page.do(() => { const r = document.querySelector('.live-pane')!.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, innerHeight - r.bottom] })
    assert.ok(below < 24, `${below} dots stay empty below the website`)
    for (let i = 0; i < 6; i++) { await page.tell('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: 200 }); await wait(60) }
    await wait(500)
    assert.ok(await went() > at + 500, 'the wheel does not scroll the website')
    assert.equal(await page.do(() => scrollY), was, 'the ride moved along')
    // and out again
    await page.do(() => document.querySelector<HTMLElement>('.live-bar button')!.click())
    await page.until(() => !document.querySelector('.live[data-inside]') && document.activeElement?.id === 'live-kali-house', 'no way out')
    assert.ok(await page.do(() => document.querySelector<any>('[data-front]').same), 'the website had to load again')
    assert.ok(await page.do(() => !document.querySelector('.live [data-slug=dhuan]')), 'the next website loads in the middle of the way out')
    if (size === laptop) await page.until(() => document.querySelector('.live [data-slug=dhuan]'), 'the next website never came back')
    assert.deepEqual(page.wrong(), [])
    await page.close()
  }))
})

test('a website on the ride has the same room for its words, however large the letters are that the visitor asked for', async () => {
  await Promise.all(([[laptop, 1440 / 16], [phone, 390 / 16]] as const).map(async ([size, needs]) => {
    const page = await visit('/websites', size)
    await page.fit(size, 20) // "large" in the settings of the browser, and every website follows it
    await page.tell('Page.navigate', { url: `${site}/websites?large` })
    await page.until(() => location.search, 'never went there')
    await page.ready()
    await jump(page, 'spacegrow')
    await page.until(() => document.querySelector('.live-pane[data-here]:not([data-off]) [data-front]'), 'the website never came')
    const room = await page.do(() => document.querySelector<HTMLElement>('[data-front]')!.offsetWidth / 20)
    assert.ok(room > needs - 0.1, `at ${size}: room for ${room} letters instead of ${needs}, so a full bar is cut off`)
    assert.deepEqual(page.wrong(), [])
    await page.close()
  }))
})

test('whoever scrolls on without stopping sees the real websites, from top to end, and nothing heavy happens while the ride turns or a website has just come', async () => {
  const page = await visit('/websites', laptop)
  await wait(1000)
  const seen = await page.do(async () => {
    const pane = document.querySelector('.live-pane')!
    const seen: Record<string, { all: number; live: number; from: number; to: number }> = {}
    // a website that loads or goes, and a tall picture on its way to the graphics card, hold up everything for a moment
    const heavy: string[] = []
    const strange: string[] = []
    let down = 1 // how far down the front website is
    new MutationObserver((all) => all.forEach((m) => [...m.addedNodes, ...m.removedNodes].forEach((e) => { if (pane.hasAttribute('data-off') || down < 0.4) heavy.push(`${(e as HTMLElement).dataset.slug} ${m.addedNodes.length ? 'loads' : 'goes'} at ${down.toFixed(2)}`) }))).observe(pane, { childList: true })
    const gl = (window as any).stage.gl.getContext()
    const { texSubImage2D } = gl
    gl.texSubImage2D = (...given: unknown[]) => { if (given.at(-1) instanceof ImageBitmap && pane.hasAttribute('data-off')) heavy.push('a picture is sent'); return texSubImage2D.apply(gl, given) }
    addEventListener('message', (e) => {
      const frame = [...pane.querySelectorAll('iframe')].find((f) => f.contentWindow === e.source)
      const one = seen[frame?.dataset.slug ?? '']
      if (one && typeof e.data === 'number' && 'front' in frame!.dataset) Object.assign(one, { from: Math.min(one.from, e.data), to: Math.max(one.to, e.data) })
    })
    const stops = [...document.querySelectorAll<HTMLElement>('.stop')].map((e) => ({ slug: e.id, top: e.offsetTop }))
    new MutationObserver(() => { // the box is shown, or the page puts another website into it
      const [slug, here] = [pane.querySelector<HTMLElement>('[data-front]')?.dataset.slug, stops.reduce((a, b) => (Math.abs(b.top - scrollY) < Math.abs(a.top - scrollY) ? b : a)).slug]
      if (pane.matches('[data-here]:not([data-off])') && slug !== here) strange.push(`${slug} instead of ${here}`)
    }).observe(pane, { attributeFilter: ['data-off'] })
    const end = stops[3].top
    const start = performance.now()
    await new Promise<void>((done) => {
      const step = (now: number) => {
        const y = ((now - start) / 1000) * innerHeight * 1.5 // one and a half windows a second
        scrollTo({ top: Math.min(y, end), behavior: 'instant' })
        const here = stops.findLast((p) => p.top <= y)
        const next = stops[stops.indexOf(here!) + 1]
        down = here && next ? (y - here.top) / (next.top - here.top - innerHeight * 0.6) : 1
        if (here && next && y < next.top - innerHeight * 0.6) {
          const one = (seen[here.slug] ??= { all: 0, live: 0, from: 1e9, to: 0 })
          one.all++
          if (pane.matches('[data-here]:not([data-off])') && pane.querySelector<HTMLElement>('[data-front]')?.dataset.slug === here.slug) one.live++
        }
        if (y < end) requestAnimationFrame(step); else done()
      }
      requestAnimationFrame(step)
    })
    return { ...seen, heavy, strange } as any
  })
  assert.deepEqual(seen.heavy, [], 'all this waits until the visitor rests, or is halfway down')
  assert.deepEqual(seen.strange, [], 'a wrong website flashes up on a screen')
  for (const slug of ['spacegrow', 'kali-house', 'dhuan']) {
    const { all, live, from, to } = seen[slug]
    assert.ok(live / all > 0.8, `${slug} is real for ${Math.round((live / all) * 100)}% of the time, and a picture for the rest`)
    assert.ok(from < 200 && to > 7900, `${slug} is shown from ${from} to ${to}, and not from its top to its end`)
  }
  assert.deepEqual(page.wrong(), [])
  await page.close()
})

test('on a first visit too a website arrives without a stop', { skip: process.platform !== 'win32' || availableParallelism() < 8 }, async () => {
  // a browser on Windows learns every kind of drawing the first time it meets it, up to half a second each. These are the slow ones the websites bring
  const sights = `<style>i { position: absolute; top: 40px; width: 200px; height: 200px; border-radius: 30px; overflow: hidden }</style><svg width="0" height="0"><linearGradient id="g"><stop stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient></svg>
    <i style="left: 0; background: linear-gradient(red, gold, lime, cyan, blue)"></i><i style="left: 220px; background: radial-gradient(red, blue); opacity: 0.5"></i><i style="left: 440px; background: teal; filter: blur(8px)"></i>
    <i style="left: 660px"><svg viewBox="0 0 90 90"><path d="M9 9q30 70 70 0" fill="none" stroke="url(#g)" stroke-width="9"/><path d="M0 0h90l-40 60z" fill="url(#g)"/></svg></i><svg style="position: absolute; left: 880px; top: 40px" width="200" height="200"><path d="M0 0h190l-90 90z" fill="url(#g)" opacity="0.5"/></svg>`
  const by = await browser('new')
  await (await visit('/projects', laptop, { by })).close() // it has seen words and pictures, as every browser has
  const page = await visit('/websites', laptop, { sights, by })
  await wait(500)
  const { longest, met } = await page.do(() => new Promise<{ longest: number; met: boolean }>((done) => {
    let [start, last, longest, met] = [0, 0, 0, false]
    const step = (now: number) => {
      start ||= last ||= now
      longest = Math.max(longest, now - last)
      last = now
      met ||= !!document.querySelector('.live-pane[data-here]:not([data-off]) [data-front]')
      scrollTo({ top: ((now - start) / 1000) * innerHeight * 1.2, behavior: 'instant' }) // never resting, so nothing can be drawn ahead
      if (now - start < 3500) requestAnimationFrame(step); else done({ longest, met })
    }
    requestAnimationFrame(step)
  }))
  assert.ok(met, 'no website came')
  assert.ok(longest < 300, `everything stands still for ${Math.round(longest)} ms when the first website comes: a new kind of drawing, missing in light/sampler.svg?`)
  assert.equal(await page.do(() => document.querySelector('.sampler')), null, 'the sampler stays on the page')
  assert.deepEqual(page.wrong(), [])
  await page.close()
})

test('the first website wakes up behind the title, unseen and as large as it will be, so the way to it is not the moment for that', async () => {
  // SpaceGrow needs more than two seconds for its first drawings. It did not begin before the visitor stood in front of it, and stuttered under the first scroll
  const page = await visit('/websites', laptop, { sights: '<script>let grew = 0; onresize = () => grew++; addEventListener("message", (e) => { if (e.data === "how") parent.postMessage({ how: [grew, innerWidth, innerHeight] }, "*") })</script>' })
  const ask = (what: 'how' | 'drew') => page.do((what) => new Promise<any>((tell) => { addEventListener('message', (e) => { if (e.data?.[what] !== undefined) tell(e.data[what]) }); document.querySelector<HTMLIFrameElement>('.live [data-slug=spacegrow]')!.contentWindow!.postMessage(what, '*') }), what)
  await page.until(() => document.querySelector('.live [data-draws]'), 'it does not draw itself')
  assert.ok(await page.do(() => +getComputedStyle(document.querySelector('.live-pane')!).opacity) < 0.004, 'it can be seen behind the title')
  await page.until(() => !document.querySelector('.live [data-draws]'), 'it draws on and on, and the ride needs the computer')
  const drew = await ask('drew')
  assert.ok(drew > 60, `it drew ${drew} pictures behind the title`)
  await wait(400)
  assert.ok(await ask('drew') - drew < 4, 'nobody sees it, and it still draws')
  const [grew, ...size] = await ask('how')
  assert.deepEqual(size, [1440, 900], 'it had another size behind the title')
  assert.ok(grew < 2, `it laid itself out ${grew} times more behind the title`) // the browser may tell it the size of its dots a moment after it has begun
  await jump(page, 'spacegrow')
  await page.until(() => document.querySelector('.live-pane[data-here]:not([data-off]) [data-front]'), 'the website never came')
  assert.deepEqual(await ask('how'), [grew, 1440, 900], 'it had to lay itself out again when the visitor came')
  assert.deepEqual(page.wrong(), [])
  await page.close()
})

test('on a sharp screen a website paints the dots that whoever steps inside sees of it, no more: in there it is sharp and its lists open where they belong, and it is never painted anew on the way', async () => {
  const page = await visit('/websites', laptop, { by: await browser('sharp', '--force-device-scale-factor=2'), sights: '<script>addEventListener("message", (e) => { if (e.data === "size") parent.postMessage({ size: [innerWidth, innerHeight, devicePixelRatio, matchMedia("(min-width: 1440px)").matches] }, "*") })</script>' })
  await page.tell('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 0, mobile: false }) // the two dots of the real screen
  await page.tell('Page.navigate', { url: `${site}/websites?sharp` })
  await page.until(() => location.search, 'never went there')
  await page.ready()
  assert.equal(await page.do(() => devicePixelRatio), 2)
  await jump(page, 'kali-house')
  await page.until(() => document.querySelector('.live-pane[data-here]:not([data-off]) [data-front]'), 'the website never came')
  await wait(1200)
  const look = async () => {
    const { size: [width, height, dots, wide], left, top, shown, tall, gap } = await page.do(async () => {
      const [frame, pane] = [document.querySelector<HTMLIFrameElement>('.live [data-front]')!, document.querySelector('.live-pane')!.getBoundingClientRect()]
      const size = await new Promise<[number, number, number, boolean]>((tell) => { addEventListener('message', (e) => { if (e.data?.size) tell(e.data.size) }, { once: true }); frame.contentWindow!.postMessage('size', '*') })
      const r = frame.getBoundingClientRect()
      return { size, left: r.left * devicePixelRatio, top: r.top * devicePixelRatio, shown: pane.width * devicePixelRatio, tall: pane.height * devicePixelRatio, gap: Math.max(Math.abs(r.left - pane.left), Math.abs(r.right - pane.right), Math.abs(r.top - pane.top), Math.abs(r.bottom - pane.bottom)) }
    })
    assert.deepEqual([width, wide], [1440, true], 'its layout changed')
    assert.ok(gap < 1, `it stands ${gap.toFixed(1)} dots beside its screen`)
    return { height, painted: Math.round(width * dots), across: (width * dots) / shown, down: (height * dots) / tall, off: Math.max(...[left, top].map((n) => Math.abs(n - Math.round(n)))) }
  }
  const ride = await look()
  assert.equal(ride.height, 900, 'its layout changed')
  assert.ok(ride.across >= 1, `on the ride it paints only ${ride.across.toFixed(2)} dots for every one that is seen`)
  // a browser that shows a website larger or smaller than it was painted opens its lists and calendars somewhere else
  await page.do(() => document.querySelector<HTMLElement>('#live-kali-house')!.click())
  await page.until(() => document.querySelector('.live[data-inside]'), 'no way in')
  await wait(1800)
  const { across, down, off, painted } = await look()
  assert.ok(Math.abs(across - 1) < 0.002 && Math.abs(down - 1) < 0.002, `inside it paints ${across.toFixed(3)} by ${down.toFixed(3)} dots for every one that is seen`)
  assert.ok(off < 0.02, `inside it stands ${off.toFixed(2)} of a dot beside the dots of the screen, so its letters are soft`)
  assert.equal(painted, ride.painted, 'it is painted anew on the way in, and that is a stop')
  await page.do(() => document.querySelector<HTMLElement>('.live-bar button')!.click())
  await wait(1800)
  assert.deepEqual(await look(), ride, 'it does not come back as it was')
  assert.deepEqual(page.wrong(), [])
  await page.close()
})

test('a website stands where the ride is, also after a jump: whoever comes back to one that was read to its end finds it at its top', async () => {
  const page = await visit('/websites', laptop, { calm: true }) // with less motion a jump has no steps in between, in which it could still be told
  const goes = (slug: string, end: boolean) => page.do(async (slug, end) => {
    const later = (ms: number) => new Promise((next) => setTimeout(next, ms))
    const stops = [...document.querySelectorAll<HTMLElement>('.stop')]
    const i = stops.findIndex((e) => e.id === slug)
    const gl = (window as any).stage.gl
    const { render } = gl
    let drawn = 0
    gl.render = (...all: unknown[]) => { drawn++; render.apply(gl, all) }
    scrollTo({ top: end ? stops[i + 1].offsetTop - innerHeight * 0.62 : stops[i].offsetTop, behavior: 'instant' })
    for (let n = 0; n < 80 && !document.querySelector(`.live-pane[data-here]:not([data-off]) [data-front][data-slug=${slug}]`); n++) await later(100)
    await later(1500) // meanwhile the next one is fetched
    const turned = drawn > 0
    drawn = 0
    await later(400)
    gl.render = render
    const at = await new Promise<number>((tell) => { addEventListener('message', (e) => { if (typeof e.data === 'number') tell(e.data) }); document.querySelector<HTMLIFrameElement>('.live [data-front]')!.contentWindow!.postMessage('where', '*') })
    return { at, turned, drawn }
  }, slug, end)
  const went = []
  for (const [slug, end] of [['spacegrow', true], ['kali-house', true], ['spacegrow', false], ['kali-house', false]] as const) went.push(await goes(slug, end))
  assert.deepEqual(went, [8100, 8100, 0, 0].map((at) => ({ at, turned: true, drawn: 0 })), 'the ride turns along, and then stands still behind the website')
  assert.deepEqual(page.wrong(), [])
  await page.close()
})

test('the flowers of the golden doors hang on their garland, and nothing stirs behind the doors while they are closed', async () => {
  const page = await visit('/how', windows.at(-1)!, { flat: true })
  await page.tell('Page.navigate', { url: `${site}/doors/index.html` })
  await page.until(() => document.querySelector('.toran-flower'), 'no flowers')
  const { stirs, loose } = await page.do(async () => {
    const hero = document.querySelector('.hero')!
    const stirs = document.getAnimations().filter((a) => a.playState === 'running' && hero.contains((a.effect as KeyframeEffect).target)).length
    document.querySelector<HTMLElement>('#sealBtn')!.click()
    const garland = document.querySelector<SVGPathElement>('#toranPath')!
    const points = Array.from({ length: 400 }, (_, i) => garland.getPointAtLength((i / 399) * garland.getTotalLength()))
    let loose = 0 // how far the top of a stem gets from the garland, in dots
    for (let i = 0; i < 12; i++) {
      await new Promise((next) => setTimeout(next, 200))
      const { e, f } = garland.getScreenCTM()!
      for (const stem of document.querySelectorAll<SVGLineElement>('.toran line')) {
        const at = stem.getScreenCTM()!
        loose = Math.max(loose, Math.min(...points.map((p) => Math.hypot(p.x + e - at.e, p.y + f - at.f))))
      }
    }
    return { stirs, loose }
  })
  assert.ok(loose < 5, `a flower hangs ${Math.round(loose)} dots beside its garland`)
  assert.equal(stirs, 0, 'things move behind the closed doors, where nobody sees them')
  await page.close()
})

test('the golden doors open as the ride goes down, and shut again at the top', async () => {
  const page = await visit('/how', laptop, { flat: true })
  await page.do(async () => {
    document.body.append(Object.assign(document.createElement('iframe'), { id: 'doors', src: '/doors/index.html', style: 'position:fixed;inset:0;width:100%;height:100%;z-index:99' }))
    await new Promise<void>((come) => addEventListener('message', (e) => { if (e.data === 'ride') come() }))
    await new Promise((next) => setTimeout(next, 300))
  })
  // until the page itself is there a picture of it turns round, and it begins the same way
  const [real, picture] = await Promise.all([[Buffer.from((await page.tell('Page.captureScreenshot')).data, 'base64'), 1440, 900] as const, [readFileSync('public/websites/invitations-wide.webp'), 1024, 640] as const].map(([all, width, height]) => sharp(all).extract({ left: 0, top: 0, width, height }).resize(36, 22, { fit: 'fill' }).removeAlpha().raw().toBuffer()))
  const off = real.reduce((sum, v, i) => sum + Math.abs(v - picture[i]), 0) / real.length
  assert.ok(off < 8, `the picture and the page differ by ${off.toFixed(1)} of 255`)
  const seen = await page.do(async () => {
    const inner = document.querySelector<HTMLIFrameElement>('#doors')!.contentWindow!
    const at = async (ride: number, ms: number) => {
      inner.postMessage({ ride }, '*')
      await new Promise((next) => setTimeout(next, ms))
      return [0.25, 0.75].every((x) => inner.document.elementFromPoint(innerWidth * x, innerHeight * 0.3)?.closest('.curtain')) ? 'shut' : 'open'
    }
    const seen = [await at(0.5, 2600), await at(0, 1000)]
    await at(0.5, 700) // and a quick visitor turns round before they are all the way open
    return [...seen, await at(0, 2600), await at(1, 2600)]
  })
  assert.deepEqual(seen, ['open', 'shut', 'shut', 'open'])
  await page.close()
})

test('a website on the ride moves with the finger, and has the computer to itself', async () => {
  await Promise.all([laptop, phone].map(async (size) => {
    const page = await visit('/websites', size)
    await jump(page, 'spacegrow')
    await page.until(() => document.querySelector('.live-pane[data-here]:not([data-off]) [data-front][data-slug=spacegrow]'), 'the website never came')
    await page.do(() => scrollBy({ top: innerHeight * 0.7, behavior: 'instant' })) // far enough for a phone to fetch the next one
    await page.do(() => scrollBy({ top: innerHeight * 2.6, behavior: 'instant' }))
    await page.until(() => document.querySelector('.live iframe:not([data-front])'), 'the next website is not fetched ahead')
    // its first picture can hold everything up for a second, so it draws that while the visitor rests, a second in all
    await page.until(() => document.querySelector('.live iframe[data-draws]:not([data-front])'), 'the next website does not draw itself ahead')
    await wait(2500)
    const { slow, set, drew } = await page.do(async () => {
      const later = (ms: number) => new Promise((next) => setTimeout(next, ms))
      const seen: number[][] = []
      const drew: number[] = []
      const next = document.querySelector<HTMLIFrameElement>('.live iframe:not([data-front])')!
      addEventListener('message', (e) => { if (typeof e.data === 'number') seen.push([performance.now(), e.data]); if (e.data?.drew) drew.push(e.data.drew) })
      // nobody sees the set change behind a website that fills the eye, so it must not be drawn
      const gl = (window as any).stage.gl
      const { render } = gl
      let set = 0
      gl.render = (...all: unknown[]) => { set++; render.apply(gl, all) }
      next.contentWindow!.postMessage('drew', '*')
      const start = performance.now()
      scrollBy({ top: 300, behavior: 'instant' })
      await later(900)
      next.contentWindow!.postMessage('drew', '*')
      await later(100)
      gl.render = render
      const [from, to] = [seen[0][1], seen.at(-1)![1]]
      return { slow: seen.find(([, y]) => y > from + (to - from) * 0.9)![0] - start, set, drew: drew[1] - drew[0] }
    })
    assert.ok(slow < 260, `at ${size}: the website is still on its way ${Math.round(slow)} ms after the finger`)
    assert.equal(set, 0, `at ${size}: the set was drawn ${set} times behind the website`)
    assert.ok(drew < 5, `at ${size}: the next website drew ${drew} pictures that nobody saw`)
    assert.deepEqual(page.wrong(), [])
    await page.close()
  }))
})

test('without 3D the real websites still open', async () => {
  const page = await visit('/websites', phone, { flat: true })
  await jump(page, 'dhuan')
  await page.do(() => document.querySelector<HTMLElement>('#live-dhuan')!.click())
  await page.until(() => { const f = document.querySelector('.live[data-inside] [data-front][data-slug=dhuan]'); return f && f.getBoundingClientRect().height > 600 && getComputedStyle(f.parentElement!).opacity === '1' }, 'it does not open')
  await page.do(() => document.querySelector<HTMLElement>('.live-bar button')!.click())
  await page.until(() => !document.querySelector('.live[data-inside]'), 'it does not close')
  await page.close()
})

test('when it rains in Mumbai it rains on the street, and the tap turns it off', async () => {
  const page = await visit('/', laptop, { sky: { degrees: 26, rain: 0.7, haze: 0, cloud: 1 } })
  const falls = () => { let on = false; (window as any).stage.now.scene.traverse((o: any) => { on ||= o.isLineSegments && o.visible }); return on }
  await page.until(falls, 'it stays dry')
  await page.do(() => { (window as any).stage.now.things.find((t: any) => t.label === 'Make it rain').tap() })
  await page.until(`() => !(${falls})()` as unknown as () => boolean, 'the tap does nothing')
  await page.close()
  // the real answer: a temperature, or nothing while there is no internet
  const now = await fetch(`${site}/weather`).then((r) => r.json())
  assert.ok(now === null || typeof now.degrees === 'number')
})

test('from every page the street is one press away, in front of the right door', async () => {
  const doors: Record<string, string> = { '/about': 'house', '/websites': 'websites', '/mall': 'market', '/work/mezvo': 'mezvo', '/work/dhuan': 'websites', '/work/ready': 'market', '/projects': '', '/how': '' }
  const all = Object.entries(doors)
  for (const some of [all.slice(0, 4), all.slice(4)]) await Promise.all(some.map(async ([path, door]) => {
    const page = await visit(path, laptop, { flat: true })
    await page.do(() => document.querySelector<HTMLElement>('.top .back')!.click())
    await page.until(() => location.pathname === '/' && document.querySelector('.walk[data-set=street]'), `${path} has no way back`)
    await wait(1200)
    assert.ok(await page.do((door) => Math.abs(scrollY - (door ? document.getElementById(door)!.offsetTop : 0)) < 4, door), `${path} does not lead to "${door}"`)
    await page.close()
  }))
  // and the browser's own Back returns to where the visitor stood
  const page = await visit('/', laptop, { flat: true })
  await jump(page, 'dispatch-desk')
  const was = await page.do(() => scrollY)
  await page.do(() => document.querySelector<HTMLElement>('.words[data-on] .btn')!.click())
  await page.until(() => location.pathname === '/work/dispatch-desk', 'the door is shut')
  await page.do(() => history.back())
  await page.until(() => document.querySelector('.walk'), 'no street')
  await wait(900)
  assert.ok(Math.abs((await page.do(() => scrollY)) - was) < 4, 'Back forgets the place')
  await page.do(() => { document.querySelector<HTMLElement>('.quick summary')!.click(); document.querySelector<HTMLElement>('.quick a[href="/"]')!.click() })
  await page.until(() => scrollY < 4, 'The street in the menu does nothing')
  await page.close()
})

test('the menu and the mail box can be seen even when no animation runs', async () => {
  await Promise.all([laptop, phone].map(async (size) => {
    const page = await visit('/about', size)
    await page.tell('Animation.enable')
    await page.tell('Animation.setPlaybackRate', { playbackRate: 0 })
    for (const [press, box] of [['.quick summary', '.quick ul'], ['main a[href^=mailto]', '.desk[open]']]) {
      await page.do((press) => document.querySelector<HTMLElement>(press)!.click(), press)
      await wait(300)
      assert.ok(await page.do((box) => { const e = document.querySelector(box)!, r = e.getBoundingClientRect(); return getComputedStyle(e).opacity === '1' && r.height > 100 && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + 60)) }, box), `${box} stays invisible`)
    }
    await page.close()
  }))
})

test('the street makes a sound only when asked, and is quiet everywhere else', async () => {
  await Promise.all([laptop, phone].map(async (size) => {
    const page = await visit('/', size)
    await page.do(() => { const Real = window.AudioContext; window.AudioContext = class extends Real { constructor() { super(); Object.assign(window, { ear: this }) } }; window.OscillatorNode = class { constructor() { throw new Error('a beep') } } as any })
    const button = size === laptop ? '.top > .hear' : '.quick li button'
    if (size === phone) await page.do(() => document.querySelector<HTMLElement>('.quick summary')!.click())
    assert.equal(await page.do(() => (window as any).ear), undefined)
    const [x, y] = await page.do((b) => { const r = document.querySelector(b)!.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }, button)
    if (size === phone) for (const type of ['touchStart', 'touchEnd']) await page.tell('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [{ x, y }] : [] })
    else for (const type of ['mousePressed', 'mouseReleased']) await page.tell('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    await page.until(() => (window as any).ear?.state === 'running', 'nothing to hear')
    assert.equal(await page.do((b) => document.querySelector(b)!.getAttribute('aria-pressed'), button), 'true')
    await wait(700)
    await page.do(() => document.querySelector<HTMLElement>('.quick a[href="/about"]')!.click())
    await page.until(() => location.pathname === '/about' && (window as any).ear.state === 'suspended', 'it goes on inside')
    assert.deepEqual(page.wrong(), [])
    await page.close()
  }))
})

test('a glass of chai comes with a hiss, and a petted cat purrs and sometimes meows', async () => {
  const page = await visit('/', laptop)
  await page.do(() => { const Real = window.AudioBufferSourceNode; const at: number[] = []; Object.assign(window, { at }); window.AudioBufferSourceNode = class extends Real { start(...given: any[]) { at.push(this.buffer!.duration); super.start(...given) } } })
  const heard = async (toy: string) => {
    await page.do((toy) => { const g = (window as any).stage; (window as any).at.length = 0; const b = g.box(g.now.things.find((t: any) => t.label === toy).hit, g.now.camera); document.querySelector('canvas')!.dispatchEvent(new MouseEvent('click', { clientX: b.x + b.w / 2, clientY: b.y + b.h / 2 })) }, toy)
    await page.until(() => (window as any).at.length, `${toy} is silent`)
    await wait(500)
    return (await page.do(() => (window as any).at as number[])).map(Math.floor).sort()
  }
  assert.deepEqual(await heard('Order a chai'), [8])
  const pets = []
  for (let i = 0; i < 4; i++) pets.push(await heard('Pet the cat'))
  assert.ok(pets.every((p) => p.includes(4)), 'it always purrs')
  assert.deepEqual(pets.map((p) => p.length), [2, 2, 1, 1], 'it meows when it says so, not every time')
  assert.deepEqual(page.wrong(), [])
  await page.close()
})

test('a link for one shop leads to the plot with that name on it', async () => {
  const [page, html] = await Promise.all([visit('/for/Chai-Point', phone), fetch(`${site}/for/Chai-Point`).then((r) => r.text())])
  await page.until(() => location.search === '?shop=Chai%20Point' && document.querySelector('.shutter[data-up]'), 'it stays where it is')
  await page.until(() => document.querySelector('.line a[data-on]')?.textContent === 'Free plot', 'it stands somewhere else')
  assert.equal(await page.do(() => document.querySelector<HTMLInputElement>('#shop')!.value), 'Chai Point')
  await page.close()
  assert.match(html, /<meta name="robots" content="noindex/)
  const picture = await fetch(/<meta property="og:image" content="([^"]+)/.exec(html)![1].replaceAll('&amp;', '&').replace(HOME, site))
  assert.equal(picture.headers.get('content-type'), 'image/jpeg')
  assert.ok((await picture.arrayBuffer()).byteLength < 300_000, 'some chats leave out pictures of more than 300 KB')
  assert.equal((await fetch(`${site}/for/%3Cb%3E`)).status, 404)
})

test('a page brings its own light along, and the cat, and not that of the pages it links to', async () => {
  const page = await visit('/', laptop)
  await wait(1500)
  assert.deepEqual(await page.do(() => performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname).filter((p) => p.startsWith('/light/'))), ['/light/street.gz', '/light/cat.gz'])
  await page.close()
})

test('opening the mail box or the menu moves nothing', async () => {
  await Promise.all(['/', '/about'].map(async (path) => {
    const page = await visit(path, laptop, { flat: true })
    const at = () => page.do(() => [...document.querySelectorAll('.brand, .top .btn, h1, main .btn')].map((e) => Math.round(e.getBoundingClientRect().x * 10)))
    await wait(700)
    const was = await at()
    await page.do(() => document.querySelector<HTMLElement>('.top .btn')!.click()); await wait(300)
    assert.deepEqual((await at()).slice(0, was.length), was)
    await page.do(() => { document.querySelector('dialog')!.close(); document.querySelector<HTMLElement>('.quick summary')!.click() }); await wait(300)
    assert.deepEqual((await at()).slice(0, was.length), was)
    await page.close()
  }))
})

test('without scripts every word is there and every button works', async () => {
  await Promise.all(sets.map(async (path) => {
    const page = await visit(path, laptop, { scripts: false })
    assert.deepEqual(await page.do(() => [...document.querySelectorAll('.words .btn')].filter((b) => !b.closest('dialog')).filter((b) => { b.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== b }).map((b) => b.textContent)), [], path)
    await page.close()
  }))
})

test('less motion still shows every set', async () => {
  await Promise.all(sets.map(async (path) => {
    const page = await visit(path, phone, { calm: true })
    const last = await page.do(() => [...document.querySelectorAll('.stop')].at(-1)!.id)
    await jump(page, last)
    assert.equal(await page.do(() => document.querySelectorAll('.words[data-on]').length), 1, path)
    assert.deepEqual(page.wrong(), [])
    await page.close()
  }))
})

test('the picture glides: it never swings back while the visitor scrolls on', async () => {
  await Promise.all(sets.map(async (path) => {
    const page = await visit(path, laptop)
    await page.do(() => {
      const seen: number[][] = []
      const g = (window as any).stage
      const look = () => { const { position: p, rotation: r } = g.now.camera; seen.push([scrollY, p.x, r.y]); requestAnimationFrame(look) }
      Object.assign(window, { seen })
      look()
    })
    // notch by notch, the way a mouse wheel turns
    for (let i = 0; i < 26; i++) { await page.tell('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 700, y: 450, deltaX: 0, deltaY: 100 }); await wait(110) }
    await wait(900)
    const [far, back, turns] = await page.do((street) => {
      const seen = (window as any).seen as number[][]
      let [back, turns, way] = [0, 0, 0]
      seen.slice(1).forEach(([, x, r], i) => {
        const [, x0, r0] = seen[i]
        if (street) back = Math.max(back, x0 - x)
        const d = r - r0
        if (Math.abs(d) > 2e-4) { if (way && Math.sign(d) !== way) turns++; way = Math.sign(d) }
      })
      return [seen.at(-1)![0] - seen[0][0], back, turns]
    }, path === '/')
    assert.ok(far > 1000, `${path}: the wheel did nothing`)
    assert.ok(back < 0.002, `${path}: the camera stepped back by ${back}`)
    assert.ok(turns < 4, `${path}: the camera changed its mind ${turns} times`)
    await page.close()
  }))
})

test('everything is ready before the shutter opens, so the first walk is smooth', async () => {
  await Promise.all(sets.map(async (path) => {
    const page = await visit(path, laptop)
    const built = () => page.do(() => { const { programs, geometries } = (window as any).stage.cost; return { programs, geometries } })
    const was = await built()
    // the shutter waits for every program. The street once had 30: two for each surface, and more for each way of using it
    assert.ok(was.programs <= 12, `${path} needs ${was.programs} graphics programs`)
    await page.do(async () => { const end = document.documentElement.scrollHeight - innerHeight; for (let i = 0; i <= 60; i++) { scrollTo({ top: (end * i) / 60, behavior: 'instant' }); await new Promise((next) => setTimeout(next, 70)) } })
    assert.deepEqual(await built(), was, `${path} builds things while the visitor walks`)
    // how sharp the picture is was settled before, from what this computer can draw in time
    assert.ok(await page.do(() => (window as any).stage.cost.share < 0.51 || (window as any).stage.cost.blur <= 0.55), `${path} is too heavy for this computer, and nothing was done about it`)
    await page.close()
  }))
})

test('a slow moment on one page does not blur the next, and nothing is drawn behind the shutter', async () => {
  const page = await visit('/', laptop)
  // the fourth finds the street as soft as it gets: that one too stays behind
  await page.do(async () => { const { stage } = window as any; for (let i = 0; i < 4; i++) { stage.slow = 40; await new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next))) } })
  assert.ok(await page.do(() => (window as any).stage.cost.blur < 0.7), 'a slow computer gets no softer picture')
  await page.do(() => {
    const { stage } = window as any
    const { scene } = stage.now
    const { render } = stage.gl
    ;(window as any).unseen = 0
    stage.made.set = (name: string, set: any) => { (window as any).weighed = set.blur; return Map.prototype.set.call(stage.made, name, set) }
    stage.gl.render = (...given: any[]) => { if (given[0] === scene && document.querySelector('.shutter:not([data-up])')) (window as any).unseen++; return render.apply(stage.gl, given) }
    document.querySelector<HTMLElement>('a[href="/mall"]')!.click()
  })
  await page.until(() => location.pathname === '/mall' && (window as any).stage.has('market') && document.querySelector('.shutter[data-up]'), 'the mall never opened')
  const { blur, share, weighed } = await page.do(() => ({ ...(window as any).stage.cost, weighed: (window as any).weighed }))
  assert.ok(blur === 1 || share > 0.49, `the mall is drawn at ${blur} and could be sharper`)
  assert.equal(blur, weighed, 'the mall is softer than this computer can draw it')
  assert.ok(await page.do(() => (window as any).unseen < 3), 'the street is still drawn behind the shutter, while the mall is built')
  await page.close()
})

test('a phone gets the street for little', async () => {
  const page = await visit('/', phone)
  assert.ok(page.weight() < 1_300_000, `${Math.round(page.weight() / 1024)} KB before the shutter is up`)
  await page.close()
})

test('search engines and shared links find what they need', async () => {
  const map = await (await fetch(`${site}/sitemap.xml`)).text()
  const paths = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, to]) => to.replace(HOME, '') || '/')
  assert.equal(paths.length, 6 + everything.length)
  const [titles, links] = [new Set<string>(), new Set<string>()]
  await Promise.all(paths.map(async (path) => {
    const page = await fetch(site + path)
    assert.equal(page.status, 200, path)
    const html = await page.text()
    const get = (rule: RegExp) => rule.exec(html)?.[1].replaceAll('&amp;', '&') ?? ''
    const title = get(/<title>([^<]+)/)
    assert.ok(title.length > 10 && title.length <= 65, `${path}: ${title}`)
    titles.add(title)
    const about = get(/<meta name="description" content="([^"]+)/)
    assert.ok(about.length > 50 && about.length <= 200, `${path}: ${about}`)
    assert.equal(get(/<link rel="canonical" href="([^"]+)/).replace(/\/$/, ''), (HOME + path).replace(/\/$/, ''))
    assert.equal(html.match(/<h1/g)?.length, 1, `${path} needs one main title`)
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) assert.ok(JSON.parse(json)['@context'])
    assert.match(html, /application\/ld\+json/, path)
    const picture = await fetch(get(/<meta property="og:image" content="([^"]+)/).replace(HOME, site), { headers: { accept: '*/*' } })
    assert.deepEqual([picture.status, picture.headers.get('content-type')], [200, 'image/jpeg'], `the shared picture of ${path}`)
    for (const [, to] of html.matchAll(/<a[^>]+href="(\/[^"#]*)/g)) links.add(to)
  }))
  assert.equal(titles.size, paths.length, 'two pages have the same title')
  for (const to of [...links, '/logo', '/logo.png', '/logo.svg', '/robots.txt', '/Nishit-Jain-Resume.pdf']) assert.equal((await fetch(site + to)).status, 200, to)
  assert.equal((await fetch(`${site}/nothing-here`)).status, 404)
})
