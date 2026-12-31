import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import './SilkLoop.css'

// Original procedural ribbon: a gently leaning oval with flowing folds,
// with a soft shaded coverage layer and seeded GPU grains on top.
const ribbonFunctions = /* glsl */ `
  uniform float uTime, uAspect, uDpr, uSize, uWidth, uTwist, uBillow;
  uniform float uGrain, uBurst, uIntro, uInteractive;
  uniform vec2 uPointer;
  const float TAU = 6.28318530718;
  vec2 rotate2(vec2 p, float a) {
    return mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  }
  vec3 center(float a, float time) {
    return vec3(
      (1.46 + 0.11 * cos(3.0*a + time*0.31)) * cos(a),
      (0.91 + 0.075 * sin(2.0*a-time*0.38)) * sin(a),
      0.22 * cos(2.0*a + time*0.41) + 0.12*sin(a-time*0.21)
    );
  }
  vec3 ribbon(float a, float v, float time) {
    vec3 c = center(a,time);
    vec3 tangent = normalize(center(a+0.003,time) - center(a-0.003,time));
    vec3 radial = normalize(cross(tangent,vec3(0.,0.,1.)));
    vec3 up = normalize(cross(radial,tangent));
    float roll = a*uTwist + 0.42*sin(2.0*a-time*0.55);
    vec3 side = cos(roll)*radial + sin(roll)*up;
    vec3 face = normalize(cross(tangent,side));
    float breadth = 0.41*uWidth*(1.0+0.14*sin(3.0*a+time*0.4));
    return c + side*v*breadth +
      face*(0.10*(1.0-v*v)*sin(3.0*a-time*0.62)*uBillow + 0.035*v*v);
  }
  float toneAt(float a, float v, vec3 normal) {
    float lambert = abs(dot(normal,normalize(vec3(-0.45,0.75,0.65))));
    float lengthTint = 0.5+0.5*sin(a+0.7+uTime*0.17);
    float glint = pow(lambert, 5.0)*0.15;
    return clamp(0.03+0.50*lambert+0.31*lengthTint+glint-0.075*v,0.,1.);
  }
  vec3 transformRibbon(vec3 p) {
    p.xy = rotate2(p.xy, -0.24+0.08*sin(uTime*0.24));
    p.xz = rotate2(p.xz, 0.18*sin(uTime*0.22));
    return p*uSize;
  }
  float pointerInfluence(vec3 p) {
    vec4 clip = projectionMatrix*modelViewMatrix*vec4(p,1.);
    vec2 delta = clip.xy/clip.w-uPointer;
    delta.x *= uAspect;
    return exp(-dot(delta,delta)*19.0)*uInteractive;
  }
`
const vertexShader = /* glsl */ `
  ${ribbonFunctions}
  attribute vec4 aSeed;
  varying float vTone, vAlpha;
  void main() {
    float a = TAU * fract(aSeed.x + uTime*0.023);
    float v = aSeed.y*2.0-1.0;
    vec3 p = ribbon(a,v,uTime);
    vec3 tangent = ribbon(a+0.004,v,uTime)-ribbon(a-0.004,v,uTime);
    vec3 crosswise = ribbon(a,v+0.008,uTime)-ribbon(a,v-0.008,uTime);
    vec3 normal = normalize(cross(tangent,crosswise));
    vTone = toneAt(a,v,normal);
    float edge = smoothstep(0.68,1.0,abs(v));
    float haze = (aSeed.z-0.5)*(0.006+edge*0.022);
    p += normal*haze + vec3(cos(aSeed.w*TAU),sin(aSeed.w*TAU),0.)*haze*0.4;
    p = transformRibbon(p);
    vec4 clip = projectionMatrix*modelViewMatrix*vec4(p,1.);
    vec2 screen = clip.xy/clip.w;
    vec2 delta = screen-uPointer;
    delta.x *= uAspect;
    float proximity = exp(-dot(delta,delta)*19.0)*uInteractive;
    vec2 direction = normalize(delta+vec2(0.0001));
    float randomAngle = aSeed.w*TAU;
    vec3 scatter = vec3(cos(randomAngle),sin(randomAngle),aSeed.z-0.5);
    p += vec3(direction,0.)*proximity*0.07 + scatter*proximity*0.11;
    p += (normalize(p+vec3(0.0001))*0.5+scatter*0.45)*uBurst;
    p += scatter*(1.0-uIntro)*(0.5+aSeed.z);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize = uGrain*uDpr*(0.75+0.65*aSeed.z);
    float edgeTaper = 1.0-0.92*smoothstep(0.79,1.0,abs(v));
    float dispersing = max(proximity,smoothstep(0.0,0.35,uBurst));
    vAlpha = (0.23+0.39*(1.0-edge))*(0.75+0.25*aSeed.z)
      * mix(edgeTaper,1.0,dispersing)
      * (0.35+0.65*uIntro);
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 uLight, uDeep;
  varying float vTone,vAlpha;
  void main() {
    float r=length(gl_PointCoord-0.5);
    if(r>0.5) discard;
    float feather=1.0-smoothstep(0.13,0.5,r);
    vec3 c=mix(uDeep,uLight,vTone);
    c=mix(c,vec3(1.),pow(vTone,5.)*0.18);
    gl_FragColor=vec4(c,vAlpha*feather);
    #include <colorspace_fragment>
  }
`


// A finely tessellated, softly fading coverage layer fills holes between grains.
// It follows the very same procedural surface and dissolves as particles disperse.
const surfaceVertexShader = /* glsl */ `
  ${ribbonFunctions}
  varying float vTone, vCross, vProximity;
  void main() {
    float a = uv.x*TAU;
    float v = uv.y*2.0-1.0;
    vec3 p = ribbon(a,v,uTime);
    vec3 tangent = ribbon(a+0.004,v,uTime)-ribbon(a-0.004,v,uTime);
    vec3 crosswise = ribbon(a,v+0.008,uTime)-ribbon(a,v-0.008,uTime);
    vec3 normal = normalize(cross(tangent,crosswise));
    vTone = toneAt(a,v,normal);
    vCross = v;
    p = transformRibbon(p);
    vProximity = pointerInfluence(p);
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const surfaceFragmentShader = /* glsl */ `
  uniform vec3 uLight,uDeep;
  uniform float uSurface,uIntro,uBurst;
  varying float vTone,vCross,vProximity;
  float noise(vec2 p) {
    return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));
  }
  void main() {
    float n = noise(gl_FragCoord.xy);
    float edge = 1.0-smoothstep(0.77,1.0,abs(vCross)+(n-0.5)*0.004);
    float gathered = smoothstep(0.35,0.95,uIntro);
    float coverage = uSurface*edge*gathered
      *(1.0-smoothstep(0.06,0.35,uBurst))*(1.0-0.60*smoothstep(0.25,0.92,vProximity));
    if (coverage < 0.01) discard;
    vec3 color = mix(uDeep,uLight,vTone);
    color = mix(color,vec3(1.),pow(vTone,6.0)*0.13);
    color *= 0.94 + 0.12*n;
    gl_FragColor = vec4(color,coverage);
    #include <colorspace_fragment>
  }
`

export default function SilkLoop({
  colors = ['#FF9FFC', '#5227FF'],
  backgroundColor = '#ffffff',
  particles = 1, grainSize = 1.55, speed = 1, surfaceOpacity = 0.94,
  size = 1, width = 1, twist = 1, billow = 1,
  quality = 1, interactive = true, paused = false,
  className = '', style, children,
}) {
  const host = useRef(null)
  const stage = useRef(null)
  const [light, deep] = colors

  useEffect(() => {
    const root = host.current
    const container = stage.current
    if (!root || !container) return
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true, antialias: false, powerPreference: 'high-performance',
      })
    } catch {
      return // CSS fallback remains visible
    }
    const q = Math.max(0.25, Math.min(1, quality))
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50)
    renderer.setClearColor(0x000000, 0)
    container.appendChild(renderer.domElement)
    renderer.domElement.setAttribute('aria-hidden', 'true')
    const mobile = window.matchMedia('(max-width: 768px)').matches
    const count = Math.round(Math.max(1000, Math.min(300000, (mobile ? 95000 : 215000)*particles*q)))
    const seeds = new Float32Array(count*4)
    // Repeatable seed: the loop does not jump to a new pattern on remount.
    let seed = 123456789
    for (let i=0;i<seeds.length;i++) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0
      seeds[i] = seed/4294967296
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3))
    geometry.setAttribute('aSeed',new THREE.BufferAttribute(seeds,4))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const uniforms = {
      uTime:{value:0}, uAspect:{value:1}, uDpr:{value:1},
      uSize:{value:size}, uWidth:{value:width}, uTwist:{value:Math.round(twist)},
      uBillow:{value:billow}, uGrain:{value:grainSize},
      uBurst:{value:0}, uIntro:{value:paused || reduced.matches ? 1 : 0},
      uInteractive:{value:interactive ? 1 : 0},
      uSurface:{value:Math.min(1,Math.max(0,surfaceOpacity))},
      uPointer:{value:new THREE.Vector2(10,10)},
      uLight:{value:new THREE.Color(light)}, uDeep:{value:new THREE.Color(deep)},
    }
    const material = new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, transparent:true,
      depthWrite:false, depthTest:false, blending:THREE.NormalBlending,
    })
    const surfaceGeometry = new THREE.PlaneGeometry(1,1,192,28)
    const surfaceMaterial = new THREE.ShaderMaterial({
      uniforms, vertexShader:surfaceVertexShader, fragmentShader:surfaceFragmentShader,
      transparent:true, side:THREE.DoubleSide, depthWrite:false, depthTest:false,
      blending:THREE.NormalBlending, forceSinglePass:true,
    })
    const surface = new THREE.Mesh(surfaceGeometry,surfaceMaterial)
    surface.frustumCulled = false
    surface.renderOrder = 0
    scene.add(surface)
    const mesh = new THREE.Points(geometry,material)
    mesh.renderOrder = 1
    mesh.frustumCulled = false
    scene.add(mesh)
    let visible = true, contextLost = false, frame = 0
    const draw = () => {
      if (!contextLost) renderer.render(scene,camera)
    }
    const resize = () => {
      const w = Math.max(1,container.clientWidth)
      const h = Math.max(1,container.clientHeight)
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)*q
      renderer.setPixelRatio(dpr)
      renderer.setSize(w,h,false)
      camera.aspect = w/h
      camera.position.z = Math.max(4.7, 5.55/Math.min(1,camera.aspect))
      camera.updateProjectionMatrix()
      // Leave a little extra clearance on tall portrait screens.
      uniforms.uSize.value = size * (camera.aspect < 0.85 ? 0.95 : 1)
      uniforms.uAspect.value = camera.aspect
      uniforms.uDpr.value = dpr
      draw()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(container)
    const io = new IntersectionObserver(([entry]) => { visible=entry.isIntersecting })
    io.observe(root)
    resize()
    root.dataset.ready = 'true'

    const target = new THREE.Vector2(10,10)
    const BLOCKED_BURST_SELECTOR = [
      'a', 'button', 'input', 'textarea', 'select', 'option', 'label', 'form',
      'summary', 'details', 'img', 'svg', 'canvas', 'video', 'audio', 'iframe',
      'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'li', 'pre', 'code',
      '[role="button"]', '[role="link"]', '[role="tab"]', '[role="menuitem"]',
      '[role="region"]', '[aria-roledescription="carousel"]',
      '[contenteditable="true"]', '[tabindex]:not([tabindex="-1"])',
      'nav', 'footer',
      '.folder-root', '.liquid-drag', '.flip-card', '.card-swap',
      '.pill-nav-container', '.apple-glass', '.apple-glass-pill', '.Toastify',
      '[aria-label="Interactive code terminal replay"]',
    ].join(',')
    const isTransparentBg = (bg) =>
      !bg || bg === 'transparent' || /rgba?\([^)]*[,/]\s*0(?:\.0+)?\s*\)$/.test(bg.trim())
    const isEmptySpaceClick = (eventTarget) => {
      const el = eventTarget instanceof Element ? eventTarget : eventTarget?.parentElement
      if (!el) return false
      // Don't burst when an outside click is closing an open folder.
      if (document.querySelector('.folder-root[data-open]')) return false
      if (el.closest(BLOCKED_BURST_SELECTOR)) return false
      let node = el
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.tagName === 'MAIN' || node.tagName === 'SECTION' || node.contains(root)) break
        const cs = window.getComputedStyle(node)
        if (
          cs.cursor === 'pointer' ||
          cs.cursor === 'grab' ||
          cs.cursor === 'grabbing' ||
          cs.cursor === 'text' ||
          cs.cursor === 'move'
        ) {
          return false
        }
        if (!isTransparentBg(cs.backgroundColor)) return false
        node = node.parentElement
      }
      return true
    }
    const move = (e) => {
      if (paused || reduced.matches || !interactive) return
      const rect = root.getBoundingClientRect()
      if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) {
        target.set(10,10)
        return
      }
      target.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
    }
    const leave = () => target.set(10,10)
    const click = (e) => {
      if (paused || reduced.matches || !interactive) return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (isEmptySpaceClick(e.target)) {
        const rect = root.getBoundingClientRect()
        if (e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom) uniforms.uBurst.value=0.7
      }
      move(e)
    }
    // Listen passively: a decorative fixed background must never block links,
    // scrolling, forms, buttons or the portfolio's other animations.
    if (interactive) {
      window.addEventListener('pointermove',move,{passive:true})
      window.addEventListener('pointerdown',click,{passive:true})
      document.addEventListener('pointerleave',leave)
      window.addEventListener('pointercancel',leave,{passive:true})
    }
    const lose = (e) => {
      e.preventDefault()
      contextLost=true
      delete root.dataset.ready
    }
    const restore = () => {
      contextLost=false
      resize()
      root.dataset.ready='true'
    }
    renderer.domElement.addEventListener('webglcontextlost',lose)
    renderer.domElement.addEventListener('webglcontextrestored',restore)
    const motionChanged = () => {
      uniforms.uIntro.value=1
      uniforms.uBurst.value=0
      uniforms.uPointer.value.set(10,10)
      draw()
    }
    reduced.addEventListener('change',motionChanged)
    let last=performance.now()
    const animate = (now) => {
      frame=requestAnimationFrame(animate)
      const dt=Math.min(0.05,(now-last)/1000)
      last=now
      if (paused || reduced.matches || !visible || document.hidden || contextLost) return
      uniforms.uTime.value+=dt*speed
      uniforms.uIntro.value=Math.min(1,uniforms.uIntro.value+dt*1.5)
      uniforms.uPointer.value.lerp(target,1-Math.exp(-dt*12))
      uniforms.uBurst.value*=Math.exp(-dt*2.7)
      draw()
    }
    if (!paused) frame=requestAnimationFrame(animate)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      reduced.removeEventListener('change',motionChanged)
      window.removeEventListener('pointermove',move)
      window.removeEventListener('pointerdown',click)
      document.removeEventListener('pointerleave',leave)
      window.removeEventListener('pointercancel',leave)
      renderer.domElement.removeEventListener('webglcontextlost',lose)
      renderer.domElement.removeEventListener('webglcontextrestored',restore)
      geometry.dispose()
      material.dispose()
      surfaceGeometry.dispose()
      surfaceMaterial.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      delete root.dataset.ready
    }
  }, [light,deep,particles,grainSize,speed,size,width,twist,billow,quality,interactive,paused,surfaceOpacity])

  return (
    <div ref={host} className={`silk-loop ${className}`} style={{backgroundColor,'--silk-light':light,'--silk-deep':deep,...style}}>
      <div className="silk-loop__fallback" aria-hidden="true" />
      <div ref={stage} className="silk-loop__canvas" aria-hidden="true" />
      {children && <div className="silk-loop__content">{children}</div>}
    </div>
  )
}
