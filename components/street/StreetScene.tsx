'use client'
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EMAIL, projects } from '@/lib/projects'
import Stage, { Rail, beside, clamp, font, lerp, smoothstep, useDrawing, type Progress, type SceneProps, type Stop } from './Stage'
import { DispatchDesk, Box, CrookedHouse, EmptyPlot, MapleTree, Mat, ROUNDED_BAG as BAG, RobotPost, TempleGate } from './Interiors'
import { Cat, ChaiCart, Kite, Lamps, Plant, Stars, WaterTank } from './Outdoors'
import { Air, Awning, Balcony, Cooler, Ground, Wall, Window } from './Facade'
import { Fireworks, Towers } from './Finale'
import { Study } from './Study'
import { FINALE, HOME, MALL, PLOT, centre, lateness, random, type Point } from './plan'
import { MarketFront, VadaPavCart } from './Stalls'
import { Tap } from './Tap'

const GAP = 6.4
const END = 8 // the empty plot, after the house and the market
const FRONTS = [...projects, { name: 'Nishit’s House', wall: '#a9c4ec', trim: '#2f5a9e' }]
// how far back the camera stands for each shop, and how high it looks: some have tall roofs
const VIEWS = [[11.4, 2.4], [12.6, 3.2], [12.8, 3.3], [11.6, 2.6], [12.8, 3.2], [11.4, 2.45], [11.6, 2.6], [14.6, 3.7]]
const STOPS: Stop[] = [
  { at: 0, eye: [-6, 4.1, 17], look: [0, 2.7, 0] },
  ...VIEWS.map(([z, y], i): Stop => ({ at: centre(i), eye: [GAP * i + 0.3, y + 0.1, z], look: [GAP * i, y, 0] })),
  { at: PLOT, eye: [GAP * END + 0.9, 3, 12.4], look: [GAP * END, 2.6, 0] },
  { at: FINALE, eye: [GAP * END, 5.4, 27], look: [GAP * END, 5.6, 0], wide: 6.2, tall: 17, rise: 8 },
  { at: 1, eye: [GAP * END, 5.4, 27.6], look: [GAP * END, 5.6, 0], wide: 6.3, tall: 17, rise: 8 },
]
const LAMPS = Array.from({ length: 10 }, (_, i) => GAP * (i - 0.5))
const LAMP_LIGHTS = LAMPS.map((x): Point => [x, 4.42, 1.74])
// strung from pole to pole, bowing in over the shop fronts
const droop = (u: number): Point => {
  const t = u - Math.floor(u)
  return [-GAP / 2 + u * GAP, 4.5 - Math.sin(t * Math.PI) * 0.52, 2.24 - Math.sin(t * Math.PI) * 1.02]
}
const BULBS = Array.from({ length: 108 }, (_, i) => droop((i + 0.5) / 12))
const WALK: [number, number][] = [[0, -1.1], ...VIEWS.map((_, i): [number, number] => [centre(i), GAP * i + 1.05]), [PLOT, GAP * END + 1.05], [1, GAP * END + 1.3]]

const openness = (p: number, index: number) => smoothstep(p, centre(index) - 0.1, centre(index) - 0.025)

type ShopProps = { index: number; sign?: string; progress: Progress; upstairs?: boolean; shuttered?: boolean; children?: ReactNode }

function Shop({ index, sign: name = FRONTS[index].name, progress, upstairs = true, shuttered = true, children }: ShopProps) {
  const x = index * GAP
  const { wall, trim } = FRONTS[index]
  const whole = useRef<THREE.Group>(null)
  const shutter = useRef<THREE.Mesh>(null)
  const sign = useDrawing(1024, 190, (g) => {
    g.fillStyle = trim
    g.fillRect(0, 0, 1024, 190)
    g.fillStyle = '#fff8ea'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    let size = 122
    do g.font = `800 ${size}px ${font()}`
    while (g.measureText(name).width > 930 && (size -= 4) > 40)
    g.fillText(name, 512, 102)
  })
  const slats = useDrawing(64, 512, (g) => {
    for (let y = 0; y < 512; y += 32) {
      const shade = g.createLinearGradient(0, y, 0, y + 32)
      shade.addColorStop(0, '#b9bdc9')
      shade.addColorStop(0.7, '#8d92a3')
      shade.addColorStop(1, '#5d6274')
      g.fillStyle = shade
      g.fillRect(0, y, 64, 32)
    }
  })
  useFrame(({ camera }) => {
    // shops well out of view are not drawn at all
    if (whole.current) whole.current.visible = Math.abs(camera.position.x - x) < 7 + camera.position.z * 0.85
    const open = openness(progress.current, index)
    const up = Math.max(0.05, 1 - open)
    if (shutter.current) {
      shutter.current.scale.y = up
      shutter.current.position.y = 2.72 - (2.52 * up) / 2
      slats.repeat.y = up
    }
  })
  return (
    <group ref={whole} position={[x, 0, 0]}>
      <Tap {...(index === HOME ? { hint: 'Come in and meet me', go: '/about' } : { hint: `Step inside ${projects[index].name}`, go: `/work/${projects[index].slug}` })}>
      <Wall at={[0, 1.45, -2.3]} size={[4.6, 2.9, 0.2]} color={wall} />
      <Wall at={[-2.3, 1.45, -1.1]} size={[0.3, 2.9, 2.6]} color={wall} />
      <Wall at={[2.3, 1.45, -1.1]} size={[0.3, 2.9, 2.6]} color={wall} />
      <Wall at={[0, 2.95, -1.1]} size={[4.9, 0.3, 2.7]} color={wall} />
      <Wall at={[0, 3.46, -1.1]} size={[4.7, 0.76, 2.4]} color={wall} />
      <Box at={[0, 0.08, -1]} size={[4.6, 0.16, 2.6]} color="#7a5a52" />
      {shuttered && (
        <mesh ref={shutter} position={[0, 1.46, 0.12]} castShadow receiveShadow>
          <boxGeometry args={[4.28, 2.52, 0.06]} />
          <meshStandardMaterial map={slats} roughness={0.5} metalness={0.25} />
        </mesh>
      )}
      <mesh position={[0, 3.42, 0.32]} castShadow>
        <boxGeometry args={[4.5, 0.82, 0.12]} />
        <Mat color={trim} />
      </mesh>
      <mesh position={[0, 3.42, 0.385]}>
        <planeGeometry args={[4.4, 0.8]} />
        <meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.5} roughness={0.7} />
      </mesh>
      {/* a lip round the sign */}
      <Box at={[0, 3.87, 0.34]} size={[4.66, 0.09, 0.22]} color="#fff1dc" />
      <Box at={[0, 2.99, 0.34]} size={[4.66, 0.07, 0.2]} color="#fff1dc" />
      <Awning trim={trim} />
      {upstairs && (
        <>
          <Wall at={[0, 5.05, -1.1]} size={[4.7, 2.5, 2.4]} color={wall} />
          <Box at={[0, 6.36, -1.1]} size={[5, 0.2, 2.7]} color={trim} />
          <Box at={[0, 6.22, -1.1]} size={[4.86, 0.1, 2.56]} color="#fff1dc" />
          <Window at={[-1.2, 5.12, 0.11]} kind={(['dim', 'bright', 'dim', 'plant', 'dim', 'reader', 'bright'] as const)[index]} />
          <Window at={[1.2, 5.12, 0.11]} kind={(['reader', 'dim', 'bright', 'dim', 'bright', 'dim', 'plant'] as const)[index]} />
          {index === 0 && <Balcony at={[1.2, 4.22, 0.1]} />}
          {index === 3 && <><Cooler at={[0, 5.3, 0.26]} /><Balcony at={[1.2, 4.22, 0.1]} /></>}
          {(index === 5 || index === HOME) && <Cooler at={[0, 5.3, 0.26]} />}
        </>
      )}
      {children}
      </Tap>
    </group>
  )
}

function BagStall() {
  const bags = useRef<THREE.Group>(null)
  const colours = ['#d71f55', '#f0b429', '#2f8f83', '#f4ede1', '#7c4dbd', '#e2683c']
  useFrame(({ clock }) => {
    bags.current?.children.forEach((b, i) => { b.rotation.z = Math.sin(clock.elapsedTime * 1.4 + i * 0.9) * 0.07 })
  })
  return (
    <>
      <mesh position={[0, 2.36, -0.5]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.022, 0.022, 4.3, 10]} /><Mat color="#5c3b34" /></mesh>
      <group ref={bags}>
        {colours.map((c, i) => (
          <group key={c} position={[-1.65 + i * 0.66, 2.5, -0.5]}>
            <mesh position={[0, -0.28, 0]}>
              <torusGeometry args={[0.15, 0.022, 8, 24]} />
              <Mat color={c} />
            </mesh>
            <mesh geometry={BAG} position={[0, -0.66, 0]} castShadow><Mat color={c} rough={0.55} /></mesh>
          </group>
        ))}
      </group>
      <Box at={[0, 0.6, -0.35]} size={[3.7, 0.9, 0.7]} color="#b4553c" />
      <Box at={[0, 1.09, -0.32]} size={[3.95, 0.09, 0.85]} color="#f3d9b1" />
      {['#2f8f83', '#f0b429', '#d71f55'].map((c, i) => (
        <group key={c} position={[-1.45 + i * 0.56, 1.39, -0.4]} rotation={[0, 0.3 - i * 0.2, 0]}>
          <mesh geometry={BAG} castShadow><Mat color={c} rough={0.55} /></mesh>
          <mesh position={[0, 0.25, 0]}><torusGeometry args={[0.13, 0.02, 8, 20, Math.PI]} /><Mat color={c} /></mesh>
        </group>
      ))}
      {/* the phone that runs the shop, on its stand */}
      <Box at={[0.98, 1.24, -0.27]} size={[0.2, 0.22, 0.1]} color="#8a4a2b" turn={[-0.25, -0.3, 0]} />
      <group position={[1, 1.43, -0.18]} rotation={[-0.25, -0.3, 0]}>
        <mesh castShadow><boxGeometry args={[0.36, 0.62, 0.035]} /><Mat color="#1c1830" rough={0.3} /></mesh>
        <mesh position={[0, 0, 0.02]}><planeGeometry args={[0.31, 0.56]} /><meshBasicMaterial color="#fdfefe" /></mesh>
        <mesh position={[0, -0.16, 0.024]}><planeGeometry args={[0.24, 0.09]} /><meshBasicMaterial color="#d71f55" /></mesh>
        <mesh position={[0, 0.12, 0.024]}><planeGeometry args={[0.24, 0.2]} /><meshBasicMaterial color="#f7c9d6" /></mesh>
      </group>
    </>
  )
}

function Observatory({ progress }: { progress: Progress }) {
  const planets = useRef<THREE.Group>(null)
  const scope = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const on = smoothstep(progress.current, centre(1) - 0.07, centre(1))
    if (planets.current) {
      planets.current.scale.setScalar(Math.max(0.001, on))
      planets.current.children.forEach((c, i) => {
        if (!i) return
        const a = clock.elapsedTime * (0.75 / i) + i * 2.1
        const r = 0.75 + i * 0.5
        c.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.22, Math.sin(a) * r * 0.75)
      })
    }
    if (scope.current) scope.current.rotation.z = Math.sin(clock.elapsedTime * 0.4) * 0.16
  })
  return (
    <>
      <mesh position={[0, 3.55, -1.2]} castShadow receiveShadow>
        <cylinderGeometry args={[1.45, 1.45, 1, 40]} />
        <Mat color="#8d88dd" />
      </mesh>
      <mesh position={[0, 4.02, -1.2]} castShadow receiveShadow>
        <sphereGeometry args={[1.48, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat color="#e9e4f5" rough={0.5} />
      </mesh>
      <mesh position={[0, 4.02, -1.2]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.49, 0.06, 8, 40, Math.PI]} />
        <Mat color="#5a55b8" />
      </mesh>
      <group ref={planets} position={[0, 6.68, -0.6]}>
        <mesh><sphereGeometry args={[0.42, 32, 20]} /><meshStandardMaterial color="#ffc24a" emissive="#ff9d2e" emissiveIntensity={1.5} /></mesh>
        {['#c9b7a3', '#5fb0e8', '#e2683c', '#e8c48b'].map((c, i) => (
          <mesh key={c} castShadow><sphereGeometry args={[0.12 + i * 0.045, 24, 16]} /><Mat color={c} /></mesh>
        ))}
      </group>
      <group position={[0, 4.02, -1.2]} rotation={[0.72, 0, 0]}>
        <group ref={scope}>
          <mesh position={[0, 1.72, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 1.1, 24]} /><Mat color="#f0b429" rough={0.35} /></mesh>
          <mesh position={[0, 2.32, 0]} castShadow><cylinderGeometry args={[0.25, 0.25, 0.2, 24]} /><Mat color="#2b2745" rough={0.5} /></mesh>
          <mesh position={[0, 2.425, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.2, 24]} /><meshStandardMaterial color="#9fd4ff" emissive="#5fb0e8" emissiveIntensity={0.6} roughness={0.15} /></mesh>
        </group>
      </group>
      <Box at={[0, 0.6, -0.5]} size={[3.6, 0.9, 0.7]} color="#4a469c" />
      <Box at={[0, 1.09, -0.47]} size={[3.85, 0.09, 0.85]} color="#e9e4f5" />
      {/* a moon, a ringed planet and a rocket between them */}
      <mesh position={[-1.15, 1.48, -0.45]} castShadow><sphereGeometry args={[0.27, 28, 18]} /><Mat color="#d9d3e6" /></mesh>
      {([[-1.24, 1.56, 0.06], [-1.06, 1.42, 0.045], [-1.13, 1.6, 0.035]] as const).map(([x, y, r]) => <mesh key={y} position={[x, y, -0.2]}><sphereGeometry args={[r, 12, 10]} /><Mat color="#a79fbd" /></mesh>)}
      <group position={[-0.1, 1.14, -0.45]}>
        <mesh position={[0, 0.34, 0]} castShadow><cylinderGeometry args={[0.1, 0.13, 0.44, 20]} /><Mat color="#fff4e2" rough={0.45} /></mesh>
        <mesh position={[0, 0.66, 0]} castShadow><coneGeometry args={[0.1, 0.22, 20]} /><Mat color="#e0334f" rough={0.45} /></mesh>
        <mesh position={[0, 0.4, 0.105]}><circleGeometry args={[0.045, 18]} /><Mat color="#5fb0e8" rough={0.2} /></mesh>
        {[-1, 1].map((side) => <Box key={side} at={[side * 0.15, 0.12, 0]} size={[0.1, 0.22, 0.03]} color="#e0334f" turn={[0, 0, side * 0.35]} />)}
      </group>
      {[-1.15, 0.95].map((x) => <mesh key={x} position={[x, 1.18, -0.45]} castShadow><cylinderGeometry args={[0.1, 0.17, 0.12, 20]} /><Mat color="#2b2745" /></mesh>)}
      <mesh position={[0.95, 1.54, -0.45]} castShadow><sphereGeometry args={[0.34, 32, 20]} /><Mat color="#5fb0e8" rough={0.4} /></mesh>
      <mesh position={[0.95, 1.54, -0.45]} rotation={[1.2, 0.3, 0]}><torusGeometry args={[0.52, 0.02, 8, 40]} /><Mat color="#fff4e2" /></mesh>
    </>
  )
}

const AUTO = ['Bandra? Nahi jaayega.', 'Meter is broken. Since 2009.', 'Bhaiya, chalo! He did not stop.']
let said = 0

function Rickshaw() {
  const auto = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!auto.current) return
    const t = (clock.elapsedTime + 11) % 20
    auto.current.position.x = -24 + t * 5.4
    auto.current.position.y = Math.sin(clock.elapsedTime * 19) * 0.012
  })
  return (
    <group ref={auto} position={[-24, 0, 4.2]}>
      <Tap hint="Hail the auto" say={() => AUTO[(said++) % AUTO.length]} grow={1}>
      <Box at={[0, 0.58, 0]} size={[1.75, 0.5, 1]} color="#2f7a4f" />
      <Box at={[0, 0.86, 0]} size={[1.77, 0.06, 1.02]} color="#f2b91d" />
      <Box at={[-0.1, 1.83, 0]} size={[1.5, 0.12, 1.06]} color="#f2b91d" />
      <Box at={[-0.82, 1.34, 0]} size={[0.1, 0.94, 1]} color="#f2b91d" />
      <Box at={[0.62, 1.34, 0.47]} size={[0.06, 0.94, 0.06]} color="#1f2a26" />
      <Box at={[0.62, 1.34, -0.47]} size={[0.06, 0.94, 0.06]} color="#1f2a26" />
      <Box at={[0.06, 0.98, 0]} size={[0.5, 0.14, 0.8]} color="#6b3b2c" />
      <mesh position={[0.12, 1.16, 0]} castShadow><capsuleGeometry args={[0.15, 0.2, 6, 14]} /><Mat color="#c9a06a" /></mesh>
      <mesh position={[0.15, 1.4, 0]} castShadow><sphereGeometry args={[0.115, 18, 14]} /><Mat color="#8a5a3c" /></mesh>
      <mesh position={[0.13, 1.44, 0]}><sphereGeometry args={[0.12, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat color="#1f1a2e" /></mesh>
      <mesh position={[0.34, 1.14, 0]} rotation={[0, 0, 1.1]}><capsuleGeometry args={[0.035, 0.3, 4, 8]} /><Mat color="#c9a06a" /></mesh>
      <mesh position={[0.55, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.02, 0.02, 0.56, 8]} /><Mat color="#15131f" /></mesh>
      <mesh position={[0.9, 0.66, 0]}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#fff2c4" emissive="#ffe08a" emissiveIntensity={2} /></mesh>
      {[[-0.55, 0.5], [-0.55, -0.5], [0.72, 0]].map(([wx, wz]) => (
        <mesh key={`${wx}${wz}`} position={[wx, 0.25, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.25, 0.25, 0.13, 24]} /><Mat color="#15131f" /></mesh>
      ))}
      </Tap>
    </group>
  )
}

function Skyline() {
  const blocks = useRef<THREE.InstancedMesh>(null)
  const panes = useRef<THREE.InstancedMesh>(null)
  const bulbs = useRef<THREE.InstancedMesh>(null)
  const city = useMemo(() => {
    const rnd = random(7)
    const blocks: { at: Point; size: Point }[] = []
    const panes: { at: Point; lit: boolean; warm: boolean }[] = []
    for (const [z, low, tall] of [[-10, 6, 6.5], [-15.5, 10, 8]]) {
      for (let x = -44 + (z < -12 ? 1.4 : 0); x < 100;) {
        const across = 4 + Math.floor(rnd() * 3) // windows per floor
        const floors = Math.round((low + rnd() * tall) / 0.66)
        const w = across * 0.52 + 0.42
        const h = floors * 0.66 + 0.6
        x += w / 2
        blocks.push({ at: [x, h / 2 - 0.1, z], size: [w, h, 2.2] })
        if (rnd() > 0.4) blocks.push({ at: [x + (rnd() - 0.5) * w * 0.4, h + 0.25, z], size: [w * 0.32, 0.7, 0.9] }) // lift room
        for (let f = 0; f < floors; f++) {
          const late = rnd() // some floors work later than others
          for (let c = 0; c < across; c++) {
            panes.push({ at: [x + (c - (across - 1) / 2) * 0.52, h - 0.72 - f * 0.66, z + 1.105], lit: rnd() < (late > 0.8 ? 0.55 : 0.13), warm: rnd() > 0.3 })
          }
        }
        x += w / 2 + 0.25 + rnd() * 0.7
      }
    }
    return { blocks, panes }
  }, [])
  const wire = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 109 }, (_, i) => new THREE.Vector3(...droop(i / 12)))), 432, 0.013, 4), [])
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    city.blocks.forEach((b, i) => {
      m.position.set(...b.at)
      m.scale.set(...b.size)
      m.updateMatrix()
      blocks.current?.setMatrixAt(i, m.matrix)
    })
    m.scale.setScalar(1)
    const colour = new THREE.Color()
    city.panes.forEach((p, i) => {
      m.position.set(...p.at)
      m.updateMatrix()
      panes.current?.setMatrixAt(i, m.matrix)
      panes.current?.setColorAt(i, colour.set(p.lit ? (p.warm ? '#ffcf87' : '#ffe9c4') : '#46396b'))
    })
    BULBS.forEach((at, i) => {
      m.position.set(...at)
      m.updateMatrix()
      bulbs.current?.setMatrixAt(i, m.matrix)
    })
    for (const r of [blocks, panes, bulbs]) if (r.current) r.current.instanceMatrix.needsUpdate = true
    if (panes.current?.instanceColor) panes.current.instanceColor.needsUpdate = true
  }, [city])
  return (
    <>
      <instancedMesh ref={blocks} args={[undefined, undefined, city.blocks.length]} frustumCulled={false}><boxGeometry /><meshStandardMaterial color="#5b4a82" roughness={1} /></instancedMesh>
      <instancedMesh ref={panes} args={[undefined, undefined, city.panes.length]} frustumCulled={false}><planeGeometry args={[0.27, 0.36]} /><meshBasicMaterial /></instancedMesh>
      <instancedMesh ref={bulbs} args={[undefined, undefined, BULBS.length]} frustumCulled={false}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color="#ffe2a3" toneMapped={false} /></instancedMesh>
      <mesh geometry={wire}><meshBasicMaterial color="#2a2440" /></mesh>
    </>
  )
}

/**
 * The warm light inside the shops. Three lamps are shared by all of them and move to the nearest ones:
 * changing how many lights exist makes the graphics card rebuild every surface, which freezes the scroll.
 */
function ShopLights({ progress }: { progress: Progress }) {
  const lamps = useRef<(THREE.PointLight | null)[]>([])
  useFrame(({ clock, camera, size }) => {
    // the middle of what is on screen: on a wide screen the caption side shows more street
    const middle = camera.position.x / GAP - (beside(size) ? camera.position.z * 0.028 : 0)
    const first = clamp(Math.round(middle) - 1, 0, 6)
    lamps.current.forEach((lamp, i) => {
      if (!lamp) return
      const index = first + i
      const plot = index === END
      // a lamp about to be lent to another shop fades out first, instead of snapping off
      const leaving = (i === 0 && first < 6) || (i === 2 && first > 0) ? 1 - smoothstep(Math.abs(index - middle), 1.36, 1.49) : 1
      lamp.position.set(index * GAP, plot ? 3.4 : 2.3, plot ? 1.8 : -0.4)
      lamp.intensity = leaving * (plot ? 16 : openness(progress.current, index) * (14 + Math.sin(clock.elapsedTime * 2.3 + index) * 0.5))
    })
  })
  return <>{[0, 1, 2].map((i) => <pointLight key={i} ref={(l) => { lamps.current[i] = l }} color="#ffc987" intensity={0} distance={7.5} decay={1.7} />)}</>
}

function Lane() {
  const dashes = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    m.rotation.x = -Math.PI / 2
    for (let i = 0; i < 28; i++) {
      m.position.set(-20 + i * 4, -0.085, 5.4)
      m.updateMatrix()
      dashes.current?.setMatrixAt(i, m.matrix)
    }
    if (dashes.current) dashes.current.instanceMatrix.needsUpdate = true
  }, [])
  return <instancedMesh ref={dashes} args={[undefined, undefined, 28]} frustumCulled={false}><planeGeometry args={[1.7, 0.12]} /><meshBasicMaterial color="#f5dcb8" /></instancedMesh>
}

/** Prepares every surface and picture before the walk, so nothing has to be made halfway down the street. */
function WarmUp({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    scene.traverse((o) => {
      const { material } = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
      if (material?.map) gl.initTexture(material.map)
    })
    // one frame with the whole street in it, drawn while the page is still fading in
    const hidden: THREE.Object3D[] = []
    const culled: THREE.Object3D[] = []
    scene.traverse((o) => {
      if (!o.visible) { hidden.push(o); o.visible = true }
      if (o.frustumCulled) { culled.push(o); o.frustumCulled = false }
    })
    gl.render(scene, camera)
    for (const o of hidden) o.visible = false
    for (const o of culled) o.frustumCulled = true
    gl.shadowMap.autoUpdate = false
  }, [gl, scene, camera])
  // the picture lifts once the real street has been on screen for a couple of frames
  const seen = useRef(0)
  useFrame(() => { if (++seen.current === 3) onReady() })
  // shadows are redrawn every other frame, which nobody can see and phones are grateful for
  const odd = useRef(false)
  useFrame(() => { if ((odd.current = !odd.current)) gl.shadowMap.needsUpdate = true })
  return null
}

const CHAI = ['One cutting chai. Sugar is not optional.', 'Chai is on me if we work together.', 'Your third chai. Nobody is counting. Except me.']
let poured = 0

const DUSK = new THREE.Color('#c98a8f')
const DARK = new THREE.Color('#3f3563')

function Scene({ progress, still, onReady }: SceneProps) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const sky = useRef<THREE.HemisphereLight>(null)
  const detail = innerWidth < 800 ? 1024 : 2048
  const target = useMemo(() => new THREE.Object3D(), [])
  const night = useRef<HTMLElement | null>(null)
  useFrame(({ scene, camera }) => {
    const p = progress.current
    // the shadow area travels with the visitor, and the evening gets later as they walk
    const here = Math.round(camera.position.x / 2) * 2
    sun.current?.position.set(here - 7, 9, 11)
    target.position.set(here + 1, 1, 0)
    const late = lateness(p)
    if (sun.current) sun.current.intensity = lerp(2.3, 0.85, late)
    if (sky.current) sky.current.intensity = lerp(1.5, 1.15, late)
    if (scene.fog) scene.fog.color.lerpColors(DUSK, DARK, late)
    night.current ??= document.querySelector<HTMLElement>('.night')
    if (night.current) night.current.style.opacity = String(Math.max(0.005, late))
  })
  return (
    <>
      <fog attach="fog" args={['#c98a8f', 22, 62]} />
      <Rail progress={progress} stops={STOPS} still={still} />
      <hemisphereLight ref={sky} args={['#c3b6f2', '#8a5462', 1.5]} />
      <primitive object={target} />
      <directionalLight ref={sun} target={target} color="#ffc199" intensity={2.3} castShadow shadow-mapSize={[detail, detail]} shadow-radius={5} shadow-bias={-0.0004} shadow-normalBias={0.035} shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={9} shadow-camera-bottom={-7} />
      <Ground />
      <Air lamps={LAMP_LIGHTS} bulbs={BULBS} progress={progress} />
      <Lane />
      <ShopLights progress={progress} />
      <Stars progress={progress} />
      <Kite at={[-3.9, 7.3, 0.4]} from={[-1.3, 6.46, -0.4]} />
      <Lamps xs={LAMPS} progress={progress} />
      <Skyline />
      <Shop index={0} sign="Mezvo Bags" progress={progress}><BagStall /></Shop>
      <Shop index={1} progress={progress} upstairs={false}><Observatory progress={progress} /></Shop>
      <Shop index={2} progress={progress} upstairs={false}><CrookedHouse /></Shop>
      <MapleTree at={[GAP * 2.5, 0.2, 0.6]} />
      <Shop index={3} progress={progress}><DispatchDesk /></Shop>
      <Shop index={4} progress={progress} upstairs={false} shuttered={false}><TempleGate progress={progress} index={4} /></Shop>
      <Shop index={5} progress={progress}><RobotPost /></Shop>
      <Shop index={HOME} progress={progress}><Study /></Shop>
      <Towers x={GAP * END} progress={progress} />
      {!still && <Fireworks x={GAP * END} progress={progress} />}
      <MarketFront x={GAP * MALL} progress={progress} open={(p) => openness(p, MALL)} />
      <Tap at={[GAP * END, 0, 0]} hint="Claim the plot" go={`mailto:${EMAIL}`} grow={1.02}><EmptyPlot x={0} /></Tap>
      <Tap at={[GAP * 3.5 - 0.06, 0.2, 0.72]} hint="Cutting chai" say={() => CHAI[(poured++) % CHAI.length]} grow={1.08}><ChaiCart at={[0, 0, 0]} /></Tap>
      {/* outside the market, a little left of the lamp post so it never stands in front of the name */}
      <VadaPavCart at={[GAP * 7.5 - 0.6, 0.213, 1.12]} turn={-0.1} scale={0.66} />
      {[0, 3, 5, HOME].map((i) => <Tap key={i} at={[GAP * i + (i === 3 ? -1.1 : 1.2), 6.45, -1.2]} hint="Water tank" say="Every roof in Mumbai has one. They are always black." grow={1.08}><WaterTank at={[0, 0, 0]} /></Tap>)}
      {[0, 1, 3, 5, HOME].map((i) => <Tap key={i} at={[GAP * i - 2.15, 0.2, 0.75]} hint="Water the plant" say="Watered. It says thank you." grow={1.15}><Plant at={[0, 0, 0]} leaf={i % 2 ? '#3f8f63' : '#6aa84f'} pot={i % 2 ? '#e2683c' : '#4a469c'} /></Tap>)}
      <Cat walk={WALK} progress={progress} still={still} />
      {!still && <Rickshaw />}
      <WarmUp onReady={onReady} />
    </>
  )
}

export default function StreetScene(props: SceneProps) {
  return (
    <Stage progress={props.progress} still={props.still}>
      <Scene {...props} />
    </Stage>
  )
}
