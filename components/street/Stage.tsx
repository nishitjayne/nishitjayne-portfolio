'use client'
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { through } from './plan'

export type Progress = RefObject<number>
export type SceneProps = { progress: Progress; still: boolean; onReady: () => void }
export type Stop = { at: number; eye: [number, number, number]; look: [number, number, number]; wide?: number; tall?: number; rise?: number }
// wide: extra sideways shift on desktop, where the scene sits right of centre. tall and rise: steps this much further back and higher on upright screens

export const { damp, clamp, smoothstep, lerp } = THREE.MathUtils

/** True when the caption sits beside the scene; the same rule is in globals.css. */
export const beside = (s: { width: number; height: number }) => s.width > 640 && s.width / s.height > 1.05

/** Fits the view to the shape of the screen, and the sharpness to the speed of the device. */
function Fit({ progress }: { progress: Progress }) {
  const { size, camera, setDpr } = useThree()
  const pace = useRef({ time: 0, frames: 0, dpr: Math.min(devicePixelRatio, 1.5), slow: false, at: 0 })
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const wide = beside(size)
    const aspect = size.width / size.height
    // keeps a whole shop in view on any shape of screen
    cam.fov = Math.max(32, THREE.MathUtils.radToDeg(2 * Math.atan((wide ? 0.53 : 0.25) / aspect)))
    // leaves room for the caption: beside the scene on desktop, under it on a phone
    cam.setViewOffset(size.width, size.height, wide ? -size.width * 0.17 : 0, wide ? 0 : size.height * 0.14, size.width, size.height)
    cam.updateProjectionMatrix()
  }, [size, camera])
  useFrame((_, delta) => {
    const now = pace.current
    if (delta < 0.2) {
      now.time += delta
      if (++now.frames === 45) {
        now.slow ||= now.time / 45 > 0.0225
        now.time = now.frames = 0
      }
    }
    // a struggling device gets a softer picture, but only while standing still: changing it mid-walk shows as a jolt
    const resting = Math.abs(progress.current - now.at) < 0.00002
    now.at = progress.current
    if (now.slow && resting) {
      now.slow = false
      if (now.dpr > 0.7) setDpr((now.dpr = Math.max(0.7, now.dpr - 0.25)))
    }
  })
  return null
}

/** Carries the camera along the stops at an even pace, with a little give from the pointer. */
export function Rail({ progress, stops, still }: { progress: Progress; stops: Stop[]; still: boolean }) {
  const { camera, size } = useThree()
  const sway = useRef({ x: 0, y: 0 })
  const path = useMemo(() => {
    const line = (read: (s: Stop) => number) => through(stops.map((s) => [s.at, read(s)]))
    return {
      eye: [0, 1, 2].map((i) => line((s) => s.eye[i])),
      look: [0, 1, 2].map((i) => line((s) => s.look[i])),
      wide: line((s) => s.wide ?? 0), tall: line((s) => s.tall ?? 0), rise: line((s) => s.rise ?? 0),
    }
  }, [stops])
  useFrame(({ pointer }, delta) => {
    const p = progress.current
    const wide = beside(size)
    const shift = wide ? path.wide(p) : 0
    const rise = wide ? 0 : path.rise(p)
    if (!still) {
      sway.current.x = damp(sway.current.x, pointer.x * 0.3, 2.5, delta)
      sway.current.y = damp(sway.current.y, pointer.y * 0.16, 2.5, delta)
    }
    camera.position.set(path.eye[0](p) + shift + sway.current.x, path.eye[1](p) + rise + sway.current.y, path.eye[2](p) + (wide ? 0 : path.tall(p)))
    camera.lookAt(path.look[0](p) + shift, path.look[1](p) + rise, path.look[2](p))
  })
  return null
}

export default function Stage({ progress, still, children }: { progress: Progress; still: boolean; children: ReactNode }) {
  return (
    <Canvas
      onCreated={({ gl, clock }) => {
        gl.toneMapping = THREE.NeutralToneMapping
        gl.toneMappingExposure = 1.12
        // people who ask for less motion get a street where time stands still
        if (still) { clock.autoStart = false; clock.stop(); clock.elapsedTime = 0 }
      }}
      shadows="percentage"
      dpr={[1, 1.5]}
      camera={{ fov: 32, near: 0.1, far: 120 }}
      gl={{ powerPreference: 'high-performance' }}
      eventSource={document.body}
      eventPrefix="client"
    >
      <Fit progress={progress} />
      {children}
    </Canvas>
  )
}

/** A texture drawn by `paint`, which gets a 2D context already sized to w by h. */
export function drawing(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** The same, for a drawing that belongs to one part of the street and never changes. */
export function useDrawing(...of: Parameters<typeof drawing>) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const texture = useMemo(() => drawing(...of), [])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

export const font = () => getComputedStyle(document.documentElement).getPropertyValue('--display') || 'sans-serif'

/** Prepares every surface and picture before the walk, so nothing has to be made halfway through the walk. */
export function WarmUp({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    scene.traverse((o) => {
      const { material } = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
      if (material?.map) gl.initTexture(material.map)
    })
    // one frame with everything in it, drawn while the shutter is still down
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
  // the shutter lifts once the real scene has been on screen for a couple of frames
  const seen = useRef(0)
  useFrame(() => { if (++seen.current === 3) onReady() })
  // shadows are redrawn every other frame, which nobody can see and phones are grateful for
  const odd = useRef(false)
  useFrame(() => { if ((odd.current = !odd.current)) gl.shadowMap.needsUpdate = true })
  return null
}
