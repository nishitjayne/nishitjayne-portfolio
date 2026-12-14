'use client'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import JsBarcode from 'jsbarcode'
import type { Project } from '@/lib/projects'

const W = 2.5
const H = 2
const MOUTH = 0.42
const BODY = new RoundedBoxGeometry(3.5, 2.1, 1.7, 8, 0.32)
const LIP = new RoundedBoxGeometry(W + 0.34, 0.2, 0.1, 3, 0.05)
const SHELF = new RoundedBoxGeometry(4.2, 0.18, 1.75, 3, 0.06)

function drawTag(p: Project) {
  const c = document.createElement('canvas')
  c.width = 1000
  c.height = 800
  const g = c.getContext('2d')!
  const css = getComputedStyle(document.documentElement)
  const display = css.getPropertyValue('--display') || 'sans-serif'
  const mono = css.getPropertyValue('--mono') || 'monospace'
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 1000, 800)
  g.fillStyle = '#14181b'
  g.font = `500 38px ${mono}`
  g.fillText(p.kind, 70, 130)
  let size = 130
  do g.font = `800 ${size}px ${display}`
  while (g.measureText(p.name).width > 860 && (size -= 4) > 40)
  g.fillText(p.name, 66, 275)
  g.font = `500 46px ${display}`
  let line = ''
  let y = 365
  for (const word of p.line.split(' ')) {
    if (g.measureText(line + word).width > 860) {
      g.fillText(line, 70, y)
      line = ''
      y += 58
    }
    line += word + ' '
  }
  g.fillText(line, 70, y)
  const bar = document.createElement('canvas')
  JsBarcode(bar, p.code, { format: 'CODE128', displayValue: false, width: 4, height: 150, margin: 0 })
  g.imageSmoothingEnabled = false
  g.drawImage(bar, 70, 530, 860, 150)
  g.font = `500 36px ${mono}`
  g.fillText(p.code, 70, 738)
  return c
}

function Scene({ project, still }: { project: Project; still: boolean }) {
  const { invalidate, viewport } = useThree()
  const root = useRef<THREE.Group>(null)
  const tag = useRef<THREE.Mesh>(null)
  const pupils = useRef<THREE.Group[]>([])
  const lids = useRef<THREE.Mesh[]>([])
  const progress = useRef(still ? 1 : 0)
  const look = useRef({ x: 0, y: 0 })

  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(drawTag(project))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [project])
  useEffect(() => () => texture.dispose(), [texture])

  useEffect(() => {
    progress.current = still ? 1 : 0
    invalidate()
  }, [project, still, invalidate])

  useEffect(() => {
    if (still) return
    const move = (e: PointerEvent) => {
      look.current = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }
    }
    addEventListener('pointermove', move)
    return () => removeEventListener('pointermove', move)
  }, [still])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime
    const printing = progress.current < 1
    if (printing) progress.current = Math.min(1, progress.current + dt / 1.5)
    // the feed stutters a little, the way a thermal printer does
    const raw = progress.current
    const p = raw >= 1 ? 1 : Math.max(0.001, raw + Math.sin(raw * 60) * 0.008)
    if (tag.current) {
      tag.current.scale.y = p
      tag.current.position.y = MOUTH - (p * H) / 2
      texture.repeat.y = p // the bottom of the tag leaves the slot first
    }
    if (still) return
    if (root.current) {
      root.current.position.x = printing ? Math.sin(t * 70) * 0.012 : 0
      root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, look.current.x * 0.16 - 0.1, 4, dt)
      root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, -look.current.y * 0.06 + 0.04, 4, dt)
    }
    for (const e of pupils.current) {
      e.position.x = THREE.MathUtils.damp(e.position.x, printing ? 0 : look.current.x * 0.13, 10, dt)
      e.position.y = THREE.MathUtils.damp(e.position.y, printing ? -0.14 : look.current.y * 0.12, 10, dt)
    }
    for (const l of lids.current) l.visible = t % 4.2 < 0.13
  })

  return (
    <group scale={Math.min(1, viewport.width / 4.6)} position={[0, -0.62, 0]}>
      <group ref={root} rotation={[0.04, -0.1, 0]}>
        <mesh geometry={BODY} position={[0, 1.1, 0]}>
          <meshStandardMaterial color="#d8330f" roughness={0.45} />
        </mesh>
        <mesh position={[0, 2.12, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.52, 0.52, 2.3, 48]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} />
        </mesh>
        {[-1.2, 1.2].map((x) => (
          <mesh key={x} position={[x, 2.12, -0.15]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.64, 0.64, 0.12, 48]} />
            <meshStandardMaterial color="#14181b" roughness={0.6} />
          </mesh>
        ))}
        {[-0.56, 0.56].map((x, i) => (
          <group key={x} position={[x, 1.38, 0.85]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.4, 0.4, 0.08, 48]} />
              <meshStandardMaterial color="#ffffff" roughness={0.35} />
            </mesh>
            <group ref={(g) => { if (g) pupils.current[i] = g }}>
              <mesh position={[0, 0, 0.06]}>
                <circleGeometry args={[0.19, 40]} />
                <meshBasicMaterial color="#14181b" />
              </mesh>
              <mesh position={[0.07, 0.07, 0.065]}>
                <circleGeometry args={[0.05, 24]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
            <mesh visible={false} ref={(m) => { if (m) lids.current[i] = m }} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.04]}>
              <cylinderGeometry args={[0.41, 0.41, 0.08, 48]} />
              <meshStandardMaterial color="#b92808" roughness={0.45} />
            </mesh>
          </group>
        ))}
        <mesh geometry={LIP} position={[0, MOUTH + 0.02, 0.85]}>
          <meshStandardMaterial color="#14181b" roughness={0.6} />
        </mesh>
        <mesh ref={tag} position={[0, MOUTH, 0.93]} scale={[1, 0.001, 1]}>
          <planeGeometry args={[W, H]} />
          <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={SHELF} position={[0, -0.06, 0]}>
          <meshStandardMaterial color="#14181b" roughness={0.7} />
        </mesh>
      </group>
    </group>
  )
}

type Props = { project: Project; still: boolean; paused: boolean; onPrint: () => void }

export default function Printer({ project, still, paused, onPrint }: Props) {
  return (
    <Canvas
      aria-hidden
      dpr={[1, 2]}
      frameloop={paused ? 'never' : still ? 'demand' : 'always'}
      camera={{ position: [0, 0.3, 11.2], fov: 28 }}
      onClick={onPrint}
      style={{ cursor: 'pointer' }}
    >
      <ambientLight intensity={1.5} />
      <directionalLight position={[4, 6, 6]} intensity={2.2} />
      <directionalLight position={[-6, 2, 3]} intensity={0.6} color="#b9dcf2" />
      <Scene project={project} still={still} />
    </Canvas>
  )
}
