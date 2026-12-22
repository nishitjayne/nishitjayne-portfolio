'use client'
import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { damp } from './Stage'
import type { Point } from './plan'

/** Tells the page, outside the 3D scene, what is under the pointer, what to say, or where to go. */
export const tell = (kind: 'hint' | 'say' | 'go', detail: unknown) => dispatchEvent(new CustomEvent(`scene:${kind}`, { detail }))

// the scene listens to the whole page, so a click on a caption or the top bar must not also land on the shop behind it
export const blocked = (e: ThreeEvent<PointerEvent | MouseEvent>) => !!(e.nativeEvent.target as Element | null)?.closest?.('.caption, .top, .bubble, .shutter, dialog, a, button, summary')

let hovered: object | null = null
// how many clickable things this one sits inside: a football in a house belongs to the football, not the house
const Depth = createContext(0)

/** A hover with more to say: a small card with a stall's details, the way a shop has its caption. */
export type Card = { name: string; kind: string; line: string; trim: string; action: string }
const SMALLEST = new THREE.Vector3(0.05, 0.05, 0.05)

type TapProps = {
  at?: Point
  hint: string | Card // what the label by the pointer says, or a card for things with details
  go?: string // a page or a mailto: link
  say?: string | (() => string) // a line in a speech bubble where you clicked
  onTap?: () => void
  grow?: number // how much it swells under the pointer; 1 for things that move on their own
  hit?: boolean // false for something whose children move about inside it, like the moon
  children: ReactNode
}

/**
 * Makes whatever is inside it clickable, with a clear hover: it swells a little and the pointer gets a label.
 * The pointer is tested against one invisible box round the whole thing, not every part of it,
 * so moving the mouse over the street costs next to nothing.
 */
export function Tap({ at, hint, go, say, onTap, grow = 1.03, hit = true, children }: TapProps) {
  const outer = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const box = useRef<THREE.Mesh>(null)
  const over = useRef(false)
  const me = useRef({})
  const depth = useContext(Depth) + 1
  const inner_ = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.intersections.some((i) => (i.object.userData.tapDepth ?? 0) > depth)
  useLayoutEffect(() => {
    const [o, g, b] = [outer.current, inner.current, box.current]
    if (!hit || !o || !g || !b) return
    o.updateWorldMatrix(true, true)
    const back = o.matrixWorld.clone().invert()
    const bounds = new THREE.Box3()
    const part = new THREE.Box3()
    g.traverse((m) => {
      const mesh = m as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.geometry.boundingBox ?? mesh.geometry.computeBoundingBox()
      bounds.union(part.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld).applyMatrix4(back))
    })
    if (bounds.isEmpty()) return
    bounds.getCenter(b.position)
    bounds.getSize(b.scale).max(SMALLEST)
  }, [hit])
  const set = (on: boolean) => {
    // a label hidden by scrolling comes back with the next move, so it is resent while the pointer stays on
    if (over.current === on) { if (on) tell('hint', hint); return }
    over.current = on
    if (on) { hovered = me.current; tell('hint', hint) }
    else if (hovered === me.current) { hovered = null; tell('hint', null) }
  }
  useFrame((_, dt) => {
    const g = inner.current
    if (!g || grow === 1) return
    const want = over.current ? grow : 1
    if (g.scale.x === want) return
    const s = damp(g.scale.x, want, 16, dt)
    g.scale.setScalar(Math.abs(s - want) < 0.0005 ? want : s)
  })
  const events = {
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      if (inner_(e)) return set(false) // something clickable inside this one is under the pointer: it answers
      e.stopPropagation()
      set(!blocked(e))
    },
    onPointerOut: () => set(false),
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (inner_(e)) return
      e.stopPropagation()
      if (blocked(e)) return
      onTap?.()
      const line = typeof say === 'function' ? say() : say
      if (line) tell('say', { text: line, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY })
      if (go) tell('go', go)
    },
  }
  return (
    <group ref={outer} position={at}>
      <group ref={inner} {...(hit ? {} : events)}><Depth.Provider value={depth}>{children}</Depth.Provider></group>
      {hit && <mesh ref={box} visible={false} userData={{ tapDepth: depth }} {...events}><boxGeometry /></mesh>}
    </group>
  )
}
