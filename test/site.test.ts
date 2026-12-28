// What can be checked without a browser. Runs in a second: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import sharp from 'sharp'
import { Vector3 } from 'three'
import { clients, everything, sites, stalls } from '../lib/projects.ts'
import { facts, page } from '../lib/seo.ts'
import { between, cat, CHARCOAL, LEAP, SIT, STAND, walk, wear } from '../components/scene/cat.ts'
import { shine } from '../scripts/bake.ts'
import { baked } from '../scripts/cat.ts'
import { mark } from '../scripts/pictures.ts'
import { beside, type Box } from '../components/scene/beside.ts'
import { burden, rhythm, sharpness } from '../components/scene/stage.ts'
import { unpack } from '../components/scene/light.ts'
import { lines } from '../components/street/lines.ts'
import { LONG } from '../components/street/sound.ts'
import { stops } from '../components/street/stops.ts'
import * as street from '../components/street/plan.ts'
import * as market from '../components/market/plan.ts'
import * as ride from '../components/websites/plan.ts'
import { spill } from '../components/websites/moods.ts'
import { feast, lightAt, sunHeight } from '../components/street/weather.ts'
import { shopName } from '../lib/shop.ts'
import { outside } from '../lib/weather.ts'
import { between as gaps } from '../components/street/between.ts'
import streetSet, { GAP, wide } from '../components/street/set.ts'
import { shops } from '../components/street/shops.ts'
import marketSet from '../components/market/set.ts'
import websitesSet from '../components/websites/set.ts'
import gamesSet, { loose } from '../components/games/set.ts'
import { Kit } from '../components/scene/kit.ts'
import { rickshaw } from '../components/scene/toys.ts'

const code = globSync('{app,components,lib,scripts}/**/*.{ts,tsx,css}').map((file) => [file, readFileSync(file, 'utf8')] as const)

test('what drifts through the hall comes as quickly on a fast screen as on a slow one', () => {
  const [slow, fast] = [60, 165].map((pictures) => {
    const dust = spill()
    for (let i = 0; i < pictures / 4; i++) dust.frame(i / pictures, 1 / pictures, 'dhuan', 1, 900)
    return dust.points.material.uniforms.show.value as number
  })
  assert.ok(slow > 0.4 && Math.abs(slow - fast) < 0.03, `after a quarter of a second ${slow} of it is there on one screen, and ${fast} on the other`)
})

test('the picture turns softer only where that helps', () => {
  // a quick screen and a middling graphics card: two pictures sent in 3 ms, ready 6.2 ms later
  assert.equal(burden(3, 6.2, 2), 4.6)
  assert.ok(Math.abs(sharpness(4.6, 6.06) - 0.81) < 0.01)
  // a slow processor, and a graphics card that waits for it: 13.4 ms to send two, the last one ready 3 ms later
  assert.equal(burden(13.4, 3, 2), 3)
  assert.equal(sharpness(3, 16.7), 1)
  assert.equal(sharpness(500, 16.7), 0.55, 'never a blur')
  // heard on a screen with 165 pictures a second: after a late picture the next one comes too soon, and that says nothing
  assert.equal(rhythm([30.2, 18.2, 6.1, 31.1, 8.5, 10.6, 8.8, 3.6, 137.4, 6, 6.1]), 6)
  assert.equal(rhythm([103.1, 54.5, 175.6, 48.5, 24.3, 48.5, 36.3]), 17, 'a page that was busy all the time tells nothing')
})

test('every project picture is there, in the size its page leaves room for, and none is left over', async () => {
  const wanted = everything.flatMap((p) => p.shots.map((_, i) => `${p.slug}-${i + 1}.webp`))
  assert.deepEqual(readdirSync('public/work').sort(), wanted.sort())
  for (const file of wanted) { const { width, height } = await sharp(`public/work/${file}`).metadata(); assert.deepEqual([file, width, height], [file, 1920, 1200]) }
})

test('every file the code asks for exists', () => {
  for (const [file, text] of code) for (const [, path] of text.matchAll(/['"`(](\/[\w/-]+\.(?:webp|jpg|png|svg|pdf|gz))\b/g)) assert.ok(existsSync(`public${path}`), `${file} asks for ${path}`)
  for (const set of ['street', 'websites', 'market']) for (const shape of ['wide', 'tall']) assert.ok(existsSync(`public/flat/${set}-${shape}.webp`))
  for (const s of sites) for (const shape of ['wide', 'tall']) assert.ok(existsSync(`public/websites/${s.slug}-${shape}.webp`), `no ${shape} film of ${s.name}`)
  assert.deepEqual(readdirSync('public/sound').sort(), Object.keys(LONG).map((name) => `${name}.mp3`).sort(), 'every sound has its recording, and none is left over')
})

test('what goes round on the screens at first is the whole first page of every website, on a phone too', async () => {
  const small = (file: string, area: { left: number; top: number; width: number; height: number }) => sharp(`public/websites/${file}.webp`).extract(area).resize(32, 32, { fit: 'fill' }).removeAlpha().raw().toBuffer()
  for (const [shape, strip, screen] of [['wide', 'reel', [1024, 640]], ['tall', 'reel-tall', [512, 788]]] as const) {
    const { width, height } = await sharp(`public/websites/${strip}.webp`).metadata()
    for (const [i, { slug }] of sites.entries()) {
      const [first, page] = await Promise.all([small(strip, { left: 0, top: (height * i) / 6, width, height: height / 6 }), small(`${slug}-${shape}`, { left: 0, top: 0, width: screen[0], height: screen[1] })])
      const off = first.reduce((sum, v, n) => sum + Math.abs(v - page[n]), 0) / first.length
      assert.ok(off < 6, `${slug}, ${shape}: ${off.toFixed(1)} of 255 beside the top of its page`)
    }
  }
})

test('the street, the ride and the market have a place for everyone', () => {
  assert.equal(new Set(everything.map((p) => p.slug)).size, everything.length)
  assert.deepEqual(stops.slice(0, clients.length).map((s) => s.id), clients.map((p) => p.slug), 'only live clients have a shop on the street')
  assert.deepEqual([stops.length, sites.length, stalls.length], [street.STOPS, ride.SEATS, market.STALLS])
  assert.deepEqual([ride.SEATS, market.STALLS], [6, 6], 'the words on the pages say six')
})

test('the words of one stop are gone before the next ones come', () => {
  for (const { centre, REACH, of } of [{ ...street, of: street.STOPS }, { ...market, of: market.STALLS }]) for (let i = 1; i < of; i++) assert.ok(centre(i - 1) + REACH < centre(i) - REACH)
})

test('a website on the ride is read from its top to its end, and is back at its top when the ride is over', () => {
  for (const [i, { name }] of sites.entries()) {
    assert.deepEqual([ride.from(i), ride.until(i), ride.LENGTH].map((s) => ride.read(i, s)), [0, 1, 0], name)
    // but not while it turns away and can still be seen: that would be a page flying past
    if (i < ride.SEATS - 1) for (let s = ride.until(i); s <= ride.from(i + 1); s += 0.02) assert.equal(ride.read(i, s), 1, `${name} goes up again in front of the visitor`)
  }
})

test('the light on every set belongs to that set', () => {
  for (const [name, set] of Object.entries({ street: streetSet, market: marketSet, websites: websitesSet, games: gamesSet })) assert.ok(unpack(new Uint8Array(gunzipSync(readFileSync(`public/light/${name}.gz`))), set()), `${name} has changed since its light was worked out: npm run bake ${name}`)
})

test('light that was worked out quickly, while building, is not published', () => {
  for (const name of ['street', 'market', 'websites', 'games']) { const rays = readFileSync(`public/light/${name}.gz`).readUInt32LE(4); assert.ok(rays >= 1024, `${name} has ${rays} rays at each corner: npm run bake ${name}`) }
})

test('every still picture shows its set as it is now', async () => {
  const files = globSync('public/{about,flat,how,share}/*').concat(globSync('public/plot-*'))
  assert.ok(files.length > 15)
  for (const file of files) {
    const [, set, taken] = /(street|websites|market) ([0-9a-f]{12})/.exec((await sharp(file).metadata()).exif?.toString('latin1') ?? '') ?? []
    assert.ok(set && taken === mark(set), `${file} is older than its set: npm run build, then npm run pictures`)
  }
})

test('light keeps its colour however close the lamp is: orange cut off at the brightest red turns yellow, and black iron green', () => {
  for (const [name, set] of Object.entries({ street: streetSet, market: marketSet, websites: websitesSet, games: gamesSet })) {
    const light = Object.values(unpack(new Uint8Array(gunzipSync(readFileSync(`public/light/${name}.gz`))), set())!)
    const cut = light.reduce((sum, part) => { for (let i = 0; i < part.length; i += 4) if (part[i] === 255 && part[i + 1] === 255) sum++; return sum }, 0)
    assert.equal(cut, 0, `${name}: ${cut} corners`)
  }
})

test('a post with both its ends in a rail is as bright as the lamp makes it, not black: no light falls on a corner that is buried', async () => {
  const kit = new Kit()
  Kit.stops = true
  for (const y of [0, 1]) kit.box([0, y, 0], [1, 0.1, 0.2], '#ffffff')
  const first = kit.count
  kit.box([0, 0.5, 0], [0.05, 1, 0.05], '#ffffff', { cell: 9, faces: 'f' })
  Kit.stops = false
  kit.lamps.push({ at: [0, 0.5, 2], color: '#ffffff', power: 10 })
  const { flat } = await shine({ kit }, 64)
  const lit = Array.from({ length: kit.count - first }, (_, i) => flat[(first + i) * 4])
  assert.ok(Math.min(...lit) > 60, `its corners have ${lit} of 255`)
})

test('the floor is not black where something stands on it, and darker there than out in the open', async () => {
  const kit = new Kit()
  Kit.stops = true
  kit.box([0, -0.1, 0], [4, 0.2, 4], '#ffffff', { faces: 't', cell: 0.5 })
  const floor = kit.count
  kit.box([0, 0.5, 0], [1.2, 1, 1.2], '#ffffff', { cell: 0.4 })
  Kit.stops = false
  kit.lamps.push({ at: [0, 3, 0], color: '#ffffff', power: 20 })
  const { flat } = await shine({ kit }, 64)
  const [beside, open] = [[], []] as number[][]
  for (let i = 0; i < floor; i++) {
    const far = Math.max(Math.abs(kit.at[i * 3]), Math.abs(kit.at[i * 3 + 2]))
    if (Math.abs(far - 0.5) < 0.01) beside.push(flat[i * 4])
    if (Math.abs(far - 1) < 0.01) open.push(flat[i * 4])
  }
  assert.ok(beside.length && open.length)
  assert.ok(Math.min(...beside) > 40, `under its edge the floor has ${Math.min(...beside)} of 255`)
  assert.ok(Math.max(...beside) < Math.min(...open), `under its edge ${Math.max(...beside)}, in the open ${Math.min(...open)}`)
})

test('what stands between two houses does not grow through their walls into the rooms', () => {
  const back = shops.map((build) => { const k = new Kit(); build(k); return Math.min(...k.at.filter((_, n) => n % 3 === 2)) })
  gaps.forEach((stand, i) => {
    const k = new Kit()
    stand(k)
    wide.forEach((half, house) => {
      let inside = 0
      for (let c = 0; c < k.at.length; c += 3) if (Math.abs(k.at[c] + (i - house) * GAP) < half - 0.24 && k.at[c + 1] > 0.2 && k.at[c + 1] < 3.2 && k.at[c + 2] < -0.24 && k.at[c + 2] > back[house]) inside++
      assert.equal(inside, 0, `${stand.name} in house ${house}`)
    })
  })
})

test('every corner of what is drawn faces some way: the shader divides by how far, and what faces nowhere has no colour', () => {
  const auto = new Kit()
  rickshaw(auto)
  for (const [name, pieces] of Object.entries({ street: streetSet(), market: marketSet(), websites: websitesSet(), games: gamesSet(), 'in the games': loose(), moving: { auto } })) for (const [piece, kit] of Object.entries(pieces)) {
    const { attributes: { position, normal }, index } = kit.geometry()
    const [at, way] = [position, normal].map((all) => (i: number) => new Vector3().fromBufferAttribute(all, index!.getX(i)))
    let lost = 0
    for (let t = 0; t < index!.count; t += 3) if ([0, 1, 2].some((n) => way(t + n).length() < 0.8) && at(t + 1).sub(at(t)).cross(at(t + 2).sub(at(t))).length() > 1e-9) lost++
    assert.equal(lost, 0, `${name}, ${piece}`)
  }
})

test('the cat stays in one piece, whatever it does', () => {
  const poses = [STAND, SIT, LEAP, between(STAND, SIT, 0.5), ...[0.4, 1.5, 4].flatMap((pace) => [0, 0.25, 0.5, 0.75].map((t) => walk(t, pace)))]
  const file = new Uint8Array(gunzipSync(readFileSync('public/light/cat.gz')))
  assert.ok(Buffer.from(baked()).equals(file), 'the cat has changed since it was baked: npm run bake cat')
  wear(file)
  const { mesh, pose } = cat(CHARCOAL, [], STAND)
  const [{ position, bone, hold }, index] = [mesh.geometry.attributes, mesh.geometry.index!.array]
  for (const [n, p] of poses.entries()) {
    pose(p)
    const bones = mesh.material.uniforms.bones.value as Float32Array
    const at = Array.from({ length: position.count }, (_, i) => [0, 1, 2].map((r) => { let v = 0; for (let k = 0; k < 4; k++) { const b = bone.getComponent(i, k) * 16 + r; v += hold.getComponent(i, k) * (bones[b] * position.getX(i) + bones[b + 4] * position.getY(i) + bones[b + 8] * position.getZ(i) + bones[b + 12]) } return v }))
    let longest = 0
    for (let i = 0; i < index.length; i++) { const [a, b] = [at[index[i]], at[index[i % 3 === 2 ? i - 2 : i + 1]]]; longest = Math.max(longest, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) }
    assert.ok(longest < 0.1, `pose ${n}: two neighbouring spots of its skin are ${longest.toFixed(3)} m apart`)
  }
})

test('the sun over Mumbai rises, stands high and sets when it really does', () => {
  // sunrise and sunset from the almanac for 27 December 2026, and noon in midsummer, when it stands almost straight above
  for (const [at, height] of [['2026-12-27T01:41Z', -0.8], ['2026-12-27T12:38Z', -0.8], ['2026-06-21T07:11Z', 85.6]] as const) assert.ok(Math.abs(sunHeight(new Date(at)) - height) < 0.7, `${at}: ${sunHeight(new Date(at))}`)
  assert.deepEqual([lightAt(60), lightAt(-30)], [{ day: 1, night: 0 }, { day: 0, night: 1 }])
})

test('the fireworks begin when Mumbai celebrates, wherever the visitor is', () => {
  for (const [at, on] of [['2026-12-31T12:29Z', false], ['2026-12-31T12:30Z', true], ['2027-01-01T18:29Z', true], ['2027-01-01T18:30Z', false], ['2027-10-28T18:29Z', false], ['2027-10-28T18:30Z', true], ['2027-10-29T18:30Z', false], ['2027-06-01T12:00Z', false]] as const) assert.equal(feast(new Date(at)), on, at)
})

test('the report of the airport becomes rain, haze and clouds, and a broken or old one becomes nothing', () => {
  const now = 1798356600 // the first is a real one, from 27 December 2026
  const read = (more: object) => outside([{ obsTime: now, temp: 28, wxString: 'FU', visib: 1.86, cover: 'FEW', ...more }], (now + 600) * 1000)
  const smoky = read({})!
  assert.deepEqual([smoky.degrees, smoky.rain, smoky.cloud], [28, 0, 0.15])
  assert.ok(smoky.haze > 0.7)
  for (const [wxString, rain] of [['-RA', 0.4], ['RA BR', 0.7], ['+TSRA', 1], ['-DZ', 0.4], ['VCSH', 0], ['HZ', 0], [null, 0]] as const) assert.equal(read({ wxString })!.rain, rain, `${wxString}`)
  assert.deepEqual([read({ visib: '6+', cover: 'OVC' })!.haze, read({ cover: 'OVC' })!.cloud, read({ cover: undefined })!.cloud], [0, 1, 0])
  for (const bad of [null, [], {}, 'x', [{}], [{ temp: 'hot', obsTime: now }]]) assert.equal(outside(bad, now * 1000), null)
  assert.equal(outside([{ obsTime: now, temp: 28 }], (now + 4 * 3600) * 1000), null)
})

test('a link for a shop takes a name, and nothing that is not one', () => {
  assert.equal(shopName('Chai-Point'), 'Chai Point')
  assert.equal(shopName('Caf%C3%A9_Ren%C3%A9'), 'Café René')
  for (const bad of ['%3Cb%3E', '%E0%A4%A', 'a'.repeat(29), '-', 'http%3A%2F%2Fx.y']) assert.equal(shopName(bad), '')
})

test('the first words and the opening shutter wait for no new kind of paint', () => {
  // a browser on Windows learns each kind the first time it meets it: a quarter of a second for a gradient of more than four colours or one that runs round, and everything waits
  const gradients = code.filter(([file]) => file.endsWith('.css')).flatMap(([, css]) => [...css.matchAll(/([a-z-]+)-gradient\(((?:[^()]|\([^()]*\))*)\)/g)])
  assert.ok(gradients.length > 10)
  for (const [whole, kind, inside] of gradients) {
    const parts = inside.split(/,(?![^(]*\))/).map((part) => part.trim())
    if (/^(\d|to |at |from )/.test(parts[0])) parts.shift()
    const colours = parts.reduce((n, part) => n + Math.max(1, part.replace(/^[^\s(]+(\([^)]*\))?/, '').split(' ').filter(Boolean).length), 0)
    assert.ok(!kind.endsWith('conic') && colours <= 4, whole)
  }
  // the little canvases of the sets are painted by the processor, which knows every kind already
  for (const [file, text] of code) for (const [call] of text.matchAll(/getContext\('2d'.*?\)/g)) assert.match(call, /willReadFrequently: true/, file)
})

test('no shader raises something below zero to a power: that is no number, and the mirror in the road smears one such dot into a black block', () => {
  // face to face with a surface, 1 - dot(n, v) is a hair below zero. What stands first in a power says itself that it cannot be
  const sure = /^(1\. - )?(max|abs|clamp|fract)\(|^v?[tT]int\.rgb,|^(hit|far \* near),/
  const powers = code.flatMap(([file, text]) => [...text.matchAll(/(?<!Math\.)\bpow\((.*)/g)].map(([, of]) => [file, of]))
  assert.ok(powers.length > 10)
  for (const [file, of] of powers) assert.match(of, sure, file)
})

test('what a press opens is there by itself, not only once an animation has run', () => {
  for (const [file, text] of code) assert.doesNotMatch(text, /@starting-style/, file)
})

test('a bubble covers neither what was clicked nor the words, and stays on the screen', () => {
  const over = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  for (const [w, h, words] of [[1440, 900, { x: 80, y: 150, w: 500, h: 300 }], [390, 844, { x: 20, y: 610, w: 350, h: 190 }]] as const) for (const size of [30, 60, 120]) for (let x = 0; x < w - size; x += 37) for (let y = 70; y < h - size; y += 41) {
    const thing = { x, y, w: size, h: size }
    if (over(thing, words)) continue
    const bubble = { w: 180, h: 34 }
    const at = beside(thing, bubble, { w, h }, [words])
    const me = { ...bubble, x: at.x, y: at.y }
    assert.ok(!over(me, thing) && !over(me, words) && me.x >= 0 && me.y >= 0 && me.x + me.w <= w && me.y + me.h <= h, JSON.stringify({ thing, at, w }))
  }
})

test('short bubbles, plain dashes, no emoji', () => {
  for (const line of Object.values(lines).flat()) assert.ok(line.length <= 34, `too long for one line on a phone: ${line}`)
  for (const [file, text] of code) assert.doesNotMatch(text, /[\u2013\u2014]|\p{Extended_Pictographic}/u, file)
})

test('search engines get whole facts, and descriptions of a useful length', () => {
  for (const p of everything) {
    const { description, alternates } = page(`/work/${p.slug}`, p.name, `${p.line} Made with ${p.stack}.`)
    assert.ok(description!.length > 50 && description!.length <= 200, `${p.slug}: ${description!.length} letters`)
    assert.equal(alternates?.canonical, `/work/${p.slug}`)
    assert.doesNotMatch(JSON.stringify(facts.project(p)), /undefined|null/)
  }
})
