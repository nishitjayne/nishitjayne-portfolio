'use client'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { paint } from './Facade'
import { Mat } from './Interiors'
import { lerp, smoothstep, type Progress } from './Stage'
import { FINALE, random } from './plan'

// one letter per tower, five windows wide and seven floors tall
const LETTERS: Record<string, string[]> = {
  H: ['x...x', 'x...x', 'x...x', 'xxxxx', 'x...x', 'x...x', 'x...x'],
  I: ['xxxxx', '..x..', '..x..', '..x..', '..x..', '..x..', 'xxxxx'],
  R: ['xxxx.', 'x...x', 'x...x', 'xxxx.', 'x.x..', 'x..x.', 'x...x'],
  E: ['xxxxx', 'x....', 'x....', 'xxxx.', 'x....', 'x....', 'xxxxx'],
  M: ['x...x', 'xx.xx', 'x.x.x', 'x.x.x', 'x...x', 'x...x', 'x...x'],
}
const TOWERS = [...'HIRE ME'].flatMap((letter, i) => (letter === ' ' ? [] : [{ letter, x: (i - 3) * 3.75 + (i > 4 ? -0.9 : 0.9) }]))
const FLOORS = 17 // the letter sits near the top, clear of the shop roofs
const TOP = 16.2
const Z = -7

const LIT = new THREE.Color('#ffdc8a')
const DIM = new THREE.Color('#6d5a86')
const OFF = new THREE.Color('#2b2450')

/** Office windows that spell something once you stand far enough back. */
export function Towers({ x, progress }: { x: number; progress: Progress }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const last = useRef(-1)
  const windows = useMemo(() => {
    const rnd = random(41)
    return TOWERS.flatMap((t) => Array.from({ length: FLOORS * 5 }, (_, n) => {
      const floor = Math.floor(n / 5)
      const column = n % 5
      return { x: t.x + (column - 2) * 0.6, y: TOP - 0.75 - floor * 0.78, before: rnd() < 0.2, after: LETTERS[t.letter][floor - 1]?.[column] === 'x', turn: rnd() }
    }))
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    windows.forEach((w, i) => {
      m.position.set(w.x, w.y, Z + 0.82)
      m.updateMatrix()
      mesh.current?.setMatrixAt(i, m.matrix)
      mesh.current?.setColorAt(i, OFF)
    })
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true
  }, [windows])
  const colour = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    const p = progress.current
    if (!mesh.current || Math.abs(p - last.current) < 0.0002) return
    last.current = p
    windows.forEach((w, i) => {
      // first everybody goes home, then the right people switch a light on
      const home = smoothstep(p, FINALE - 0.055 + w.turn * 0.02, FINALE - 0.045 + w.turn * 0.02)
      const back = smoothstep(p, FINALE - 0.022 + w.turn * 0.045, FINALE - 0.017 + w.turn * 0.045)
      colour.copy(OFF)
      if (w.before) colour.lerp(DIM, 1 - home)
      if (w.after) colour.lerp(LIT, back)
      mesh.current!.setColorAt(i, colour)
    })
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  })
  return (
    <group position={[x, 0, 0]}>
      {TOWERS.map((t, i) => (
        <group key={t.x} position={[t.x, 0, Z]}>
          <mesh position={[0, TOP / 2, 0]}><boxGeometry args={[3.4, TOP, 1.6]} /><Mat color={i % 2 ? '#4d4079' : '#574888'} /></mesh>
          <mesh position={[0, TOP + 0.1, 0]}><boxGeometry args={[3.6, 0.22, 1.8]} /><Mat color="#3b3163" /></mesh>
          {i % 2 === 0 && <mesh position={[0.8, TOP + 0.95, 0]}><cylinderGeometry args={[0.03, 0.05, 1.6, 6]} /><Mat color="#3b3163" /></mesh>}
        </group>
      ))}
      <instancedMesh ref={mesh} args={[undefined, undefined, windows.length]} frustumCulled={false}><planeGeometry args={[0.42, 0.54]} /><meshBasicMaterial fog={false} toneMapped={false} /></instancedMesh>
    </group>
  )
}

const BURSTS = [[-16.2, 14, '#ffd66b'], [16.4, 13.2, '#ff6b8b'], [-4, 24, '#8ff0dc'], [15.6, 8.2, '#b7a4ff'], [6, 22.5, '#ffb35c'], [-15.4, 8.4, '#ff8fd0']] as const
const SPARKS = 46

/** Diwali-grade fireworks, only while the sign is showing. */
export function Fireworks({ x, progress }: { x: number; progress: Progress }) {
  const points = useRef<THREE.Points>(null)
  const { geometry, ways } = useMemo(() => {
    const total = BURSTS.length * SPARKS
    const tint = new Float32Array(total * 3)
    const ways = Array.from({ length: total }, (_, i) => {
      new THREE.Color(BURSTS[Math.floor(i / SPARKS)][2]).toArray(tint, i * 3)
      // evenly spread over a ball
      const k = (i % SPARKS) + 0.5
      const up = 1 - (2 * k) / SPARKS
      const round = k * 2.39996
      const flat = Math.sqrt(1 - up * up)
      return new THREE.Vector3(Math.cos(round) * flat, up, Math.sin(round) * flat)
    })
    const geometry = new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3))
      .setAttribute('color', new THREE.BufferAttribute(tint, 3))
    return { geometry, ways }
  }, [])
  const spark = paint('spark', 64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(0.3, 'rgba(255,255,255,0.75)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
  })
  const base = useMemo(() => (geometry.attributes.color.array as Float32Array).slice(), [geometry])
  useFrame(({ clock }) => {
    if (!points.current) return
    const show = smoothstep(progress.current, FINALE + 0.02, FINALE + 0.05)
    points.current.visible = show > 0.01
    if (!points.current.visible) return
    const { position, color } = geometry.attributes
    ways.forEach((way, i) => {
      const b = Math.floor(i / SPARKS)
      const t = (clock.elapsedTime * 0.42 + b * 0.37) % 1
      const climb = Math.min(1, t / 0.22) // a short trail goes up first
      const burst = Math.max(0, (t - 0.22) / 0.78)
      const k = i % SPARKS
      const reach = (1 - (1 - burst) ** 3) * (2.5 + (b % 3) * 0.5)
      const below = burst ? 0 : (1 - (1 - climb) ** 2) * 6 - 6 - k * 0.09
      position.setXYZ(i, BURSTS[b][0] + way.x * reach, BURSTS[b][1] + way.y * reach - burst * burst * 1.5 + below, Z - 5 + way.z * reach)
      const fade = show * (burst ? lerp(1.8, 0, burst) * (i % 2 ? 1 : 0.65) : k < 7 ? 0.9 - k * 0.12 : 0)
      color.setXYZ(i, base[i * 3] * fade, base[i * 3 + 1] * fade, base[i * 3 + 2] * fade)
    })
    position.needsUpdate = color.needsUpdate = true
  })
  return (
    <points ref={points} geometry={geometry} position={[x, 0, 0]} frustumCulled={false} visible={false}>
      <pointsMaterial map={spark} size={11} sizeAttenuation={false} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
    </points>
  )
}
