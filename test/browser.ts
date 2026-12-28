// Opens the built site in a real browser and checks what only a browser can tell. Runs before every push: npm run check
import test, { after, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import sharp from 'sharp'
import { GITHUB, HOME, LINKEDIN } from '../lib/me.ts'
import { everything, sites } from '../lib/projects.ts'
import { signs } from '../components/street/shops.ts'
import { games, stops } from '../components/street/stops.ts'
import { from, LENGTH, until } from '../components/websites/plan.ts'
import { browser, site, stop, visit, type Page } from './edge.ts'
import { glued, misses } from './lines.ts'

after(stop)
const [laptop, phone] = [[1440, 900], [390, 844]] as const
/** Goes straight to a part of the page, the way the bar at the side of the window does: with a press. */
const jump = async (page: Page, id: string) => { await page.do((id) => { dispatchEvent(new MouseEvent('mousedown')); scrollTo({ top: id ? document.getElementById(id)!.offsetTop : 0, behavior: 'instant' }) }, id); await wait(1300) }

/** What is on the screen now: the colour of every dot of it. */
async function look(page: Page) {
  const { data, info } = await sharp(Buffer.from((await page.tell('Page.captureScreenshot', { optimizeForSpeed: true })).data, 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return (x: number, y: number) => { const i = (Math.min(y, info.height - 1) * info.width + Math.min(x, info.width - 1)) * 3; return [data[i], data[i + 1], data[i + 2]] }
}
/** How bright a colour is, and how far two of them are apart, the way the rules for readable pages count it. */
const bright = (colour: number[]) => [0.2126, 0.7152, 0.0722].reduce((sum, part, i) => { const v = colour[i] / 255; return sum + part * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) }, 0)
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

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
        // the plot behind the last words has a lit board, and no word can be read on it
        const plot = [...document.querySelectorAll<HTMLImageElement>('.foot img')].find(seen)
        if (plot) {
          const [w, h, left, top, right, bottom] = plot.matches('.plot-wide') ? [1920, 760, 1040, 156, 1533, 492] : [900, 760, 206, 120, 695, 444] // where it stands in the picture
          const [r, [x, y]] = [box(plot), getComputedStyle(plot).objectPosition.split(' ').map((v) => parseFloat(v) / 100)]
          const k = Math.max(r.width / w, r.height / h)
          const [dx, dy] = [r.left + x * (r.width - w * k), r.top + y * (r.height - h * k)]
          for (const e of document.querySelectorAll('.foot-say :is(h2, p, .btn)')) { const l = ink(e); if (l.right > dx + left * k && l.left < dx + right * k && l.bottom > dy + top * k && l.top < dy + bottom * k) bad.push(`${name(e)} stands on the lit board`) }
        }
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

const known = new Map<string, Promise<string>>()
/** What stands at an address of this site; nothing when it is a dead end. */
const read = (to: string) => known.get(to) ?? known.set(to, fetch(site + to).then((r) => (r.ok ? (r.headers.get('content-type')?.includes('html') ? r.text() : 'a file') : ''))).get(to)!

describe('every press is meant: it can be seen and felt, it does something, and no two on one screen do the same', { concurrency: 5 }, () => {
  for (const path of [...sets, ...inside]) for (const size of [laptop, phone]) test(`${path} at ${size[0]}`, async () => {
    const page = await visit(path, size, { flat: true })
    if (path.startsWith('/for/')) await page.do(() => { for (let i = Number(setTimeout(() => {})); i; i--) clearTimeout(i) })
    await page.do(() => { document.head.insertAdjacentHTML('beforeend', '<style>*, ::before, ::after { transition: none !important; animation: none !important }</style>'); document.querySelector<HTMLDetailsElement>('.quick')!.open = true })
    const all = 'body :is(a, button, summary)'
    // seen and felt
    const looks = () => page.do((all) => [...document.querySelectorAll<HTMLElement>(all)].map((e) => {
      const look = (s: CSSStyleDeclaration) => [s.display === 'inline' ? '' : [s.scale, s.translate], s.color, s.backgroundColor, s.boxShadow, s.opacity, s.textDecoration].join()
      return { name: `${e.getAttribute('aria-label') ?? e.textContent}`, look: [look(getComputedStyle(e)), look(getComputedStyle(e, '::before')), ...[...e.querySelectorAll('*')].map((c) => look(getComputedStyle(c)))].join('|') }
    }), all)
    await Promise.all([page.tell('DOM.enable'), page.tell('CSS.enable')])
    const { root } = await page.tell('DOM.getDocument')
    const { nodeIds } = await page.tell('DOM.querySelectorAll', { nodeId: root.nodeId, selector: all })
    const force = (...forcedPseudoClasses: string[]) => Promise.all(nodeIds.map((nodeId: number) => page.tell('CSS.forcePseudoState', { nodeId, forcedPseudoClasses })))
    const rest = await looks()
    for (const state of size === phone ? ['active'] : ['active', 'hover']) {
      await force(state)
      const now = await looks()
      assert.deepEqual(now.filter((e, i) => e.look === rest[i].look).map((e) => e.name), [], `nothing shows that it is ${state === 'active' ? 'pressed' : 'pointed at'}`)
    }
    await force()
    // leads somewhere
    const links = await page.do(() => [...document.querySelectorAll<HTMLAnchorElement>('body a[href]')].map((a) => [a.getAttribute('href')!, a.origin === location.origin ? a.pathname : '', a.hash.slice(1)]))
    for (const [href, to, id] of links) {
      if (!to) { assert.match(href, /^(https:\/\/|mailto:\S+@)/, path); continue }
      const there = to === path ? await page.do(() => document.body.outerHTML) : await read(to) // a closed page is one too, for its own links
      assert.ok(there, `"${href}" is a dead end`)
      if (id) assert.ok(there.includes(`id="${id}"`), `"${href}": nobody is there`)
    }
    // no two of them for one thing
    const twice = await page.do(() => {
      const bar = [...document.querySelectorAll<HTMLAnchorElement>('.top > a:not(.brand)')]
      return [...document.querySelectorAll('main :is(.words, .ways, address)')].flatMap((part) => {
        const to = [...bar, ...part.querySelectorAll('a')].filter((a) => a.getClientRects().length && !a.href.startsWith('mailto:')).map((a) => a.href)
        return to.filter((href, i) => to.indexOf(href) !== i)
      })
    })
    assert.deepEqual(twice, [], 'two ways to one place on one screen')
    // and what is no link changes something
    const idle = await page.do(async () => {
      const state = () => [document.body.outerHTML, document.querySelector('.shots ul')?.scrollLeft, getSelection()?.toString()].join()
      const bad: string[] = []
      document.querySelector<HTMLElement>('main a[href^="mailto:"], .top a[href^="mailto:"]')?.click()
      for (const b of document.querySelectorAll<HTMLElement>('body :is(button, summary):not([aria-current=true], [aria-pressed=true])')) {
        if (!b.getClientRects().length || getComputedStyle(b).visibility !== 'visible') continue
        const was = state()
        b.click()
        for (let i = 0; state() === was && i < 20; i++) await new Promise((next) => setTimeout(next, 50))
        if (state() === was) bad.push(b.getAttribute('aria-label') ?? b.textContent!)
      }
      return bad
    })
    assert.deepEqual(idle, [], 'these do nothing')
    await page.close()
  })
})

test('no link to another place is dead', async () => {
  const to = [GITHUB, `${GITHUB}/nishitjayne-portfolio`, LINKEDIN, ...everything.flatMap((p) => p.link?.href.startsWith('https:') ? [p.link.href] : [])]
  const got = await Promise.all(to.map((href) => fetch(href, { signal: AbortSignal.timeout(20_000) }).then((r) => r.status, () => 0)))
  if (got.every((status) => !status)) return // no internet here
  assert.deepEqual(to.filter((_, i) => [0, 404, 410].includes(got[i])), []) // LinkedIn turns every robot away with another number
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
          const ring = document.querySelector('.ring')!.getAnimations().length
          const bubble = document.querySelector<HTMLElement>('.bubble[data-on]')
          const b = bubble && { x: bubble.offsetLeft + parseFloat(bubble.style.translate), y: parseFloat(bubble.style.translate.split(' ')[1]), w: bubble.offsetWidth, h: bubble.offsetHeight }
          const t = stage.box(thing.hit, stage.now.camera)
          const over = b && b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h
          await new Promise((done) => setTimeout(done, 60))
          const box = document.querySelector('dialog')!
          const mail = box.open
          box.close()
          return { label, shown, ring, text: bubble?.textContent ?? '', over, big: b ? b.w * b.h : 0, mail, seat: 'play' in document.documentElement.dataset, door: !!document.querySelector('.cover[data-on]'), left: (window as any).left.splice(0) as string[] }
        }
        return null
      }, i, [...met])
      if (!got) continue
      met.add(`${i} ${got.label}`)
      assert.equal(got.shown, got.label, `${path}: the label beside the mouse`)
      assert.ok(got.ring, `${path}: nothing shows where "${got.label}" was pressed`)
      assert.doesNotMatch(got.text, /\[object|undefined/, `${path}: ${got.label}`)
      assert.ok(!got.over, `${path}: the bubble covers "${got.label}"`)
      assert.ok(got.big < 15000, `${path}: the bubble of "${got.label}" is too big`)
      said.set(got.label, got.text || (got.mail ? 'mail' : got.seat ? 'seat' : got.left[0] ?? ''))
      if (got.seat) { await page.do(() => document.querySelector<HTMLElement>('.seats .btn:last-child')!.click()); await wait(1000) }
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
      for (const toy of ['Fly the kite', 'Pet the cat', ...(size === laptop ? ['Order a chai', 'Order a vada pav', 'The taxi', 'The telescope', 'Wind the clock', 'Make it rain', 'Kick the ball', 'Ring the bell', 'The flame tree', 'Rev the Supra', 'Rev the GT-R'] : []), 'Start the Trident']) assert.ok(said.get(toy), `${toy} says nothing`)
      for (const game of games) assert.equal(said.get(game), 'seat', game)
      if (size === laptop) assert.equal(said.get('Order a chai'), '29 degrees, and you want hot chai.')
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

describe('the hunt on the street', { concurrency: 2 }, () => {
  for (const size of [laptop, phone]) test(`whatever answers with words can be found at ${size[0]}, counts once, and the last one sets off the fireworks`, async () => {
    const page = await visit('/?sky=day', size, { alone: true })
    const { counts, left } = await page.do(async (others) => {
      const [stage, canvas, bubble, end] = [(window as any).stage, document.querySelector('canvas')!, document.querySelector<HTMLElement>('.bubble')!, document.documentElement.scrollHeight - innerHeight]
      const left = new Set<any>(stage.now.things.filter((t: any) => !others.includes(t.label)))
      const counts: (string | undefined)[] = []
      const press = (thing: any) => {
        const r = stage.box(thing.hit, stage.now.camera)
        for (const fy of [0.5, 0.3, 0.7, 0.12, 0.88]) for (const fx of [0.5, 0.3, 0.7, 0.12, 0.88]) {
          const [x, y] = [r.x + r.w * fx, r.y + r.h * fy].map(Math.floor)
          if (x < 6 || y < 6 || x > innerWidth - 6 || y > innerHeight - 6 || document.elementFromPoint(x, y) !== canvas || stage.find({ offsetX: x, offsetY: y }) !== thing) continue
          for (let twice = 0; twice < 2; twice++) { canvas.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true })); counts.push(bubble.dataset.found) }
          return left.delete(thing)
        }
      }
      // up and down the street in small steps, as long as something is missing: the auto and the train come when they like
      for (let i = 0; left.size && i < 500; i++) {
        scrollTo({ top: end * 0.8 * (1 - Math.abs(((i / 70) % 2) - 1)), behavior: 'instant' })
        await new Promise((next) => setTimeout(next, 110))
        for (const thing of left) press(thing)
      }
      return { counts, left: [...left].map((t) => t.label) }
    }, [...Object.values(street), ...games, 'Email me', ...(size === phone ? ['Order a chai'] : [])])
    const all = size === phone ? 18 : 19
    assert.deepEqual(left, [], 'nobody can find these')
    assert.deepEqual(counts, Array.from({ length: all }, (_, i) => [i + 1 < all ? `${i + 1} of ${all} found` : `All ${all}. You look closer than most.`, null]).flat())
    const sparks = () => { const { material, visible } = (window as any).stage.now.scene.children.find((o: any) => o.isPoints); return visible && material.uniforms.show.value > 0.95 }
    await page.until(sparks, 'no fireworks')
    await page.tell('Page.reload')
    await page.until(() => !(window as any).stage, 'does not load again').catch(() => {})
    await page.ready()
    assert.equal(await page.do(sparks), false, 'they are over the next time')
    assert.deepEqual(page.wrong(), [])
    await page.close()
  })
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

test('whoever scrolls on at the end of a website comes out at its end on the ride, and the next one is a turn away. Nothing else leads out', async () => {
  await Promise.all([laptop, phone].map(async (size) => {
    const page = await visit('/websites', size)
    const [x, y] = [size[0] / 2, size[1] / 2]
    /** Turns the wheel, or on a phone pulls with a finger: down the page when `by` is more than 0. */
    const pull = async (by: number, at = y) => {
      const touch = (type: string, y?: number) => page.tell('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x, y }] })
      if (size === laptop) for (let i = 0; i < 4; i++) { await page.tell('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y: at, deltaX: 0, deltaY: by / 4 }); await wait(40) }
      else { const start = at === y ? y + Math.sign(by) * 130 : at; await touch('touchStart', start); await wait(30); for (let i = 1; i <= 12; i++) { await touch('touchMove', start - (by * i) / 12); await wait(16) } await wait(60); await touch('touchEnd') }
      await wait(700)
    }
    const step = async (slug: string) => {
      await jump(page, slug)
      await page.until(new Function(`return () => document.querySelector('.live-pane[data-here]:not([data-off]) [data-front][data-slug=${slug}]')`)(), `${slug} never came`)
      await page.do((slug) => document.querySelector<HTMLElement>(`#live-${slug}`)!.click(), slug)
      await page.until(() => document.querySelector('.live[data-inside]'), 'no way in')
      await wait(1300)
    }
    const look = () => page.do(() => [document.querySelector('.live')!.hasAttribute('data-inside'), scrollY])
    const go = (ride: number) => page.do((ride) => new Promise<number>((tell) => { const site = document.querySelector<HTMLIFrameElement>('[data-front]')!.contentWindow!; if (ride >= 0) site.postMessage({ ride }, '*'); setTimeout(() => { addEventListener('message', (e) => { if (typeof e.data === 'number') tell(e.data) }); site.postMessage('where', '*') }, 600) }), ride)
    await step('kali-house')
    const stood = await look()
    await pull(-240)
    assert.deepEqual(await look(), stood, 'pulling at the top leads out, or moves the ride')
    await pull(240)
    assert.ok(await go(-1) > 100, 'the website does not scroll')
    assert.deepEqual(await look(), stood, 'scrolling in the middle leads out, or moves the ride')
    const end = await go(1)
    await pull(240, 30)
    assert.deepEqual(await look(), stood, 'the bar above the website is not the website')
    await pull(240)
    const [still, gone] = await page.do((end) => [document.querySelector('.live')!.hasAttribute('data-inside'), scrollY - end * (document.documentElement.scrollHeight - document.documentElement.clientHeight)] as const, until(1) / LENGTH)
    assert.equal(still, false, 'it ends there, and the visitor has to look for the way out')
    assert.ok(gone > -2 && gone < 242, `the ride stands ${gone} dots after the end of Kali House`) // the rest of the same pull may turn it on already
    assert.ok(await go(-1) >= end, 'the website jumps on the way out')
    await page.do(() => scrollBy({ top: innerHeight * 0.65, behavior: 'instant' }))
    await page.until(() => document.querySelector('.live [data-front][data-slug=dhuan]'), 'the ride does not turn on')
    // the golden doors are shut at first: pulling opens them, and is no way out
    await step('invitations')
    await pull(240)
    assert.ok((await look())[0], 'whoever scrolls in front of the shut doors is outside again')
    assert.deepEqual(page.wrong(), [])
    await page.close()
  }))
})

test('however hard somebody scrolls at the end of a website, the ride turns before their eyes and the next one waits at its top until they scroll again', async () => {
  await Promise.all([laptop, phone].map(async (size) => {
    const page = await visit('/websites', size)
    const [x, y] = [size[0] / 2, size[1] / 2]
    const finger = async (way: 1 | -1, step: number, pause: number) => { for (let i = 0; i <= 11; i++) { await page.tell('Input.dispatchTouchEvent', { type: i ? (i < 11 ? 'touchMove' : 'touchEnd') : 'touchStart', touchPoints: i < 11 ? [{ x, y: y + way * step * (5 - i) }] : [] }); await wait(pause) } }
    /** One hard pull that swings on for a while: of a touchpad, or of a finger. */
    const swing = async (way: 1 | -1) => {
      if (size === laptop) for (let i = 0; i < 24; i++) { await page.tell('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: way * 260 * 0.9 ** i }); await wait(30) }
      else await finger(way, 62, 12) // long enough to get there without its swing
    }
    const place = (screens: number) => page.do((part) => part * (document.documentElement.scrollHeight - document.documentElement.clientHeight), screens / LENGTH)
    const at = () => page.do(() => scrollY)
    const stands = async (screens: number, what: string) => { const [is, to] = [await at(), await place(screens)]; assert.ok(Math.abs(is - to) < 4, `at ${size[0]} ${what}: it stands ${Math.round(is - to)} dots further down`) }
    await page.do((top) => scrollTo({ top, behavior: 'instant' }), await place(until(0) - 0.1))
    await wait(1300)
    /** how long the ride is on its way from one website to the other */
    const turn = page.do(() => new Promise<number>((done) => {
      const [ride, start] = [(window as any).stage.now.scene.children.find((o: any) => o.isGroup), performance.now()]
      let [was, first, last] = [ride.rotation.y, 0, 0]
      const look = (now: number) => { if (Math.abs(ride.rotation.y - was) > 1e-4) { first ||= now; last = now } was = ride.rotation.y; if (now - start < 3000) requestAnimationFrame(look); else done(last - first) }
      requestAnimationFrame(look)
    }))
    await swing(1)
    const took = await turn
    assert.ok(took > 600 && took < 1800, `at ${size[0]} the ride turns in ${Math.round(took)} ms`)
    await stands(from(1), 'after one pull')
    // the next pull belongs to the next website
    if (size === laptop) await page.tell('Input.synthesizeScrollGesture', { x, y, yDistance: -240, speed: 900, preventFling: true, gestureSourceType: 'mouse' }); else await finger(1, 24, 30)
    await wait(500)
    assert.ok(await at() > await place(from(1)) + 150, `at ${size[0]} the next website does not scroll`)
    // and the way back is the same
    await page.do((top) => scrollTo({ top, behavior: 'instant' }), await place(from(1) + 0.03))
    await wait(900)
    await swing(-1)
    await wait(3000)
    await stands(until(0), 'after a pull back up')
    // the bar at the side of the window is pulled past all of them at once
    if (size === laptop) {
      const bar = async (type: string, y: number) => { await page.tell('Input.dispatchMouseEvent', { type, x: size[0] - 6, y, button: 'left', buttons: 1, clickCount: 1 }); await wait(40) }
      const thumb = await page.do(() => { const h = innerHeight; return h * (scrollY / document.documentElement.scrollHeight) + Math.max(10, (h * h) / document.documentElement.scrollHeight / 2) + 6 })
      await swing(1)
      await swing(-1)
      await wait(2500)
      await bar('mousePressed', thumb)
      for (let i = 1; i <= 8; i++) await bar('mouseMoved', thumb + i * 60)
      const far = await at()
      await wait(600)
      assert.ok(far > await place(from(3)), `the bar was not pulled: ${far}`)
      assert.ok(Math.abs(await at() - far) < 4, 'the bar at the side is pulled out of the hand')
      await bar('mouseReleased', thumb + 480)
    }
    // a name in the line goes there without a stop
    await page.do(() => document.querySelector<HTMLElement>('.line a[href="#velmesa"]')!.click())
    await page.until(() => Math.abs(scrollY - document.getElementById('velmesa')!.offsetTop) < 4, 'the line stops on the way')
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

test('whoever comes back to the ride finds it as it was: the same room for the words, the same dots, and the real website', async () => {
  // the ride is kept while the visitor is elsewhere, and was shown again before the page had handed over its box: it took the letters for small ones, so the top bar of SpaceGrow was cut off, and painted every dot of the window
  await Promise.all([laptop, phone].map(async (size) => {
    const page = await visit('/websites', size)
    await page.fit(size, 20)
    await page.tell('Page.navigate', { url: `${site}/websites?large` })
    await page.until(() => location.search, 'never went there')
    await page.ready()
    const look = async () => {
      await page.until(() => document.querySelector('.live-pane[data-here]:not([data-off]) [data-front][data-slug=spacegrow]'), 'the website never came')
      return page.do(() => { const pane = document.querySelector<HTMLElement>('.live-pane')!; return [pane.style.width, pane.style.getPropertyValue('--dots'), document.querySelector<HTMLElement>('[data-front]')!.offsetWidth] })
    }
    await jump(page, 'spacegrow')
    const first = await look()
    const to = async (path: string, go: () => void) => { await page.do(go); await page.until(new Function(`return () => location.pathname === '${path}'`)(), `never came to ${path}`); await page.ready(); await wait(600) }
    await to('/', () => document.querySelector<HTMLElement>('.top a[href="/"], .brand')!.click())
    await to('/websites', () => document.querySelector<HTMLElement>('a[href="/websites"]')!.click())
    await jump(page, 'spacegrow')
    assert.deepEqual(await look(), first, `at ${size}: from the street`)
    // and with the buttons of the browser, which bring the visitor back to where they stood
    await to('/', () => document.querySelector<HTMLElement>('.top a[href="/"], .brand')!.click())
    await to('/websites', () => history.back())
    await page.until(() => scrollY > 100, 'not where it was left')
    assert.deepEqual(await look(), first, `at ${size}: with the back button`)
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

test('while a website comes or goes, the page round it paints nothing anew: that waits for the graphics card, and the whole ride waits with it', async () => {
  // a name in the line that faded to its colour, a white sheet under the website and words that became layers of their own: 174 pieces on the way to the second website, and stops of up to 200 ms with every one that came
  const page = await visit('/websites', laptop)
  await wait(1000)
  const events: { name: string; cat: string; pid: number; ts: number }[] = []
  page.answer('Tracing.dataCollected', ({ value }) => { events.push(...value.filter((e: { name: string; cat: string }) => e.name === 'RasterTask' || e.cat.includes('user_timing'))) })
  const told = new Promise<void>((done) => page.answer('Tracing.tracingComplete', () => done()))
  await page.tell('Tracing.start', { traceConfig: { includedCategories: ['cc', 'benchmark', 'blink.user_timing'] }, transferMode: 'ReportEvents' })
  await page.do(async (starts) => {
    const pane = document.querySelector('.live-pane')!
    new MutationObserver(() => performance.mark(pane.hasAttribute('data-off') ? 'website goes' : 'website comes')).observe(pane, { attributeFilter: ['data-off'] })
    for (const from of starts) {
      scrollTo({ top: from * innerHeight, behavior: 'instant' })
      await new Promise((done) => setTimeout(done, 1200))
      const start = performance.now()
      await new Promise<void>((done) => { const step = (now: number) => { const far = ((now - start) / 1000) * 1.2; scrollTo({ top: (from + far) * innerHeight, behavior: 'instant' }); if (far < 1.8) requestAnimationFrame(step); else done() }; requestAnimationFrame(step) })
    }
  }, [0, until(0) - 0.5])
  await page.tell('Tracing.end')
  await told
  const marks = events.filter((e) => /^website /.test(e.name))
  assert.deepEqual(marks.map((m) => m.name), ['website comes', 'website goes', 'website comes'], 'this check walks past the arrival of the first website, and from there to the second one')
  for (const { name, ts, pid } of marks) {
    const painted = events.filter((e) => e.name === 'RasterTask' && e.pid === pid && e.ts > ts - 50_000 && e.ts < ts + (name === 'website goes' ? 100_000 : 800_000)).length
    assert.equal(painted, 0, `${painted} pieces are painted as a ${name}`)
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
  const [real, picture] = await Promise.all([[Buffer.from((await page.tell('Page.captureScreenshot', { optimizeForSpeed: true })).data, 'base64'), 1440, 900] as const, [readFileSync('public/websites/invitations-wide.webp'), 1024, 640] as const].map(([all, width, height]) => sharp(all).extract({ left: 0, top: 0, width, height }).resize(36, 22, { fit: 'fill' }).removeAlpha().raw().toBuffer()))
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

for (const size of [laptop, phone]) test(`whoever winds the clock sees it at once: night turns into a sunny day and day into night, in front of the clock and all along the street, at ${size[0]}`, async () => {
  const page = await visit('/', size, { calm: true })
  const light = async () => {
    const at = await look(page)
    let sum = 0
    for (let y = 80; y < size[1]; y += 9) for (let x = 5; x < size[0] - 20; x += 9) sum += bright(at(x, y))
    return sum / Math.ceil((size[1] - 80) / 9) / Math.ceil((size[0] - 25) / 9)
  }
  const wind = async () => {
    const said = await page.do(() => (window as any).stage.now.things.find((t: any) => t.label === 'Wind the clock').tap())
    await wait(300)
    return said as string
  }
  await jump(page, 'market')
  for (const sky of ['day', 'gold', 'night', 'day+rain', 'night+rain', 'day+cloud']) {
    await page.tell('Page.reload')
    await page.until(() => !(window as any).stage, 'does not load again').catch(() => {})
    await page.ready(); await under(page, sky); await jump(page, 'market')
    const seen = [await light()]
    for (let i = 0; i < 3; i++) {
      const said = await wind()
      seen.push(await light())
      const [before, now] = seen.slice(-2)
      assert.ok(Math.max(before, now) > 1.8 * Math.min(before, now), `under ${sky}: press ${i + 1} on the clock changes nothing one can see (${before.toFixed(3)}, then ${now.toFixed(3)})`)
      assert.match(said, now > before ? /sun/i : /night/i, 'and it says what happened')
      if (now < before) continue
      assert.deepEqual(await page.do(() => { let on = false; (window as any).stage.now.scene.traverse((o: any) => { on ||= o.isLineSegments && o.visible }); return !!on }), false, `under ${sky}: the sun is out and it still rains`)
    }
  }
  // wound to day it stays day, up to the last house
  if (await light() < 0.1) await wind()
  for (const id of ['', 'house']) { await jump(page, id); assert.ok(await page.do(() => document.documentElement.hasAttribute('data-day')), `it is night again at "${id}"`) }
  assert.deepEqual(page.wrong(), [])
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

test('whoever sits down upstairs plays: every press counts, and the button, Escape and walking on all lead back to the street', async () => {
  for (const size of [laptop, phone]) {
    const page = await visit('/', size)
    // what the games write on the glass, as the player reads it
    await page.do(() => { const { fillText } = CanvasRenderingContext2D.prototype; Object.assign(window, { wrote: [] }); CanvasRenderingContext2D.prototype.fillText = function (text, ...at) { (window as any).wrote.push(text); return fillText.call(this, text, ...at) } })
    const reads = (text: string) => page.get(`wrote.includes(${JSON.stringify(text)})`)
    const until = async (text: string) => { for (let i = 0; !(await reads(text)); i++) { assert.ok(i < 80, `at ${size[0]} nobody reads "${text}", only ${await page.get('[...new Set(wrote)].slice(-12).join()')}`); await wait(100) } }
    const [x, y] = [size[0] / 2, size[1] * 0.45]
    const press = async () => {
      if (size === phone) { await page.tell('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.tell('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) }
      else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await page.tell('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 })
    }
    const now = () => page.do(() => ({ sits: 'play' in document.documentElement.dataset, bar: getComputedStyle(document.querySelector('.seats')!).visibility, words: getComputedStyle(document.querySelector('.words[data-on] h2')!).visibility, game: document.querySelector('.seats [aria-pressed=true]')?.textContent ?? '' }))
    const street = { sits: false, bar: 'hidden', words: 'visible', game: '' }
    await jump(page, 'house')
    assert.deepEqual(await now(), street)
    await page.do(() => { const play = document.querySelector<HTMLElement>('.play')!; play.focus(); play.click() })
    for (const [i, [hello, answer]] of [['the seat is yours. Get the bugs!', '29'], ['hold the site. The bugs are coming', '24'], ['penalties. Pick a corner', '1 / 5']].entries()) {
      if (i) await page.do((i) => document.querySelectorAll<HTMLElement>('.seats .btn')[i].click(), i)
      await until(hello)
      await wait(1300) // the way to the chair
      assert.deepEqual(await now(), { sits: true, bar: 'visible', words: 'hidden', game: games[i] })
      await press()
      await until(answer)
    }
    await page.do(() => document.querySelector<HTMLElement>('.seats .btn:last-child')!.click())
    await wait(900)
    assert.deepEqual(await now(), street, 'the button')
    // through the window, and back by Escape and by walking on
    for (const way of ['Escape', 'walking on']) {
      await page.do(() => { const { stage } = window as any; const r = stage.box(stage.now.things.find((t: any) => t.label === 'Counter-Strike').hit, stage.now.camera); document.querySelector('canvas')!.dispatchEvent(new MouseEvent('click', { clientX: r.x + r.w / 2, clientY: r.y + r.h / 2 })) })
      await wait(600)
      assert.equal((await now()).sits, true, `the window, before ${way}`)
      if (way === 'Escape') await page.tell('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
      else await page.do(() => scrollBy({ top: 60, behavior: 'instant' }))
      await wait(900)
      assert.deepEqual(await now(), street, way)
    }
    assert.deepEqual(page.wrong(), [])
    await page.close()
  }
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

test('less motion still shows every set, and the games upstairs as pictures', async () => {
  await Promise.all(sets.map(async (path) => {
    const page = await visit(path, phone, { calm: true })
    if (path === '/') {
      await jump(page, 'house')
      await page.until(() => {
        const lit: number[] = []
        ;(window as any).stage.now.scene.traverse((o: any) => { const { glow, picture } = o.material?.uniforms ?? {}; if (picture?.value?.isRenderTargetTexture && o.geometry.type === 'PlaneGeometry') lit.push(o.visible && glow.value) })
        return lit.length === 3 && lit.every((v) => v === 1)
      }, 'a screen upstairs stays dim')
    }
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

test('every dot of the picture in the wet road is a colour, wherever the visitor stands and looks from', async () => {
  const page = await visit('/', laptop)
  await page.do(() => {
    const own = WebGL2RenderingContext.prototype.generateMipmap
    Object.assign(window, { taken: 0, wrong: 0 })
    WebGL2RenderingContext.prototype.generateMipmap = function (kind) {
      if (this.getParameter(this.FRAMEBUFFER_BINDING)) {
        const [, , w, h] = this.getParameter(this.VIEWPORT)
        const all = new Float32Array(w * h * 4)
        this.readPixels(0, 0, w, h, this.RGBA, this.FLOAT, all)
        const w_ = window as any
        w_.taken++
        w_.wrong += all.reduce((n, v) => n + (Number.isFinite(v) ? 0 : 1), 0)
      }
      return own.call(this, kind)
    }
  })
  for (const id of ['spacegrow', 'dispatch-desk', 'house']) {
    await jump(page, id)
    for (let i = 0; i < 16; i++) { await page.tell('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 80 + i * 85, y: 450 + 200 * Math.sin(i) }); await wait(60) }
  }
  const [taken, wrong] = await page.get('[taken, wrong]')
  assert.ok(taken > 60, `${taken} pictures`)
  assert.equal(wrong, 0, `${wrong} dots of ${taken} pictures`)
  await page.close()
})

/** The street under another sky, without loading it again, once the picture and the words both show it. */
const under = async (page: Page, sky: string) => { await page.do((sky) => history.replaceState(null, '', `?sky=${sky}`), sky); await drawn(page) }
const drawn = async (page: Page) => { await page.do(async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame) }); await wait(120) }

describe('every word over a picture can be read, by day and by night and in every weather', { concurrency: 3 }, () => {
  for (const path of ['/', '/websites', '/mall', '/how']) for (const [size, letters] of [[laptop, 16], [[1700, 935], 20], [phone, 16]] as const) test(`${path} at ${size[0]}`, async () => {
    const faint: string[] = []
    const page = await visit(path, size, { calm: true })
    await page.fit(size, letters)
    const words = '.words[data-on] *, .line a, .foot *, .theatre[data-set] ~ .top :is(.brand, .btn, .hear, .back, summary)'
    await page.do((words) => document.head.insertAdjacentHTML('beforeend', `<style>.bare :is(${words}) { color: transparent !important } :is(${words}), .words[data-on], .top, .top::before, .walk::before, .theatre::after { transition: none !important }</style>`), words)
    const places = await page.do(() => document.querySelector('.foot') ? [document.documentElement.scrollHeight] : [0, ...[...document.querySelectorAll<HTMLElement>('.stop')].map((e) => e.offsetTop)])
    // the second walk down the street is one in broad daylight: somebody wound the clock
    for (const wound of path === '/' ? [false, true] : [false]) for (const [i, place] of places.entries()) {
      await page.do((top) => scrollTo({ top, behavior: 'instant' }), place)
      await wait(700)
      if (wound && !i) await page.do(() => { const clock = (window as any).stage.now.things.find((t: any) => t.label === 'Wind the clock'); if (!/sun/i.test(clock.tap())) clock.tap() }), await drawn(page)
      // evening falls on the way, so the last houses stand in the dark at any hour
      for (const sky of path !== '/' || wound ? [''] : i < 5 ? ['day', 'day+haze', 'day+cloud', 'day+rain', 'gold', 'night'] : ['day+haze', 'night']) {
        if (sky) await under(page, sky)
        const lines = await page.do((words) => [...document.querySelectorAll<HTMLElement>(words)].flatMap((e) => {
          const s = getComputedStyle(e)
          let through = 1
          for (let o: Element | null = e; o; o = o.parentElement) through *= +getComputedStyle(o).opacity
          const large = parseFloat(s.fontSize) >= (+s.fontWeight >= 700 ? 18.66 : 24)
          const texts = s.visibility === 'visible' && parseFloat(s.fontSize) ? [...e.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()) : []
          return texts.flatMap((t) => { const r = document.createRange(); r.selectNodeContents(t); return [...r.getClientRects()].filter((c) => c.width > 4 && c.top > 0 && c.bottom < innerHeight).map(({ x, y, width, height }) => ({ says: t.textContent!.trim().slice(0, 28), x, y, width, height, through, large, ink: s.color.match(/[\d.]+/g)!.slice(0, 3).map(Number) })) })
        }), words)
        await page.do(() => document.documentElement.classList.add('bare'))
        const behind = await look(page)
        await page.do(() => document.documentElement.classList.remove('bare'))
        for (const { says, x, y, width, height, through, large, ink } of lines) {
          const seen: number[] = []
          for (let j = Math.round(y); j < y + height; j += 2) for (let i = Math.round(x); i < x + width; i += 2) { const back = behind(i, j); seen.push(contrast(bright(back), bright(ink.map((v, c) => v * through + back[c] * (1 - through))))) }
          const worst = seen.sort((a, b) => a - b)[Math.floor(seen.length / 20)] // a lamp the size of a comma does not count
          if (worst < (large ? 3 : 4.5)) faint.push(`${wound ? 'the clock wound to day' : sky} ${Math.round(place / size[1])} windows down: "${says}" ${worst.toFixed(1)}`)
        }
      }
    }
    assert.deepEqual(page.wrong(), [])
    assert.deepEqual(faint, [])
    await page.close()
  })
})

describe('no word of the page lies over the name of a shop or a stall', { concurrency: 3 }, () => {
  for (const path of ['/', '/mall']) for (const [size, letters] of [[[1280, 720], 16], [[1700, 935], 20], [phone, 16]] as const) test(`${path} at ${size[0]}`, async () => {
    const page = await visit(path, size, { calm: true })
    await page.fit(size, letters)
    const over: string[] = []
    let names = 0
    for (const place of await page.do(() => [0, ...[...document.querySelectorAll<HTMLElement>('.stop')].map((e) => e.offsetTop)])) {
      await page.do((top) => scrollTo({ top, behavior: 'instant' }), place)
      await wait(700)
      const [seen, bad] = await page.do(() => {
        const { scene, camera } = (window as any).stage.now
        const words = [...document.querySelectorAll('.words[data-on] :is(h1, h2, p, .btn, label, input)')].flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].map((box) => ({ box, says: e.textContent!.slice(0, 24) })) })
        let seen = 0
        const bad: string[] = []
        scene.traverse((o: any) => {
          if (!o.name || !o.isMesh || !o.visible) return
          o.geometry.computeBoundingBox()
          const { max } = o.geometry.boundingBox
          const [w, h] = [max.x + 0.27, max.y + 0.19] // with the frame of its board
          const corners = [[-w, -h], [w, -h], [-w, h], [w, h]].map(([x, y]) => o.localToWorld(camera.position.clone().set(x, y, 0)).project(camera))
          if (corners.some((v) => v.z > 1)) return // behind the visitor
          const [xs, ys] = [corners.map((v) => (v.x + 1) * innerWidth / 2), corners.map((v) => (1 - v.y) * innerHeight / 2)]
          const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
          if (right < 0 || left > innerWidth || bottom < 0 || top > innerHeight) return
          seen++
          for (const { box, says } of words) if (box.left < right && box.right > left && box.top < bottom && box.bottom > top) bad.push(`"${says}" over ${o.name}`)
        })
        return [seen, bad] as const
      })
      names += seen
      over.push(...bad.map((b) => `${Math.round(place / size[1])} windows down: ${b}`))
    }
    assert.ok(names > 5, `only ${names} names were seen`)
    assert.deepEqual([...new Set(over)], [])
    await page.close()
  })
})

/** Leaves only the picture on the screen, without the words over it. */
const bare = (page: Page) => page.do(() => document.head.insertAdjacentHTML('beforeend', '<style>body *:not(:has(canvas), canvas) { visibility: hidden !important } *::before, *::after { display: none !important }</style>'))

test('the sun throws shadows on the street by day, and what stands in them stays dark however hard it shines', async () => {
  const page = await visit('/', laptop, { calm: true })
  await bare(page)
  await jump(page, 'spacegrow')
  await under(page, 'day+cloud')
  const covered = await look(page)
  await under(page, 'day')
  const clear = await look(page)
  // the front of the house, from its roof to its windows: how much brighter each dot is when the clouds are gone
  const more: number[] = []
  for (let x = 900; x < 1290; x += 3) for (let y = 170; y < 360; y += 3) more.push((bright(clear(x, y)) + 0.01) / (bright(covered(x, y)) + 0.01))
  const share = (is: (v: number) => boolean) => more.filter(is).length / more.length
  const [sun, shade] = [share((v) => v > 1.5), share((v) => v < 1.25)]
  assert.ok(sun > 0.2, `only ${Math.round(sun * 100)} of 100 dots of a house front lie in the sun`)
  assert.ok(shade > 0.1, `only ${Math.round(shade * 100)} of 100 dots of a house front lie in the shade`)
  await page.close()
})

test('no walk begins or ends with a look into nothing', async () => {
  const empty: string[] = []
  await Promise.all(sets.map(async (path) => {
    for (const size of [laptop, phone]) {
      const page = await visit(path, size, { calm: true })
      await bare(page)
      for (const place of ['the beginning', 'the end']) {
        await page.do((place) => scrollTo({ top: place === 'the end' ? document.documentElement.scrollHeight : 0, behavior: 'instant' }), place)
        await wait(900)
        const dot = await look(page)
        let [black, all] = [0, 0]
        for (let x = 2; x < size[0]; x += 4) for (let y = 2; y < size[1]; y += 4) { all++; if (Math.max(...dot(x, y)) < 3) black++ }
        if (black / all > 0.07) empty.push(`${path} at ${size[0]}, ${place}: ${Math.round((black / all) * 100)} of 100 dots`)
      }
      await page.close()
    }
  }))
  assert.deepEqual(empty, [])
})

test('nothing one can see is black for want of light: a wall that is drawn inside another wall gets none', async () => {
  const seen: string[] = []
  await Promise.all(['/', '/mall', '/websites'].map(async (path) => {
    const page = await visit(path, laptop, { calm: true })
    await bare(page)
    await page.do(() => {
      const lights = new Map<any, [Uint8Array, Uint8Array]>() // of every shape, the light it has, and the same with every surface that has none at all shining white
      ;(window as any).stage.now.scene.traverse(({ geometry: g }: any) => {
        const light = g?.attributes.light
        if (!light || lights.has(light)) return
        const [own, white, index] = [light.array.slice(), light.array.slice(), g.index.array]
        // a surface is what hangs together by its corners. The ground under a car is dark too, but it is part of a street that is not
        const next = Array.from(own.subarray(0, own.length / 4), (_, v) => v)
        const whole = (v: number): number => { while (next[v] !== v) v = next[v] = next[next[v]]; return v }
        for (let i = 0; i < index.length; i += 3) { next[whole(index[i])] = whole(index[i + 1]); next[whole(index[i + 1])] = whole(index[i + 2]) }
        const lit = new Set<number>()
        for (const v of next.keys()) if (own[v * 4] + own[v * 4 + 1] + own[v * 4 + 2] + own[v * 4 + 3] > 8) lit.add(whole(v))
        for (const v of next.keys()) if (!lit.has(whole(v))) white.fill(255, v * 4, v * 4 + 4)
        lights.set(light, [own, white])
      })
      Object.assign(window, { shine: (on: boolean) => { for (const [light, both] of lights) { light.array.set(both[+on]); light.needsUpdate = true } } })
    })
    const long = await page.do(() => document.documentElement.scrollHeight / innerHeight - 1)
    for (let at = 0; at <= long; at += path === '/websites' ? 6 : 1) {
      await page.do((at) => { scrollTo({ top: at * innerHeight, behavior: 'instant' }) }, at)
      await wait(250)
      const own = await look(page)
      await page.do(() => { (window as any).shine(true) })
      await wait(60)
      const white = await look(page)
      await page.do(() => { (window as any).shine(false) })
      let dots = 0
      for (let x = 1; x < laptop[0]; x += 3) for (let y = 1; y < laptop[1]; y += 3) { const [a, b] = [own(x, y), white(x, y)]; if (Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2]) > 50) dots += 9 }
      if (dots > 2000) seen.push(`${path}, ${at} windows down: ${dots} dots`) // what stands on a wet floor has a thin dark rim in it, 1800 dots round the ride
    }
    await page.close()
  }))
  assert.deepEqual(seen, [])
})

test('the name over every door stands out from its board, and the big screen shows the whole of a website', async () => {
  const page = await visit('/', laptop)
  for (const { stop, text } of signs) {
    await jump(page, stops[stop].id)
    // where on the screen there is a letter, and where only the board behind it
    const dots = await page.do((text) => {
      const { scene, camera } = (window as any).stage.now
      const seen = document.querySelector('canvas')!.getBoundingClientRect() // narrower than the window by its scroll bar
      const sign = scene.children.find((o: any) => o.name === text)
      const { image } = sign.material.uniforms.picture.value
      const { data } = image.getContext('2d').getImageData(0, 0, image.width, image.height)
      const { width: w, height: h } = sign.geometry.parameters
      const inked = (x: number, y: number) => data[(y * image.width + x) * 4 + 3]
      const found: [letter: boolean, x: number, y: number, part: number][] = []
      const ink = new Map<number, number>() // the colour that most of the paint has: the rest is the shade beside the letters
      const colour = (x: number, y: number) => { const i = (y * image.width + x) * 4; return (data[i] << 16) | (data[i + 1] << 8) | data[i + 2] }
      for (let y = 8; y < image.height - 8; y += 4) for (let x = 8; x < image.width - 8; x += 4) if (inked(x, y) === 255) ink.set(colour(x, y), (ink.get(colour(x, y)) ?? 0) + 1)
      const main = [...ink].sort((a, b) => b[1] - a[1])[0][0]
      for (let y = 8; y < image.height - 8; y += 5) for (let x = 8; x < image.width - 8; x += 5) {
        const round = [[0, 0], [-5, 0], [5, 0], [0, -5], [0, 5]].map(([a, b]) => [x + a, y + b] as const)
        const letter = round.every(([a, b]) => inked(a, b) === 255 && colour(a, b) === main)
        if (!letter && round.some(([a, b]) => inked(a, b))) continue
        const p = sign.position.clone()
        p.x += (x / image.width - 0.5) * w
        p.y += (0.5 - y / image.height) * h
        p.project(camera)
        found.push([letter, Math.round(seen.x + (p.x / 2 + 0.5) * seen.width), Math.round(seen.y + (0.5 - p.y / 2) * seen.height), Math.floor((x / image.width) * 10)])
      }
      return found
    }, text)
    const dot = await look(page)
    const mean = (letter: boolean, part: number) => { const all = dots.filter((d) => d[0] === letter && d[3] === part).map(([, x, y]) => bright(dot(x, y))); return all.length > 3 && all.reduce((a, b) => a + b) / all.length }
    for (let part = 0; part < 10; part++) {
      const pair = [mean(true, part), mean(false, part)]
      if (pair[0] === false || pair[1] === false) continue
      const apart = contrast(...(pair as [number, number]))
      assert.ok(apart >= 3, `${text}, tenth ${part + 1}: ${apart.toFixed(1)} to 1`)
    }
  }
  const cut = await page.do(() => {
    const bad: string[] = []
    ;(window as any).stage.now.scene.traverse((o: any) => {
      const { picture, crop } = o.material?.uniforms ?? {}
      const image = picture?.value?.image
      if (!image?.src?.includes('reel')) return
      const { position: p, uv } = o.geometry.attributes
      const [wide, high] = [Math.hypot(p.getX(1) - p.getX(0), p.getZ(1) - p.getZ(0)), Math.abs(p.getY(2) - p.getY(0))]
      const [u, v] = [Math.abs(uv.getX(1) - uv.getX(0)) * crop.value[0], Math.abs(uv.getY(2) - uv.getY(0)) * crop.value[1]]
      if (u < 0.999) bad.push(`only ${Math.round(u * 100)}% of the width is on the screen`)
      const drawn = (u * image.naturalWidth) / (v * image.naturalHeight)
      if (Math.abs(drawn / (wide / high) - 1) > 0.01) bad.push(`${(wide / high).toFixed(2)} on the screen, ${drawn.toFixed(2)} in the picture`)
    })
    return bad
  })
  assert.deepEqual(cut, [])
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
