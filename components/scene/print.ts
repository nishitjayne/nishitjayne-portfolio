/** Paints signs and posters on small canvases, in the same letters as the page. */
import { CanvasTexture, SRGBColorSpace } from 'three'

export const letters = () => getComputedStyle(document.documentElement).getPropertyValue('--display').trim() || 'system-ui'

export function print(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })! // by the processor: the graphics card would first have to learn each new kind of paint
  draw(c, w, h)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Hand painted letters: a dark edge down to the right, then the letters. Shrinks to fit the width. */
export function painted(text: string, w: number, h: number, o: { ink: string; back?: string; shade?: string; weight?: number; size?: number; depth?: number }) {
  return print(w, h, (c) => {
    if (o.back) { c.fillStyle = o.back; c.fillRect(0, 0, w, h) }
    c.textAlign = 'center'
    let size = (o.size ?? 0.74) * h
    const set = () => (c.font = `${o.weight ?? 800} ${size}px ${letters()}`)
    set()
    const wide = c.measureText(text).width
    if (wide > w * 0.92) { size *= (w * 0.92) / wide; set() }
    const m = c.measureText(text)
    const y = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
    if (o.shade) { c.fillStyle = o.shade; const d = (o.depth ?? 0.07) * size; for (let i = d; i > 0; i -= 1) c.fillText(text, w / 2 + i, y + i) }
    c.fillStyle = o.ink
    c.fillText(text, w / 2, y)
  })
}
