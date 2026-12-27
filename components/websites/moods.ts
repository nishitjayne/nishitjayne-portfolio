/** Each website spills out of its screen into the hall: its colour, and what drifts through the air in front of it. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial } from 'three'
import { random } from '../scene/kit.ts'
import { FAR } from './set.ts'

/** kind: 0 stars, 1 snow, 2 smoke rings, 3 maple leaves, 4 soft shapes, 5 petals */
export type Mood = { ink: string; kind: number; inks: [string, string, string]; many: number; size: number }
export const moods: Record<string, Mood> = {
  spacegrow: { ink: '#4f63e8', kind: 0, inks: ['#ffffff', '#9fb6ff', '#7fd4ff'], many: 1, size: 0.07 },
  'kali-house': { ink: '#8fb9cf', kind: 1, inks: ['#ffffff', '#e8f2f8', '#cfe2ee'], many: 1, size: 0.085 },
  dhuan: { ink: '#e0419b', kind: 2, inks: ['#ff5fa8', '#ffc53a', '#48d6e8'], many: 0.09, size: 0.95 },
  maplenest: { ink: '#2f9a62', kind: 3, inks: ['#d8432b', '#e98a2c', '#b52a2f'], many: 0.16, size: 0.3 },
  velmesa: { ink: '#9a8cf0', kind: 4, inks: ['#d7a4f0', '#8fd6cf', '#f1b98d'], many: 0.1, size: 0.42 },
  invitations: { ink: '#e8a33a', kind: 5, inks: ['#f59a1c', '#ffc93f', '#e8641c'], many: 0.34, size: 0.15 },
}

const MOST = 420
export function spill() {
  const rnd = random(31)
  const at = new Float32Array(MOST * 3)
  const more = new Float32Array(MOST * 3)
  for (let i = 0; i < MOST * 3; i++) { at[i] = rnd(); more[i] = rnd() }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setAttribute('more', new BufferAttribute(more, 3))
  const u = { time: { value: 0 }, show: { value: 0 }, kind: { value: 0 }, size: { value: 0.1 }, tall: { value: 900 }, inks: { value: [new Color(), new Color(), new Color()] } }
  const m = new Points(g, new ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 more;
      uniform float time, show, kind, size, tall;
      varying float vA; varying float vTurn; varying float vFlip; varying float vPick; varying float vShape;
      void main() {
        vec3 p = position; float t = time; vec3 at; float life = 1.;
        if (kind < .5) { // stars fly out of the screen and past the visitor
          float z = fract(p.z + t * (.02 + .03 * more.x));
          vec2 way = (p.xy - .5) * vec2(9., 6.) * (.75 + z * .7);
          at = vec3(way.x, 2.7 + way.y, ${(FAR + 0.2).toFixed(1)} + z * 6.);
          life = smoothstep(0., .15, z) * smoothstep(1., .75, z) * (.55 + .45 * sin(t * (1.5 + more.y * 3.) + more.z * 40.));
        } else if (kind > 1.5 && kind < 2.5) { // smoke climbs
          float y = fract(p.y + t * (.02 + .02 * more.x));
          at = vec3((p.x - .5) * 11. + sin(t * .35 + more.y * 20.) * .6, y * 6.4 - .2, ${FAR.toFixed(1)} - .4 + p.z * 4.);
          life = smoothstep(0., .2, y) * smoothstep(1., .55, y) * .5;
        } else if (kind > 3.5 && kind < 4.5) { // shapes hang in the air
          at = vec3((p.x - .5) * 11., 2.8 + (p.y - .5) * 6. + sin(t * .4 + more.x * 20.) * .35, ${FAR.toFixed(1)} - .3 + p.z * 4.);
          life = .62;
        } else { // snow, leaves and petals fall
          float down = kind < 1.5 ? .075 + .06 * more.x : .07 + .07 * more.x;
          float y = fract(p.y - t * down);
          at = vec3((p.x - .5) * 11.5 + sin(t * (.5 + more.y) + more.z * 20.) * (kind < 1.5 ? .22 : .5), y * 6.6 - .1, ${FAR.toFixed(1)} + .1 + p.z * 5.);
          life = smoothstep(0., .08, y) * smoothstep(1., .9, y);
        }
        vTurn = more.y * 6.28 + t * (more.z - .5) * (kind < 1.5 ? 0. : 1.6);
        vFlip = kind > 2.5 && (kind < 3.5 || kind > 4.5) ? cos(t * (1. + more.x * 1.4) + more.y * 20.) : 1.;
        vPick = more.z; vShape = more.x;
        vec4 eye = viewMatrix * vec4(at, 1.);
        gl_Position = projectionMatrix * eye;
        float side = gl_Position.x / gl_Position.w;
        vA = show * life * mix(.22, 1., smoothstep(-.5, -.12, side)); // quiet behind the words
        gl_PointSize = min(size * (.55 + .9 * more.x) * projectionMatrix[1][1] * tall * .5 / -eye.z, tall * .16);
      }`,
    fragmentShader: /* glsl */ `
      uniform float kind; uniform vec3 inks[3];
      varying float vA; varying float vTurn; varying float vFlip; varying float vPick; varying float vShape;
      void main() {
        vec2 q = gl_PointCoord * 2. - 1.;
        float c = cos(vTurn), s = sin(vTurn);
        q = mat2(c, -s, s, c) * q;
        q.x /= max(.18, abs(vFlip));
        float r = length(q), a = 0.;
        vec3 ink = vPick < .4 ? inks[0] : vPick < .75 ? inks[1] : inks[2];
        if (kind < .5) a = exp(-r * r * 9.) + exp(-r * r * 60.);
        else if (kind < 1.5) a = smoothstep(1., .25, r) * .9;
        else if (kind < 2.5) a = exp(-pow((r - .62) * 5.2, 2.)) * .55 + smoothstep(1., 0., r) * .08;
        else if (kind < 3.5) { // a maple leaf: five points round a stalk
          float w = atan(q.x, -q.y);
          float edge = .30 + .5 * pow(abs(cos(w * 2.5)), .7) * (.62 + .38 * cos(w)) + .06 * cos(w * 17.);
          a = smoothstep(edge + .04, edge - .04, r);
          a = max(a, step(abs(q.x), .035) * step(0., q.y) * step(q.y, .85));
          ink *= .8 + .35 * smoothstep(.06, .0, abs(q.x)) + .2 * vFlip;
        } else if (kind < 4.5) {
          if (vShape < .35) a = smoothstep(.02, -.02, max(abs(q.x) * .866 + q.y * .5, -q.y) - .5);
          else a = smoothstep(.03, -.03, r - .72 - .12 * sin(atan(q.y, q.x) * 3. + vTurn));
          a *= .8;
        } else {
          float w = q.y * .5 + .5;
          a = smoothstep(.06, -.06, abs(q.x) - .5 * sin(3.1416 * clamp(w, 0., 1.)) * (.6 + .5 * w));
          ink *= .75 + .4 * w + .15 * vFlip;
        }
        if (a * vA < .01) discard;
        gl_FragColor = vec4(ink, min(1., a) * vA);
        gl_FragColor = sRGBTransferOETF(gl_FragColor); // never in the reflection
      }`,
  }))
  m.frustumCulled = false
  m.renderOrder = 6
  let now = ''
  return {
    points: m,
    /** `show` from 0 to 1. What drifts there changes only while nothing is to be seen. */
    frame(time: number, dt: number, slug: string, show: number, tall: number) {
      u.time.value = time
      u.show.value += ((slug === now ? show : 0) - u.show.value) * (1 - Math.exp(-(dt || 1) * 4.4))
      u.tall.value = tall
      m.visible = u.show.value > 0.01
      if (slug === now || m.visible) return
      now = slug
      const mood = moods[slug]
      u.kind.value = mood.kind
      u.size.value = mood.size
      u.inks.value.forEach((c, i) => c.set(mood.inks[i]))
      g.setDrawRange(0, Math.round(MOST * mood.many))
      m.material.blending = mood.kind === 0 || mood.kind === 2 ? AdditiveBlending : NormalBlending
    },
  }
}
