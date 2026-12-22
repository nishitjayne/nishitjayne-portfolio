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

/** A gabled upstairs with three level windows, a chimney that smokes and a counter of houses looking for owners. */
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
      <group position={[0, 3.82, -1.1]}>
        <Wall at={[0, 1.05, 0]} size={[4.3, 2.1, 2.3]} color="#9ed0ae" />
        <mesh position={[0, 2.75, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.72]} castShadow><coneGeometry args={[3.35, 1.5, 4]} /><Mat color="#b5432f" /></mesh>
        {([[-1.3, 'plant'], [0, 'reader'], [1.3, 'bright']] as const).map(([x, kind]) => <Window key={x} at={[x, 1.1, 1.17]} kind={kind} scale={0.78} />)}
        <Box at={[1.25, 3.05, 0]} size={[0.42, 1.2, 0.42]} color="#7d3527" />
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

// the trunk tapers from the face down, then curls to his left, towards the modaks in his left hand
const TRUNK_PATH = new THREE.CatmullRomCurve3([[0, 0.96, 0.2], [0, 0.84, 0.27], [0.01, 0.71, 0.29], [0.06, 0.6, 0.27], [0.14, 0.55, 0.23], [0.2, 0.59, 0.19]].map(([x, y, z]) => new THREE.Vector3(x, y, z)))
const TRUNK = Array.from({ length: 16 }, (_, i) => ({ at: TRUNK_PATH.getPoint(i / 15).toArray() as Point, r: 0.072 - (i / 15) * 0.042 }))

// the arched halo behind him, a prabhavali: a maroon panel, a gold rim, and gold flames round the arch
const ARCH = (() => {
  const shape = new THREE.Shape()
  shape.moveTo(-0.62, 0)
  shape.lineTo(-0.62, 0.9)
  shape.absarc(0, 0.9, 0.62, Math.PI, 0, true)
  shape.lineTo(0.62, 0)
  shape.closePath()
  return new THREE.ShapeGeometry(shape, 32)
})()
const FLAMES = Array.from({ length: 13 }, (_, i) => {
  const a = Math.PI - (i / 12) * Math.PI
  return { at: [Math.cos(a) * 0.68, 0.9 + Math.sin(a) * 0.68, 0] as Point, turn: a - Math.PI / 2 }
})

/**
 * Ganpati Bappa as a painted murti, the way Mumbai's idols look: glossy painted skin, painted eyes, a jewelled gold
 * crown, a yellow pitambar and maroon shawl, gold necklaces, armlets and bangles, four hands (axe, noose, blessing,
 * modaks), seated on a red cushion on a gold throne, with a prabhavali behind and Mooshak at his feet.
 */
function Ganpati() {
  const skin = <meshStandardMaterial color="#f4a27f" roughness={0.3} emissive="#8a3414" emissiveIntensity={0.1} />
  const gold = <meshStandardMaterial color="#ffc23d" metalness={0.45} roughness={0.28} emissive="#6b4300" emissiveIntensity={0.3} />
  const silk = <meshStandardMaterial color="#f5b301" roughness={0.35} emissive="#7a4a00" emissiveIntensity={0.18} />
  const maroon = <meshStandardMaterial color="#8a1028" roughness={0.45} />
  const ink = <meshBasicMaterial color="#1d1220" />
  return (
    <group position={[0, 0.73, -1.28]} scale={0.84}>
      {/* the throne and its cushion */}
      <mesh position={[0, 0.08, -0.02]} castShadow><boxGeometry args={[0.96, 0.16, 0.58]} />{gold}</mesh>
      <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.84, 0.08, 0.5]} /><meshStandardMaterial color="#a3122a" roughness={0.6} /></mesh>
      {/* the prabhavali */}
      <group position={[0, 0.16, -0.3]}>
        <mesh geometry={ARCH}><meshStandardMaterial color="#6e0b1f" roughness={0.5} emissive="#3a0410" emissiveIntensity={0.4} /></mesh>
        <mesh position={[0, 0.9, 0.01]}><torusGeometry args={[0.62, 0.035, 8, 48, Math.PI]} />{gold}</mesh>
        {[-0.62, 0.62].map((x) => <mesh key={x} position={[x, 0.45, 0.01]}><boxGeometry args={[0.07, 0.9, 0.05]} />{gold}</mesh>)}
        {FLAMES.map(({ at, turn }, i) => <mesh key={i} position={at} rotation={[0, 0, turn]}><coneGeometry args={[0.045, 0.13, 8]} />{gold}</mesh>)}
      </group>
      {/* seated in yellow silk, a maroon shawl over one shoulder, a gold chain at the waist */}
      {/* folded legs: two knees and a lap in silk, a maroon border along the hem */}
      {[-1, 1].map((side) => <mesh key={side} position={[side * 0.2, 0.3, 0.13]} scale={[0.18, 0.1, 0.17]} castShadow><sphereGeometry args={[1, 24, 16]} />{silk}</mesh>)}
      <mesh position={[0, 0.31, 0.06]} scale={[0.3, 0.11, 0.24]}><sphereGeometry args={[1, 24, 16]} />{silk}</mesh>
      <mesh position={[0, 0.25, 0.16]} rotation={[Math.PI / 2, 0, 0]} scale={[1.25, 0.7, 1]}><torusGeometry args={[0.26, 0.016, 8, 40, Math.PI]} />{maroon}</mesh>
      <mesh position={[0, 0.52, 0.03]} castShadow><sphereGeometry args={[0.26, 32, 24]} />{skin}</mesh>
      <mesh position={[0, 0.45, 0.03]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.7]}><torusGeometry args={[0.245, 0.014, 8, 40]} />{gold}</mesh>
      <mesh position={[0, 0.74, -0.01]} scale={[1.05, 0.9, 0.85]} castShadow><sphereGeometry args={[0.21, 32, 24]} />{skin}</mesh>
      <mesh position={[-0.02, 0.7, 0.06]} rotation={[0.3, 0.1, 0.75]} scale={[1, 1, 0.55]}><torusGeometry args={[0.22, 0.032, 10, 40, Math.PI * 0.9]} />{maroon}</mesh>
      {/* necklaces, and a marigold garland down to the belly */}
      {[0.12, 0.17].map((r, i) => <mesh key={r} position={[0, 0.84 - i * 0.02, 0.1]} rotation={[0.35, 0, Math.PI]}><torusGeometry args={[r, 0.013, 8, 32, Math.PI]} />{gold}</mesh>)}
      {Array.from({ length: 15 }, (_, i) => {
        const a = Math.PI + (i / 14) * Math.PI
        return <mesh key={i} position={[Math.cos(a) * 0.2, 0.86 + Math.sin(a) * 0.3, 0.13 + Math.abs(Math.sin(a)) * 0.13]}><icosahedronGeometry args={[0.04, 1]} /><meshStandardMaterial color={i % 2 ? '#ff8a1f' : '#ffd23f'} roughness={0.85} /></mesh>
      })}
      {/* the head: a domed brow, great ears edged in gold, painted eyes and brows, and a sindoor tilak */}
      <mesh position={[0, 1.0, 0]} scale={[1, 1.05, 0.95]} castShadow><sphereGeometry args={[0.22, 36, 28]} />{skin}</mesh>
      <mesh position={[0, 1.1, -0.03]}><sphereGeometry args={[0.17, 28, 20]} />{skin}</mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.3, 0.98, -0.07]} rotation={[0, side * 0.32, side * 0.08]}>
          <mesh position={[0, 0, -0.006]} scale={[0.215, 0.245, 0.025]}><sphereGeometry args={[1, 28, 20]} />{gold}</mesh>
          <mesh scale={[0.2, 0.23, 0.032]} castShadow><sphereGeometry args={[1, 28, 20]} />{skin}</mesh>
          <mesh position={[side * 0.015, -0.01, 0.012]} scale={[0.14, 0.17, 0.025]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#f7b7a3" roughness={0.35} /></mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.078, 1.035, 0.198]} rotation={[0, side * 0.36, side * -0.12]}>
          <mesh scale={[0.06, 0.024, 0.01]}><sphereGeometry args={[1, 20, 12]} />{ink}</mesh>
          <mesh position={[0, 0, 0.006]} scale={[0.049, 0.016, 0.008]}><sphereGeometry args={[1, 20, 12]} /><meshBasicMaterial color="#fffaf0" /></mesh>
          <mesh position={[side * -0.01, 0, 0.012]}><circleGeometry args={[0.013, 16]} />{ink}</mesh>
          <mesh position={[0, 0.045, 0]} rotation={[0, 0, Math.PI * 0.08 * side]}><torusGeometry args={[0.05, 0.006, 6, 20, Math.PI * 0.8]} />{ink}</mesh>
        </group>
      ))}
      <mesh position={[0, 1.15, 0.19]} rotation={[-0.35, 0, 0]} scale={[0.018, 0.055, 0.01]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#d7192e" roughness={0.3} /></mesh>
      <mesh position={[0, 1.1, 0.205]}><circleGeometry args={[0.014, 14]} /><meshBasicMaterial color="#ffd23f" /></mesh>
      {TRUNK.map(({ at, r }, i) => <mesh key={i} position={at} castShadow={i % 3 === 0}><sphereGeometry args={[r, 18, 12]} />{skin}</mesh>)}
      {/* one whole tusk on his right, the broken one on his left */}
      <mesh position={[-0.085, 0.86, 0.2]} rotation={[1.25, 0, 0.45]}><coneGeometry args={[0.022, 0.14, 12]} /><meshStandardMaterial color="#fffaf0" roughness={0.3} /></mesh>
      <mesh position={[0.08, 0.88, 0.2]} rotation={[1.3, 0, -0.4]}><cylinderGeometry args={[0.015, 0.022, 0.04, 10]} /><meshStandardMaterial color="#fffaf0" roughness={0.3} /></mesh>
      {/* the crown: three gold tiers, a jewelled crest at the front, flares at the sides, a finial on top */}
      <mesh position={[0, 1.22, -0.02]} castShadow><cylinderGeometry args={[0.165, 0.175, 0.08, 32]} />{gold}</mesh>
      <mesh position={[0, 1.33, -0.02]} castShadow><cylinderGeometry args={[0.125, 0.16, 0.14, 32]} />{gold}</mesh>
      <mesh position={[0, 1.46, -0.02]} castShadow><cylinderGeometry args={[0.085, 0.12, 0.12, 32]} />{gold}</mesh>
      <mesh position={[0, 1.57, -0.02]}><coneGeometry args={[0.07, 0.12, 24]} />{gold}</mesh>
      <mesh position={[0, 1.65, -0.02]}><sphereGeometry args={[0.035, 16, 12]} />{gold}</mesh>
      <mesh position={[0, 1.32, 0.12]} rotation={[-0.2, 0, 0]} scale={[1, 1.3, 0.25]}><coneGeometry args={[0.085, 0.24, 4]} />{gold}</mesh>
      {[-1, 1].map((side) => <mesh key={side} position={[side * 0.17, 1.3, -0.02]} rotation={[0, 0, side * -0.5]} scale={[0.03, 0.09, 0.07]}><sphereGeometry args={[1, 16, 12]} />{gold}</mesh>)}
      {[['#d7192e', 0, 1.31, 0.165, 0.028], ['#1f9e6b', -0.07, 1.22, 0.16, 0.016], ['#1f9e6b', 0.07, 1.22, 0.16, 0.016], ['#d7192e', -0.12, 1.22, 0.11, 0.014], ['#d7192e', 0.12, 1.22, 0.11, 0.014]].map(([c, x, y, z, r]) => (
        <mesh key={`${x}${y}`} position={[x as number, y as number, z as number]}><sphereGeometry args={[r as number, 14, 10]} /><meshStandardMaterial color={c as string} roughness={0.12} metalness={0.1} /></mesh>
      ))}
      {/* upper hands, raised: an axe in his right, a noose in his left, gold armlets on both arms */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.2, 0.82, -0.08]} rotation={[0, 0, side * -0.7]}>
          <mesh position={[0, 0.15, 0]} castShadow><capsuleGeometry args={[0.046, 0.22, 6, 12]} />{skin}</mesh>
          <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.05, 0.012, 8, 20]} />{gold}</mesh>
          <mesh position={[0, 0.3, 0]}><sphereGeometry args={[0.05, 14, 10]} />{skin}</mesh>
          {side < 0 ? (
            <group position={[0, 0.36, 0.02]} rotation={[0, 0, 0.7]}>
              <mesh><cylinderGeometry args={[0.01, 0.01, 0.3, 8]} />{gold}</mesh>
              <mesh position={[0.04, 0.12, 0]}><boxGeometry args={[0.08, 0.07, 0.012]} />{gold}</mesh>
            </group>
          ) : (
            <mesh position={[0, 0.37, 0.02]} rotation={[0.3, 0, 0]}><torusGeometry args={[0.05, 0.01, 8, 24]} />{gold}</mesh>
          )}
        </group>
      ))}
      {/* lower right hand raised in blessing, palm to you; lower left holding a gold plate of modaks */}
      <group position={[-0.25, 0.6, 0.08]}>
        <mesh position={[0, 0.06, 0.05]} rotation={[0.35, 0, 0.15]} castShadow><capsuleGeometry args={[0.046, 0.18, 6, 12]} />{skin}</mesh>
        <mesh position={[0, 0.19, 0.11]} rotation={[0, 0, 0.1]} scale={[0.07, 0.085, 0.025]}><sphereGeometry args={[1, 16, 12]} />{skin}</mesh>
        <mesh position={[0, 0.18, 0.136]}><circleGeometry args={[0.022, 16]} /><meshStandardMaterial color="#d7192e" /></mesh>
        <mesh position={[0, 0.0, 0.05]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.05, 0.011, 8, 20]} />{gold}</mesh>
      </group>
      <group position={[0.25, 0.52, 0.12]}>
        <mesh position={[0, 0.03, 0]} rotation={[1.2, 0, -0.2]} castShadow><capsuleGeometry args={[0.046, 0.16, 6, 12]} />{skin}</mesh>
        <mesh position={[0.02, 0.06, 0.12]}><cylinderGeometry args={[0.1, 0.07, 0.025, 24]} />{gold}</mesh>
        {[[-0.03, 0], [0.04, 0.02], [0.01, -0.04]].map(([x, z]) => (
          <group key={x} position={[0.02 + x, 0.1, 0.12 + z]}>
            <mesh><sphereGeometry args={[0.032, 14, 10]} /><meshStandardMaterial color="#fff3d6" roughness={0.5} /></mesh>
            <mesh position={[0, 0.035, 0]}><coneGeometry args={[0.022, 0.045, 12]} /><meshStandardMaterial color="#fff3d6" roughness={0.5} /></mesh>
          </group>
        ))}
      </group>
      {/* Mooshak, on the step below */}
      <group position={[0.9, -0.28, 0.38]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.08, 0]} scale={[1, 0.75, 1.4]} castShadow><sphereGeometry args={[0.08, 18, 14]} /><Mat color="#8a8299" /></mesh>
        <mesh position={[0, 0.11, 0.12]} castShadow><sphereGeometry args={[0.05, 16, 12]} /><Mat color="#8a8299" /></mesh>
        {[-1, 1].map((side) => <mesh key={side} position={[side * 0.035, 0.16, 0.1]}><sphereGeometry args={[0.022, 10, 8]} /><Mat color="#f6a6a0" /></mesh>)}
        <mesh position={[0, 0.1, 0.17]}><sphereGeometry args={[0.012, 8, 6]} /><Mat color="#1d1833" /></mesh>
        <mesh position={[0, 0.05, -0.17]} rotation={[-1.1, 0, 0]}><capsuleGeometry args={[0.008, 0.16, 4, 6]} /><Mat color="#8a8299" /></mesh>
      </group>
    </group>
  )
}

/** Two gold doors that swing open as you arrive, with Ganpati Bappa, marigolds and lamps behind them. */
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
      <mesh position={[0, 1.68, -2.1]}><circleGeometry args={[0.78, 48]} /><meshStandardMaterial color="#ffc93c" emissive="#ff9d2e" emissiveIntensity={0.9} /></mesh>
      <Ganpati />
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
