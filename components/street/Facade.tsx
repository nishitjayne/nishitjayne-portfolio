'use client'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { lateness, random, type Point } from './plan'
import { drawing, lerp, smoothstep, useDrawing, type Progress } from './Stage'

/** Pictures used by several buildings are painted once and kept. */
const kept = new Map<string, THREE.CanvasTexture>()
export function paint(name: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, rnd: () => number) => void) {
  let t = kept.get(name)
  if (!t) {
    t = drawing(w, h, (g) => draw(g, random(97)))
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    kept.set(name, t)
  }
  return t
}

/** Many boxes, drawn as one. */
function bundle(parts: [Point, Point][]) {
  return mergeGeometries(parts.map(([at, size]) => new THREE.BoxGeometry(...size).translate(...at)))
}

// near-white, so it can be tinted by each shop's own wall colour
const plaster = () => paint('plaster', 512, 512, (g, rnd) => {
  const fall = g.createLinearGradient(0, 0, 0, 512)
  fall.addColorStop(0, '#ffffff')
  fall.addColorStop(0.7, '#f3edf2')
  fall.addColorStop(1, '#c9bccb')
  g.fillStyle = fall
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 900; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(90,60,100,0.045)'
    g.fillRect(rnd() * 512, rnd() * 512, 4 + rnd() * 46, 2 + rnd() * 9)
  }
  // rain marks under the roof line
  for (let i = 0; i < 16; i++) {
    const drip = g.createLinearGradient(0, 0, 0, 90 + rnd() * 130)
    drip.addColorStop(0, 'rgba(80,55,95,0.20)')
    drip.addColorStop(1, 'rgba(80,55,95,0)')
    g.fillStyle = drip
    g.fillRect(rnd() * 512, 0, 3 + rnd() * 9, 230)
  }
})

export function Wall({ at, size, color, turn }: { at: Point; size: Point; color: string; turn?: Point }) {
  return (
    <mesh position={at} rotation={turn} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} map={plaster()} roughness={0.92} />
    </mesh>
  )
}

const pane = (kind: 'bright' | 'dim' | 'reader' | 'plant') => paint(`pane-${kind}`, 192, 256, (g) => {
  const lit = g.createLinearGradient(0, 0, 0, 256)
  if (kind === 'dim') { lit.addColorStop(0, '#4d4468'); lit.addColorStop(1, '#2d2747') }
  else { lit.addColorStop(0, '#ffe9a8'); lit.addColorStop(1, '#ffb45e') }
  g.fillStyle = lit
  g.fillRect(0, 0, 192, 256)
  g.fillStyle = kind === 'dim' ? 'rgba(130,118,170,0.35)' : 'rgba(214,92,74,0.75)'
  // two curtains, the right one an exact mirror of the left, so every window hangs straight
  for (const flip of [false, true]) {
    const x = (v: number) => (flip ? 192 - v : v)
    g.beginPath(); g.moveTo(x(0), 0); g.lineTo(x(44), 0); g.quadraticCurveTo(x(46), 130, x(22), 256); g.lineTo(x(0), 256); g.fill()
  }
  g.fillStyle = '#5a3444'
  if (kind === 'reader') { g.beginPath(); g.arc(100, 138, 25, 0, 7); g.fill(); g.beginPath(); g.roundRect(64, 166, 74, 100, 26); g.fill(); g.beginPath(); g.arc(120, 124, 12, 0, 7); g.fill() }
  if (kind === 'plant') { g.fillRect(80, 204, 42, 52); for (const [x, y, r] of [[78, 178, 22], [122, 172, 24], [100, 152, 26]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() } }
  g.fillStyle = '#fff6e6'
  g.fillRect(90, 0, 12, 256)
  g.fillRect(0, 100, 192, 11)
})

const FRAME = bundle([[[-0.53, 0, 0.03], [0.09, 1.42, 0.12]], [[0.53, 0, 0.03], [0.09, 1.42, 0.12]], [[0, 0.68, 0.03], [1.15, 0.09, 0.12]], [[0, -0.72, 0.1], [1.34, 0.09, 0.28]], [[0, 0.8, 0.12], [1.4, 0.07, 0.34]]])

export function Window({ at, kind, turn, scale = 1 }: { at: Point; kind: 'bright' | 'dim' | 'reader' | 'plant'; turn?: Point; scale?: number }) {
  const map = pane(kind)
  return (
    <group position={at} rotation={turn} scale={scale}>
      <mesh><planeGeometry args={[1, 1.34]} /><meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={kind === 'dim' ? 0.35 : 0.95} roughness={0.5} /></mesh>
      <mesh geometry={FRAME} castShadow><meshStandardMaterial color="#fff1dc" roughness={0.75} /></mesh>
    </group>
  )
}

/** Striped cloth with a scalloped hem, stirring slightly. */
export function Awning({ trim }: { trim: string }) {
  const hem = useRef<THREE.Mesh>(null)
  const cloth = useDrawing(990, 220, (g) => {
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#fff6e6' : trim; g.fillRect(i * 110, 0, 110, 220) }
    const worn = g.createLinearGradient(0, 0, 0, 220)
    worn.addColorStop(0, 'rgba(30,15,50,0.28)')
    worn.addColorStop(0.35, 'rgba(30,15,50,0)')
    g.fillStyle = worn
    g.fillRect(0, 0, 990, 220)
  })
  const scallops = useDrawing(990, 64, (g) => {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#f5e6d2' : trim
      g.fillRect(i * 110, 0, 110, 12)
      g.beginPath()
      g.ellipse(i * 110 + 55, 10, 54, 50, 0, 0, Math.PI)
      g.fill()
    }
  })
  useFrame(({ clock }) => { if (hem.current) hem.current.rotation.x = Math.sin(clock.elapsedTime * 1.7) * 0.07 })
  return (
    <>
      <mesh position={[0, 2.72, 0.72]} rotation={[-Math.PI / 2 + 0.5, 0, 0]} castShadow receiveShadow><planeGeometry args={[4.95, 1.05]} /><meshStandardMaterial map={cloth} roughness={0.95} side={THREE.DoubleSide} /></mesh>
      <group position={[0, 2.47, 1.18]}>
        <mesh ref={hem}><primitive object={HEM} attach="geometry" /><meshStandardMaterial map={scallops} alphaTest={0.5} roughness={0.95} side={THREE.DoubleSide} /></mesh>
      </group>
    </>
  )
}
const HEM = new THREE.PlaneGeometry(4.95, 0.21).translate(0, -0.105, 0)

const RAILS = bundle([[[0, 0, 0.35], [2.3, 0.1, 0.75]], [[0, 0.72, 0.7], [2.3, 0.06, 0.06]], ...Array.from({ length: 10 }, (_, i): [Point, Point] => [[-0.9 + i * 0.2, 0.36, 0.7], [0.05, 0.7, 0.04]]), [[-1.13, 0.36, 0.35], [0.04, 0.72, 0.7]], [[1.13, 0.36, 0.35], [0.04, 0.72, 0.7]]])

/** Washing day. */
export function Balcony({ at }: { at: Point }) {
  const clothes = useRef<THREE.Group>(null)
  // the washing only ever swings away from the bars
  useFrame(({ clock }) => { clothes.current?.children.forEach((c, i) => { c.rotation.x = -0.1 - Math.sin(clock.elapsedTime * 1.5 + i * 0.8) * 0.07 }) })
  return (
    <group position={at}>
      <mesh geometry={RAILS} castShadow><meshStandardMaterial color="#4a3a5e" roughness={0.6} /></mesh>
      <group ref={clothes} position={[0, 0.72, 0.77]}>
        {([['#fff6e6', -0.82, 0.4, 0.46], ['#5fb0e8', -0.36, 0.34, 0.6], ['#f0b429', 0.1, 0.42, 0.4], ['#e0506b', 0.62, 0.5, 0.56]] as const).map(([c, x, w, h]) => (
          <group key={c} position={[x, 0, 0]}><mesh position={[0, -h / 2, 0]} castShadow><planeGeometry args={[w, h]} /><meshStandardMaterial color={c} roughness={0.95} side={THREE.DoubleSide} /></mesh></group>
        ))}
      </group>
    </group>
  )
}

/** An air conditioner, as fitted to every second window in the city. */
export function Cooler({ at }: { at: Point }) {
  const face = paint('cooler', 128, 88, (g) => {
    g.fillStyle = '#e9e4ea'
    g.fillRect(0, 0, 128, 88)
    g.strokeStyle = '#8b8299'
    g.lineWidth = 4
    for (let r = 8; r < 36; r += 8) { g.beginPath(); g.arc(46, 44, r, 0, 7); g.stroke() }
    for (let y = 18; y < 76; y += 10) { g.beginPath(); g.moveTo(92, y); g.lineTo(118, y); g.stroke() }
  })
  return (
    <group position={at}>
      <mesh castShadow><boxGeometry args={[0.78, 0.52, 0.34]} /><meshStandardMaterial color="#d9d2dc" roughness={0.7} /></mesh>
      <mesh position={[0, 0, 0.175]}><planeGeometry args={[0.74, 0.48]} /><meshStandardMaterial map={face} roughness={0.7} /></mesh>
      <mesh position={[0.46, -0.7, -0.1]}><cylinderGeometry args={[0.025, 0.025, 1.5, 6]} /><meshStandardMaterial color="#8b8299" /></mesh>
    </group>
  )
}

/** Paving, a painted kerb and a road with some history. */
export function Ground() {
  const paving = paint('paving', 256, 256, (g, rnd) => {
    g.fillStyle = '#a98a86'
    g.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) {
      const shade = 196 + rnd() * 26
      g.fillStyle = `rgb(${shade + 8},${shade - 22},${shade - 32})`
      g.beginPath()
      g.roundRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58, 5)
      g.fill()
    }
  })
  const kerb = paint('kerb', 128, 16, (g) => {
    g.fillStyle = '#f2b91d'
    g.fillRect(0, 0, 64, 16)
    g.fillStyle = '#2b2440'
    g.fillRect(64, 0, 64, 16)
  })
  const asphalt = paint('asphalt', 512, 512, (g, rnd) => {
    g.fillStyle = '#665579'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 5200; i++) {
      const v = 80 + rnd() * 52
      g.fillStyle = `rgba(${v + 12},${v - 6},${v + 30},0.5)`
      g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3)
    }
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(52,40,70,0.28)'; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 30 + rnd() * 70, 14 + rnd() * 26, rnd() * 3, 0, 7); g.fill() }
  })
  paving.repeat.set(68, 1.5)
  kerb.repeat.set(114, 1)
  asphalt.repeat.set(19, 9)
  return (
    <>
      <mesh position={[27, 0.06, 1.2]}><boxGeometry args={[136, 0.3, 3]} /><meshStandardMaterial color="#a88c86" roughness={1} /></mesh>
      <mesh position={[27, 0.213, 1.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[136, 3]} /><meshStandardMaterial map={paving} roughness={0.95} /></mesh>
      <mesh position={[27, 0.055, 2.706]}><planeGeometry args={[136, 0.31]} /><meshStandardMaterial map={kerb} roughness={0.8} /></mesh>
      <mesh position={[27, -0.1, 37]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[168, 80]} /><meshStandardMaterial map={asphalt} roughness={0.9} /></mesh>
      <mesh position={[27, -0.12, -22]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[170, 40]} /><meshStandardMaterial color="#6b4f7d" roughness={1} /></mesh>
    </>
  )
}

const WARM = new THREE.Color('#ff9f7c')
const COOL = new THREE.Color('#8d6bb8')

/** Evening haze between the shops and the city, and a halo round every light. */
export function Air({ lamps, bulbs, progress }: { lamps: Point[]; bulbs: Point[]; progress: Progress }) {
  const haze = useRef<THREE.MeshBasicMaterial>(null)
  const halo = useRef<THREE.PointsMaterial>(null)
  const beams = useRef<THREE.MeshBasicMaterial>(null)
  const cones = useRef<THREE.InstancedMesh>(null)
  const veil = paint('veil', 4, 256, (g) => {
    const up = g.createLinearGradient(0, 256, 0, 0)
    up.addColorStop(0, 'rgba(255,255,255,0.9)')
    up.addColorStop(0.35, 'rgba(255,255,255,0.42)')
    up.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = up
    g.fillRect(0, 0, 4, 256)
  })
  veil.wrapT = THREE.ClampToEdgeWrapping // or the bright foot of the haze bleeds into its top edge
  const beam = paint('beam', 4, 128, (g) => {
    const down = g.createLinearGradient(0, 0, 0, 128)
    down.addColorStop(0, 'rgba(255,255,255,1)')
    down.addColorStop(0.5, 'rgba(255,255,255,0.4)')
    down.addColorStop(0.96, 'rgba(255,255,255,0)')
    g.fillStyle = down
    g.fillRect(0, 0, 4, 128)
  })
  beam.wrapT = THREE.ClampToEdgeWrapping
  const soft = paint('soft', 128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,226,165,1)')
    r.addColorStop(0.25, 'rgba(255,196,110,0.42)')
    r.addColorStop(1, 'rgba(255,170,90,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
  })
  const spots = (list: Point[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3))
  const lampSpots = useMemo(() => spots(lamps), [lamps])
  const bulbSpots = useMemo(() => spots(bulbs), [bulbs])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    lamps.forEach(([x, , z], i) => cones.current?.setMatrixAt(i, m.makeTranslation(x, 2.3, z)))
    if (cones.current) cones.current.instanceMatrix.needsUpdate = true
  }, [lamps])
  useFrame(() => {
    const p = progress.current
    const on = smoothstep(p, 0.2, 0.42)
    if (haze.current) {
      haze.current.color.lerpColors(WARM, COOL, lateness(p))
      haze.current.opacity = lerp(0.62, 0.36, lateness(p))
    }
    if (halo.current) halo.current.opacity = on * 0.9
    if (beams.current) beams.current.opacity = on * 0.13
  })
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false } as const
  return (
    <>
      <mesh position={[27, 4.6, -4.2]}><planeGeometry args={[170, 9.6]} /><meshBasicMaterial ref={haze} map={veil} transparent depthWrite={false} opacity={0.62} fog={false} /></mesh>
      <points geometry={lampSpots} frustumCulled={false}><pointsMaterial ref={halo} map={soft} size={2.7} opacity={0} {...glow} /></points>
      <points geometry={bulbSpots} frustumCulled={false}><pointsMaterial map={soft} size={0.62} opacity={0.75} {...glow} /></points>
      <instancedMesh ref={cones} args={[undefined, undefined, lamps.length]} frustumCulled={false}><cylinderGeometry args={[0.14, 0.95, 4.16, 40, 1, true]} /><meshBasicMaterial ref={beams} map={beam} color="#ffcf8a" opacity={0} side={THREE.DoubleSide} {...glow} /></instancedMesh>
    </>
  )
}
