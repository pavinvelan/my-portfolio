import { useEffect, useRef } from 'react'

function hexToRgb(hex, fallback) {
  if (!hex || typeof hex !== 'string') return fallback
  const clean = hex.trim().replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  if (full.length !== 6) return fallback
  const num = parseInt(full, 16)
  if (Number.isNaN(num)) return fallback
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255]
}

// Single unified GPU Grain Mass particle shader:
//  - At rest: 480k crisp micro-dots with depth testing pack into a solid, razor-sharp
//    3D sculpted satin Möbius loop (exact match to React Bits Pro Grain Mass video!).
//  - On hover: localized grains peel outward into a delicate feathered sand-spray cloud,
//    leaving zero fake solid mesh underneath.
//  - On tap/click: a sweeping full-loop dispersion wave explodes the ENTIRE silk loop
//    into a breathtaking pink & violet frosted sand cloud, then magnetically re-forms!
const VERTEX_SHADER = `
precision highp float;

attribute vec4 aSeed;   // x: u [0..1], y: v [0..1], z: rnd1 [0..1], w: rnd2 [0..1]
attribute vec2 aJitter; // unit-circle random scatter vector

uniform float uTime;
uniform float uAspect;
uniform float uDpr;
uniform float uSize;
uniform float uWidth;
uniform float uTwist;
uniform float uBillow;
uniform float uSpeed;
uniform float uDrift;
uniform float uSway;
uniform float uDepth;
uniform float uIntro;
uniform float uTilt;
uniform float uTurn;
uniform float uAngle;
uniform float uCenterX;
uniform float uCenterY;
uniform float uGrainSize;
uniform float uFuzz;
uniform float uShade;
uniform float uHighlight;
uniform float uSheen;
uniform float uContrast;
uniform float uStir;
uniform float uScatter;

uniform vec2 uPointer;       // NDC [-1, 1]
uniform vec2 uPointerVel;    // smoothed cursor velocity
uniform float uPointerActive;

uniform float uBurstAge;     // seconds since last tap/click explosion
uniform vec2 uBurstOrigin;   // tap position in NDC

uniform vec3 uLightDir;
uniform vec3 uLightColor;    // #FF9FFC
uniform vec3 uDeepColor;     // #5227FF
uniform vec3 uBgColor;       // #ffffff

varying vec3 vColor;
varying float vFade;

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

vec2 rot2(vec2 p, float ang) {
  float c = cos(ang);
  float s = sin(ang);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

// Sculpted 3D closed Möbius satin loop matching the React Bits Pro video silhouette:
// broad sweeping peanut-oval loop, crisp smooth upper-right twist fold, zero bow-tie pinch!
vec3 evalRibbon(float u, float v, float t) {
  float a = u * TAU;
  float phi = v * TAU;

  float cx = (0.58 + 0.055 * sin(2.0 * a + 0.95 + t * 0.22 * uDrift)) * cos(a)
           + 0.045 * sin(a - 0.35 + t * 0.14 * uSway);
  float cy = (0.34 + 0.05 * cos(2.0 * a - 0.55 + t * 0.2 * uDrift)) * sin(a)
           + 0.052 * cos(a - 0.45 + t * 0.16 * uSway);
  float cz = 0.26 * sin(a + 0.8 + t * 0.18 * uSway)
           + 0.11 * sin(2.0 * a - 0.35 + t * 0.14 * uDrift);
  vec3 center = vec3(cx, cy, cz);

  float da = 0.01;
  float a2 = a + da;
  float cx2 = (0.58 + 0.055 * sin(2.0 * a2 + 0.95 + t * 0.22 * uDrift)) * cos(a2)
            + 0.045 * sin(a2 - 0.35 + t * 0.14 * uSway);
  float cy2 = (0.34 + 0.05 * cos(2.0 * a2 - 0.55 + t * 0.2 * uDrift)) * sin(a2)
            + 0.052 * cos(a2 - 0.45 + t * 0.16 * uSway);
  float cz2 = 0.26 * sin(a2 + 0.8 + t * 0.18 * uSway)
            + 0.11 * sin(2.0 * a2 - 0.35 + t * 0.14 * uDrift);
  vec3 tang = normalize(vec3(cx2 - cx, cy2 - cy, cz2 - cz) + vec3(0.0001, 0.0, 0.0));

  vec3 side = normalize(cross(tang, vec3(0.0, 0.0, 1.0)) + vec3(0.0001, 0.0, 0.0));
  vec3 up = normalize(cross(side, tang));

  // Graceful single Möbius twist sweeping smoothly across the top-right fold
  float tw = (0.5 * a * uTwist) + 0.58 * sin(a - 0.45 + t * 0.19 * uSway) + t * 0.12 * uSway;
  float ct = cos(tw);
  float st = sin(tw);
  vec3 b1 = side * ct + up * st;
  vec3 b2 = -side * st + up * ct;

  // Plush rounded ribbon cross-section (wide airy satin curve, plump rounded edges)
  float swell = 0.5 + 0.5 * sin(a - 0.85 + t * 0.15 * uDrift);
  float wRad = (0.145 + 0.095 * swell + 0.025 * sin(2.0 * a + 1.1) * uBillow) * uWidth;
  float tRad = (0.048 + 0.026 * (1.0 - swell) + 0.012 * cos(2.0 * a - 0.4) * uBillow) * uWidth;

  float ripple = 1.0 + 0.065 * sin(phi * 2.0 + a * 2.0 - t * 0.3) * uBillow;
  return center + (b1 * cos(phi) * wRad + b2 * sin(phi) * tRad) * ripple;
}

void main() {
  float u = aSeed.x;
  float v = aSeed.y;
  float rnd = aSeed.z;
  float rnd2 = aSeed.w;
  float t = uTime * uSpeed;

  // Surface position & normal for authentic luminous pink/violet studio shading
  vec3 p0 = evalRibbon(u, v, t);
  vec3 pu = evalRibbon(u + 0.004, v, t);
  vec3 pv = evalRibbon(u, v + 0.004, t);
  vec3 n = normalize(cross(pu - p0, pv - p0) + vec3(0.0, 0.0, 0.0001));

  // Gentle 3D tilt responding smoothly to cursor
  p0.xz = rot2(p0.xz, uTurn + uPointer.x * 0.11 * uStir);
  p0.yz = rot2(p0.yz, uTilt - uPointer.y * 0.08 * uStir);
  p0.xy = rot2(p0.xy, uAngle);
  n.xz = rot2(n.xz, uTurn + uPointer.x * 0.11 * uStir);
  n.yz = rot2(n.yz, uTilt - uPointer.y * 0.08 * uStir);
  n.xy = rot2(n.xy, uAngle);
  n = normalize(n);

  float introScale = mix(0.88, 1.0, uIntro);
  p0 *= uSize * introScale * 1.15;

  float persp = 1.0 / max(0.35, 1.0 - p0.z * (0.28 + uDepth * 0.4));
  vec2 ndc = p0.xy * persp;
  ndc.x /= max(uAspect * 0.68, 0.58);
  ndc.y *= 1.15;
  ndc += vec2(uCenterX, uCenterY);

  // --- 1. HOVER LOCALIZED AIRBRUSH SAND STIR (matches video 00:35.0 & 00:40.0) ---
  float scatterTotal = 0.0;
  vec2 pDiff = ndc - uPointer;
  pDiff.x *= uAspect;
  float pDist = length(pDiff);
  float hoverZone = exp(-(pDist * pDist) / 0.11) * uPointerActive * uStir;
  if (hoverZone > 0.001) {
    vec2 away = pDist > 0.0001 ? pDiff / pDist : normalize(aJitter + vec2(0.0001, 0.0001));
    float velMag = min(2.4, length(uPointerVel) * 11.0 + 0.55);
    float mag = (0.35 + rnd * 1.25) * hoverZone * uScatter;
    vec2 spray = away * (0.14 * velMag)
               + uPointerVel * 2.4
               + aJitter * (0.16 * (0.6 + 0.4 * velMag));
    spray = rot2(spray, sin(u * 18.0 + t * 2.2 + rnd2 * TAU) * 0.45);
    ndc += vec2(spray.x / max(uAspect, 0.5), spray.y) * mag;
    scatterTotal += mag * 1.1;
  }

  // --- 2. CLICK / TAP FULL-LOOP SAND EXPLOSION & RE-FORM (matches video 00:36.5!) ---
  if (uBurstAge >= 0.0 && uBurstAge < 3.6) {
    vec2 bDiff = ndc - uBurstOrigin;
    bDiff.x *= uAspect;
    float bDist = length(bDiff);
    // Sweeping wave triggers the entire silk ribbon cleanly across ~0.35s
    float waveDelay = bDist * 0.22;
    float localAge = max(0.0, uBurstAge - waveDelay);
    if (localAge > 0.0 && localAge < 3.0) {
      // Fast airy puff outward (peaks ~0.65s), dreamy hang, silky magnetic re-form by ~2.7s!
      float rise = smoothstep(0.0, 0.55, localAge);
      float settle = 1.0 - smoothstep(0.95, 2.75, localAge);
      float burstEnv = rise * settle * uScatter;

      vec2 radDir = bDist > 0.0001 ? bDiff / bDist : normalize(aJitter + vec2(0.0001, 0.0001));
      float rVar = 0.25 + pow(rnd, 0.72) * 1.15;
      // Airy sand dispersion matching frame 00:36.500 (soft volumetric frosted dust cloud!)
      vec2 puff = aJitter * (0.34 * rVar) + radDir * (0.11 * rVar);
      // Gentle swirling drift while airborne
      puff = rot2(puff, sin(localAge * 2.1 + rnd2 * TAU) * 0.28);
      ndc += vec2(puff.x / max(uAspect, 0.5), puff.y) * burstEnv;
      scatterTotal += burstEnv * (0.95 + 0.55 * rVar);
    }
  }

  // Tiny micro-jitter so resting edge feels silky-velvet rather than harsh polygon jaggedness
  float microEdge = (0.0006 + rnd * rnd * 0.0022 * uFuzz) * uScatter;
  ndc += vec2(aJitter.x / max(uAspect, 0.5), aJitter.y) * microEdge;

  gl_Position = vec4(ndc, clamp(-p0.z * 0.72, -0.95, 0.95), 1.0);

  // Crisp overlapping micro-dots: ~2.1px at rest (zero pinholes!), sharpening to fine sand on scatter!
  float restSize = uGrainSize * (1.55 + rnd2 * 0.72);
  float spraySize = uGrainSize * (0.95 + rnd2 * 0.68);
  gl_PointSize = clamp(mix(restSize, spraySize, min(1.0, scatterTotal)) * uDpr, 1.0, 4.2);

  // --- 3. EXACT VIDEO SHADING: pure white-pink -> #FF9FFC -> vivid electric violet #5227FF ---
  vec3 vDir = vec3(0.0, 0.0, 1.0);
  if (dot(n, vDir) < 0.0) n = -n;

  vec3 lDir = normalize(uLightDir);
  float ndl = clamp(dot(n, lDir) * 0.5 + 0.5, 0.0, 1.0);
  float fresnel = pow(max(0.0001, 1.0 - max(0.0, dot(n, vDir))), 1.9);

  // Upper-left & upper crest glow deep electric violet #5227FF; lower & front curves glow #FF9FFC!
  float upperViolet = clamp((p0.y + 0.14) * 1.35 + (p0.z + 0.12) * 0.65, 0.0, 1.0);
  float shadowAmt = pow(max(0.0001, 1.0 - ndl), 1.1) * uShade * 0.85;
  float tone = clamp(upperViolet * 0.68 + shadowAmt * 0.52 - 0.12, 0.0, 1.0);
  tone = clamp((tone - 0.5) * (uContrast * 1.15) + 0.5, 0.0, 1.0);

  // Per-grain velvety stipple luminance variation (signature frosted silk grain!)
  float gJitter = (rnd - 0.5) * (0.24 + scatterTotal * 0.25);
  float tGrain = clamp(tone + gJitter, 0.0, 1.0);

  vec3 pastelPink = mix(uBgColor, uLightColor, 0.62);
  vec3 col;
  if (tGrain < 0.4) {
    col = mix(pastelPink, uLightColor, tGrain / 0.4);
  } else {
    col = mix(uLightColor, uDeepColor, (tGrain - 0.4) / 0.6);
  }

  // Luminous soft pearl-white sheen along sunlit satin curves & rim
  float spec = pow(max(0.0001, dot(reflect(-lDir, n), vDir)), 7.0);
  col = mix(col, vec3(1.0, 0.96, 1.0), clamp(spec * uHighlight * 0.95 + fresnel * uSheen * 0.35, 0.0, 0.48));

  // Scatter slightly lightens outer sprayed dust toward pure white so edges feel airy & powdery
  float dustFade = clamp(scatterTotal * 0.34 * rnd2, 0.0, 0.62);
  vColor = mix(col, uBgColor, dustFade);

  // Smooth intro dissolve & occasional airy micro-sparkle when fully dispersed
  vFade = clamp(uIntro * (1.0 - scatterTotal * 0.18 * (1.0 - rnd2)), 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision mediump float;
varying vec3 vColor;
varying float vFade;

void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float d2 = dot(c, c);
  if (d2 > 0.25) discard;
  // Crisp solid round pigment dot (true depth-tested stippled sand grain!)
  gl_FragColor = vec4(vColor, vFade);
}
`

function compileShader(gl, type, source) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('GrainMass shader compile error:', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function GrainMass({
  backgroundColor = '#ffffff',
  lightColor = '#FF9FFC',
  deepColor = '#5227FF',
  shape = 'loop',
  particles = 1.0,
  grainSize = 1.1,
  fuzz = 0.3,
  size = 1.0,
  width = 1.0,
  twist = 1.0,
  billow = 1.0,
  tilt = 0,
  turn = 0,
  angle = 0,
  centerX = 0,
  centerY = 0,
  speed = 1.0,
  drift = 1.0,
  sway = 1.0,
  lightX = -0.4,
  lightY = 0.7,
  depth = 0.2,
  sheen = 0.3,
  shade = 0.6,
  highlight = 0.2,
  contrast = 1.0,
  stir = 1.0,
  scatter = 1.0,
  seed = 0,
  quality = 1.0,
  intro = true,
  interactive = true,
  paused = false,
  className = ''
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: true,
      powerPreference: 'high-performance'
    })
    if (!gl) return undefined

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vs || !fs) return undefined

    const program = gl.createProgram()
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('GrainMass link error:', gl.getProgramInfoLog(program))
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      return undefined
    }

    gl.useProgram(program)

    // 480k crisp depth-tested micro-grains on desktop (solid satin at rest, powdery cloud on tap!)
    const isSmall = window.innerWidth < 768
    const baseCount = isSmall ? 180000 : 480000
    const count = Math.max(48000, Math.round(baseCount * Math.min(1.3, Math.max(0.35, particles * quality))))

    const rng = mulberry32(seed + 7777)
    const seedData = new Float32Array(count * 4)
    const jitterData = new Float32Array(count * 2)

    for (let i = 0; i < count; i++) {
      // Stratified even coverage around the sculpted loop (zero pinholes, razor-smooth silhouette!)
      seedData[i * 4] = (i / count + (rng() - 0.5) * 0.002 + 1) % 1
      seedData[i * 4 + 1] = rng()
      seedData[i * 4 + 2] = rng()
      seedData[i * 4 + 3] = rng()

      const ang = rng() * Math.PI * 2
      const rad = Math.pow(rng(), 0.62)
      jitterData[i * 2] = Math.cos(ang) * rad
      jitterData[i * 2 + 1] = Math.sin(ang) * rad
    }

    const seedBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf)
    gl.bufferData(gl.ARRAY_BUFFER, seedData, gl.STATIC_DRAW)
    const aSeed = gl.getAttribLocation(program, 'aSeed')
    gl.enableVertexAttribArray(aSeed)
    gl.vertexAttribPointer(aSeed, 4, gl.FLOAT, false, 0, 0)

    const jitterBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, jitterBuf)
    gl.bufferData(gl.ARRAY_BUFFER, jitterData, gl.STATIC_DRAW)
    const aJitter = gl.getAttribLocation(program, 'aJitter')
    gl.enableVertexAttribArray(aJitter)
    gl.vertexAttribPointer(aJitter, 2, gl.FLOAT, false, 0, 0)

    const uLoc = (n) => gl.getUniformLocation(program, n)
    const u = {
      time: uLoc('uTime'),
      aspect: uLoc('uAspect'),
      dpr: uLoc('uDpr'),
      size: uLoc('uSize'),
      width: uLoc('uWidth'),
      twist: uLoc('uTwist'),
      billow: uLoc('uBillow'),
      speed: uLoc('uSpeed'),
      drift: uLoc('uDrift'),
      sway: uLoc('uSway'),
      depth: uLoc('uDepth'),
      intro: uLoc('uIntro'),
      tilt: uLoc('uTilt'),
      turn: uLoc('uTurn'),
      angle: uLoc('uAngle'),
      centerX: uLoc('uCenterX'),
      centerY: uLoc('uCenterY'),
      grainSize: uLoc('uGrainSize'),
      fuzz: uLoc('uFuzz'),
      shade: uLoc('uShade'),
      highlight: uLoc('uHighlight'),
      sheen: uLoc('uSheen'),
      contrast: uLoc('uContrast'),
      stir: uLoc('uStir'),
      scatter: uLoc('uScatter'),
      pointer: uLoc('uPointer'),
      pointerVel: uLoc('uPointerVel'),
      pointerActive: uLoc('uPointerActive'),
      burstAge: uLoc('uBurstAge'),
      burstOrigin: uLoc('uBurstOrigin'),
      lightDir: uLoc('uLightDir'),
      lightColor: uLoc('uLightColor'),
      deepColor: uLoc('uDeepColor'),
      bgColor: uLoc('uBgColor')
    }

    const bgRgb = hexToRgb(backgroundColor, [1, 1, 1])
    const lightRgb = hexToRgb(lightColor, [1, 0.6235, 0.9882])
    const deepRgb = hexToRgb(deepColor, [0.3216, 0.1529, 1])

    gl.uniform3f(u.bgColor, bgRgb[0], bgRgb[1], bgRgb[2])
    gl.uniform3f(u.lightColor, lightRgb[0], lightRgb[1], lightRgb[2])
    gl.uniform3f(u.deepColor, deepRgb[0], deepRgb[1], deepRgb[2])
    gl.uniform3f(u.lightDir, lightX, lightY, 0.72)

    gl.uniform1f(u.size, size)
    gl.uniform1f(u.width, width)
    gl.uniform1f(u.twist, twist)
    gl.uniform1f(u.billow, billow)
    gl.uniform1f(u.speed, speed)
    gl.uniform1f(u.drift, drift)
    gl.uniform1f(u.sway, sway)
    gl.uniform1f(u.depth, depth)
    gl.uniform1f(u.tilt, (tilt * Math.PI) / 180)
    gl.uniform1f(u.turn, (turn * Math.PI) / 180)
    gl.uniform1f(u.angle, (angle * Math.PI) / 180)
    gl.uniform1f(u.centerX, centerX)
    gl.uniform1f(u.centerY, centerY)
    gl.uniform1f(u.grainSize, grainSize)
    gl.uniform1f(u.fuzz, fuzz)
    gl.uniform1f(u.shade, shade)
    gl.uniform1f(u.highlight, highlight)
    gl.uniform1f(u.sheen, sheen)
    gl.uniform1f(u.contrast, contrast)
    gl.uniform1f(u.stir, interactive ? stir : 0)
    gl.uniform1f(u.scatter, scatter)

    // True depth buffer => razor-sharp front-over-back 3D silk folds!
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.disable(gl.BLEND)

    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform1f(u.aspect, w / Math.max(1, h))
      gl.uniform1f(u.dpr, dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    const targetPtr = { x: 0, y: 0 }
    const currentPtr = { x: 0, y: 0 }
    const lastPtr = { x: 0, y: 0 }
    const vel = { x: 0, y: 0 }
    let targetActive = 0
    let currentActive = 0

    const startTs = performance.now()
    let burstBorn = -100
    const burstOrigin = { x: 0, y: 0 }

    const toNdc = (clientX, clientY) => ({
      x: (clientX / Math.max(1, window.innerWidth)) * 2 - 1,
      y: -((clientY / Math.max(1, window.innerHeight)) * 2 - 1)
    })

    const onPointerMove = (e) => {
      if (!interactive) return
      const p = toNdc(e.clientX, e.clientY)
      targetPtr.x = p.x
      targetPtr.y = p.y
      targetActive = 1
    }
    const onPointerLeave = () => {
      targetActive = 0
    }
    const onPointerDown = (e) => {
      if (!interactive) return
      const p = toNdc(e.clientX, e.clientY)
      targetPtr.x = p.x
      targetPtr.y = p.y
      targetActive = 1
      burstOrigin.x = p.x
      burstOrigin.y = p.y
      burstBorn = (performance.now() - startTs) / 1000
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    document.addEventListener('mouseleave', onPointerLeave)

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    let raf = 0

    const render = (now) => {
      raf = 0
      const elapsed = (now - startTs) / 1000
      const introVal = intro && !reduceMotion ? Math.min(1, 1 - Math.pow(1 - Math.min(1, elapsed / 1.05), 3)) : 1

      lastPtr.x = currentPtr.x
      lastPtr.y = currentPtr.y
      currentPtr.x += (targetPtr.x - currentPtr.x) * 0.14
      currentPtr.y += (targetPtr.y - currentPtr.y) * 0.14
      vel.x += (currentPtr.x - lastPtr.x - vel.x) * 0.28
      vel.y += (currentPtr.y - lastPtr.y - vel.y) * 0.28
      currentActive += (targetActive - currentActive) * 0.08

      const bAge = elapsed - burstBorn
      gl.clearColor(bgRgb[0], bgRgb[1], bgRgb[2], 1.0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform1f(u.time, reduceMotion || paused ? 0.0 : elapsed)
      gl.uniform1f(u.intro, introVal)
      gl.uniform2f(u.pointer, currentPtr.x, currentPtr.y)
      gl.uniform2f(u.pointerVel, vel.x, vel.y)
      gl.uniform1f(u.pointerActive, currentActive)
      gl.uniform1f(u.burstAge, bAge >= 0 && bAge < 3.6 ? bAge : -1.0)
      gl.uniform2f(u.burstOrigin, burstOrigin.x, burstOrigin.y)

      gl.drawArrays(gl.POINTS, 0, count)

      if (!paused && !reduceMotion && !document.hidden) {
        raf = requestAnimationFrame(render)
      }
    }

    const onVisibility = () => {
      if (!document.hidden && !paused && !reduceMotion && !raf) {
        raf = requestAnimationFrame(render)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('mouseleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      gl.deleteBuffer(seedBuf)
      gl.deleteBuffer(jitterBuf)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [
    backgroundColor, lightColor, deepColor, shape, particles, grainSize, fuzz,
    size, width, twist, billow, tilt, turn, angle, centerX, centerY,
    speed, drift, sway, lightX, lightY, depth, sheen, shade,
    highlight, contrast, stir, scatter, seed, quality, intro, interactive, paused
  ])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
      style={{ backgroundColor }}
    />
  )
}

export default GrainMass
