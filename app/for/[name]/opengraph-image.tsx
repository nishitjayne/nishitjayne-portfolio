import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { shopName } from '@/lib/shop'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/jpeg'
export const alt = 'A free plot on a small lit street, with your name on the board'

/** The picture a chat shows under the link: the free plot, with the name painted on its board. */
export default async function Picture({ params }: { params: Promise<{ name: string }> }) {
  const name = shopName((await params).name) || 'Your shop'
  const line = (text: string, size: number, ink: string, thick: number) => <div style={{ fontSize: size, color: ink, WebkitTextStroke: `${thick}px ${ink}`, letterSpacing: -size * 0.02, lineHeight: 1, textAlign: 'center' }}>{text}</div>
  const letters = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26, padding: '0 24px' }}>
        {line('Opening here soon', 44, '#5c4026', 1.5)}
        {line(name, Math.min(name.length > 20 ? 84 : name.length > 11 ? 100 : 128, 700 / Math.max(...name.split(' ').map((w) => w.length))), '#a5222c', 4)}
        {line('Built by Nishit Jain', 44, '#1f4a58', 1.5)}
      </div>
    ),
    { width: 653, height: 428 },
  )
  const plot = sharp(await readFile(join(process.cwd(), 'public/share/plot.jpg')))
  const jpeg = await plot.composite([{ input: Buffer.from(await letters.arrayBuffer()), left: 274, top: 101 }]).jpeg({ quality: 82 }).toBuffer()
  return new Response(new Uint8Array(jpeg), { headers: { 'content-type': contentType, 'cache-control': 'public, max-age=86400, s-maxage=31536000' } })
}
