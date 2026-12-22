'use client'
import { useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { stalls, type Project } from '@/lib/projects'
import { Box, Mat } from './Interiors'
import { Wall } from './Facade'
import { font, smoothstep, useDrawing, type Progress } from './Stage'
import type { Point } from './plan'
import { Tap } from './Tap'
import { Plant } from './Outdoors'

const WOOD = '#5c3b34'
const CREAM = '#f3e3c3'
const GOLD = { color: '#f0b429', metalness: 0.6, roughness: 0.3 }

function Wheel({ x }: { x: number }) {
  return (
    <group position={[x, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}>
      <mesh castShadow><torusGeometry args={[0.38, 0.045, 8, 28]} /><Mat color="#2a2440" /></mesh>
      {[0, 1, 2].map((i) => <Box key={i} at={[0, 0, 0]} size={[0.72, 0.03, 0.03]} color="#f0b429" turn={[0, 0, (i * Math.PI) / 3]} />)}
    </group>
  )
}

/** A notice board of open bounties and the coins they pay. */
function Bounty() {
  const notes = ['#ffe08a', '#f7a8b8', '#a8d8b9', '#9fc7f5']
  return (
    <>
      <Box at={[-0.15, 0.4, -0.32]} size={[1.0, 0.68, 0.05]} color="#c89b62" />
      <Box at={[-0.15, 0.4, -0.35]} size={[1.08, 0.76, 0.03]} color={WOOD} />
      {notes.map((c, i) => (
        <group key={c} position={[-0.38 + (i % 2) * 0.44, 0.55 - Math.floor(i / 2) * 0.3, -0.29]} rotation={[0, 0, (i % 3) * 0.08 - 0.08]}>
          <mesh><planeGeometry args={[0.3, 0.22]} /><Mat color={c} /></mesh>
          <mesh position={[0, 0.08, 0.01]}><sphereGeometry args={[0.022, 10, 8]} /><Mat color="#d71f55" /></mesh>
        </group>
      ))}
      {[[0.55, 0.18, 5], [0.32, 0.26, 3]].map(([x, z, n]) => Array.from({ length: n }, (_, i) => (
        <mesh key={`${x}${i}`} position={[x, 0.016 + i * 0.03, z]} castShadow><cylinderGeometry args={[0.09, 0.09, 0.026, 20]} /><meshStandardMaterial {...GOLD} /></mesh>
      )))}
    </>
  )
}

/** An ID card with one line shown and two kept back, and the lock that keeps them. */
function Identity() {
  return (
    <>
      <group position={[-0.15, 0.36, -0.12]} rotation={[-0.3, 0.1, 0]}>
        <mesh castShadow><boxGeometry args={[0.95, 0.6, 0.03]} /><Mat color="#a8d8b9" /></mesh>
        <mesh position={[0, 0.24, 0.017]}><planeGeometry args={[0.95, 0.11]} /><Mat color="#1f6b4c" /></mesh>
        <mesh position={[-0.3, -0.04, 0.017]}><planeGeometry args={[0.22, 0.27]} /><Mat color="#f4ede1" /></mesh>
        {[0.08, -0.04, -0.16].map((y, i) => <mesh key={y} position={[0.15, y, 0.017]}><planeGeometry args={[0.46, 0.06]} /><Mat color={i ? '#1f6b4c' : '#fdfcff'} /></mesh>)}
      </group>
      <group position={[0.58, 0, 0.2]}>
        <Box at={[0, 0.12, 0]} size={[0.24, 0.22, 0.1]} color="#f0b429" />
        <mesh position={[0, 0.23, 0]}><torusGeometry args={[0.075, 0.02, 8, 20, Math.PI]} /><meshStandardMaterial color="#c9ccd8" metalness={0.7} roughness={0.25} /></mesh>
        <mesh position={[0, 0.11, 0.051]}><circleGeometry args={[0.025, 12]} /><Mat color="#2a2440" /></mesh>
      </group>
    </>
  )
}

/** A webcam on a stand, looking for faces, beside the register it fills in. */
function Register() {
  const head = useRef<THREE.Group>(null)
  const dot = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (head.current) head.current.rotation.y = Math.sin(t * 0.6) * 0.35
    if (dot.current) dot.current.emissiveIntensity = Math.sin(t * 3) > 0 ? 2.5 : 0.3
  })
  return (
    <>
      <group position={[-0.35, 0, -0.1]}>
        {[0, 1, 2].map((i) => <Box key={i} at={[Math.sin(i * 2.1) * 0.1, 0.2, Math.cos(i * 2.1) * 0.1]} size={[0.025, 0.42, 0.025]} color="#2a2440" turn={[Math.cos(i * 2.1) * 0.25, 0, -Math.sin(i * 2.1) * 0.25]} />)}
        <group ref={head} position={[0, 0.5, 0]}>
          <Box at={[0, 0, 0]} size={[0.36, 0.22, 0.2]} color="#2a2440" />
          <mesh position={[0, 0, 0.11]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.04, 20]} /><Mat color="#14111f" rough={0.2} /></mesh>
          <mesh position={[0, 0, 0.132]}><torusGeometry args={[0.07, 0.012, 8, 20]} /><meshStandardMaterial color="#9fd4ff" emissive="#5fb0e8" emissiveIntensity={0.8} /></mesh>
          <mesh position={[0.13, 0.07, 0.101]}><circleGeometry args={[0.018, 10]} /><meshStandardMaterial ref={dot} color="#ff3355" emissive="#ff3355" emissiveIntensity={2} /></mesh>
        </group>
      </group>
      <group position={[0.4, 0.05, 0.1]} rotation={[-1.25, 0, 0.15]}>
        <mesh castShadow><boxGeometry args={[0.42, 0.54, 0.02]} /><Mat color="#b9682c" /></mesh>
        <mesh position={[0, -0.02, 0.011]}><planeGeometry args={[0.36, 0.44]} /><Mat color="#fdfcff" /></mesh>
        {[0.14, 0.06, -0.02, -0.1, -0.18].map((y, i) => (
          <group key={y}>
            <mesh position={[-0.04, y, 0.013]}><planeGeometry args={[0.22, 0.025]} /><Mat color="#c8bdf0" /></mesh>
            <mesh position={[0.12, y, 0.013]}><planeGeometry args={[0.04, 0.04]} /><Mat color={i === 3 ? '#e0334f' : '#3f8f63'} /></mesh>
          </group>
        ))}
      </group>
    </>
  )
}

/** Five tickets fanned out, one for each way the portal was drawn. */
function Tickets() {
  const fan = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    fan.current?.children.forEach((t, i) => { t.rotation.z = (i - 2) * 0.24 + Math.sin(clock.elapsedTime * 1.3 + i) * 0.025 })
  })
  return (
    <>
      <Box at={[-0.1, 0.05, -0.05]} size={[0.5, 0.1, 0.2]} color={WOOD} />
      <group ref={fan} position={[-0.1, 0.08, -0.05]}>
        {['#1d1833', '#ffd23f', '#fdfcff', '#f39c32', '#b9e3f5'].map((c, i) => (
          <group key={c}>
            <mesh position={[0, 0.3, (i - 2) * 0.012]} castShadow><boxGeometry args={[0.24, 0.52, 0.008]} /><Mat color={c} /></mesh>
            <mesh position={[0, 0.48, (i - 2) * 0.012 + 0.005]}><planeGeometry args={[0.24, 0.07]} /><Mat color="#b23c17" /></mesh>
          </group>
        ))}
      </group>
      <mesh position={[0.6, 0.1, 0.2]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.1, 0.1, 0.16, 20]} /><Mat color="#fdfcff" /></mesh>
      <Box at={[0.6, 0.012, 0.36]} size={[0.13, 0.01, 0.2]} color="#f6b89a" />
    </>
  )
}

/** Three soft shapes that never quite keep the same form. */
function Blobs() {
  const blobs = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    blobs.current?.children.forEach((b, i) => {
      b.position.y = 0.3 + i * 0.07 + Math.sin(t * 0.9 + i * 2) * 0.06
      b.scale.set(1 + Math.sin(t * 1.1 + i) * 0.14, 1 + Math.sin(t * 0.8 + i * 1.7) * 0.14, 1 + Math.cos(t * 1.3 + i) * 0.12)
    })
  })
  return (
    <>
      <mesh position={[0, 0.03, 0]} receiveShadow><cylinderGeometry args={[0.52, 0.56, 0.06, 32]} /><meshStandardMaterial color="#e8ecff" roughness={0.15} metalness={0.2} /></mesh>
      <group ref={blobs}>
        {([['#b9c6f5', -0.26, 0.2], ['#f7b8d2', 0.24, 0.17], ['#c8f0e0', 0, 0.14]] as const).map(([c, x, r], i) => (
          <mesh key={c} position={[x, 0.3, i === 2 ? 0.2 : -0.05]} castShadow><icosahedronGeometry args={[r, 4]} /><meshStandardMaterial color={c} roughness={0.3} emissive={c} emissiveIntensity={0.15} /></mesh>
        ))}
      </group>
    </>
  )
}

/** A phone with a learning path, and steps up to a cup that a little player keeps hopping towards. */
function Levels() {
  const player = useRef<THREE.Mesh>(null)
  const steps: Point[] = [[0.12, 0.03, 0.3], [0.38, 0.08, 0.18], [0.6, 0.13, 0.02], [0.72, 0.18, -0.2]]
  useFrame(({ clock }) => {
    if (!player.current) return
    const t = (clock.elapsedTime * 0.7) % steps.length
    const i = Math.floor(t)
    const u = t - i
    const [a, b] = [steps[i], steps[Math.min(i + 1, steps.length - 1)]]
    const hop = i === steps.length - 1 ? 0 : Math.sin(u * Math.PI) * 0.12
    player.current.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.07 + hop, a[2] + (b[2] - a[2]) * u)
  })
  return (
    <>
      <group position={[-0.38, 0.36, -0.08]} rotation={[-0.15, 0.3, 0]}>
        <mesh castShadow><boxGeometry args={[0.36, 0.66, 0.04]} /><Mat color="#1d1833" rough={0.3} /></mesh>
        <mesh position={[0, 0, 0.021]}><planeGeometry args={[0.31, 0.58]} /><meshBasicMaterial color="#fff3e0" /></mesh>
        {[[-0.05, 0.18], [0.05, 0.06], [-0.04, -0.06], [0.04, -0.18]].map(([x, y], i) => (
          <mesh key={y} position={[x, y, 0.024]}><circleGeometry args={[i === 2 ? 0.05 : 0.035, 16]} /><meshBasicMaterial color={i < 2 ? '#3f8f63' : i === 2 ? '#a84a00' : '#e5d6c4'} /></mesh>
        ))}
      </group>
      {steps.map(([x, y, z], i) => (
        <mesh key={x} position={[x, y / 2 + 0.01, z]} castShadow><cylinderGeometry args={[0.09, 0.09, y + 0.02, 20]} /><Mat color={i === 3 ? '#a84a00' : '#ffc48f'} /></mesh>
      ))}
      <group position={[0.72, 0.19, -0.2]}>
        <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.08, 0.04, 0.14, 20]} /><meshStandardMaterial {...GOLD} /></mesh>
        <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.02, 0.05, 0.05, 12]} /><meshStandardMaterial {...GOLD} /></mesh>
      </group>
      <mesh ref={player} castShadow><sphereGeometry args={[0.055, 16, 12]} /><Mat color="#e0334f" /></mesh>
    </>
  )
}

const GOODS: Record<string, () => ReactNode> = {
  'knowledge-bounty': Bounty, 'identity-service': Identity, 'face-attendance': Register,
  'event-portal': Tickets, velmesa: Blobs, ready: Levels,
}

type Look = { name: string; wall: string; trim: string }

/** A handcart with its name painted on the front, a striped canopy, and the goods laid out on top. */
function Cart({ look: { name, wall, trim }, at, turn = 0, scale = 1, children }: { look: Look; at?: Point; turn?: number; scale?: number; children?: ReactNode }) {
  const board = useDrawing(768, 180, (g) => {
    g.fillStyle = trim
    g.fillRect(0, 0, 768, 180)
    g.fillStyle = '#fff8ea'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    let size = 104
    do g.font = `800 ${size}px ${font()}`
    while (g.measureText(name).width > 690 && (size -= 4) > 30)
    g.fillText(name, 384, 98)
  })
  const stripes = useDrawing(256, 16, (g) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff4e2' : trim; g.fillRect(i * 32, 0, 32, 16) }
  })
  return (
    <group position={at} rotation={[0, turn, 0]} scale={scale}>
      <Wheel x={-1.0} />
      <Wheel x={1.0} />
      <Box at={[0, 0.98, 0]} size={[1.8, 0.56, 1.0]} color={wall} />
      <mesh position={[0, 0.98, 0.505]}><planeGeometry args={[1.6, 0.375]} /><meshStandardMaterial map={board} emissiveMap={board} emissive="#ffffff" emissiveIntensity={0.35} /></mesh>
      <Box at={[0, 1.29, 0]} size={[1.94, 0.06, 1.1]} color={CREAM} />
      <Box at={[0, 0.38, 0.4]} size={[0.08, 0.6, 0.08]} color={WOOD} />
      {[-0.7, 0.7].map((x) => <Box key={x} at={[x, 1.02, -0.86]} size={[0.05, 0.05, 0.76]} color={WOOD} />)}
      {[-0.9, 0.9].flatMap((x) => [-0.48, 0.48].map((z) => <Box key={`${x}${z}`} at={[x, 1.86, z]} size={[0.045, 1.14, 0.045]} color={WOOD} />))}
      <group position={[0, 2.46, 0.06]} rotation={[0.16, 0, 0]}>
        <mesh castShadow><boxGeometry args={[2.2, 0.05, 1.36]} /><meshStandardMaterial map={stripes} roughness={0.8} /></mesh>
        <mesh position={[0, -0.09, 0.68]}><boxGeometry args={[2.2, 0.16, 0.02]} /><meshStandardMaterial map={stripes} roughness={0.8} /></mesh>
      </group>
      <mesh position={[0, 2.26, 0.12]}><sphereGeometry args={[0.065, 14, 10]} /><meshBasicMaterial color="#ffe2a3" toneMapped={false} /></mesh>
      <group position={[0, 1.32, 0]}>{children}</group>
    </group>
  )
}

/** One of the six project stalls, ready to be clicked. */
export function StallCart({ stall, at, turn = 0, scale = 1 }: { stall: Project; at: Point; turn?: number; scale?: number }) {
  const Goods = GOODS[stall.slug]
  return (
    <Tap at={at} hint={{ name: stall.name, kind: stall.kind, line: stall.line, trim: stall.trim, action: 'Click to step inside' }} go={`/work/${stall.slug}`} grow={1.06}>
      <Cart look={stall} turn={turn} scale={scale}>{Goods && <Goods />}</Cart>
    </Tap>
  )
}

const VADA = { color: '#c98a2e', roughness: 0.55 }

/** Vada pav, the fuel of the city. Every click sends a fresh vada from the kadhai onto a waiting pav. */
export function VadaPavCart({ at, turn = 0, scale = 1 }: { at: Point; turn?: number; scale?: number }) {
  const fly = useRef<THREE.Mesh>(null)
  const flight = useRef(-1)
  const eaten = useRef(0)
  const bubbles = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    bubbles.current?.children.forEach((b, i) => {
      const u = (t * 0.9 + i / 5) % 1
      b.position.y = 0.005 + u * 0.03
      b.scale.setScalar(Math.sin(u * Math.PI) + 0.01)
    })
    const v = fly.current
    if (!v) return
    if (flight.current < 0) { v.visible = false; return }
    flight.current += dt / 0.75
    const u = Math.min(1, flight.current)
    v.visible = u < 1
    v.position.set(-0.4 + 0.82 * u, 0.45 + Math.sin(u * Math.PI) * 0.75 - 0.27 * u, 0)
    v.rotation.z = -u * Math.PI * 3
    if (u >= 1) flight.current = -1
  })
  const lines = ['One vada pav, extra chutney.', 'Two? Somebody skipped lunch.', 'Three. The stall owner knows your name now.', 'Four. Do not tell your doctor.']
  return (
    <Tap at={at} hint="Order a vada pav" grow={1.06} onTap={() => { flight.current = 0 }} say={() => lines[Math.min(eaten.current++, lines.length - 1)]}>
      <Cart look={{ name: 'Vada Pav', wall: '#ffd35c', trim: '#2f7a3b' }} turn={turn} scale={scale}>
        {/* the stove and the kadhai, oil bubbling round three vadas */}
        <mesh position={[-0.4, 0.07, 0]} castShadow><cylinderGeometry args={[0.24, 0.26, 0.14, 20]} /><Mat color="#2a2440" /></mesh>
        <mesh position={[-0.4, 0.46, 0]} castShadow><sphereGeometry args={[0.36, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial color="#3a3440" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} /></mesh>
        <group position={[-0.4, 0.41, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.33, 28]} /><meshStandardMaterial color="#d99a2b" emissive="#b8620f" emissiveIntensity={0.35} roughness={0.15} /></mesh>
          {[[-0.12, 0.05], [0.1, -0.08], [0.06, 0.13]].map(([x, z]) => <mesh key={x} position={[x, 0.03, z]} scale={[1, 0.75, 1]}><sphereGeometry args={[0.085, 16, 12]} /><meshStandardMaterial {...VADA} /></mesh>)}
          <group ref={bubbles}>{[[-0.2, -0.1], [0.18, 0.06], [-0.02, -0.18], [0.2, -0.15], [-0.18, 0.16]].map(([x, z]) => <mesh key={x} position={[x, 0, z]}><sphereGeometry args={[0.018, 8, 6]} /><meshStandardMaterial color="#f7d27a" roughness={0.1} /></mesh>)}</group>
        </group>
        {/* the steel tray: pavs, ready vadas, fried chillies and two chutneys */}
        <Box at={[0.42, 0.015, 0]} size={[0.8, 0.03, 0.62]} color="#c9ccd8" />
        {[-0.18, 0.02, 0.22].map((z, i) => (
          <group key={z} position={[0.3 + (i % 2) * 0.1, 0.07, z]}>
            <mesh castShadow><boxGeometry args={[0.2, 0.08, 0.16]} /><Mat color="#e2b07a" /></mesh>
            <mesh position={[0, 0.045, 0]}><boxGeometry args={[0.19, 0.02, 0.15]} /><Mat color="#b9773f" /></mesh>
          </group>
        ))}
        <mesh position={[0.66, 0.08, 0.16]} scale={[1, 0.75, 1]} castShadow><sphereGeometry args={[0.08, 16, 12]} /><meshStandardMaterial {...VADA} /></mesh>
        {[0, 1, 2].map((i) => <mesh key={i} position={[0.62 + i * 0.05, 0.045, -0.12 - i * 0.03]} rotation={[Math.PI / 2, 0, 0.6 + i * 0.3]}><capsuleGeometry args={[0.014, 0.12, 4, 8]} /><Mat color="#3f8f2b" /></mesh>)}
        {[['#4caf50', 0.2], ['#c0392b', 0.36]].map(([c, x]) => (
          <group key={c} position={[x as number, 0.05, 0.4]}>
            <mesh castShadow><cylinderGeometry args={[0.07, 0.055, 0.07, 16]} /><meshStandardMaterial color="#c9ccd8" metalness={0.5} roughness={0.3} /></mesh>
            <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.06, 16]} /><Mat color={c as string} /></mesh>
          </group>
        ))}
        <mesh ref={fly} visible={false} scale={[1, 0.75, 1]}><sphereGeometry args={[0.085, 16, 12]} /><meshStandardMaterial {...VADA} /></mesh>
      </Cart>
    </Tap>
  )
}

// a marigold toran draped round the arch over the doors
const TORAN = Array.from({ length: 31 }, (_, i) => { const a = (i / 30) * Math.PI; return [Math.cos(a) * 1.53, 3.2 + Math.sin(a) * 1.53, 0.27] as Point })
// a string of bulbs across the hall, seen through the doors
const HALL_BULBS = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [-1.45 + t * 2.9, 2.95 - Math.sin(t * Math.PI) * 0.28, -1.3] as Point })

/** The market on the street: glass doors that slide apart as you come near, six little stalls inside, a chalkboard outside. */
export function MarketFront({ x, progress, open }: { x: number; progress: Progress; open: (p: number) => number }) {
  const wall = '#f4c95d'
  const trim = '#16615a'
  const whole = useRef<THREE.Group>(null)
  const doors = useRef<THREE.Group>(null)
  const sign = useDrawing(1024, 160, (g) => {
    g.fillStyle = trim
    g.fillRect(0, 0, 1024, 160)
    g.fillStyle = '#fff8ea'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `800 112px ${font()}`
    g.fillText('Stall Market', 512, 88)
  })
  // the far wall of the hall: warm plaster and a row of lit arches, so the room reads deeper than it is
  const inside = useDrawing(512, 512, (g) => {
    const warm = g.createLinearGradient(0, 0, 0, 512)
    warm.addColorStop(0, '#f6c27e')
    warm.addColorStop(1, '#d9875a')
    g.fillStyle = warm
    g.fillRect(0, 0, 512, 512)
    for (const cx of [86, 256, 426]) {
      g.fillStyle = '#b8653f'
      g.beginPath(); g.moveTo(cx - 62, 512); g.lineTo(cx - 62, 250); g.arc(cx, 250, 62, Math.PI, 0); g.lineTo(cx + 62, 512); g.fill()
      const glow = g.createLinearGradient(0, 190, 0, 512)
      glow.addColorStop(0, '#fff0c4')
      glow.addColorStop(1, '#ffb866')
      g.fillStyle = glow
      g.beginPath(); g.moveTo(cx - 48, 512); g.lineTo(cx - 48, 252); g.arc(cx, 252, 48, Math.PI, 0); g.lineTo(cx + 48, 512); g.fill()
    }
    g.fillStyle = '#16615a'
    g.fillRect(0, 120, 512, 14)
  })
  const board = useDrawing(360, 480, (g) => {
    g.fillStyle = '#23352f'
    g.fillRect(0, 0, 360, 480)
    g.strokeStyle = '#8a5a3c'
    g.lineWidth = 22
    g.strokeRect(11, 11, 338, 458)
    g.textAlign = 'center'
    g.fillStyle = '#ffd27a'
    g.font = `800 120px ${font()}`
    g.fillText('6', 180, 150)
    g.fillStyle = '#fff8ea'
    g.font = `800 58px ${font()}`
    g.fillText('stalls', 180, 222)
    g.fillText('inside', 180, 284)
    g.fillStyle = '#ff9db0'
    g.font = `800 50px ${font()}`
    g.fillText('Walk in', 180, 396)
  })
  useFrame(({ camera }) => {
    if (whole.current) whole.current.visible = Math.abs(camera.position.x - x) < 8 + camera.position.z * 0.85
    const o = smoothstep(open(progress.current), 0, 1)
    doors.current?.children.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (0.76 + o * 1.4) })
  })
  return (
    <group ref={whole} position={[x, 0, 0]}>
      <Tap hint="Walk the market" go="/mall" grow={1.02}>
      <Wall at={[0, 3.4, -2.3]} size={[5.4, 6.8, 0.2]} color={wall} />
      {[-2.7, 2.7].map((sx) => <Wall key={sx} at={[sx, 3.4, -1.1]} size={[0.3, 6.8, 2.6]} color={wall} />)}
      {[-2.13, 2.13].map((sx) => <Wall key={sx} at={[sx, 1.6, 0]} size={[1.24, 3.2, 0.3]} color={wall} />)}
      <Wall at={[0, 4.95, 0]} size={[5.56, 3.5, 0.3]} color={wall} />
      <Box at={[0, 0.08, -1.1]} size={[5.2, 0.16, 2.5]} color="#eadcc8" />
      <mesh position={[0, 1.65, -2.18]}><planeGeometry args={[3.0, 3.3]} /><meshBasicMaterial map={inside} toneMapped={false} /></mesh>
      {/* six little stalls inside, one in each stall's colours: four along the back, two by the doors */}
      {stalls.map((s, i) => i < 4
        ? <Cart key={s.slug} look={s} at={[-1.2 + i * 0.8, 0.16, -1.72]} scale={0.36} />
        : <Cart key={s.slug} look={s} at={[i === 4 ? -1.15 : 1.15, 0.16, -0.86]} turn={i === 4 ? 0.45 : -0.45} scale={0.42} />)}
      {HALL_BULBS.map((at, i) => <mesh key={i} position={at}><sphereGeometry args={[0.05, 10, 8]} /><meshBasicMaterial color="#ffe2a3" toneMapped={false} /></mesh>)}
      {/* the fanlight over the doors, and its frame */}
      <mesh position={[0, 3.2, 0.16]}><circleGeometry args={[1.5, 40, 0, Math.PI]} /><meshBasicMaterial color="#ffd9a0" toneMapped={false} /></mesh>
      <mesh position={[0, 3.2, 0.18]}><torusGeometry args={[1.5, 0.08, 8, 40, Math.PI]} /><Mat color="#fff1dc" /></mesh>
      <Box at={[0, 3.2, 0.18]} size={[3.16, 0.1, 0.1]} color="#fff1dc" />
      <group ref={doors} position={[0, 1.6, -0.02]}>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh><boxGeometry args={[1.5, 3.12, 0.04]} /><meshStandardMaterial color="#cfeee9" transparent opacity={0.28} roughness={0.05} metalness={0.3} depthWrite={false} /></mesh>
            <Box at={[side * -0.66, 0, 0.04]} size={[0.04, 0.7, 0.04]} color="#c9ccd8" shadow={false} />
          </group>
        ))}
      </group>
      <Box at={[0, 0.27, 0.4]} size={[3.4, 0.12, 0.5]} color="#fff1dc" />
      {TORAN.map((at, i) => <mesh key={i} position={at}><icosahedronGeometry args={[0.085, 1]} /><meshStandardMaterial color={i % 2 ? '#ff8a1f' : '#ffc93c'} roughness={0.9} /></mesh>)}
      {[-1.9, 1.9].map((px) => <group key={px} position={[px, 0.213, 0.62]} scale={1.3}><Plant at={[0, 0, 0]} leaf="#3f8f63" pot="#16615a" /></group>)}
      {/* a chalkboard out on the pavement */}
      <group position={[-1.6, 0.213, 1.35]} rotation={[0, 0.35, 0]}>
        {[-1, 1].map((side) => <Box key={side} at={[0, 0.5, side * 0.16]} size={[0.62, 0.98, 0.04]} color="#8a5a3c" turn={[side * -0.3, 0, 0]} />)}
        <mesh position={[0, 0.5, 0.185]} rotation={[-0.3, 0, 0]}><planeGeometry args={[0.56, 0.74]} /><meshStandardMaterial map={board} roughness={0.9} /></mesh>
      </group>
      {/* upstairs: one small window per stall, each under that stall's colours */}
      {stalls.map((s, i) => (
        <group key={s.slug} position={[-2.05 + i * 0.82, 5.05, 0.16]}>
          <mesh><planeGeometry args={[0.5, 0.46]} /><meshStandardMaterial color="#ffd9a0" emissive="#ffb866" emissiveIntensity={0.6} /></mesh>
          <Box at={[0, 0.37, 0.14]} size={[0.64, 0.05, 0.34]} color={s.trim} turn={[0.4, 0, 0]} />
        </group>
      ))}
      <Box at={[0, 5.68, 0.12]} size={[5.9, 0.16, 0.5]} color="#fff1dc" />
      <mesh position={[0, 6.22, 0.22]} castShadow><boxGeometry args={[5.4, 0.76, 0.14]} /><Mat color={trim} /></mesh>
      <mesh position={[0, 6.22, 0.295]}><planeGeometry args={[5.3, 0.74]} /><meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.5} /></mesh>
      <Box at={[0, 6.88, -1.1]} size={[5.8, 0.18, 2.8]} color={trim} />
      <mesh position={[0, 6.97, -1.1]} castShadow><sphereGeometry args={[1.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat color="#ffe3a1" rough={0.5} /></mesh>
      <mesh position={[0, 8.32, -1.1]}><sphereGeometry args={[0.12, 14, 10]} /><meshStandardMaterial {...GOLD} /></mesh>
      </Tap>
    </group>
  )
}
