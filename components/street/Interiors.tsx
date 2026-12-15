'use client'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { damp, font, smoothstep, useDrawing, type Progress } from './Stage'
import { Wall, Window } from './Facade'
import { centre, type Point } from './plan'

export function Mat({ color, rough = 0.8, glow = 0 }: { color: string; rough?: number; glow?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} emissive={glow ? color : '#000000'} emissiveIntensity={glow} />
}

export function Box({ at, size, color, turn, shadow = true }: { at: Point; size: Point; color: string; turn?: Point; shadow?: boolean }) {
  return (
    <mesh position={at} rotation={turn} castShadow={shadow} receiveShadow>
      <boxGeometry args={size} />
      <Mat color={color} />
    </mesh>
  )
}

function Counter({ front, top }: { front: string; top: string }) {
  return (
    <>
      <Box at={[0, 0.6, -0.4]} size={[3.7, 0.9, 0.7]} color={front} />
      <Box at={[0, 1.09, -0.37]} size={[3.95, 0.09, 0.85]} color={top} />
    </>
  )
}

/** A crooked upstairs, a chimney that smokes and a counter of houses looking for owners. */
export function CrookedHouse() {
  const sale = useDrawing(256, 136, (g) => {
    g.fillStyle = '#c9264f'
    g.fillRect(0, 0, 256, 136)
    g.fillStyle = '#fff8ea'
    g.textAlign = 'center'
    g.font = `800 58px ${font()}`
    g.fillText('FOR', 128, 60)
    g.fillText('SALE', 128, 116)
  })
  const smoke = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    smoke.current?.children.forEach((puff, i) => {
      const t = (clock.elapsedTime * 0.22 + i / 5) % 1
      puff.position.set(Math.sin(t * 5 + i) * 0.16 + t * 0.5, t * 2.1, 0)
      puff.scale.setScalar(Math.sin(t * Math.PI) * (0.5 + t))
    })
  })
  return (
    <>
      <group position={[0, 3.82, -1.1]} rotation={[0, 0, 0.055]}>
        <Wall at={[0, 1.05, 0]} size={[4.3, 2.1, 2.3]} color="#9ed0ae" />
        <mesh position={[0, 2.75, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.72]} castShadow><coneGeometry args={[3.35, 1.5, 4]} /><Mat color="#b5432f" /></mesh>
        {([[-1.25, 'plant', 0.05], [0.05, 'reader', -0.06], [1.35, 'bright', 0.04]] as const).map(([x, kind, turn], i) => <Window key={x} at={[x, 1.08 + (i % 2) * 0.1, 1.17]} kind={kind} turn={[0, 0, turn]} scale={0.78} />)}
        <Box at={[1.25, 3.05, 0]} size={[0.42, 1.2, 0.42]} color="#7d3527" turn={[0, 0, -0.09]} />
        <group ref={smoke} position={[1.32, 3.7, 0]}>
          {Array.from({ length: 5 }, (_, i) => <mesh key={i}><icosahedronGeometry args={[0.2, 1]} /><meshStandardMaterial color="#e6dcea" transparent opacity={0.6} /></mesh>)}
        </group>
      </group>
      <Counter front="#2d6b52" top="#f3e3c3" />
      {([[-1.25, '#f0b429', 1], [-0.2, '#e2683c', 1.25], [0.95, '#5fb0e8', 0.9]] as const).map(([x, c, s]) => (
        <group key={c} position={[x, 1.13, -0.4]} scale={s}>
          <Box at={[0, 0.2, 0]} size={[0.5, 0.4, 0.42]} color="#fff4e2" />
          <mesh position={[0, 0.54, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.43, 0.32, 4]} /><Mat color={c} /></mesh>
          <mesh position={[0, 0.17, 0.215]}><planeGeometry args={[0.12, 0.2]} /><meshBasicMaterial color="#8a4a2b" /></mesh>
          <mesh position={[0.15, 0.24, 0.215]}><planeGeometry args={[0.1, 0.1]} /><meshBasicMaterial color="#ffd27a" /></mesh>
        </group>
      ))}
      <Box at={[1.6, 1.55, -0.4]} size={[0.05, 0.86, 0.05]} color="#5c3b26" />
      <Box at={[1.6, 1.84, -0.36]} size={[0.66, 0.36, 0.04]} color="#c9264f" />
      <mesh position={[1.6, 1.84, -0.335]}><planeGeometry args={[0.64, 0.34]} /><meshStandardMaterial map={sale} roughness={0.8} /></mesh>
    </>
  )
}

export function MapleTree({ at }: { at: Point }) {
  return (
    <group position={at}>
      <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.09, 0.15, 2.2, 8]} /><Mat color="#5c3b34" /></mesh>
      {([[0, 2.75, 0, 0.72, '#d9482b'], [-0.5, 2.3, 0.1, 0.5, '#e8742c'], [0.5, 2.38, -0.05, 0.54, '#c93328'], [0.1, 3.3, 0, 0.46, '#f09a3a']] as const).map(([x, y, z, r, c]) => (
        <mesh key={c} position={[x, y, z]} castShadow><icosahedronGeometry args={[r, 1]} /><meshStandardMaterial color={c} flatShading roughness={0.9} /></mesh>
      ))}
    </group>
  )
}

// where a box can be: inside the left hatch, waiting, under the stamp, approved, inside the right hatch
const PLACES = [-1.84, -0.92, 0, 0.92, 1.84]
const BEAT = 2.6 // seconds from one box to the next
const MOVE = 0.4 // share of the beat the belt spends moving
const TOUCH = 0.6 // the moment the stamp meets the box

/** The belt brings one box at a time to the stamp, waits for its yes, and moves on. */
export function DispatchDesk() {
  const boxes = useRef<THREE.Group>(null)
  const stamp = useRef<THREE.Group>(null)
  const mark = useDrawing(256, 150, (g) => {
    g.strokeStyle = g.fillStyle = '#0f6b3f'
    g.lineWidth = 13
    g.strokeRect(12, 12, 232, 126)
    g.textAlign = 'center'
    g.font = `800 96px ${font()}`
    g.fillText('YES', 128, 109)
  })
  const card = useDrawing(64, 64, (g) => {
    g.fillStyle = '#c98f57'
    g.fillRect(0, 0, 64, 64)
    g.fillStyle = '#e5b982'
    g.fillRect(26, 0, 12, 64)
  })
  useFrame(({ clock }) => {
    const beats = clock.elapsedTime / BEAT
    const turn = Math.floor(beats)
    const now = beats - turn
    const gone = smoothstep(now, 0, MOVE)
    boxes.current?.children.forEach((box, i) => {
      const place = (turn + i) % PLACES.length
      box.position.x = place === 0 ? PLACES[0] : PLACES[place - 1] + (PLACES[place] - PLACES[place - 1]) * gone
      box.children[1].visible = place > 2 || (place === 2 && now >= TOUCH)
    })
    if (stamp.current) {
      // down in front of the waiting box, forward onto it, back, and up out of the way
      const down = smoothstep(now, MOVE, TOUCH - 0.07) * (1 - smoothstep(now, TOUCH + 0.09, 0.9))
      const press = smoothstep(now, TOUCH - 0.07, TOUCH) * (1 - smoothstep(now, TOUCH + 0.02, TOUCH + 0.09))
      stamp.current.position.set(0, 2.06 - down * 0.65, 0.07 - press * 0.2)
    }
  })
  return (
    <>
      {[1.5, 2.15].map((y) => <Box key={y} at={[0, y, -2]} size={[4.1, 0.07, 0.5]} color="#8a5a3c" />)}
      {([[-1.7, 1.75, 0.42], [-1.15, 1.71, 0.34], [0.95, 1.76, 0.44], [1.6, 1.73, 0.38], [-1.45, 2.4, 0.4], [1.2, 2.38, 0.38]] as const).map(([x, y, s]) => <Box key={x} at={[x, y, -1.98]} size={[s * 1.15, s, 0.4]} color={x > 0 ? '#c98f57' : '#b87d48'} />)}
      <Counter front="#236b73" top="#e9f6ee" />
      <Box at={[0, 1.17, -0.37]} size={[3.9, 0.08, 0.6]} color="#2b2745" />
      {/* hatches the boxes come out of and go into */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.86, 1.5, -0.37]}>
          <Box at={[0, 0, 0]} size={[0.56, 0.66, 0.64]} color="#f0b429" />
          <Box at={[0, 0.36, 0]} size={[0.62, 0.07, 0.7]} color="#2b2745" />
          <Box at={[side * -0.285, -0.05, 0]} size={[0.02, 0.5, 0.52]} color="#2b2745" />
        </group>
      ))}
      <group ref={boxes} position={[0, 1.41, -0.37]}>
        {PLACES.map((x) => (
          <group key={x}>
            <mesh castShadow><boxGeometry args={[0.44, 0.4, 0.4]} /><meshStandardMaterial map={card} roughness={0.9} /></mesh>
            <mesh position={[0, 0, 0.203]} visible={false}><planeGeometry args={[0.35, 0.205]} /><meshStandardMaterial map={mark} transparent roughness={0.9} /></mesh>
          </group>
        ))}
      </group>
      {/* the stamp faces the box; its arm goes up into the ceiling */}
      <group ref={stamp} position={[0, 2.06, 0.07]}>
        <mesh position={[0, 0, -0.08]}><boxGeometry args={[0.39, 0.24, 0.03]} /><Mat color="#0f6b3f" /></mesh>
        <mesh position={[0, 0, -0.035]} castShadow><boxGeometry args={[0.46, 0.31, 0.07]} /><Mat color="#f3e3c3" rough={0.45} /></mesh>
        <mesh position={[0, 0, 0.03]}><cylinderGeometry args={[0.1, 0.1, 0.07, 20]} /><Mat color="#c9264f" rough={0.35} /></mesh>
        <mesh position={[0, 0.68, 0.01]} castShadow><boxGeometry args={[0.07, 1.4, 0.07]} /><Mat color="#8b8299" rough={0.4} /></mesh>
      </group>
    </>
  )
}

/** Two gold doors that swing open as you arrive, with marigolds and lamps behind them. */
export function TempleGate({ progress, index }: { progress: Progress; index: number }) {
  const outer = useRef<(THREE.Group | null)[]>([])
  const inner = useRef<(THREE.Group | null)[]>([])
  const seal = useRef<THREE.Group>(null)
  // each door is two panels, and each panel shows its own half of the picture
  const [near, far] = useMemo(() => [0, 1].map((half) => {
    const g = new THREE.BoxGeometry(1.06, 2.5, 0.07).translate(0.53, 0, 0)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + half) / 2)
    return g
  }), [])
  const flowers = useRef<THREE.InstancedMesh>(null)
  const flames = useRef<THREE.Group>(null)
  const face = useDrawing(512, 1000, (g) => {
    g.fillStyle = '#d99a2b'
    g.fillRect(0, 0, 512, 1000)
    g.strokeStyle = '#8f5a10'
    g.lineWidth = 9
    g.strokeRect(34, 34, 444, 932)
    // half a lotus on each door, so the two meet in the middle
    for (let r = 90; r <= 400; r += 62) { g.beginPath(); g.arc(512, 500, r, 0, Math.PI * 2); g.stroke() }
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2
      g.beginPath()
      g.ellipse(512 + Math.cos(t) * 245, 500 + Math.sin(t) * 245, 88, 24, t, 0, Math.PI * 2)
      g.stroke()
    }
  })
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    for (let i = 0; i < 64; i++) {
      const t = i / 63
      m.position.set(-2.1 + t * 4.2, 2.66 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.34, 0.32)
      m.updateMatrix()
      flowers.current?.setMatrixAt(i, m.matrix)
      flowers.current?.setColorAt(i, new THREE.Color(i % 3 ? '#ff8a1f' : '#ffc93c'))
    }
    if (flowers.current) {
      flowers.current.instanceMatrix.needsUpdate = true
      if (flowers.current.instanceColor) flowers.current.instanceColor.needsUpdate = true
    }
  }, [])
  useFrame(({ clock }) => {
    const p = progress.current
    // the seal is pressed first, then the doors fold back against their posts
    const tapped = smoothstep(p, centre(index) - 0.085, centre(index) - 0.07)
    const open = smoothstep(p, centre(index) - 0.07, centre(index) - 0.01) * 1.48
    for (const d of outer.current) if (d) d.rotation.y = -open
    for (const d of inner.current) if (d) d.rotation.y = open * 2
    if (seal.current) {
      seal.current.visible = tapped < 0.99
      seal.current.scale.setScalar(1 - tapped)
    }
    flames.current?.children.forEach((f, i) => f.scale.setScalar(1 + Math.sin(clock.elapsedTime * 9 + i * 2.4) * 0.14))
  })
  const gold = <meshStandardMaterial map={face} metalness={0.35} roughness={0.42} side={THREE.DoubleSide} emissive="#7a4300" emissiveIntensity={0.35} />
  return (
    <>
      {[-1, 1].map((side, i) => (
        <group key={side} scale={[-side, 1, 1]} position={[side * 2.12, 1.42, 0.14]}>
          <group ref={(g) => { outer.current[i] = g }}>
            <mesh geometry={near} castShadow>{gold}</mesh>
            <group ref={(g) => { inner.current[i] = g }} position={[1.06, 0, 0]}><mesh geometry={far} castShadow>{gold}</mesh></group>
          </group>
        </group>
      ))}
      <group ref={seal} position={[0, 1.42, 0.22]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.3, 0.32, 0.1, 36]} /><Mat color="#a81f43" rough={0.4} /></mesh>
        <mesh position={[0, 0, 0.05]}><torusGeometry args={[0.2, 0.025, 10, 32]} /><Mat color="#ffc93c" rough={0.35} /></mesh>
        <mesh position={[0, 0, 0.06]}><circleGeometry args={[0.1, 24]} /><Mat color="#ffc93c" rough={0.35} /></mesh>
      </group>
      <instancedMesh ref={flowers} args={[undefined, undefined, 64]}><icosahedronGeometry args={[0.095, 1]} /><meshStandardMaterial roughness={0.9} /></instancedMesh>
      {[0, 1, 2].map((i) => <mesh key={i} position={[0, 4.1 + i * 0.72, -1.15]} castShadow receiveShadow><cylinderGeometry args={[1.5 - i * 0.48, 1.85 - i * 0.45, 0.72, 8]} /><Mat color={i % 2 ? '#e9b54a' : '#f3c667'} rough={0.5} /></mesh>)}
      <mesh position={[0, 6.2, -1.15]} castShadow><sphereGeometry args={[0.3, 24, 16]} /><meshStandardMaterial color="#ffc93c" metalness={0.5} roughness={0.3} /></mesh>
      <mesh position={[0, 6.62, -1.15]}><coneGeometry args={[0.09, 0.5, 12]} /><meshStandardMaterial color="#ffc93c" metalness={0.5} roughness={0.3} /></mesh>
      {[0, 1, 2].map((i) => <Box key={i} at={[0, 0.3 + i * 0.28, -0.9 - i * 0.35]} size={[3.4 - i * 0.5, 0.3, 0.5]} color={i % 2 ? '#c9264f' : '#a81f43'} />)}
      {[-1.2, -0.6, 0, 0.6, 1.2].map((x) => <mesh key={x} position={[x, 0.5, -0.82]} castShadow><cylinderGeometry args={[0.13, 0.07, 0.1, 16]} /><Mat color="#8a4a2b" /></mesh>)}
      <group ref={flames}>{[-1.2, -0.6, 0, 0.6, 1.2].map((x) => <mesh key={x} position={[x, 0.65, -0.82]}><coneGeometry args={[0.05, 0.2, 10]} /><meshBasicMaterial color="#ffe08a" toneMapped={false} /></mesh>)}</group>
      <mesh position={[0, 1.75, -2.1]}><circleGeometry args={[0.78, 48]} /><meshStandardMaterial color="#ffc93c" emissive="#ff9d2e" emissiveIntensity={0.9} /></mesh>
    </>
  )
}

/** Three robots at their desk. They draft, then look at you for permission. */
export function RobotPost() {
  const heads = useRef<(THREE.Group | null)[]>([])
  const arm = useRef<THREE.Group>(null)
  useFrame(({ clock, pointer }, delta) => {
    heads.current.forEach((h, i) => {
      if (!h) return
      h.rotation.y = damp(h.rotation.y, pointer.x * 0.6 - (i - 1) * 0.2, 4, delta)
      h.position.y = 0.66 + Math.abs(Math.sin(clock.elapsedTime * 1.6 + i * 1.3)) * 0.035
    })
    if (arm.current) arm.current.rotation.z = 0.5 + Math.sin(clock.elapsedTime * 2.2) * 0.25
  })
  const post = useDrawing(1000, 282, (g) => {
    g.fillStyle = '#8a4f74'
    g.fillRect(0, 0, 1000, 282)
    for (let y = 0; y < 3; y++) for (let x = 0; x < 10; x++) {
      g.fillStyle = '#5a2c4b'
      g.fillRect(x * 100 + 6, y * 94 + 6, 88, 82)
      if ((x * 7 + y * 5) % 4 === 0) continue // not everyone has written back
      g.fillStyle = '#fff4e2'
      g.fillRect(x * 100 + 18, y * 94 + 40, 64, 44)
      g.strokeStyle = '#c9a3b8'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(x * 100 + 18, y * 94 + 40)
      g.lineTo(x * 100 + 50, y * 94 + 64)
      g.lineTo(x * 100 + 82, y * 94 + 40)
      g.stroke()
    }
  })
  const button = useDrawing(512, 160, (g) => {
    g.fillStyle = '#fff4e2'
    g.fillRect(0, 0, 512, 160)
    g.fillStyle = '#231f1c'
    g.textAlign = 'center'
    g.font = `800 82px ${font()}`
    g.fillText('ASK FIRST', 256, 108)
  })
  return (
    <>
      <Counter front="#8a2f63" top="#f7dbe9" />
      {['#7fd1c7', '#ffc24a', '#8d9cf2'].map((c, i) => (
        <group key={c} position={[-1.2 + i * 0.98, 1.13, -0.5]} scale={0.84}>
          <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.46, 0.4, 0.34]} /><Mat color={c} rough={0.4} /></mesh>
          <mesh position={[0, 0.44, 0]}><cylinderGeometry args={[0.07, 0.09, 0.16, 14]} /><Mat color="#2b2745" /></mesh>
          <group ref={(g) => { heads.current[i] = g }} position={[0, 0.66, 0]}>
            <mesh castShadow><boxGeometry args={[0.58, 0.42, 0.4]} /><Mat color={c} rough={0.4} /></mesh>
            <mesh position={[0, 0, 0.205]}><planeGeometry args={[0.46, 0.27]} /><meshBasicMaterial color="#1c1830" /></mesh>
            {[-0.11, 0.11].map((x) => <mesh key={x} position={[x, 0.02, 0.212]}><circleGeometry args={[0.05, 20]} /><meshBasicMaterial color="#b8ffe9" toneMapped={false} /></mesh>)}
            <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.014, 0.014, 0.2, 6]} /><Mat color="#2b2745" /></mesh>
            <mesh position={[0, 0.42, 0]}><sphereGeometry args={[0.05, 12, 8]} /><Mat color="#ff5a4d" glow={0.8} /></mesh>
          </group>
          {i === 2 && (
            <group ref={arm} position={[0.24, 0.3, 0.05]}>
              <mesh position={[0.18, 0, 0]}><boxGeometry args={[0.36, 0.07, 0.07]} /><Mat color="#2b2745" /></mesh>
              <mesh position={[0.46, 0.06, 0.02]} castShadow><boxGeometry args={[0.34, 0.23, 0.02]} /><Mat color="#fffaf0" /></mesh>
              <mesh position={[0.46, 0.06, 0.035]}><circleGeometry args={[0.04, 16]} /><meshBasicMaterial color="#c93328" /></mesh>
            </group>
          )}
        </group>
      ))}
      <mesh position={[-0.75, 0.64, -0.04]}><planeGeometry args={[1.7, 0.53]} /><meshStandardMaterial map={button} roughness={0.8} /></mesh>
      <mesh position={[0, 1.72, -2.18]}><planeGeometry args={[3.9, 1.1]} /><meshStandardMaterial map={post} roughness={0.9} /></mesh>
    </>
  )
}

/** The last plot on the street: bamboo, a rope and an invitation. */
export function EmptyPlot({ x }: { x: number }) {
  const sign = useDrawing(1024, 420, (g) => {
    g.fillStyle = '#fff4e2'
    g.fillRect(0, 0, 1024, 420)
    g.strokeStyle = '#a81f43'
    g.lineWidth = 16
    g.strokeRect(22, 22, 980, 376)
    g.fillStyle = '#231f1c'
    g.textAlign = 'center'
    g.font = `800 158px ${font()}`
    g.fillText('Your shop', 512, 190)
    g.fillStyle = '#a81f43'
    g.fillText('here', 512, 336)
  })
  const pole = '#c79a55'
  return (
    <group position={[x, 0, 0]}>
      {[-2.2, 2.2].map((px) => [0.1, -2.2].map((pz) => <Box key={`${px}${pz}`} at={[px, 2.1, pz]} size={[0.12, 4.2, 0.12]} color={pole} />))}
      {[1.5, 3.1, 4.1].map((y) => <Box key={y} at={[0, y, -2.2]} size={[4.8, 0.1, 0.1]} color={pole} />)}
      {[3.1, 4.1].map((y) => <Box key={y} at={[0, y, 0.1]} size={[4.8, 0.1, 0.1]} color={pole} />)}
      <Box at={[0, 3.6, -1.05]} size={[4.6, 0.06, 0.1]} color={pole} turn={[0, 0.45, 0]} />
      <group position={[0, 2.35, 0.2]}>
        <Box at={[0, 0, -0.04]} size={[3.5, 1.46, 0.07]} color="#8a4a2b" />
        <mesh><planeGeometry args={[3.35, 1.37]} /><meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.8} /></mesh>
        {[-1.2, 1.2].map((sx) => <Box key={sx} at={[sx, 0.74, -0.04]} size={[0.03, 0.12, 0.03]} color="#e8dcc4" />)}
      </group>
      {([[-1.5, 0.36, -0.6, 0.5], [-1.0, 0.31, -0.2, 0.4], [1.5, 0.41, -0.5, 0.6]] as const).map(([bx, by, bz, s]) => <Box key={bx} at={[bx, by, bz]} size={[s * 1.3, s, s]} color="#b4553c" turn={[0, bx, 0]} />)}
    </group>
  )
}

export const ROUNDED_BAG = new RoundedBoxGeometry(0.46, 0.5, 0.2, 3, 0.07)
