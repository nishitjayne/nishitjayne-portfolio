/** npm run stalls: one sheet with every picture that hangs in the stall market, so the market loads a single file. */
import sharp from 'sharp'
import { stalls } from '../lib/projects.ts'

const work = (name: string) => sharp(`public/work/${name}.webp`)
const boards = stalls.map(async (s, i) => ({ input: await work(`${s.slug}-1`).resize(800, 500).toBuffer(), left: (i % 2) * 800, top: Math.floor(i / 2) * 500 }))
const posters = [1, 3, 4, 5, 6].map(async (n, i) => ({ input: await work(`event-portal-${n}`).extract({ left: 120, top: 60, width: 910, height: 1080 }).resize(320, 380).toBuffer(), left: i * 320, top: 1500 }))
await sharp({ create: { width: 1600, height: 1880, channels: 3, background: '#000' } }).composite(await Promise.all([...boards, ...posters])).webp({ quality: 70, effort: 6 }).toFile('public/market/stalls.webp')
