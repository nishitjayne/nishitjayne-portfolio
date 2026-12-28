/** The Edge or Chrome on this computer, driven without a window, and the built site in it. The checks look through it (browser.ts), and the still pictures are taken with it (scripts/pictures.ts). Set CHROME to the browser's path if it is somewhere unusual, SITE to use a site that already runs. */
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { createServer, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const { env } = process
const program = [env.CHROME, `${env['ProgramFiles(x86)']}/Microsoft/Edge/Application/msedge.exe`, `${env.ProgramFiles}/Google/Chrome/Application/chrome.exe`, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((path) => path && existsSync(path))
assert.ok(program, 'No Edge or Chrome found. Set CHROME to its path.')

const started: ChildProcess[] = []
const room = mkdtempSync(join(tmpdir(), 'check-'))
const end = () => { for (const p of started) p.kill() }
process.on('exit', end) // also when something went wrong on the way
/** Everything that was started here ends, and leaves nothing behind. */
export async function stop() { end(); await rm(room, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {}) }

const port = await new Promise<number>((done) => { const s = createServer().listen(0, () => { const { port } = s.address() as AddressInfo; s.close(() => done(port)) }) })
export const site = env.SITE ?? `http://localhost:${port}`
if (!env.SITE) started.push(spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', `${port}`], { stdio: 'ignore' }))
for (let i = 0; !(await fetch(site).then((r) => r.ok, () => false)); i++) { assert.ok(i < 100, 'the site did not start: npm run build first'); await wait(200) }

type Message = { id?: number; method?: string; sessionId?: string; params?: any; result?: any; error?: { message: string } }
/** A browser with nothing in it yet. */
export async function browser(name: string, ...more: string[]) {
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
type Kind = { flat?: boolean; calm?: boolean; scripts?: boolean; /** somebody who was never here, and shares nothing with the other pages */ alone?: boolean; sky?: object; sights?: string; by?: typeof usual }
/** A page in a window of its own. do(function, ...arguments) runs in it and returns what it returns. The websites on the ride can have sights to show. */
export async function visit(path: string, [width, height]: readonly number[], { flat, calm, scripts = true, alone, sky = { degrees: 29, rain: 0, haze: 0, cloud: 0 }, sights = '', by: { heard, replies, send } = usual }: Kind = {}) {
  const { browserContextId } = alone ? await send('Target.createBrowserContext') : {}
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true, browserContextId })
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
export type Page = Awaited<ReturnType<typeof visit>>
