'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Box, Mat } from './Interiors'
import { useDrawing } from './Stage'
import { Tap } from './Tap'

/**
 * A proper football: a sphere split into the 12 black pentagons and 20 white hexagons of a real ball, with seams.
 * Each point belongs to the nearest panel centre, weighted by panel size, which is where a real ball's edges fall.
 */
const BALL = (() => {
  const ball = new THREE.IcosahedronGeometry(0.21, 18)
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position
  const five: THREE.Vector3[] = []
  const six: THREE.Vector3[] = []
  for (let i = 0; i < ico.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(ico, i).normalize()
    if (!five.some((f) => f.distanceTo(v) < 1e-4)) five.push(v)
    if (i % 3 === 2) six.push(new THREE.Vector3().fromBufferAttribute(ico, i - 2).add(new THREE.Vector3().fromBufferAttribute(ico, i - 1)).add(v).normalize())
  }
  // a pentagon's edge is 16.5 degrees from its middle, a hexagon's 20.9
  const panels = [...five.map((c) => ({ c, reach: 16.47, black: true })), ...six.map((c) => ({ c, reach: 20.9, black: false }))]
  const at = ball.attributes.position
  const tint = new Float32Array(at.count * 3)
  const mid = new THREE.Vector3()
  const [black, white, seam] = ['#1d1833', '#f7f4ee', '#9c95ad'].map((c) => new THREE.Color(c))
  for (let i = 0; i < at.count; i += 3) {
    mid.set(0, 0, 0)
    for (let k = 0; k < 3; k++) mid.add(new THREE.Vector3().fromBufferAttribute(at, i + k))
    mid.normalize()
    const scores = panels.map((p) => ({ p, s: THREE.MathUtils.radToDeg(mid.angleTo(p.c)) / p.reach })).sort((a, b) => a.s - b.s)
    const colour = scores[1].s - scores[0].s < 0.07 ? seam : scores[0].p.black ? black : white
    for (let k = 0; k < 3; k++) colour.toArray(tint, (i + k) * 3)
  }
  ball.setAttribute('color', new THREE.BufferAttribute(tint, 3))
  return ball
})()

/** The football by the door. Kick it. */
function Football() {
  const ball = useRef<THREE.Mesh>(null)
  const kicked = useRef(-1)
  const said = useRef(0)
  const lines = ['Goal! Football is still the best way to clear my head before debugging.', 'Top corner. The keeper had no chance.', 'Offside, apparently. The cat was the referee.']
  useFrame((_, dt) => {
    const b = ball.current
    if (!b || kicked.current < 0) return
    kicked.current = Math.min(1, kicked.current + dt / 1.1)
    const t = kicked.current
    // two bounces, each lower than the last, spinning as it goes
    const hop = t < 0.55 ? Math.sin((t / 0.55) * Math.PI) * 0.7 : Math.sin(((t - 0.55) / 0.45) * Math.PI) * 0.22
    b.position.y = hop
    b.rotation.x += dt * 9 * (1 - t)
    if (t >= 1) { b.position.y = 0; kicked.current = -1 }
  })
  return (
    <Tap at={[-1.62, 0.37, 0]} hint="Kick the ball" say={() => lines[said.current++ % lines.length]} onTap={() => { kicked.current = 0 }} grow={1.08}>
      <mesh ref={ball} geometry={BALL} rotation={[0.5, 0.7, 0]} castShadow>
        <meshStandardMaterial vertexColors roughness={0.5} />
      </mesh>
    </Tap>
  )
}

const BOOKS = ['#d71f55', '#f0b429', '#2f8f83', '#7c4dbd', '#e2683c', '#5fb0e8', '#fff4e2', '#3b4a8c']

/** The room behind the whole street: a desk, a late screen, and what he does when he is not at it. */
export function Study() {
  const steam = useRef<THREE.Group>(null)
  const code = useDrawing(512, 320, (g) => {
    g.fillStyle = '#1c1830'
    g.fillRect(0, 0, 512, 320)
    const ink = ['#ff8fa6', '#ffd66b', '#8ff0dc', '#b7a4ff', '#fff4e2']
    // each row starts where a line of code would
    const rows = [[0, 150, 90], [1, 120, 170], [1, 210], [2, 90, 130, 60], [2, 180, 80], [1, 60], [0, 40], [0, 190, 110], [1, 140, 90], [1, 230]]
    rows.forEach(([indent, ...parts], y) => {
      let x = 34 + indent * 34
      parts.forEach((w, i) => {
        g.fillStyle = ink[(y * 2 + i * 3) % ink.length]
        g.beginPath()
        g.roundRect(x, 28 + y * 28, w, 12, 6)
        g.fill()
        x += w + 14
      })
    })
  })
  const poster = useDrawing(256, 340, (g) => {
    g.fillStyle = '#1c2454'
    g.fillRect(0, 0, 256, 340)
    g.fillStyle = '#ffffff'
    for (let i = 0; i < 40; i++) g.fillRect((i * 97) % 250, (i * 61) % 330, 2, 2)
    g.fillStyle = '#f0a35a'
    g.beginPath()
    g.arc(128, 160, 62, 0, 7)
    g.fill()
    g.fillStyle = 'rgba(160,80,40,0.45)'
    for (const [y, h] of [[132, 9], [158, 13], [186, 8]]) g.fillRect(70, y, 116, h)
    g.strokeStyle = '#ffe2a3'
    g.lineWidth = 9
    g.beginPath()
    g.ellipse(128, 162, 108, 24, -0.3, 0, 7)
    g.stroke()
  })
  useFrame(({ clock }) => {
    steam.current?.children.forEach((puff, i) => {
      const t = (clock.elapsedTime * 0.35 + i / 3) % 1
      puff.position.set(Math.sin(t * 5 + i) * 0.035, t * 0.34, 0)
      puff.scale.setScalar(Math.sin(t * Math.PI))
    })
  })
  return (
    <>
      {/* desk */}
      <Box at={[0.1, 1.05, -0.6]} size={[2.7, 0.09, 1]} color="#b4713f" />
      {[[-1.15, -1], [1.35, -1], [-1.15, -0.2], [1.35, -0.2]].map(([x, z]) => <Box key={`${x}${z}`} at={[x, 0.58, z]} size={[0.09, 0.85, 0.09]} color="#8a5230" />)}
      {/* screen, facing the street so you can see the work */}
      <Box at={[0.1, 1.12, -0.8]} size={[0.44, 0.05, 0.26]} color="#2b2745" />
      <Box at={[0.1, 1.28, -0.84]} size={[0.08, 0.32, 0.05]} color="#2b2745" />
      <Box at={[0.1, 1.7, -0.8]} size={[1.24, 0.8, 0.06]} color="#2b2745" />
      <mesh position={[0.1, 1.7, -0.765]}><planeGeometry args={[1.16, 0.72]} /><meshStandardMaterial map={code} emissiveMap={code} emissive="#ffffff" emissiveIntensity={0.9} roughness={0.4} /></mesh>
      <Box at={[0.1, 1.11, -0.36]} size={[0.8, 0.035, 0.24]} color="#fff4e2" />
      {/* tea */}
      <mesh position={[0.86, 1.165, -0.36]} castShadow><cylinderGeometry args={[0.075, 0.06, 0.14, 18]} /><Mat color="#e0334f" rough={0.4} /></mesh>
      <group ref={steam} position={[0.86, 1.25, -0.36]}>{[0, 1, 2].map((i) => <mesh key={i}><icosahedronGeometry args={[0.035, 1]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} /></mesh>)}</group>
      {/* desk lamp */}
      <mesh position={[-0.95, 1.12, -0.7]}><cylinderGeometry args={[0.13, 0.15, 0.05, 20]} /><Mat color="#f0b429" /></mesh>
      <mesh position={[-0.95, 1.38, -0.7]}><cylinderGeometry args={[0.018, 0.018, 0.5, 8]} /><Mat color="#f0b429" /></mesh>
      <mesh position={[-0.86, 1.64, -0.66]} rotation={[0.3, 0, -0.5]} castShadow><coneGeometry args={[0.17, 0.24, 24, 1, true]} /><meshStandardMaterial color="#f0b429" side={THREE.DoubleSide} /></mesh>
      <mesh position={[-0.83, 1.58, -0.64]}><sphereGeometry args={[0.06, 14, 10]} /><meshBasicMaterial color="#fff0c0" toneMapped={false} /></mesh>
      {/* books and a saturn */}
      <Box at={[-1.45, 1.62, -2.04]} size={[1.1, 0.06, 0.3]} color="#8a5230" />
      {BOOKS.map((c, i) => <Box key={c} at={[-1.88 + i * 0.12, 1.65 + (0.3 + (i % 3) * 0.06) / 2, -2.04]} size={[0.1, 0.3 + (i % 3) * 0.06, 0.22]} color={c} turn={i === 7 ? [0, 0, -0.16] : undefined} />)}
      <Box at={[1.42, 1.78, -2.17]} size={[0.8, 1.04, 0.04]} color="#fff4e2" />
      <mesh position={[1.42, 1.78, -2.145]}><planeGeometry args={[0.72, 0.96]} /><meshStandardMaterial map={poster} roughness={0.85} /></mesh>
      <Football />
      {/* guitar against the desk */}
      <group position={[1.75, 0.6, -0.1]} rotation={[-0.16, 0, 0.14]}>
        <mesh scale={[1, 1, 0.32]} castShadow><sphereGeometry args={[0.24, 22, 16]} /><Mat color="#c9702f" rough={0.35} /></mesh>
        <mesh position={[0, 0.27, 0]} scale={[1, 1, 0.38]} castShadow><sphereGeometry args={[0.18, 22, 16]} /><Mat color="#c9702f" rough={0.35} /></mesh>
        <mesh position={[0, 0.16, 0.075]}><circleGeometry args={[0.065, 20]} /><Mat color="#2b1a14" /></mesh>
        <Box at={[0, 0.78, 0.02]} size={[0.055, 0.75, 0.035]} color="#5c3b26" />
        <Box at={[0, 1.2, 0.02]} size={[0.1, 0.14, 0.035]} color="#2b1a14" />
      </group>
    </>
  )
}
