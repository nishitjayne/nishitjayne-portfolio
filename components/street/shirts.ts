/** The two shirts in the study: Barcelona from behind, with a name on it, and India's cricket blue from the front. */
import { letters, print } from '../scene/print.ts'

const SIZE = 512
type Pen = CanvasRenderingContext2D

/** One soft crease in the cloth, dark or light. */
function crease(c: Pen, x: number, y: number, long: number, wide: number, turn: number, ink: string) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.scale(wide, long)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, ink)
  g.addColorStop(1, ink.replace(/[\d.]+\)$/, '0)'))
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

/** The outline, drawn once for each half. `dip` is how far the neck is cut. */
function outline(dip: number) {
  const p = new Path2D('M404 122 C372 140 330 152 296 164 C240 186 208 214 184 258 C146 330 104 404 66 462 C104 498 160 522 214 530 C240 486 262 440 282 396 C292 470 276 690 262 900 C340 930 660 930 738 900 C724 690 708 470 718 396 C738 440 760 486 786 530 C840 522 896 498 934 462 C896 404 854 330 816 258 C792 214 760 186 704 164 C670 152 628 140 596 122')
  p.addPath(new Path2D(`M596 122 C570 ${122 + dip} 430 ${122 + dip} 404 122 Z`))
  return p
}
const SLEEVES = ['M296 164 C240 186 208 214 184 258 C146 330 104 404 66 462 C104 498 160 522 214 530 C240 486 262 440 282 396 C292 320 306 240 340 150 Z', 'M704 164 C760 186 792 214 816 258 C854 330 896 404 934 462 C896 498 840 522 786 530 C760 486 738 440 718 396 C708 320 694 240 660 150 Z']
const CUFFS = ['M66 462 C104 498 160 522 214 530 L226 506 C174 498 122 474 82 438 Z', 'M934 462 C896 498 840 522 786 530 L774 506 C826 498 878 474 918 438 Z']

function shirt(c: Pen, dip: number, paint: (body: Path2D) => void) {
  const body = outline(dip)
  // its shadow on the wall, then the hanger
  c.save()
  c.shadowColor = 'rgba(38,22,14,.5)'
  c.shadowBlur = 26
  c.shadowOffsetX = 5
  c.shadowOffsetY = 12
  c.fill(body)
  c.restore()
  c.strokeStyle = '#8a5a34'
  c.lineWidth = 15
  c.lineCap = 'round'
  c.stroke(new Path2D('M352 158 Q500 92 648 158'))
  c.strokeStyle = '#a9adb5'
  c.lineWidth = 9
  c.stroke(new Path2D('M500 116 L500 74 C500 58 526 58 526 36 C526 14 484 10 478 34'))
  c.save()
  c.clip(body)
  paint(body)
  // the cloth hangs from the shoulders, so the creases run down from there
  const [dark, light] = [(a: number) => `rgba(4,6,24,${a})`, (a: number) => `rgba(255,255,255,${a})`]
  for (const s of [-1, 1]) {
    const x = (v: number) => 500 + s * v
    crease(c, x(262), 470, 210, 46, s * 0.22, dark(0.5)) // under the arm
    crease(c, x(236), 760, 230, 44, s * 0.03, dark(0.42))
    crease(c, x(140), 440, 190, 24, s * -0.5, dark(0.24))
    crease(c, x(112), 430, 180, 20, s * -0.5, light(0.13))
    crease(c, x(330), 360, 170, 24, s * 0.52, dark(0.3))
    crease(c, x(296), 330, 170, 22, s * 0.52, light(0.16))
    crease(c, x(150), 250, 130, 60, s * -1.1, light(0.14))
  }
  for (const [x, y, long, wide, turn, ink] of [[430, 720, 230, 22, 0.05, dark(0.26)], [402, 700, 230, 20, 0.05, light(0.1)], [590, 780, 180, 20, -0.06, dark(0.24)], [614, 760, 180, 18, -0.06, light(0.1)], [508, 860, 90, 26, 0, dark(0.2)], [500, 175, 60, 130, 0, dark(0.22)]] as const) crease(c, x, y, long, wide, turn, ink)
  c.restore()
}

const say = (c: Pen, text: string, y: number, size: number, ink: string, weight = 800) => {
  c.font = `${weight} ${size}px ${letters()}`
  c.textAlign = 'center'
  c.fillStyle = ink
  c.fillText(text, 500, y)
}

/** Both on one sheet, side by side. No crests and no sponsors: the colours say enough. */
export const shirts = () => print(SIZE * 2, SIZE, (c) => {
  c.scale(SIZE / 1000, SIZE / 1000)
  const [blue, red, gold] = ['#12439b', '#a3133f', '#f0bd2b']
  shirt(c, 34, () => {
    for (let i = -1; i < 9; i++) { c.fillStyle = i % 2 ? blue : red; c.fillRect(262 + i * 68, 0, 69, 1000) }
    SLEEVES.forEach((d, i) => { const p = new Path2D(d); c.fillStyle = blue; c.fill(p); c.save(); c.clip(p); c.strokeStyle = red; c.lineWidth = 62; c.stroke(new Path2D(i ? 'M716 168 C800 290 838 400 870 540' : 'M284 168 C200 290 162 400 130 540')); c.restore() })
    c.fillStyle = gold
    for (const d of CUFFS) c.fill(new Path2D(d))
    c.strokeStyle = gold
    c.lineWidth = 20
    c.stroke(new Path2D('M400 118 C430 164 570 164 600 118'))
    say(c, 'NISHIT', 300, 92, gold, 750)
    say(c, '10', 640, 400, gold)
  })
  c.translate(1000, 0)
  shirt(c, 150, () => {
    const g = c.createLinearGradient(0, 120, 0, 920)
    for (const [at, ink] of [[0, '#2f7fe0'], [0.55, '#1c5fc6'], [1, '#123f94']] as const) g.addColorStop(at, ink)
    c.fillStyle = g
    c.fillRect(0, 0, 1000, 1000)
    c.fillStyle = '#ee7423'
    for (const d of SLEEVES) c.fill(new Path2D(d))
    for (const [ink, wide] of [['#eef1f4', 30], ['#2f8a4e', 12]] as const) { c.strokeStyle = ink; c.lineWidth = wide; for (const d of ['M282 400 C292 320 306 240 340 150', 'M718 400 C708 320 694 240 660 150']) c.stroke(new Path2D(d)) }
    c.fillStyle = '#eef1f4'
    for (const d of CUFFS) c.fill(new Path2D(d))
    // the inside of the back shows in the neck
    c.fillStyle = '#143f8d'
    c.fill(new Path2D('M404 122 C430 150 570 150 596 122 C574 250 426 250 404 122'))
    c.strokeStyle = '#ee7423'
    c.lineWidth = 24
    c.stroke(new Path2D('M400 112 C424 262 576 262 600 112'))
    say(c, 'INDIA', 520, 176, '#f6f4ee')
  })
})
