/**
 * The look of every set. One small family of shaders draws all of it, so there is little for the graphics card to
 * prepare: surfaces show light that was worked out beforehand (scripts/bake.ts), and moving things get a simple
 * version of the same light. The far end of the street fades into exactly the sky behind it.
 */
import { Color, DataTexture, DoubleSide, FrontSide, GLSL3, LinearFilter, LinearMipmapLinearFilter, Matrix4, RawShaderMaterial, RepeatWrapping, Vector3, type Texture } from 'three'
import { random, type Point } from './kit.ts'
import { LAMP_MAX, SKY_MAX } from './light.ts'

/** Where the sun stands over the street: up on the left, in front of the shops. Of length 1. */
export const SUNNY = [-0.4508, 0.6211, 0.6411]

/** Soft noise that repeats without a seam: fine grain in red, broad patches in green, long streaks in blue. */
function grain() {
  const n = 256
  const rnd = random(77)
  const ease = (t: number) => t * t * (3 - 2 * t)
  const layer = (across: number, down: number) => {
    const dots = Array.from({ length: across * down }, rnd)
    const out = new Float64Array(n * n)
    for (let y = 0; y < n; y++) {
      const v = (y / n) * down
      const j = Math.floor(v)
      const [t, row, below] = [ease(v - j), j * across, ((j + 1) % down) * across]
      for (let x = 0; x < n; x++) {
        const u = (x / n) * across
        const i = Math.floor(u), s = ease(u - i), next = (i + 1) % across
        out[y * n + x] = (dots[row + i] * (1 - s) + dots[row + next] * s) * (1 - t) + (dots[below + i] * (1 - s) + dots[below + next] * s) * t
      }
    }
    return out
  }
  const [fine, finer, finest, broad, broader, long, longer] = [layer(32, 32), layer(64, 64), layer(128, 128), layer(8, 8), layer(16, 16), layer(64, 4), layer(128, 8)]
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = 255 * (fine[i] * 0.4 + finer[i] * 0.35 + finest[i] * 0.25)
    data[i * 4 + 1] = 255 * (broad[i] * 0.62 + broader[i] * 0.28 + finer[i] * 0.1)
    data[i * 4 + 2] = 255 * (long[i] * 0.6 + longer[i] * 0.4)
    data[i * 4 + 3] = 255
  }
  const t = new DataTexture(data, n, n)
  t.wrapS = t.wrapT = RepeatWrapping
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

/** What every surface needs to know about the evening. The set on show keeps it up to date. */
export const air = {
  grain: { value: null as unknown as Texture },
  time: { value: 0 },
  day: { value: 0 }, // 1 when the sun is up; only the street has days
  rain: { value: 0 },
  cloud: { value: 0 }, // how much of the sky is covered
  late: { value: 0 }, // 0 just after sunset, 1 at night
  indoors: { value: 0 }, // 1 in the halls, where there is no sky to fade into
  sky: { value: new Color() }, // the light the open sky gives
  sun: { value: new Color(0, 0, 0) }, // the light the sun gives, and only the street has one
  shade: { value: null as Texture | null }, // what stands in its way (outside.ts)
  sunward: { value: new Matrix4() }, // and where a spot of the street is in there
  hall: { value: new Color('#0c1424') }, // what the halls fade into
  who: { value: 0 }, // where the visitor stands: the lamps there burn brightest
  dim: { value: 1 }, // how much of their light the lamps further off keep
  lift: { value: new Vector3(0, 0, 0) }, // the building the mouse is on, from x to x, and how much brighter it is
  near: { value: 0.0075 }, // how quickly things fade with distance
  posts: { value: Array(7).fill(-999) as number[] }, // where along the street its lamps stand, for all that is polished
  film: { value: 1 }, // 1 for the screen, 0 while the reflection is taken
}
export const wake = () => { air.grain.value ??= grain() }

/** The sky in any direction, in light rather than paint. Used by the sky itself, the haze and the wet road. */
const SKY = /* glsl */ `
  uniform float late;
  /** A cloud: lit from below by the last light, white by day, grey before the rain. */
  vec3 puff(float h) {
    vec3 c = mix(vec3(.42, .17, .13), vec3(.04, .042, .08), late) * (.35 + .65 * exp(-h * 5.)) + vec3(.03, .05, .11) * (1. - late * .7);
    return mix(c, mix(vec3(1.05, 1.02, .98), vec3(.34, .38, .44), max(rain, cloud * .5)), day);
  }
  vec3 skyAt(vec3 d) {
    float h = max(d.y, 0.);
    vec2 way = normalize(d.xz + 1e-5);
    float west = pow(max(dot(way, normalize(vec2(-1.1, -1.))), 0.), 3.);
    vec3 low = mix(vec3(.125, .165, .33), vec3(.026, .044, .10), late);
    vec3 mid = mix(vec3(.042, .092, .25), vec3(.009, .020, .062), late);
    vec3 top = mix(vec3(.009, .026, .098), vec3(.0025, .006, .023), late);
    vec3 c = mix(low, mid, smoothstep(0., .22, h));
    c = mix(c, top, smoothstep(.14, .72, h));
    vec3 glow = mix(vec3(1.25, .46, .17), vec3(.13, .075, .07), late) * (1. - .8 * day);
    c = mix(c, mix(mix(vec3(.50, .70, .92), vec3(.20, .46, .92), smoothstep(0., .3, h)), vec3(.075, .21, .56), smoothstep(.18, .8, h)), day);
    c += glow * (exp(-h * 15.) * (.10 + .9 * west) + .12 * exp(-h * 4.5) * west);
    return mix(c, puff(h), .62 * max(rain * .75, cloud * .7) * smoothstep(-.05, .2, d.y)); // a covered sky, and whatever is far away fades into that too
  }
`

/**
 * From light to the numbers a screen wants: the film curve, then the steps of the screen. The reflection stays plain light.
 * three.js can do this too, but with a second program for every surface, and the shutter waits for every program.
 */
export const FILM = /* glsl */ `
  #include <tonemapping_pars_fragment>
  uniform float film;
  vec4 filmed(vec4 c) { return film > .5 ? sRGBTransferOETF(vec4(ACESFilmicToneMapping(c.rgb), c.a)) : c; }
`

const HEAD = /* glsl */ `
  uniform sampler2D grain;
  uniform float time;
  uniform float day;
  uniform float rain;
  uniform float cloud;
  uniform float indoors;
  uniform vec3 sky;
  uniform vec3 hall;
  uniform float near;
  uniform float who;
  uniform float dim;
  uniform vec3 lift;
  uniform float posts[7];
  float spot(float x) {
    float d = (x - who) / 8.;
    return (1. - .72 * day) * mix(dim, 1., exp(-d * d)) * (1. + lift.z * step(lift.x, x) * step(x, lift.y));
  }
  ${SKY}
  ${FILM}
  /** Fades far things into the air behind them. */
  vec3 air(vec3 c, vec3 at) {
    vec3 d = at - cameraPosition;
    float far = length(d);
    vec3 behind = hall;
    if (indoors < .5) behind = skyAt(normalize(vec3(d.x, max(d.y, 0.) * .6 + far * .05, d.z)));
    return mix(behind, c, exp(-pow(far * near, 1.7)));
  }
`

/** The last step for everything that reaches the screen: a breath of film grain, then the film. */
export const FINISH = /* glsl */ `
  if (film > .5) gl_FragColor.rgb *= 1. + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .05;
  gl_FragColor = filmed(gl_FragColor);
`

/** What the corners of a surface tell its dots. A surface without paint or without baked light has nothing to say about them. */
const TOLD = /* glsl */ `
  #ifdef TINTED
    varying vec3 vTint;
    varying float vKind;
  #endif
  #ifdef BAKED
    varying vec3 vLamp;
    varying float vSky;
  #endif
  #ifdef BONES
    varying float vLayer;
    varying vec3 vOwn;
  #endif
  varying vec3 vAt;
  varying vec3 vFace;
  varying vec2 vUv;
`

const VERTEX = /* glsl */ `
  precision highp float;
  precision highp int;
  #define varying out
  uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
  uniform float time;
  in vec3 position, normal;
  in vec2 uv;
  in vec4 tint, light;
  #ifdef BONES
    in vec4 bone, hold;
    uniform mat4 bones[BONES];
  #endif
  ${TOLD}
  void main() {
    vec4 at = vec4(position, 1.);
    vec3 face = normal;
    #ifdef BONES
      mat4 held = bones[int(bone.x)] * hold.x + bones[int(bone.y)] * hold.y + bones[int(bone.z)] * hold.z + bones[int(bone.w)] * hold.w;
      // the same skin again and again, each time a little further out; the hairs lie towards the tail
      vLayer = float(gl_InstanceID) / LAYERS;
      vOwn = position;
      at = held * vec4(position + normalize(normal + vec3(-.8, -.45, 0.) * vLayer) * uv.x * vLayer, 1.);
      face = mat3(held) * face;
    #endif
    at = modelMatrix * at;
    vFace = normalize(mat3(modelMatrix) * face);
    vUv = uv;
    #ifdef TINTED
      vTint = pow(tint.rgb, vec3(2.2));
      vKind = tint.a * 255.;
      #ifdef BONES
        if (vKind > 9.5) vTint = tint.rgb;
      #endif
      // leaves stir, the higher the more
      if (vKind > 6.5 && vKind < 9.5) at.xyz += vec3(sin(time * 1.3 + at.x * 1.1 + at.y * 2.), sin(time * 1.7 + at.x * 2.3) * .6, sin(time * 1.1 + at.z * 1.7)) * (.022 * smoothstep(1., 4., at.y) + .035 * smoothstep(4., 8., at.y));
    #endif
    #ifdef BAKED
      vLamp = light.rgb * light.rgb * ${LAMP_MAX.toFixed(1)};
      vSky = light.a * light.a * ${SKY_MAX.toFixed(1)};
    #endif
    vAt = at.xyz;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`

const FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  #define varying in
  #define texture2D texture
  layout(location = 0) out vec4 dotted;
  #define gl_FragColor dotted
  uniform vec3 cameraPosition;
  #include <colorspace_pars_fragment>
  uniform float power;
  uniform float glow;
  uniform float fade;
  uniform float cut;
  uniform float own;
  uniform vec3 keyAt[2];
  uniform vec3 keyInk[2];
  uniform vec3 sun;
  uniform highp sampler2DShadow shade;
  uniform mat4 sunward;
  #ifdef PICTURE
    uniform sampler2D picture;
    uniform vec4 crop;
  #endif
  ${TOLD}
  #ifndef TINTED
    const vec3 vTint = vec3(1.);
    const float vKind = 0.;
  #endif
  #ifndef BAKED
    const float vSky = 0.;
  #endif
  #ifdef BONES
    uniform vec3 coat[3];
  #endif
  #ifndef FUR_WET
    #define FUR_WET 0.
  #endif
  ${HEAD}

  const vec3 SUN = vec3(${SUNNY.join()});
  /** How much of the sun reaches this spot: 1 in the open, 0 behind something, and soft at the edge of a shadow. */
  float sunny(vec3 n) {
    if (sun.r < .01) return 0.;
    vec3 p = (sunward * vec4(vAt + n * .04, 1.)).xyz;
    vec2 dot_ = .8 / vec2(textureSize(shade, 0));
    float lit = 0.;
    for (int i = 0; i < 4; i++) lit += textureLod(shade, vec3(p.xy + dot_ * (vec2(i & 1, i >> 1) * 2. - 1.), p.z), 0.);
    return lit * .25;
  }

  /** The grain of each material, drawn from where the surface is, so no pictures are needed. */
  vec3 made(vec3 c, vec3 n) {
    vec2 p = abs(n.y) > .6 ? vAt.xz : abs(n.x) > .6 ? vAt.zy : vAt.xy;
    vec3 fine = texture2D(grain, p * .41).rgb;
    if (vKind < .5) return c * (.94 + .12 * fine.r);
    if (vKind < 1.5) { // plaster: patches, and rain marks running down
      float patchy = texture2D(grain, p * .043).g;
      float rain = texture2D(grain, vec2(p.x * .21, p.y * .035)).b;
      return c * (.76 + .34 * patchy + .10 * fine.r) * (1. - .30 * smoothstep(.56, .86, rain) * step(abs(n.y), .6));
    }
    if (vKind < 2.5) { // paving, laid like bricks
      vec2 q = vec2(p.x / .74 + .5 * mod(floor(p.y / .37), 2.), p.y / .37);
      vec2 w = fwidth(q);
      vec2 edge = abs(fract(q) - .5);
      float joint = max(smoothstep(.48 - w.x, .5 - w.x * .3, edge.x), smoothstep(.46 - w.y, .5 - w.y * .3, edge.y));
      float stone = texture2D(grain, floor(q) * vec2(.173, .291)).r;
      return c * (.72 + .5 * stone) * (.9 + .2 * fine.r) * (1. - .42 * joint * clamp(1.2 - w.y * 1.6, 0., 1.));
    }
    if (vKind < 3.5) return c * (.74 + .42 * texture2D(grain, (abs(n.y) > .6 ? p.yx : p) * vec2(.55, .06)).b + .10 * fine.r); // wood
    if (vKind < 4.5) { // clay roof tiles in rows
      vec2 q = vec2(vAt.x / .26, (vAt.y + vAt.z * .35) / .17);
      vec2 w = fwidth(q);
      float curve = .5 + .5 * cos(6.2832 * q.x);
      float row = smoothstep(0., .25 + w.y, fract(q.y));
      return c * (.55 + .5 * curve * clamp(1.3 - w.x, 0., 1.)) * (.62 + .38 * row) * (.8 + .4 * texture2D(grain, floor(q) * .137).r);
    }
    return c * (.95 + .1 * fine.r);
  }

  /** Paint, glass and chrome (which = 0, 1, 2): what they show of the evening round them, and a spark for every lamp. */
  vec3 polished(vec3 c, vec3 lit, vec3 n, vec3 v, float which, float open, float bare) {
    vec3 r = reflect(-v, n);
    float flat_ = clamp(dot(n, v), 0., 1.);
    // the sky, a dark line of roofs with warm lights along its foot, and the wet road
    float roofs = .075 + .03 * sin(r.x * 5.3 + 1.) + .018 * sin(r.x * 12.7);
    float foot = (r.y - .02) / .022;
    float lights = exp(-foot * foot) * (.55 + .45 * sin(r.x * 9. + .6) * sin(r.x * 4.1));
    vec3 ground = mix(mix(vec3(.045, .030, .024), vec3(.012, .011, .014), smoothstep(0., .5, -r.y)), vec3(.30, .28, .26), day) + .10 * lit;
    vec3 town = mix(vec3(.014, .013, .024) + vec3(1.1, .54, .20) * lights * .7, vec3(.30, .32, .35), day);
    vec3 seen = indoors < .5 ? mix(mix(ground, town, smoothstep(-.035, .0, r.y)), skyAt(r) * 1.7, smoothstep(roofs - .015, roofs + .02, r.y)) : hall + .25 * lit * (.6 + .4 * r.y);
    vec3 spark = sun * bare * 4.3 * pow(max(dot(r, SUN), 0.), 420.);
    #ifdef BAKED
      for (int i = 0; i < 7; i++) {
        vec3 d = vec3(posts[i], 3.88, 1.95) - vAt;
        float far = length(d);
        float hit = pow(max(dot(r, d / far), 0.), 46.);
        spark += vec3(1., .66, .36) * (1. - .8 * day) * (hit * .34 + pow(hit, 22.) * 7.) / (1. + far * far * .045);
      }
    #else
      for (int i = 0; i < 2; i++) {
        vec3 d = keyAt[i] - vAt;
        float hit = pow(max(dot(r, normalize(d)), 0.), 46.);
        spark += keyInk[i] * power * (1. - .8 * day) * (hit * .06 + pow(hit, 22.) * 1.1);
      }
    #endif
    float skin = pow(1. - clamp(dot(n, v), 0., 1.), 5.);
    if (which > 1.5) return (seen * 1.15 + .12 * lit) * c * open + spark * open;
    if (which > .5) return c * lit * .5 + (seen * (.20 + .8 * skin) + spark * .8) * open;
    // in full sun a bright colour would burn out to a pale one, on film as well: the paint keeps its own
    return c * lit * (.7 + .5 * flat_ * flat_) * (1. - .56 * day) + (seen * (.17 * (1. - .75 * day) + .8 * skin) + spark * .75) * open;
  }

  void main() {
    vec3 n = normalize(vFace);
    vec3 v = normalize(cameraPosition - vAt);
    if (dot(n, v) < 0.) n = -n;
    vec3 c = vTint;
    float a = fade;
    #ifdef PICTURE
      vec4 drawn = texture2D(picture, vUv * crop.xy + crop.zw);
      c *= drawn.rgb;
      a *= drawn.a;
      if (a < cut) discard;
    #endif
    #ifdef BONES
      if (vKind > 9.5) { // fur: how pale, how striped and how bright it is here, and which hairs reach this far out
        float across = vOwn.y + vOwn.z * 1.3;
        float hair = texture2D(grain, vec2(vOwn.x * 2.6 - vOwn.y * .5, across * 5.2)).r * 2.4 - .7;
        float streak = texture2D(grain, vec2(across * 5.5, vOwn.x * 3.4)).b;
        if (vLayer > 0.) a = smoothstep(vLayer - .16, vLayer + .16, hair);
        if (a < .1) discard;
        c = mix(mix(coat[0], coat[1], vTint.g), coat[2], smoothstep(.32, .68, vTint.r + (hair - .5) * .4)) * vTint.b * (.72 + .5 * streak);
        if (LAYERS > 1.) c *= .55 + .6 * vLayer;
      } else if (vLayer > 0.) discard;
    #endif
    if (vKind > 5.5 && vKind < 6.5) { // things that shine by themselves
      gl_FragColor = vec4(air(c * 1.7 * power * mix(1., spot(vAt.x), .5), vAt), a);
    } else {
      float towards = dot(n, SUN);
      if (vKind > 6.5 && vKind < 7.5) towards = max(towards, -.6 * towards); // the sun shines through a leaf
      float bare = towards > 0. ? sunny(n) : 0.;
      vec3 bright = sun * max(0., towards) * bare;
      #ifdef BAKED
        vec3 lit = vLamp * power * spot(vAt.x) + vSky * sky + bright;
      #else
        float open = .30 + .42 * (.5 + .5 * n.y) + .42 * max(0., dot(n, vec3(-.42, .55, .72)));
        vec3 lit = open * sky + bright;
        for (int i = 0; i < 2; i++) {
          vec3 d = keyAt[i] - vAt;
          float r2 = dot(d, d);
          lit += keyInk[i] * (1. - .72 * day) * power * (max(0., dot(n, d) / sqrt(r2)) + .16) / (.12 + r2);
        }
      #endif
      if (vKind > 10.5) {
        #ifdef BAKED
          float open = smoothstep(.02, .5, vSky);
        #else
          float open = 1.;
        #endif
        gl_FragColor = vec4(air(polished(c, lit, n, v, vKind - 11., open, bare), vAt), a);
      } else {
      vec3 shown = made(c, n) * lit + c * glow;
      // a sheen along the edges: wet stone, varnish and steel all catch the sky at a glancing angle
      float rim = pow(1. - clamp(dot(n, v), 0., 1.), 5.);
      // hairs that stand off the edge of a cat catch every lamp round it
      if (vKind > 9.5 && FUR_WET < .1) shown += pow(1. - clamp(dot(n, v), 0., 1.), 2.4) * lit * (c * .8 + .035);
      float wet = vKind > 9.5 ? FUR_WET : vKind > 6.5 && vKind < 7.5 ? .12 : vKind > 4.5 ? .55 : vKind > 1.5 && vKind < 2.5 && n.y > .6 ? .5 : .10;
      if (rim > .002) shown += rim * wet * (indoors < .5 ? skyAt(reflect(-v, n)) : hall + .4 * lit * c) * (.35 + .65 * min(1., vSky));
      gl_FragColor = vec4(air(shown, vAt), a);
      }
    }
    if (own * film > .5) gl_FragColor = sRGBTransferOETF(gl_FragColor);
    else { ${FINISH} }
  }
`

export type Look = { /** for things that move: the one or two lamps that light them */ lamps?: [at: Point, color: string, power: number][]; baked?: boolean; tinted?: boolean; picture?: Texture; /** only what is more than half there shows, so `fade` can bring parts in one by one */ cut?: boolean; glow?: number; power?: number; fade?: number; /** a photo or a website keeps its own colours */ own?: boolean; both?: boolean; clear?: boolean; /** one matrix for each bone, the three colours of the coat, and how many layers of fur */ cat?: { bones: Float32Array; coat: string[]; layers: number } }

/**
 * A surface. `baked` ones carry their own light, `picture` is painted on, `glow` shines without a lamp.
 * Its shader is a raw one: three.js would otherwise make another program for each way a surface is used (from both sides,
 * see-through, with soft edges), though not a line of it differs, and a laptop needs a fifth of a second for every one.
 */
export function soft({ lamps = [], baked, tinted = true, picture, cut, glow = 0, power = 1, fade = 1, own, both, clear, cat }: Look = {}) {
  wake()
  const near = [0, 1].map((i) => lamps[i] ?? ([[0, 9, 0], '#000000', 0] as const))
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    uniforms: { ...air, keyAt: { value: near.map(([at]) => new Vector3(...at)) }, keyInk: { value: near.map(([, ink, power]) => new Color(ink).multiplyScalar(power * 0.32)) }, power: { value: power }, glow: { value: glow }, fade: { value: fade }, cut: { value: cut ? 0.5 : 0 }, own: { value: own ? 1 : 0 }, picture: { value: picture ?? null }, crop: { value: [1, 1, 0, 0] }, ...(cat && { bones: { value: cat.bones }, coat: { value: cat.coat.map((ink) => new Color(ink)) } }) },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    defines: { ...(baked && { BAKED: '' }), ...(tinted && { TINTED: '' }), ...(picture && { PICTURE: '' }), ...(cat && { BONES: cat.bones.length / 16, LAYERS: cat.layers.toFixed(1), FUR_WET: cat.layers > 1 ? '0.' : '.5' }) },
    side: both ? DoubleSide : FrontSide,
    transparent: !!clear,
    depthWrite: !clear,
    alphaToCoverage: !!cat,
  })
}

/** The lines every other shader in the sets starts with. */
export const GLSL = HEAD
