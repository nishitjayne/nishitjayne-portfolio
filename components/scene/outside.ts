/** Everything beyond the pavement: the sky, the city in the haze, and the wet road that mirrors it all. */
import { BufferAttribute, BufferGeometry, Camera, DepthTexture, DoubleSide, HalfFloatType, LessEqualCompare, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, RedFormat, Scene, ShaderMaterial, UnsignedShortType, Vector3, WebGLRenderTarget, type Object3D, type WebGLRenderer } from 'three'
import { PANE } from '../street/city.ts'
import { air, FINISH, GLSL, SUNNY, wake } from './soft.ts'

/** The whole sky as one triangle behind everything. */
export function sky() {
  wake()
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 1, 3, -1, 1, -1, 3, 1]), 3))
  const mesh = new Mesh(g, new ShaderMaterial({
    uniforms: { ...air },
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWay;
      void main() {
        vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1., 1.);
        vWay = (inverse(viewMatrix) * vec4(v.xyz, 0.)).xyz;
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWay;
      ${GLSL}
      float star(vec2 p) {
        vec2 id = floor(p);
        float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
        vec2 at = fract(vec2(h * 57.3, h * 91.7)) * .7 + .15;
        return step(.93, h) * smoothstep(.09, .0, length(fract(p) - at)) * (.55 + .45 * sin(time * 1.6 + h * 90.));
      }
      void main() {
        vec3 d = normalize(vWay);
        vec3 c = skyAt(d);
        // long clouds that drift
        vec2 p = d.xz / (max(d.y, 0.) + .22);
        float drift = time * .0016;
        float puffs = texture2D(grain, p * vec2(.035, .085) + vec2(drift, .1)).g * .65 + texture2D(grain, p * vec2(.09, .21) + vec2(drift * 1.7, .4)).r * .35;
        puffs = smoothstep(.47, .78, puffs) * smoothstep(.02, .16, d.y) * smoothstep(.95, .3, d.y);
        c = mix(c, puff(max(d.y, 0.)), puffs * .62);
        puffs = max(puffs, max(rain, cloud)); // no star shines through
        vec2 q = vec2(atan(d.x, -d.z), d.y) * 58.;
        c += (star(q) + .6 * star(q * 1.7 + 9.)) * smoothstep(.10, .5, d.y) * (.12 + .88 * late) * (1. - day) * (1. - puffs) * vec3(.85, .92, 1.);
        gl_FragColor = vec4(c, 1.);
        ${FINISH}
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 100 // after everything solid, so only the sky that can be seen is painted
  return mesh
}

/** Far buildings: dark shapes in the haze whose windows come on as it gets late. */
export function city(geometry: BufferGeometry) {
  wake()
  return new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...air },
    vertexShader: /* glsl */ `
      attribute vec4 tint;
      varying vec3 vAt;
      varying vec3 vFace;
      varying vec4 vTint;
      void main() {
        vec4 at = modelMatrix * vec4(position, 1.);
        vAt = at.xyz;
        vFace = normal;
        vTint = tint;
        gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      varying vec3 vFace;
      varying vec4 vTint;
      uniform vec3 sun;
      ${GLSL}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = pow(vTint.rgb, vec3(2.2));
        c = mix(c, max(vec3(0.), mix(vec3(dot(c, vec3(.333))), c, 1.7)) * vec3(2., 1.72, 1.42), day); // the sun brings out what paint is left on them
        c *= (.34 + .5 * max(0., vFace.y) + .3 * max(0., vFace.z * .7 - vFace.x * .4)) * mix(mix(vec3(.20, .29, .52), vec3(.045, .065, .14), late), vec3(.85, .95, 1.15), day) + sun * .5 * max(0., dot(vFace, vec3(${SUNNY.join()})));
        if (abs(vFace.y) < .5 && vTint.a > .5 / 255.) {
          vec2 size = vTint.a * 255. < 1.5 ? vec2(${PANE.plaster}) : vec2(${PANE.paving});
          vec2 q = (abs(vFace.x) > .5 ? vAt.zy : vAt.xy) / size;
          vec2 id = floor(q);
          vec2 f = abs(fract(q) - .5);
          vec2 w = fwidth(q);
          vec2 edge = 1. - smoothstep(-w, w, f - vec2(.27, .30));
          float pane = edge.x * edge.y;
          float turn = hash(id + floor(vTint.rg * 91.));
          float busy = mix(.20, .46, late) * (.4 + 1.2 * hash(vec2(floor(vTint.r * 211.), id.y)));
          float on = step(turn, busy) * pane;
          float blur = clamp(max(w.x, w.y) * 1.5 - .25, 0., 1.);
          float lit = mix(on, busy * .32, blur);
          float mood = hash(id * 1.7 + 3.);
          vec3 ink = mood > .86 ? vec3(.55, .78, 1.) : mix(vec3(1., .56, .22), vec3(1., .76, .46), mood);
          // the lamp hangs from the ceiling, a bar runs down the middle, and where nobody is home the glass is dark
          lit *= mix((.62 + .9 * fract(q.y)) * (.25 + .75 * smoothstep(-w.x, w.x, f.x - .022)), 1., blur);
          c *= 1. - .34 * pane * (1. - on) * (1. - blur);
          c += ink * lit * (.16 + .7 * hash(id + 7.)) * mix(.8, 1.2, late) * (1. - .94 * day);
        }
        gl_FragColor = vec4(air(c, vAt), 1.);
        ${FINISH}
      }`,
  }))
}

/**
 * The shadows of a sunny day. The sun stands still over a street that stands still, so what is in its way is drawn once:
 * the whole street, pushed flat along the light onto the fronts of the shops, 116 by 16 metres of it, three centimetres to a dot.
 */
export function shadows(shapes: BufferGeometry[]) {
  const [left, low, wide, high, front, deep] = [-18, -3.2, 116, 16, 4.5, 13]
  const [x, y, z] = SUNNY
  const flat = new Matrix4().set(1 / wide, 0, -x / z / wide, -left / wide, 0, 1 / high, -y / z / high, -low / high, 0, 0, -1 / deep, front / deep, 0, 0, 0, 1)
  air.sunward.value.copy(flat)
  /** Draws them. */
  return (gl: WebGLRenderer) => {
    const long = Math.min(4096, gl.capabilities.maxTextureSize)
    const depthTexture = new DepthTexture(long, long / 8, UnsignedShortType)
    depthTexture.compareFunction = LessEqualCompare
    depthTexture.minFilter = depthTexture.magFilter = LinearFilter
    const picture = new WebGLRenderTarget(long, long / 8, { format: RedFormat, depthTexture })
    const eye = new Camera()
    eye.projectionMatrix.makeScale(2, 2, 2).setPosition(-1, -1, -1).multiply(flat)
    const ink = new ShaderMaterial({ side: DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.); }' })
    gl.setRenderTarget(picture)
    gl.render(new Scene().add(...shapes.map((shape) => new Mesh(shape, ink))), eye)
    gl.setRenderTarget(null)
    ink.dispose()
    air.shade.value = depthTexture
  }
}

/** The road after rain: dark asphalt, puddles, and the whole street upside down in it. */
export function wetRoad(geometry: BufferGeometry, glossy = 0) {
  wake()
  const seen = new Matrix4()
  const picture = new WebGLRenderTarget(16, 16, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, samples: 0 })
  const road = new Mesh(geometry, new ShaderMaterial({
    uniforms: { ...air, mirror: { value: picture.texture }, seen: { value: seen }, glossy: { value: glossy } },
    vertexShader: /* glsl */ `
      attribute vec4 tint;
      attribute vec4 light;
      uniform mat4 seen;
      varying vec4 vSeen;
      varying vec3 vAt;
      varying vec3 vTint;
      varying vec4 vLight;
      void main() {
        vec4 at = modelMatrix * vec4(position, 1.);
        vAt = at.xyz;
        vTint = pow(tint.rgb, vec3(2.2));
        vLight = vec4(light.rgb * light.rgb * 6., light.a * light.a * 1.6);
        vSeen = seen * at;
        gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D mirror;
      uniform float glossy;
      varying vec4 vSeen;
      varying vec3 vAt;
      varying vec3 vTint;
      varying vec4 vLight;
      ${GLSL}
      void main() {
        vec3 v = normalize(cameraPosition - vAt);
        vec2 p = vAt.xz;
        vec3 fine = texture2D(grain, p * .9).rgb;
        vec3 mid = texture2D(grain, p * .17 + .3).rgb;
        float low = texture2D(grain, p * vec2(.031, .052)).g * .7 + mid.g * .3;
        float puddle = max(smoothstep(.50, .60, low + rain * .07), glossy);
        // small rings where drops still fall off the wires
        vec2 bend = (vec2(fine.r, texture2D(grain, p * .9 + .5).r) - .5) * mix(.055, .006 + rain * (.012 + .012 * sin(time * 23. + fine.g * 40.)), puddle);
        vec2 uv = vSeen.xy / vSeen.w;
        float rough = mix(1., .12, puddle) * (1. - glossy * .5);
        vec3 deep = vec3(0.);
        float sum = 0.;
        for (int i = 0; i < 7; i++) {
          float t = (float(i) - 2.) / 4.;
          float w = exp(-t * t * 1.6);
          deep += textureLod(mirror, uv + bend + vec2((fine.b - .5) * .012 * rough, -t * .085 * rough), 3.2 * rough + abs(t) * rough).rgb * w;
          sum += w;
        }
        deep /= sum;
        float shine = mix(.08, 1., pow(1. - clamp(v.y, 0., 1.), mix(4.6, 2.8, puddle))) * mix(.72, 1., puddle);
        vec3 ground = vTint * (.55 + .8 * fine.r * mid.r * 1.6) * mix(1., .35, puddle) * (vLight.rgb * spot(vAt.x) + vLight.a * sky);
        vec3 c = ground + deep * shine;
        gl_FragColor = vec4(air(c, vAt), 1.);
        ${FINISH}
      }`,
  }))
  road.renderOrder = 1

  // the camera on the other side of the road, looking at the street from below
  const below = new PerspectiveCamera()
  const [at, to, up] = [new Vector3(), new Vector3(), new Vector3()]
  const flip = (p: Vector3, level: number) => { p.y = 2 * level - p.y; return p }
  /** Takes the upside-down picture. `hide` are things too small to be missed. */
  const reflect = (gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, hide: Object3D[], level = 0) => {
    camera.getWorldPosition(at)
    to.set(0, 0, -1).applyQuaternion(camera.quaternion).add(at)
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    below.position.copy(flip(at, level))
    below.up.copy(up.reflect(new Vector3(0, 1, 0)))
    below.lookAt(flip(to, level))
    below.updateMatrixWorld()
    below.projectionMatrix.copy(camera.projectionMatrix)
    below.projectionMatrix.elements[8] *= -1 // left and right trade places down there
    below.projectionMatrixInverse.copy(below.projectionMatrix).invert()
    seen.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(below.projectionMatrix).multiply(below.matrixWorldInverse)
    const shown = [road, ...hide].filter((o) => o.visible)
    for (const o of shown) o.visible = false
    air.film.value = 0
    gl.setRenderTarget(picture)
    gl.render(scene, below as Camera)
    gl.setRenderTarget(null)
    air.film.value = 1
    for (const o of shown) o.visible = true
  }
  const resize = (w: number, h: number) => {
    const wide = Math.min(720, Math.round(w * 0.6))
    picture.setSize(wide, Math.max(1, Math.round((wide * h) / w)))
  }
  return { road, reflect, resize }
}
