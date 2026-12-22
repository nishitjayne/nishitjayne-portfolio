'use client'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Box, Mat } from './Interiors'
import { clamp, damp, font, smoothstep, useDrawing, type Progress } from './Stage'
import { FINALE, PLOT, lateness, random, through, type Point } from './plan'
import { Tap, blocked, tell } from './Tap'

/** Lamp posts, the cables between them, and pools of light that appear as it gets dark. */
export function Lamps({ xs, progress }: { xs: number[]; progress: Progress }) {
  const bulb = useRef<THREE.MeshBasicMaterial>(null)
  const pool = useRef<THREE.MeshBasicMaterial>(null)
  const glow = useDrawing(256, 256, (g) => {
    const soft = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    soft.addColorStop(0, 'rgba(255,205,130,0.85)')
    soft.addColorStop(1, 'rgba(255,205,130,0)')
    g.fillStyle = soft
    g.fillRect(0, 0, 256, 256)
  })
  const cables = useMemo(() => [0, 0.16].map((drop) => {
    const points = xs.flatMap((x, i) => {
      const here = new THREE.Vector3(x, 5.3 - drop, 2.3)
      return i === xs.length - 1 ? [here] : [here, new THREE.Vector3((x + xs[i + 1]) / 2, 4.85 - drop * 1.6, 2.3)]
    })
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), xs.length * 18, 0.016, 4)
  }), [xs])
  const off = useMemo(() => new THREE.Color('#8f86a8'), [])
  const on = useMemo(() => new THREE.Color('#ffe2a3'), [])
  useFrame(() => {
    const late = smoothstep(progress.current, 0.2, 0.42)
    bulb.current?.color.lerpColors(off, on, late)
    if (pool.current) pool.current.opacity = late * 0.75
  })
  // one material each, shared by every lamp
  const bulbMaterial = <meshBasicMaterial ref={bulb} color="#8f86a8" toneMapped={false} />
  const poolMaterial = <meshBasicMaterial ref={pool} map={glow} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
  const bulbs = useRef<THREE.InstancedMesh>(null)
  const pools = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    xs.forEach((x, i) => {
      m.rotation.set(0, 0, 0)
      m.position.set(x, 4.42, 1.74)
      m.updateMatrix()
      bulbs.current?.setMatrixAt(i, m.matrix)
      m.rotation.set(-Math.PI / 2, 0, 0)
      m.position.set(x, 0.225, 1.74)
      m.updateMatrix()
      pools.current?.setMatrixAt(i, m.matrix)
    })
    for (const r of [bulbs, pools]) if (r.current) r.current.instanceMatrix.needsUpdate = true
  }, [xs])
  return (
    <>
      {xs.map((x) => (
        <group key={x} position={[x, 0, 2.3]}>
          <mesh position={[0, 2.75, 0]} castShadow><cylinderGeometry args={[0.05, 0.08, 5.3, 10]} /><Mat color="#3b3358" /></mesh>
          <mesh position={[0, 4.62, -0.28]} rotation={[-0.35, 0, 0]}><boxGeometry args={[0.05, 0.05, 0.66]} /><Mat color="#3b3358" /></mesh>
          <mesh position={[0, 5.2, 0]}><boxGeometry args={[0.7, 0.06, 0.06]} /><Mat color="#3b3358" /></mesh>
        </group>
      ))}
      <instancedMesh ref={bulbs} args={[undefined, undefined, xs.length]} frustumCulled={false}><sphereGeometry args={[0.13, 16, 12]} />{bulbMaterial}</instancedMesh>
      <instancedMesh ref={pools} args={[undefined, undefined, xs.length]} frustumCulled={false}><planeGeometry args={[4.2, 1.9]} />{poolMaterial}</instancedMesh>
      {cables.map((c, i) => <mesh key={i} geometry={c}><meshBasicMaterial color="#2a2440" /></mesh>)}
    </>
  )
}

export function Stars({ progress }: { progress: Progress }) {
  const points = useRef<THREE.PointsMaterial>(null)
  const moon = useRef<THREE.Mesh>(null)
  const geometry = useMemo(() => {
    const rnd = random(23)
    const at = new Float32Array(260 * 3)
    for (let i = 0; i < 260; i++) at.set([-30 + rnd() * 140, 9 + rnd() * 24, -34], i * 3)
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3))
  }, [])
  useFrame(({ camera }) => {
    const late = lateness(progress.current)
    const finale = smoothstep(progress.current, PLOT, FINALE)
    if (points.current) points.current.opacity = late * 0.8
    // the moon keeps you company, a little slower than you walk
    moon.current?.position.set(camera.position.x * 0.94 + 8 + finale * 7, 4 + late * 12.5 + finale * 13, -32)
  })
  return (
    <>
      <points geometry={geometry} frustumCulled={false}><pointsMaterial ref={points} color="#ffffff" size={2} sizeAttenuation={false} transparent opacity={0} fog={false} /></points>
      <Tap hint="The moon" say="I did not build the moon. Yet." grow={1} hit={false}><mesh ref={moon}><sphereGeometry args={[1.5, 32, 20]} /><meshBasicMaterial color="#fff1cf" fog={false} /></mesh></Tap>
    </>
  )
}

/** The black rooftop tank every building in Mumbai has. */
export function WaterTank({ at }: { at: Point }) {
  return (
    <group position={at}>
      <Box at={[0, 0.12, 0]} size={[1.15, 0.1, 1.1]} color="#8a7a8f" />
      <mesh position={[0, 0.72, 0]} castShadow><cylinderGeometry args={[0.5, 0.52, 1.05, 24]} /><Mat color="#262133" rough={0.55} /></mesh>
      {[0.42, 0.72, 1.02].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.515, 0.022, 6, 28]} /><Mat color="#3b3450" rough={0.5} /></mesh>)}
      <mesh position={[0, 1.3, 0]}><cylinderGeometry args={[0.2, 0.46, 0.14, 24]} /><Mat color="#262133" rough={0.55} /></mesh>
    </group>
  )
}

export function Plant({ at, leaf = '#3f8f63', pot = '#b4553c' }: { at: Point; leaf?: string; pot?: string }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.2, 0.14, 0.34, 14]} /><Mat color={pot} /></mesh>
      {([[0, 0.56, 0, 0.24], [-0.14, 0.44, 0.05, 0.17], [0.15, 0.46, -0.03, 0.18]] as const).map(([x, y, z, r]) => <mesh key={x} position={[x, y, z]} castShadow><icosahedronGeometry args={[r, 1]} /><meshStandardMaterial color={leaf} flatShading roughness={0.9} /></mesh>)}
    </group>
  )
}

/** Cutting chai, kettle always on. */
export function ChaiCart({ at }: { at: Point }) {
  const steam = useRef<THREE.Group>(null)
  const sign = useDrawing(512, 170, (g) => {
    g.fillStyle = '#c9264f'
    g.fillRect(0, 0, 512, 170)
    g.fillStyle = '#fff4e2'
    g.textAlign = 'center'
    g.font = `800 118px ${font()}`
    g.fillText('CHAI', 256, 127)
  })
  useFrame(({ clock }) => {
    steam.current?.children.forEach((puff, i) => {
      const t = (clock.elapsedTime * 0.4 + i / 3) % 1
      puff.position.set(Math.sin(t * 6 + i) * 0.06, t * 0.75, 0)
      puff.scale.setScalar(Math.sin(t * Math.PI))
    })
  })
  return (
    <group position={at} scale={0.8}>
      <Box at={[0, 0.72, 0]} size={[1.5, 0.55, 0.75]} color="#2f8f83" />
      <Box at={[0, 1.02, 0]} size={[1.66, 0.07, 0.86]} color="#f3e3c3" />
      <mesh position={[0, 0.73, 0.385]}><planeGeometry args={[1.2, 0.4]} /><meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
      {[-0.48, 0.48].map((x) => (
        <group key={x} position={[x, 0.28, 0.42]}>
          <mesh castShadow><torusGeometry args={[0.24, 0.035, 8, 28]} /><Mat color="#2a2440" /></mesh>
          {[0, 1, 2].map((i) => <Box key={i} at={[0, 0, 0]} size={[0.46, 0.025, 0.025]} color="#f0b429" turn={[0, 0, (i * Math.PI) / 3]} />)}
        </group>
      ))}
      {[-0.72, 0.72].map((x) => <Box key={x} at={[x, 1.6, -0.3]} size={[0.05, 1.2, 0.05]} color="#5c3b34" />)}
      <Box at={[0, 2.22, -0.02]} size={[1.8, 0.07, 1.05]} color="#f0b429" turn={[0.12, 0, 0]} />
      <group position={[-0.32, 1.22, 0]}>
        <mesh castShadow><sphereGeometry args={[0.19, 20, 14]} /><meshStandardMaterial color="#c9ccd8" metalness={0.6} roughness={0.3} /></mesh>
        <mesh position={[0, 0.2, 0]}><sphereGeometry args={[0.04, 12, 10]} /><Mat color="#2a2440" /></mesh>
        <mesh position={[0, 0.16, 0]}><torusGeometry args={[0.17, 0.018, 8, 24, Math.PI]} /><Mat color="#2a2440" /></mesh>
        <mesh position={[0.22, 0.04, 0]} rotation={[0, 0, -0.9]}><cylinderGeometry args={[0.025, 0.045, 0.22, 10]} /><meshStandardMaterial color="#c9ccd8" metalness={0.6} roughness={0.3} /></mesh>
        <group ref={steam} position={[0.32, 0.14, 0]}>{[0, 1, 2].map((i) => <mesh key={i}><icosahedronGeometry args={[0.09, 1]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} /></mesh>)}</group>
      </group>
      {[0.16, 0.34, 0.52].map((x) => <mesh key={x} position={[x, 1.12, 0.1]} castShadow><cylinderGeometry args={[0.055, 0.042, 0.14, 12]} /><Mat color="#b9682c" rough={0.3} /></mesh>)}
    </group>
  )
}

const SAIL = (() => {
  // four panels meeting at the cross of the spars, bowed back at the sides by the wind
  const [top, right, foot, left, mid] = [[0, 0.62, 0], [0.56, 0.06, -0.12], [0, -0.6, 0], [-0.56, 0.06, -0.12], [0, 0.06, 0.05]]
  const pink = new THREE.Color('#ff4f68')
  const gold = new THREE.Color('#ffd05a')
  const at: number[] = []
  const tint: number[] = []
  for (const [a, b, c] of [[top, left, pink], [right, top, gold], [foot, right, pink], [left, foot, gold]] as const) {
    at.push(...mid, ...a, ...b)
    for (let i = 0; i < 3; i++) tint.push(c.r, c.g, c.b)
  }
  // the little fin every patang has
  at.push(0, -0.54, 0.01, -0.17, -0.84, 0.01, 0.17, -0.84, 0.01)
  for (let i = 0; i < 3; i++) tint.push(gold.r, gold.g, gold.b)
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
})()
const spar = (points: Point[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 16, 0.012, 5)
const SPINE = spar([[0, 0.62, 0.01], [0, 0.06, 0.065], [0, -0.6, 0.01]])
const BOW = spar([[-0.56, 0.06, -0.11], [0, 0.2, 0.06], [0.56, 0.06, -0.11]])

/** Somebody on the roof is flying a kite, and the string goes all the way to their hand. */
export function Kite({ at, from }: { at: Point; from: Point }) {
  const kite = useRef<THREE.Group>(null)
  const hand = useMemo(() => new THREE.Vector3(from[0] - 0.34, from[1] + 0.98, from[2] + 0.06), [from])
  const line = useMemo(() => {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3))
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#fff4e2', transparent: true, opacity: 0.75 }))
    l.frustumCulled = false
    return l
  }, [])
  useFrame(({ clock }) => {
    if (!kite.current) return
    const t = clock.elapsedTime
    kite.current.position.set(at[0] + Math.sin(t * 0.55) * 0.5, at[1] + Math.sin(t * 0.83) * 0.26, at[2])
    kite.current.rotation.set(0.12, 0.2, 0.35 + Math.sin(t * 0.9) * 0.2)
    const { position } = line.geometry.attributes
    for (let i = 0; i <= 16; i++) {
      const k = i / 16
      position.setXYZ(i, hand.x + (kite.current.position.x - hand.x) * k, hand.y + (kite.current.position.y - hand.y) * k - Math.sin(k * Math.PI) * 0.22, hand.z + (kite.current.position.z + 0.06 - hand.z) * k)
    }
    position.needsUpdate = true
  })
  return (
    <>
      <group ref={kite} position={at}>
        <Tap hint="Fly the kite" say="Kai po che! Nobody cut it, it is just showing off." grow={1.15}>
          <mesh geometry={SAIL}><meshBasicMaterial vertexColors side={THREE.DoubleSide} /></mesh>
          <mesh geometry={SPINE}><meshBasicMaterial color="#6b2438" /></mesh>
          <mesh geometry={BOW}><meshBasicMaterial color="#6b2438" /></mesh>
        </Tap>
      </group>
      <primitive object={line} />
      <group position={from}>
        {[-0.07, 0.07].map((x) => <mesh key={x} position={[x, 0.17, 0]} castShadow><capsuleGeometry args={[0.05, 0.24, 4, 10]} /><Mat color="#3b4a8c" /></mesh>)}
        <mesh position={[0, 0.5, 0]} castShadow><capsuleGeometry args={[0.13, 0.2, 6, 14]} /><Mat color="#f0b429" /></mesh>
        <mesh position={[0, 0.83, 0]} castShadow><sphereGeometry args={[0.135, 20, 16]} /><Mat color="#8a5a3c" /></mesh>
        <mesh position={[0.02, 0.87, -0.01]}><sphereGeometry args={[0.142, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat color="#1f1a2e" /></mesh>
        <mesh position={[-0.22, 0.79, 0.04]} rotation={[0, 0, 0.75]} castShadow><capsuleGeometry args={[0.042, 0.36, 4, 10]} /><Mat color="#8a5a3c" /></mesh>
        <mesh position={[0.17, 0.5, 0.05]} rotation={[0, 0, 0.25]} castShadow><capsuleGeometry args={[0.042, 0.26, 4, 10]} /><Mat color="#8a5a3c" /></mesh>
      </group>
    </>
  )
}

const TAIL = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0], [-0.1, 0.16], [-0.06, 0.36], [0.06, 0.48], [0.08, 0.6]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 24, 0.038, 10)

/** Walks beside the visitor and has opinions when poked. */
export function Cat({ walk: points, progress, still }: { walk: [number, number][]; progress: Progress; still: boolean }) {
  const cat = useRef<THREE.Group>(null)
  const legs = useRef<THREE.Group>(null)
  const tail = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const bubble = useRef<THREE.Sprite>(null)
  const pace = useRef(0)
  const started = useRef(false)
  const walk = useMemo(() => through(points), [points])
  const poked = useRef(9)
  const [says, setSays] = useState(0)
  const speech = useDrawing(512, 840, (g) => {
    ;['meow', 'excuse me?', 'hire him', 'prrrr'].forEach((word, i) => {
      g.fillStyle = '#fffdf8'
      g.beginPath()
      g.roundRect(16, i * 210 + 16, 480, 136, 50)
      g.fill()
      g.beginPath()
      g.moveTo(200, i * 210 + 146)
      g.lineTo(240, i * 210 + 196)
      g.lineTo(276, i * 210 + 146)
      g.fill()
      g.fillStyle = '#231f3a'
      g.textAlign = 'center'
      g.font = `800 82px ${font()}`
      g.fillText(word, 256, i * 210 + 112)
    })
  })
  speech.repeat.y = 0.25
  speech.offset.y = 0.75 - says * 0.25
  useFrame(({ clock, pointer }, delta) => {
    if (!cat.current || !legs.current || !tail.current || !head.current) return
    const dt = Math.min(delta, 0.05)
    const want = walk(progress.current)
    if (!started.current) { started.current = true; cat.current.position.x = want }
    const before = cat.current.position.x
    cat.current.position.x = still ? want : damp(before, want, 5, dt)
    const speed = (cat.current.position.x - before) / Math.max(dt, 0.001)
    pace.current += clamp(speed, -14, 14) * dt * 5.8 // one full stride for every two thirds of a metre, so paws do not slide
    poked.current += dt
    const walking = clamp(Math.abs(speed) / 1.2, 0, 1)
    if (Math.abs(speed) > 0.12) cat.current.rotation.y = damp(cat.current.rotation.y, speed > 0 ? 0 : Math.PI, 9, dt)
    const hop = !still && poked.current < 0.45 ? Math.sin((poked.current / 0.45) * Math.PI) * 0.55 : 0
    cat.current.position.y = 0.22 + hop + Math.abs(Math.sin(pace.current * 1.5)) * 0.03 * walking
    legs.current.children.forEach((l, i) => { l.rotation.z = Math.sin(pace.current * 1.5 + (i % 3 ? Math.PI : 0)) * 0.6 * walking })
    tail.current.rotation.z = 0.12 + (still ? 0 : Math.sin(clock.elapsedTime * 2) * 0.22)
    head.current.rotation.y = damp(head.current.rotation.y, walking > 0.3 ? 0 : -0.9 + pointer.x * 0.3, 5, dt)
    if (bubble.current) {
      const size = smoothstep(poked.current, 0, 0.18) * (1 - smoothstep(poked.current, 1.5, 1.7))
      bubble.current.visible = size > 0.01
      bubble.current.scale.set(1.25 * size, 0.51 * size, 1)
    }
  })
  const fur = <Mat color="#2b2543" rough={0.85} />
  return (
    <group
      ref={cat}
      position={[points[0][1], 0.22, 1.7]}
      scale={1.15}
      onClick={(e) => { e.stopPropagation(); if (blocked(e)) return; if (poked.current > 1.7) { setSays((n) => (poked.current > 8.9 && n === 0 ? 0 : (n + 1) % 4)); poked.current = 0 } }}
      onPointerMove={(e) => { e.stopPropagation(); tell('hint', blocked(e) ? null : 'Poke the cat') }}
      onPointerOut={() => tell('hint', null)}
    >
      <mesh position={[0.05, 0.45, 0]} visible={false}><boxGeometry args={[1.2, 1.05, 0.65]} /></mesh>
      <mesh position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.06, 1, 0.94]} castShadow><capsuleGeometry args={[0.155, 0.32, 8, 20]} />{fur}</mesh>
      <mesh position={[0.2, 0.4, 0]} scale={[1, 1.12, 0.95]} castShadow><sphereGeometry args={[0.172, 24, 18]} />{fur}</mesh>
      <mesh position={[-0.2, 0.36, 0]} scale={[1.05, 1.08, 1]} castShadow><sphereGeometry args={[0.17, 24, 18]} />{fur}</mesh>
      <mesh position={[0.3, 0.33, 0]} scale={[0.7, 1.1, 0.7]}><sphereGeometry args={[0.11, 18, 14]} /><Mat color="#fff4e8" /></mesh>
      <mesh position={[0.29, 0.5, 0]} rotation={[0.25, Math.PI / 2, 0]}><torusGeometry args={[0.125, 0.024, 10, 28]} /><Mat color="#e0334f" rough={0.5} /></mesh>
      <mesh position={[0.4, 0.43, 0]}><sphereGeometry args={[0.035, 14, 10]} /><Mat color="#ffc93c" rough={0.3} glow={0.35} /></mesh>
      <group ref={head} position={[0.36, 0.64, 0]}>
        <mesh scale={[0.94, 0.88, 1.08]} castShadow><sphereGeometry args={[0.2, 28, 20]} />{fur}</mesh>
        {[-0.105, 0.105].map((z) => (
          <group key={z}>
            <mesh position={[0, 0.185, z]} rotation={[z > 0 ? 0.22 : -0.22, 0, 0]} castShadow><coneGeometry args={[0.075, 0.16, 4]} />{fur}</mesh>
            <mesh position={[0.03, 0.18, z]} rotation={[z > 0 ? 0.22 : -0.22, 0, 0]}><coneGeometry args={[0.042, 0.1, 4]} /><Mat color="#f2a0b4" /></mesh>
            <mesh position={[0.16, 0.03, z * 0.82]} scale={[0.5, 1.1, 1]}><sphereGeometry args={[0.048, 18, 14]} /><meshBasicMaterial color="#ffd95e" toneMapped={false} /></mesh>
            <mesh position={[0.183, 0.03, z * 0.84]} scale={[0.3, 1.25, 0.5]}><sphereGeometry args={[0.03, 14, 10]} /><meshBasicMaterial color="#1a1530" /></mesh>
            <mesh position={[0.165, -0.055, z * 0.36]}><sphereGeometry args={[0.045, 16, 12]} /><Mat color="#fff4e8" /></mesh>
          </group>
        ))}
        <mesh position={[0.208, -0.028, 0]} scale={[0.7, 0.7, 1]}><sphereGeometry args={[0.024, 12, 8]} /><meshBasicMaterial color="#ff8fa6" /></mesh>
      </group>
      <group ref={legs}>
        {[[0.2, 0.09], [0.2, -0.09], [-0.22, 0.09], [-0.22, -0.09]].map(([lx, lz]) => (
          <group key={`${lx}${lz}`} position={[lx, 0.3, lz]}>
            <mesh position={[0, -0.13, 0]} castShadow><capsuleGeometry args={[0.05, 0.16, 4, 12]} />{fur}</mesh>
            <mesh position={[0.02, -0.258, 0]} scale={[1.25, 0.75, 1]}><sphereGeometry args={[0.055, 14, 10]} /><Mat color="#fff4e8" /></mesh>
          </group>
        ))}
      </group>
      <group ref={tail} position={[-0.34, 0.42, 0]}>
        <mesh geometry={TAIL} castShadow>{fur}</mesh>
        <mesh position={[0.08, 0.6, 0]}><sphereGeometry args={[0.042, 14, 10]} /><Mat color="#fff4e8" /></mesh>
      </group>
      <sprite ref={bubble} position={[0.36, 1.36, 0.1]} visible={false}><spriteMaterial map={speech} transparent depthTest={false} toneMapped={false} /></sprite>
    </group>
  )
}
