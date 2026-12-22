'use client'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { stalls } from '@/lib/projects'
import Stage, { beside, clamp, damp, smoothstep, useDrawing, type Progress, type SceneProps } from '../street/Stage'
import { StallCart } from '../street/Stalls'
import { Plant } from '../street/Outdoors'
import { Tap } from '../street/Tap'
import { random, type Point } from '../street/plan'
import { FIRST, LAST, RISEN, STEP } from './plan'

const RING = 7.2 // the stalls stand on this circle, facing the middle
const WALL = 12.5
const PILLARS = 10.4
const TURN = Math.PI / 3 // a sixth of the way round from one stall to the next
const around = (angle: number, r: number, y: number): Point => [Math.sin(angle) * r, y, -Math.cos(angle) * r]
const TEAL = '#16615a'
const MARIGOLD = '#f4c95d'

/** Where along the ring the visitor is: 0 at the first stall, 5 at the last, and in between while turning. */
const along = (p: number) => (p - FIRST) / STEP

/**
 * The camera stands near the middle and turns from stall to stall. It settles close in front of each one,
 * and between two it steps back and up a little, so the next stall slides in rather than snapping into place.
 */
function Turn({ progress, still }: { progress: Progress; still: boolean }) {
  const { camera, size } = useThree()
  const sway = useRef({ x: 0, y: 0 })
  const v = useMemo(() => ({ eye: new THREE.Vector3(), look: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3() }), [])
  useFrame(({ pointer }, delta) => {
    const p = progress.current
    const tall = !beside(size)
    const k = clamp(along(p), 0, 5)
    const i = Math.min(Math.floor(k), 4)
    const u = k - i
    // a little slower at each stall than between them, so every stall gets its moment
    const angle = (i + u * 0.35 + smoothstep(u, 0, 1) * 0.65) * TURN
    const breathe = Math.sin(u * Math.PI) ** 2
    v.eye.set(...around(angle, 1.0 - 2.4 * breathe - (tall ? 1.2 : 0), 2.15 + 1.2 * breathe + (tall ? 0.6 : 0)))
    v.look.set(...around(angle, RING, 1.6 + 0.25 * breathe))
    // arriving: in at the door, across the hall and up to the first stall
    const arrive = smoothstep(p, 0, FIRST)
    if (arrive < 1) {
      v.from.set(...around(3.5 * TURN, 11.2, tall ? 6.4 : 5.2)) // the gap between the fourth and fifth stalls, so none is in the way
      v.eye.lerpVectors(v.from, v.eye, arrive)
      v.to.set(0, 2.2, -4)
      v.look.lerpVectors(v.to, v.look, arrive)
    }
    // leaving: up past the lamp to just under the dome, the lens widening until the whole ring is in view
    const rise = smoothstep(p, LAST + 0.03, RISEN)
    if (rise > 0) {
      v.eye.lerp(v.from.set(...around(angle + Math.PI, 3.2, tall ? 19 : 17)), rise)
      v.look.lerp(v.to.set(0, 0, 0), rise)
    }
    const cam = camera as THREE.PerspectiveCamera
    const lens = Math.min(78, Math.max(32, THREE.MathUtils.radToDeg(2 * Math.atan((tall ? 0.25 : 0.53) / (size.width / size.height)))) * (1 + 0.6 * rise))
    if (Math.abs(cam.fov - lens) > 0.01) { cam.fov = lens; cam.updateProjectionMatrix() }
    if (!still) {
      sway.current.x = damp(sway.current.x, pointer.x * 0.22, 2.5, delta)
      sway.current.y = damp(sway.current.y, pointer.y * 0.12, 2.5, delta)
    }
    // sideways for the camera is across the stall it faces, not along the world's x
    camera.position.set(v.eye.x + Math.cos(angle) * sway.current.x, v.eye.y + sway.current.y, v.eye.z + Math.sin(angle) * sway.current.x)
    camera.lookAt(v.look)
  })
  return null
}

/**
 * A warm lamp over the stall you are at and one over each neighbour. Three lamps are moved round the ring
 * instead of one per stall: every light costs every pixel, and changing how many there are freezes the scroll.
 */
function StallLights({ progress }: { progress: Progress }) {
  const lamps = useRef<(THREE.PointLight | null)[]>([])
  const sky = useRef<THREE.HemisphereLight>(null)
  useFrame(() => {
    const p = progress.current
    const k = along(p)
    const here = Math.round(clamp(k, 0, 5))
    lamps.current.forEach((lamp, j) => {
      if (!lamp) return
      const at = here - 1 + j
      const off = Math.abs(k - at)
      lamp.position.set(...around(at * TURN, RING - 1.4, 3.8))
      // a lamp is dark by the time it is handed to another stall, so the handover never shows
      lamp.intensity = 22 * (1 - smoothstep(off, 0.15, 0.9)) + 5 * (1 - smoothstep(off, 1.1, 1.45))
    })
    // when the camera rises over the whole market, the hall itself brightens instead
    if (sky.current) sky.current.intensity = 1.25 + 0.9 * smoothstep(p, LAST + 0.03, RISEN)
  })
  return (
    <>
      <hemisphereLight ref={sky} args={['#ffe6c7', '#5b3f62', 1.25]} />
      {[0, 1, 2].map((j) => <pointLight key={j} ref={(l) => { lamps.current[j] = l }} color="#ffcf8f" intensity={0} distance={8} decay={1.6} />)}
    </>
  )
}

/** Polished terrazzo, with a star set into the middle and a ring of darker stone the stalls stand on. */
function Floor() {
  const stone = useDrawing(1024, 1024, (g) => {
    const rnd = random(31)
    g.fillStyle = '#eadcc8'
    g.fillRect(0, 0, 1024, 1024)
    const ring = (RING / WALL) * 512
    g.fillStyle = '#d9c4a8'
    g.beginPath(); g.arc(512, 512, ring + 70, 0, 7); g.arc(512, 512, ring - 70, 0, 7, true); g.fill()
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = ['#b4553c', '#16615a', '#f4c95d', '#8a7a8f', '#fff8ea'][Math.floor(rnd() * 5)]
      g.globalAlpha = 0.35 + rnd() * 0.4
      g.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 4, 2 + rnd() * 3)
    }
    g.globalAlpha = 1
    g.lineWidth = 6
    for (const [r, c] of [[ring + 70, TEAL], [ring - 70, TEAL], [150, MARIGOLD]] as const) { g.strokeStyle = c; g.beginPath(); g.arc(512, 512, r, 0, 7); g.stroke() }
    // a twelve-pointed star in the middle of the hall
    g.beginPath()
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const r = i % 2 ? 58 : 140
      g.lineTo(512 + Math.cos(a) * r, 512 + Math.sin(a) * r)
    }
    g.closePath()
    g.fillStyle = TEAL
    g.fill()
    g.fillStyle = MARIGOLD
    g.beginPath(); g.arc(512, 512, 44, 0, 7); g.fill()
  })
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[WALL, 96]} />
      <meshStandardMaterial map={stone} roughness={0.32} metalness={0.05} />
    </mesh>
  )
}

/** The round wall: arches all the way round, each one a lit shop window, under a painted dome with a light at the top. */
function Hall() {
  const arch = (g: CanvasRenderingContext2D, lit: boolean) => {
    g.fillStyle = lit ? '#000000' : '#e7cfb3'
    g.fillRect(0, 0, 512, 512)
    if (!lit) {
      g.fillStyle = TEAL
      g.fillRect(0, 0, 512, 46)
      g.fillStyle = '#fff1dc'
      g.fillRect(0, 46, 512, 8)
      g.fillStyle = '#7a4a3a'
      g.fillRect(0, 470, 512, 42)
    }
    const shape = (inset: number) => {
      g.beginPath()
      g.moveTo(116 + inset, 470)
      g.lineTo(116 + inset, 230)
      g.arc(256, 230, 140 - inset, Math.PI, 0)
      g.lineTo(396 - inset, 470)
      g.closePath()
    }
    if (!lit) { g.fillStyle = '#3a2c4a'; shape(0); g.fill() }
    const warm = g.createLinearGradient(0, 110, 0, 470)
    warm.addColorStop(0, '#ffe2a3')
    warm.addColorStop(1, '#e98a5a')
    g.fillStyle = warm
    shape(16)
    g.fill()
    g.strokeStyle = lit ? '#000000' : '#3a2c4a'
    g.lineWidth = 8
    g.beginPath(); g.moveTo(256, 106); g.lineTo(256, 470); g.moveTo(132, 300); g.lineTo(380, 300); g.stroke()
  }
  const plaster = useDrawing(512, 512, (g) => arch(g, false))
  const glow = useDrawing(512, 512, (g) => arch(g, true))
  for (const t of [plaster, glow]) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = 14 }
  const ceiling = useDrawing(1024, 512, (g) => {
    const rnd = random(5)
    const sky = g.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#fff0c4')
    sky.addColorStop(0.07, '#ffd58a')
    sky.addColorStop(0.16, '#33406b')
    sky.addColorStop(1, '#1c2547')
    g.fillStyle = sky
    g.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,236,190,${0.3 + rnd() * 0.6})`
      g.beginPath(); g.arc(rnd() * 1024, 90 + rnd() * 400, 0.8 + rnd() * 1.8, 0, 7); g.fill()
    }
    g.fillStyle = '#d9a441'
    for (let i = 0; i < 16; i++) g.fillRect(i * 64 - 3, 60, 6, 452)
    g.fillRect(0, 486, 1024, 26)
  })
  return (
    <>
      <mesh position={[0, 4.5, 0]}>
        <cylinderGeometry args={[WALL, WALL, 9, 128, 1, true]} />
        <meshStandardMaterial map={plaster} emissiveMap={glow} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.9} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 9, 0]}>
        <sphereGeometry args={[WALL, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial map={ceiling} side={THREE.BackSide} fog={false} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const [x, , z] = around((i + 0.5) * (Math.PI / 6), PILLARS, 0)
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 4.4, 0]} castShadow receiveShadow><cylinderGeometry args={[0.24, 0.28, 8.8, 20]} /><meshStandardMaterial color="#f3e6d0" roughness={0.6} /></mesh>
            <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.72, 0.4, 0.72]} /><meshStandardMaterial color={TEAL} roughness={0.7} /></mesh>
            <mesh position={[0, 8.75, 0]}><boxGeometry args={[0.66, 0.26, 0.66]} /><meshStandardMaterial color={TEAL} roughness={0.7} /></mesh>
          </group>
        )
      })}
    </>
  )
}

/** Strings of bulbs from the big lamp in the middle out to every pillar, the way a market dresses up for a festival. */
function Garlands() {
  const bulbs = useRef<THREE.InstancedMesh>(null)
  const { wires, spots } = useMemo(() => {
    const spots: THREE.Vector3[] = []
    const tubes = Array.from({ length: 12 }, (_, i) => {
      const end = new THREE.Vector3(...around((i + 0.5) * (Math.PI / 6), PILLARS, 8.6))
      const at = (t: number) => new THREE.Vector3(end.x * t, 8.9 + (8.6 - 8.9) * t - Math.sin(t * Math.PI) * 1.3, end.z * t)
      for (let j = 0; j < 9; j++) spots.push(at((j + 0.6) / 9.6))
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, j) => at(j / 12))), 48, 0.014, 4)
    })
    return { wires: mergeGeometries(tubes), spots }
  }, [])
  const halo = useDrawing(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,226,165,1)')
    r.addColorStop(0.3, 'rgba(255,196,110,0.4)')
    r.addColorStop(1, 'rgba(255,170,90,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
  })
  const haloSpots = useMemo(() => new THREE.BufferGeometry().setFromPoints(spots), [spots])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    spots.forEach((s, i) => bulbs.current?.setMatrixAt(i, m.makeTranslation(s.x, s.y, s.z)))
    if (bulbs.current) bulbs.current.instanceMatrix.needsUpdate = true
  }, [spots])
  const lines = ['That lamp has been on since the market opened.', 'Nobody knows who changes the bulb.', 'It is brighter than it looks from down there.']
  let said = 0
  return (
    <>
      <mesh geometry={wires}><meshBasicMaterial color="#2a2440" /></mesh>
      <instancedMesh ref={bulbs} args={[undefined, undefined, spots.length]} frustumCulled={false}><sphereGeometry args={[0.07, 10, 8]} /><meshBasicMaterial color="#ffe2a3" toneMapped={false} /></instancedMesh>
      <points geometry={haloSpots} frustumCulled={false}><pointsMaterial map={halo} size={0.7} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></points>
      <Tap at={[0, 8.9, 0]} hint="The big lamp" say={() => lines[(said++) % lines.length]} grow={1.12}>
        <mesh><sphereGeometry args={[0.42, 28, 18]} /><meshBasicMaterial color="#ffe9b8" toneMapped={false} /></mesh>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.05, 0.05, 0.6, 8]} /><meshStandardMaterial color="#2a2440" /></mesh>
      </Tap>
    </>
  )
}

/** Each stall gets a low round stage in its own colours, with a plant between every two. */
function Stalls() {
  return (
    <>
      {stalls.map((s, i) => {
        const a = i * TURN
        return (
          <group key={s.slug}>
            <mesh position={around(a, RING, 0.06)} receiveShadow><cylinderGeometry args={[1.75, 1.8, 0.12, 48]} /><meshStandardMaterial color="#f3e6d0" roughness={0.5} /></mesh>
            <mesh position={around(a, RING, 0.125)} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.55, 1.72, 48]} /><meshStandardMaterial color={s.trim} roughness={0.5} /></mesh>
            <StallCart stall={s} at={around(a, RING, 0.12)} turn={-a} scale={1.15} />
            <Tap at={around(a + TURN / 2, RING + 1.6, 0)} hint="Water the plant" say="Watered. It grows towards the big lamp." grow={1.15}>
              <group scale={1.35}><Plant at={[0, 0, 0]} leaf={i % 2 ? '#3f8f63' : '#6aa84f'} pot={i % 2 ? '#e2683c' : '#4a469c'} /></group>
            </Tap>
          </group>
        )
      })}
    </>
  )
}

/** Prepares every surface before the walk, so nothing has to be made halfway round the ring, then hands over. */
function Ready({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const { material } = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
      if (material?.map) gl.initTexture(material.map)
    })
    // one frame with everything in it, the stalls behind the camera included
    const culled: THREE.Object3D[] = []
    scene.traverse((o) => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false } })
    gl.render(scene, camera)
    for (const o of culled) o.frustumCulled = true
    gl.shadowMap.autoUpdate = false
  }, [gl, scene, camera])
  const seen = useRef(0)
  const odd = useRef(false)
  useFrame(() => {
    if (++seen.current === 3) onReady()
    // shadows are redrawn every other frame, which nobody can see and phones are grateful for
    if ((odd.current = !odd.current)) gl.shadowMap.needsUpdate = true
  })
  return null
}

function Scene({ progress, still, onReady }: SceneProps) {
  const detail = innerWidth < 800 ? 1024 : 2048
  return (
    <>
      <fog attach="fog" args={['#2a2140', 22, 58]} />
      <Turn progress={progress} still={still} />
      <directionalLight position={[3, 20, 5]} color="#ffe2b8" intensity={1.5} castShadow shadow-mapSize={[detail, detail]} shadow-radius={4} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={13} shadow-camera-bottom={-13} />
      <StallLights progress={progress} />
      <Floor />
      <Hall />
      <Garlands />
      <Stalls />
      <Ready onReady={onReady} />
    </>
  )
}

export default function MallScene(props: SceneProps) {
  return (
    <Stage progress={props.progress} still={props.still}>
      <Scene {...props} />
    </Stage>
  )
}
