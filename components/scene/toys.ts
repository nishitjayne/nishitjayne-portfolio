/** Small models that turn up in more than one place. */
import { ExtrudeGeometry, Shape, SphereGeometry } from 'three'
import type { Kit } from './kit.ts'
import { rod, tube } from './parts.ts'

const profile = (points: [number, number][], wide: number) => {
  const shape = new Shape()
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  return new ExtrudeGeometry(shape, { depth: wide - 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).translate(0, 0, -(wide - 0.08) / 2)
}

/** An auto rickshaw, looking to the right. */
export function rickshaw(k: Kit) {
  const [black, yellow] = ['#25272c', '#e3a81e']
  k.put(profile([[-1.12, 0.3], [-1.16, 0.92], [-0.42, 0.96], [-0.34, 0.5], [0.42, 0.46], [0.6, 0.96], [0.86, 0.92], [1.14, 0.56], [1.1, 0.34], [0.7, 0.3]], 1.16), black, { of: 'metal' })
  k.put(profile([[-1.17, 0.94], [-1.14, 1.5], [-0.98, 1.68], [0.44, 1.7], [0.64, 1.6], [0.6, 1.54], [-0.5, 1.52], [-0.52, 0.96]], 1.2), yellow, { of: 'cloth' })
  for (const s of [-1, 1]) { rod(k, [0.62, 0.94, s * 0.55], [0.6, 1.58, s * 0.56], 0.022, black); rod(k, [-0.05, 0.46, s * 0.56], [-0.05, 1.54, s * 0.57], 0.018, black) }
  k.box([-0.62, 0.74, 0], [0.5, 0.16, 0.95], '#7a2f2a', { of: 'cloth' })
  k.box([-0.84, 1.08, 0], [0.12, 0.5, 0.95], '#7a2f2a', { of: 'cloth' })
  k.put(tube(0.16, 0.42, 12, 0.13), '#8a7a55', { at: [0.2, 1.0, 0] }) // the driver, in khaki
  k.put(new SphereGeometry(0.115, 12, 10), '#8a5a3c', { at: [0.22, 1.34, 0] })
  rod(k, [0.24, 1.1, 0.12], [0.52, 1.0, 0.16], 0.035, '#8a7a55')
  for (const [x, z] of [[0.92, 0], [-0.74, 0.5], [-0.74, -0.5]]) { k.put(tube(0.21, 0.11, 16), '#141518', { at: [x, 0.21, z], turn: [Math.PI / 2, 0, 0] }); k.put(tube(0.1, 0.12, 12), '#b9bcc2', { at: [x, 0.21, z], turn: [Math.PI / 2, 0, 0], of: 'metal' }) }
  k.put(new SphereGeometry(0.075, 10, 8), '#ffe2ad', { at: [1.08, 0.74, 0], of: 'glow' })
  k.box([-1.19, 0.6, 0.44], [0.03, 0.09, 0.12], '#d2402b', { of: 'glow', cell: 9 })
  k.box([0.05, 0.62, 0.6], [0.5, 0.05, 0.012], yellow, { cell: 9 })
}
