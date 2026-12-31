import { useEffect, useRef } from 'react'

const GLYPHS = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const TARGET_FRAME_MS = 1000 / 30

// Evaluate a quadratic bezier point and tangent angle at t in [0, 1]
function evalQuadBezier(p0x, p0y, cx, cy, p1x, p1y, t) {
  const inv = 1 - t
  const x = inv * inv * p0x + 2 * inv * t * cx + t * t * p1x
  const y = inv * inv * p0y + 2 * inv * t * cy + t * t * p1y
  const dx = 2 * inv * (cx - p0x) + 2 * t * (p1x - cx)
  const dy = 2 * inv * (cy - p0y) + 2 * t * (p1y - cy)
  return { x, y, angle: Math.atan2(dy, dx) }
}

// Precompute ribbon definitions (left & right sweeping fans that peel off a wide horizon band)
function buildStreams() {
  const smoothRays = []
  const asciiRibbons = []

  // Smooth translucent background light beams fanning smoothly from wide horizon anchors
  const rayConfigs = [
    // Upper & lower left fan
    { dir: -1, vSide: -1, anchor: 0.44, endY: -0.06, width: 32, color: [99, 102, 241], alpha: 0.22 },
    { dir: -1, vSide: -1, anchor: 0.50, endY: 0.14, width: 22, color: [124, 58, 237], alpha: 0.20 },
    { dir: -1, vSide: -1, anchor: 0.56, endY: 0.30, width: 18, color: [79, 70, 229], alpha: 0.18 },
    { dir: -1, vSide: -1, anchor: 0.62, endY: 0.46, width: 14, color: [8, 145, 178], alpha: 0.18 },
    { dir: -1, vSide: 1, anchor: 0.46, endY: 1.06, width: 30, color: [124, 58, 237], alpha: 0.20 },
    { dir: -1, vSide: 1, anchor: 0.52, endY: 0.88, width: 22, color: [79, 70, 229], alpha: 0.22 },
    { dir: -1, vSide: 1, anchor: 0.59, endY: 0.72, width: 16, color: [8, 145, 178], alpha: 0.18 },

    // Upper & lower right fan
    { dir: 1, vSide: -1, anchor: 0.54, endY: -0.08, width: 34, color: [124, 58, 237], alpha: 0.22 },
    { dir: 1, vSide: -1, anchor: 0.48, endY: 0.12, width: 24, color: [79, 70, 229], alpha: 0.20 },
    { dir: 1, vSide: -1, anchor: 0.41, endY: 0.28, width: 18, color: [99, 102, 241], alpha: 0.18 },
    { dir: 1, vSide: -1, anchor: 0.35, endY: 0.45, width: 14, color: [162, 28, 175], alpha: 0.16 },
    { dir: 1, vSide: 1, anchor: 0.53, endY: 1.08, width: 32, color: [124, 58, 237], alpha: 0.20 },
    { dir: 1, vSide: 1, anchor: 0.46, endY: 0.90, width: 22, color: [192, 38, 211], alpha: 0.18 },
    { dir: 1, vSide: 1, anchor: 0.38, endY: 0.72, width: 16, color: [234, 88, 12], alpha: 0.16 },
  ]

  for (let i = 0; i < rayConfigs.length; i++) {
    smoothRays.push({ ...rayConfigs[i], phase: i * 0.71 })
  }

  // Signature wide glowing ASCII ribbons packed with multi-row rotated characters
  const ribbonConfigs = [
    // Prominent upper-left magenta/violet ASCII stream
    { dir: -1, anchor: 0.36, endY: -0.04, rows: 3, width: 42, speed: 0.09, color: [192, 38, 211], core: [124, 58, 237], count: 28 },
    // Lower-left violet/indigo ASCII stream
    { dir: -1, anchor: 0.42, endY: 0.98, rows: 3, width: 38, speed: 0.075, color: [124, 58, 237], core: [79, 70, 229], count: 24 },
    // Prominent upper-right magenta/fuchsia ASCII stream
    { dir: 1, anchor: 0.62, endY: -0.04, rows: 3, width: 44, speed: 0.095, color: [192, 38, 211], core: [147, 51, 234], count: 28 },
    // Secondary lower-right coral/magenta ASCII stream
    { dir: 1, anchor: 0.66, endY: 0.92, rows: 3, width: 36, speed: 0.08, color: [162, 28, 175], core: [234, 88, 12], count: 24 },
  ]

  for (let i = 0; i < ribbonConfigs.length; i++) {
    const cfg = ribbonConfigs[i]
    const glyphs = []
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.count; c++) {
        glyphs.push({
          rowOffset: r - (cfg.rows - 1) / 2,
          offset: (c / cfg.count + r * 0.013) % 1,
          glyphIndex: (i * 17 + r * 11 + c * 7) % GLYPHS.length,
          alphaScale: 0.65 + ((i + r * 3 + c * 5) % 6) * 0.07,
        })
      }
    }
    asciiRibbons.push({ ...cfg, glyphs, phase: i * 1.15 })
  }

  // Dense horizontal ASCII stream inside the central glowing horizon band
  const horizonGlyphs = []
  const hRows = 4
  const hCount = 58
  for (let r = 0; r < hRows; r++) {
    for (let c = 0; c < hCount; c++) {
      horizonGlyphs.push({
        rowOffset: r - (hRows - 1) / 2,
        offset: (c / hCount + r * 0.008) % 1,
        glyphIndex: (r * 19 + c * 13) % GLYPHS.length,
        speed: 0.032 + (r % 2) * 0.01,
        dir: r % 2 === 0 ? 1 : -1,
        alphaScale: 0.55 + ((r * 7 + c * 3) % 7) * 0.07,
      })
    }
  }

  return { smoothRays, asciiRibbons, horizonGlyphs }
}

function AsciiStream({
  baseColor = '#f3f5fb',
  className = '',
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const { smoothRays, asciiRibbons, horizonGlyphs } = buildStreams()

    let width = 0
    let height = 0
    let bgGradient = null
    let horizonBandGrad = null
    let horizonCoreGrad = null
    let horizonAmbientGrad = null

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cy = height * 0.58

      bgGradient = ctx.createLinearGradient(0, 0, 0, height)
      bgGradient.addColorStop(0, '#eef0f8')
      bgGradient.addColorStop(0.42, '#f5f6fb')
      bgGradient.addColorStop(0.58, '#e9ecf6')
      bgGradient.addColorStop(0.75, '#f5f6fb')
      bgGradient.addColorStop(1, '#edeff8')

      horizonAmbientGrad = ctx.createLinearGradient(0, cy - 80, 0, cy + 80)
      horizonAmbientGrad.addColorStop(0, 'rgba(99, 102, 241, 0)')
      horizonAmbientGrad.addColorStop(0.38, 'rgba(124, 58, 237, 0.08)')
      horizonAmbientGrad.addColorStop(0.5, 'rgba(8, 145, 178, 0.16)')
      horizonAmbientGrad.addColorStop(0.62, 'rgba(162, 28, 175, 0.09)')
      horizonAmbientGrad.addColorStop(1, 'rgba(79, 70, 229, 0)')

      horizonBandGrad = ctx.createLinearGradient(0, cy, width, cy)
      horizonBandGrad.addColorStop(0, 'rgba(124, 58, 237, 0.05)')
      horizonBandGrad.addColorStop(0.28, 'rgba(79, 70, 229, 0.22)')
      horizonBandGrad.addColorStop(0.5, 'rgba(8, 145, 178, 0.26)')
      horizonBandGrad.addColorStop(0.74, 'rgba(162, 28, 175, 0.22)')
      horizonBandGrad.addColorStop(0.95, 'rgba(234, 88, 12, 0.20)')
      horizonBandGrad.addColorStop(1, 'rgba(234, 88, 12, 0.08)')

      horizonCoreGrad = ctx.createLinearGradient(0, cy, width, cy)
      horizonCoreGrad.addColorStop(0, 'rgba(124, 58, 237, 0.35)')
      horizonCoreGrad.addColorStop(0.28, 'rgba(8, 145, 178, 0.78)')
      horizonCoreGrad.addColorStop(0.52, 'rgba(14, 165, 233, 0.85)')
      horizonCoreGrad.addColorStop(0.75, 'rgba(192, 38, 211, 0.75)')
      horizonCoreGrad.addColorStop(0.94, 'rgba(234, 88, 12, 0.72)')
      horizonCoreGrad.addColorStop(1, 'rgba(249, 115, 22, 0.4)')
    }

    const drawTaperedRibbon = (p0x, p0y, ctrlX, ctrlY, p1x, p1y, endHalfWidth, color, coreColor, alpha) => {
      const [cr, cg, cb] = color
      const [kr, kg, kb] = coreColor

      // Build tapered ribbon polygon from start (narrow) to outer edge (wide)
      const steps = 18
      const upperX = []
      const upperY = []
      const lowerX = []
      const lowerY = []

      for (let s = 0; s <= steps; s++) {
        const t = s / steps
        const pt = evalQuadBezier(p0x, p0y, ctrlX, ctrlY, p1x, p1y, t)
        const nx = -Math.sin(pt.angle)
        const ny = Math.cos(pt.angle)
        const hw = (0.12 + t * 0.88) * endHalfWidth
        upperX.push(pt.x + nx * hw)
        upperY.push(pt.y + ny * hw)
        lowerX.push(pt.x - nx * hw)
        lowerY.push(pt.y - ny * hw)
      }

      const grad = ctx.createLinearGradient(p0x, p0y, p1x, p1y)
      grad.addColorStop(0, `rgba(${kr}, ${kg}, ${kb}, 0)`)
      grad.addColorStop(0.22, `rgba(${kr}, ${kg}, ${kb}, ${(alpha * 0.75).toFixed(3)})`)
      grad.addColorStop(0.65, `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`)
      grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.85).toFixed(3)})`)

      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(upperX[0], upperY[0])
      for (let s = 1; s <= steps; s++) ctx.lineTo(upperX[s], upperY[s])
      for (let s = steps; s >= 0; s--) ctx.lineTo(lowerX[s], lowerY[s])
      ctx.closePath()
      ctx.fill()

      // Crisp inner light spine along ribbon center
      ctx.strokeStyle = `rgba(${kr}, ${kg}, ${kb}, ${(alpha * 1.45).toFixed(3)})`
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(p0x, p0y)
      ctx.quadraticCurveTo(ctrlX, ctrlY, p1x, p1y)
      ctx.stroke()
    }

    const drawFrame = (timeSec) => {
      const cy = height * 0.58

      // Background base
      ctx.fillStyle = bgGradient
      ctx.fillRect(0, 0, width, height)

      // Broad horizon glow wash
      ctx.fillStyle = horizonAmbientGrad
      ctx.fillRect(0, cy - 80, width, 160)

      // Smooth sweeping background light rays (no single sharp pinch knot)
      for (let i = 0; i < smoothRays.length; i++) {
        const ray = smoothRays[i]
        const p0x = width * ray.anchor
        const p0y = cy
        const p1x = ray.dir < 0 ? -40 : width + 40
        const p1y = height * ray.endY
        const wave = Math.sin(timeSec * 0.28 + ray.phase) * 14
        const ctrlX = p0x + (p1x - p0x) * 0.52
        const ctrlY = cy + wave * ray.vSide

        drawTaperedRibbon(
          p0x,
          p0y,
          ctrlX,
          ctrlY,
          p1x,
          p1y,
          ray.width * 0.5,
          ray.color,
          ray.color,
          ray.alpha * 0.55
        )
      }

      // Soft central horizon ribbon band
      ctx.fillStyle = horizonBandGrad
      ctx.fillRect(0, cy - 24, width, 48)

      // Dense horizontal ASCII glyphs flowing inside the central horizon band
      ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      for (let i = 0; i < horizonGlyphs.length; i++) {
        const hg = horizonGlyphs[i]
        const raw = hg.offset + timeSec * hg.speed * hg.dir
        const prog = ((raw % 1) + 1) % 1
        const x = prog * width
        const y = cy + hg.rowOffset * 11
        const edgeFade = Math.sin(prog * Math.PI)
        const alpha = 0.52 * hg.alphaScale * edgeFade
        if (alpha < 0.04) continue

        let colorStr
        if (prog < 0.34) {
          colorStr = `rgba(99, 102, 241, ${alpha.toFixed(3)})`
        } else if (prog < 0.68) {
          colorStr = `rgba(8, 145, 178, ${alpha.toFixed(3)})`
        } else {
          colorStr = `rgba(192, 38, 211, ${alpha.toFixed(3)})`
        }

        const flicker = Math.floor(timeSec * 3 + i * 1.3)
        ctx.fillStyle = colorStr
        ctx.fillText(GLYPHS[(hg.glyphIndex + flicker) % GLYPHS.length], x, y)
      }

      // Signature glowing wide ASCII ribbons with multi-row rotated character streams
      for (let i = 0; i < asciiRibbons.length; i++) {
        const rib = asciiRibbons[i]
        const p0x = width * rib.anchor
        const p0y = cy
        const p1x = rib.dir < 0 ? -60 : width + 60
        const p1y = height * rib.endY
        const sway = Math.sin(timeSec * 0.25 + rib.phase) * 16
        const ctrlX = p0x + (p1x - p0x) * 0.48
        const ctrlY = cy + sway

        drawTaperedRibbon(
          p0x,
          p0y,
          ctrlX,
          ctrlY,
          p1x,
          p1y,
          rib.width * 0.65,
          rib.color,
          rib.core,
          0.32
        )

        const [cr, cg, cb] = rib.color
        const [kr, kg, kb] = rib.core
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        for (let g = 0; g < rib.glyphs.length; g++) {
          const gl = rib.glyphs[g]
          const prog = (gl.offset + timeSec * rib.speed) % 1
          const pt = evalQuadBezier(p0x, p0y, ctrlX, ctrlY, p1x, p1y, prog)

          // Fade in cleanly as characters peel off the horizon band
          const fade = Math.min(1, prog * 3.5) * Math.min(1, (1 - prog) * 4.5)
          const alpha = 0.72 * gl.alphaScale * fade
          if (alpha < 0.04) continue

          // Spread rows perpendicular to the ribbon curve and widen with perspective
          const rowGap = 8 + prog * 6
          const nx = -Math.sin(pt.angle)
          const ny = Math.cos(pt.angle)
          const gx = pt.x + nx * gl.rowOffset * rowGap
          const gy = pt.y + ny * gl.rowOffset * rowGap

          const fontSize = Math.round(9 + prog * 4)
          const useCore = Math.abs(gl.rowOffset) < 0.1
          ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
          ctx.fillStyle = useCore
            ? `rgba(${kr}, ${kg}, ${kb}, ${alpha.toFixed(3)})`
            : `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`

          // Keep text readable left-to-right regardless of ribbon direction
          const angle = rib.dir < 0 ? pt.angle + Math.PI : pt.angle
          const flicker = Math.floor(timeSec * 3.2 + g * 1.1 + i * 5)
          const char = GLYPHS[(gl.glyphIndex + flicker) % GLYPHS.length]

          ctx.save()
          ctx.translate(gx, gy)
          ctx.rotate(angle)
          ctx.fillText(char, 0, 0)
          ctx.restore()
        }
      }

      // Crisp bright horizon core beam (violet → cyan → magenta → warm coral)
      ctx.strokeStyle = horizonCoreGrad
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(0, cy)
      ctx.lineTo(width, cy)
      ctx.stroke()

      // Soft inner highlight thread right on the horizon
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, cy)
      ctx.lineTo(width, cy)
      ctx.stroke()
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (prefersReducedMotion) {
      drawFrame(0)
      return () => window.removeEventListener('resize', resize)
    }

    let requestId = null
    let lastFrameTs = 0

    const loop = (t) => {
      if (document.hidden) {
        requestId = null
        return
      }
      requestId = requestAnimationFrame(loop)
      if (t - lastFrameTs < TARGET_FRAME_MS) return
      lastFrameTs = t
      drawFrame(t * 0.001)
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (requestId !== null) {
          cancelAnimationFrame(requestId)
          requestId = null
        }
      } else if (requestId === null) {
        lastFrameTs = 0
        requestId = requestAnimationFrame(loop)
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    requestId = requestAnimationFrame(loop)

    return () => {
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (requestId !== null) cancelAnimationFrame(requestId)
    }
  }, [baseColor])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 w-full h-full pointer-events-none -z-10 ${className}`.trim()}
      style={{ backgroundColor: baseColor, contain: 'strict' }}
    />
  )
}

export default AsciiStream
