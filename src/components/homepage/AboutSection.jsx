import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { personalData } from "@/utils/data/personal-data"
import { motion, useAnimationControls } from "framer-motion"
import { MdFlip } from "react-icons/md"
import FlipCard from "@/components/FlipCard"
import DecryptedText from "../DecryptedText"

const SIT_W = 64
const SIT_H = Math.round(SIT_W * (827 / 554)) // 96px exact ratio of robot-sitting.png
// Exact size matching the crouched landing robot's 94px helmet width
const STAND_W = 228
const STAND_H = Math.round(STAND_W * (341 / 384)) // 202px exact ratio of robot-mascot.png

const DOOM_SMOKE = [
  { x: -24, y: -48, size: 38, delay: 0.35 },
  { x: 22, y: -56, size: 34, delay: 0.48 },
  { x: -6, y: -64, size: 42, delay: 0.62 },
  { x: 14, y: -32, size: 30, delay: 0.85 },
  { x: -16, y: -26, size: 32, delay: 0.95 }
]

function AboutSection() {
  const [isFlipped, setIsFlipped] = useState(false)
  const [cardDims, setCardDims] = useState({ width: 320, height: 420 })
  const [robotStage, setRobotStage] = useState('hidden') // 'hidden' | 'landing' | 'standing' | 'jumping' | 'sitting' | 'magic' | 'gone'
  const [aboutRevealed, setAboutRevealed] = useState(false)
  const aboutTextRef = useRef(null)
  const [portalPos, setPortalPos] = useState(null)
  const [flightPath, setFlightPath] = useState(null)
  const timerRef = useRef(null)
  const portraitVideoRef = useRef(null)
  const isHoveredRef = useRef(false)
  const robotTimerRef = useRef(null)
  const seqCancelledRef = useRef(false)
  const hasLeftCardRef = useRef(false)
  const heroRobotGoneRef = useRef(typeof window !== 'undefined' && Boolean(window.__heroRobotGone))
  const isFlippedRef = useRef(false)
  const triggerLandingRef = useRef(null)
  const cardRobotRef = useRef(null)

  const robotDropControls = useAnimationControls()
  const standingControls = useAnimationControls()
  const shakeControls = useAnimationControls()
  const ringControls = useAnimationControls()
  const burstControls = useAnimationControls()
  const backBubbleControls = useAnimationControls()
  const portalControls = useAnimationControls()

  const pause = (ms) => new Promise((r) => {
    robotTimerRef.current = setTimeout(r, ms)
  })

  const measureSitTarget = useCallback(() => {
    const targetEl = document.getElementById('experiences-line-left') || document.getElementById('experiences-pill')
    if (!targetEl) return null
    const r = targetEl.getBoundingClientRect()
    return {
      x: r.left + window.scrollX + r.width / 2 - SIT_W / 2,
      // Seat pelvis & palms flush on the horizontal line with boots dangling below it
      y: r.top + window.scrollY + r.height / 2 - SIT_H * 0.72
    }
  }, [])

  const stopPortraitVideo = () => {
    clearTimeout(timerRef.current)
    const video = portraitVideoRef.current
    if (!video) return
    video.pause()
    video.currentTime = 0
  }

  const playPortraitVideo = () => {
    clearTimeout(timerRef.current)
    const video = portraitVideoRef.current
    if (!video) return
    const playPromise = video.play()
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {})
    }
  }

  const resetRobotLanding = () => {
    seqCancelledRef.current = true
    clearTimeout(robotTimerRef.current)
    robotDropControls.stop()
    standingControls.stop()
    shakeControls.stop()
    ringControls.stop()
    burstControls.stop()
    backBubbleControls.stop()
    portalControls.stop()
    robotDropControls.set({ y: -280, scaleX: 0.88, scaleY: 1.14, opacity: 0 })
    standingControls.set({ scaleX: 0.85, scaleY: 0.72, y: 8, opacity: 0 })
    shakeControls.set({ x: 0, y: 0 })
    ringControls.set({ scale: 0.3, opacity: 0 })
    burstControls.set({ scale: 0.3, opacity: 0 })
    backBubbleControls.set({ scale: 0.4, y: 10, opacity: 0 })
    setPortalPos(null)
    setFlightPath(null)
    setRobotStage('hidden')
  }

  const triggerRobotLanding = () => {
    resetRobotLanding()
    seqCancelledRef.current = false
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reduce) {
      const target = measureSitTarget()
      if (target) {
        hasLeftCardRef.current = true
        setPortalPos(target)
        setRobotStage('sitting')
        portalControls.set({ x: target.x, y: target.y, scale: 1, rotate: 0, opacity: 1 })
      }
      return
    }

    const run = async () => {
      await pause(240)
      if (seqCancelledRef.current) return

      setRobotStage('landing')

      // 1. High-speed superhero drop from above into the card
      robotDropControls.set({ opacity: 1 })
      await robotDropControls.start({
        y: 0,
        scaleX: 1.0,
        scaleY: 1.0,
        transition: { duration: 0.34, ease: [0.55, 0.05, 0.9, 0.25] }
      })
      if (seqCancelledRef.current) return

      // 2. Impact slam: squash + card micro-shake + expanding cyan shockwave burst!
      shakeControls.start({
        x: [0, -4, 4, -2, 2, 0],
        y: [0, 5, -2, 1, 0],
        transition: { duration: 0.32, ease: 'easeOut' }
      })
      burstControls.start({
        scale: [0.3, 1.9],
        opacity: [0.95, 0],
        transition: { duration: 0.65, ease: 'easeOut' }
      })
      ringControls.start({
        scale: [0.4, 1.05, 1],
        opacity: [0, 0.95, 0.78],
        transition: { duration: 0.38, ease: 'easeOut' }
      })
      await robotDropControls.start({
        scaleX: [1.14, 0.96, 1.02, 1],
        scaleY: [0.84, 1.04, 0.98, 1],
        transition: { duration: 0.36, ease: 'easeOut', times: [0, 0.4, 0.75, 1] }
      })
      if (seqCancelledRef.current) return

      // 3. Pop "I'm back!" bubble and hold the heroic pose briefly
      backBubbleControls.start({
        scale: 1,
        y: 0,
        opacity: 1,
        transition: { type: 'spring', stiffness: 420, damping: 18 }
      })
      await pause(1550)
      if (seqCancelledRef.current) return

      // 4. Continuous upward push-off from Iron Man crouch -> standing thruster ignition!
      backBubbleControls.start({
        opacity: 0,
        scale: 0.65,
        y: -6,
        transition: { duration: 0.18, ease: 'easeIn' }
      })
      burstControls.start({
        scale: [0.4, 2.2],
        opacity: [0.9, 0],
        transition: { duration: 0.45, ease: 'easeOut' }
      })
      ringControls.start({
        opacity: 0,
        scale: 1.5,
        transition: { duration: 0.28, ease: 'easeOut' }
      })
      setRobotStage('standing')
      await Promise.all([
        robotDropControls.start({
          opacity: 0,
          y: -22,
          scaleX: 0.88,
          scaleY: 1.16,
          transition: { duration: 0.24, ease: 'easeOut' }
        }),
        standingControls.start({
          opacity: [0, 1, 1],
          x: -10,
          y: [18, -10, -4],
          scaleX: [0.94, 0.96, 1.04],
          scaleY: [0.84, 1.08, 0.96],
          transition: { duration: 0.34, times: [0, 0.65, 1], ease: 'easeOut' }
        })
      ])
      if (seqCancelledRef.current) return

      // 5. Measure exact standing robot box inside card & Experiences left line in page coordinates
      const cardEl = cardRobotRef.current
      const target = measureSitTarget()
      if (!cardEl || !target) return

      const cr = cardEl.getBoundingClientRect()
      // Exact pixel-matched center of standing robot inside card
      const startCx = cr.left + window.scrollX + cr.width / 2 - 10
      const startCy = cr.top + window.scrollY + cr.height - STAND_H / 2 + 8
      // Exact center of sitting robot perched on left line
      const endCx = target.x + SIT_W / 2
      const endCy = target.y + SIT_H / 2

      const startX = startCx - STAND_W / 2
      const startY = startCy - STAND_H / 2
      const endX = endCx - STAND_W / 2
      const endY = endCy - STAND_H / 2

      const takeoffX = startX
      const takeoffY = startY - 52
      const apexX = (startX + endX) * 0.56
      const apexY = Math.min(startY, endY) - 105
      const brakeX = endX + 8
      const brakeY = endY - 24

      setFlightPath({
        d: `M ${startCx.toFixed(1)} ${(startCy + 34).toFixed(1)} Q ${(apexX + STAND_W / 2).toFixed(1)} ${(apexY + STAND_H * 0.55).toFixed(1)} ${endCx.toFixed(1)} ${(endCy + 14).toFixed(1)}`
      })
      setPortalPos({ x: startX, y: startY })
      setRobotStage('jumping')
      // Seamless 1:1 handoff from card standing robot to exact same-sized portal robot
      standingControls.set({ opacity: 0 })

      // Wait one frame for portal element to mount
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      if (seqCancelledRef.current) return

      // Supersonic Iron Man flight: continuous lift -> bank diagonally across sky -> retro-brake upright!
      portalControls.set({ x: startX, y: startY, scale: 1.0, rotate: 0, opacity: 1 })
      await portalControls.start({
        x: [startX, takeoffX, apexX, brakeX, endX],
        y: [startY, takeoffY, apexY, brakeY, endY],
        scale: [1.0, 0.96, 0.72, 0.48, 0.42],
        rotate: [0, -18, -58, -16, 0],
        transition: {
          duration: 1.24,
          times: [0, 0.16, 0.52, 0.84, 1],
          ease: [0.35, 0.08, 0.25, 1]
        }
      })
      if (seqCancelledRef.current) return

      // 6. Cut thrusters & settle into adorable sitting pose permanently on left line
      hasLeftCardRef.current = true
      setPortalPos(target)
      setRobotStage('sitting')
      portalControls.set({ x: target.x, y: target.y, scale: 1, rotate: 0, opacity: 1 })
      await portalControls.start({
        x: target.x,
        y: [target.y, target.y + 4, target.y - 2, target.y],
        scaleX: [1.14, 0.96, 1.02, 1],
        scaleY: [0.86, 1.05, 0.98, 1],
        transition: { duration: 0.34, ease: 'easeOut' }
      })
      if (seqCancelledRef.current) return

      // Clear contrail shortly after touchdown
      setTimeout(() => {
        if (!seqCancelledRef.current) setFlightPath(null)
      }, 650)

      // Gentle happy seated idle sway right on top of the left Experiences line
      portalControls.start({
        y: [target.y, target.y - 2, target.y],
        rotate: [0, -2, 2, 0],
        transition: { duration: 1.6, repeat: 1, ease: 'easeInOut' }
      })

      // Wait ~3.2s sitting happily before performing the magic farewell
      await pause(3200)
      if (seqCancelledRef.current) return

      // 8. Cinematic Doctor Doom arcane rift vanish
      setRobotStage('magic')
      await pause(2250)
      if (seqCancelledRef.current) return

      // Final clean disappear
      setRobotStage('gone')
      if (typeof window !== 'undefined') {
        window.__experiencesRobotGone = true
        window.dispatchEvent(new CustomEvent('experiences-robot-disappeared'))
      }
    }

    run()
  }

  triggerLandingRef.current = triggerRobotLanding

  // Wait for the Hero robot to disappear into the portal hole before letting it land inside the card
  useEffect(() => {
    const onHeroDisappeared = () => {
      heroRobotGoneRef.current = true
      if (isFlippedRef.current && !hasLeftCardRef.current) {
        triggerLandingRef.current?.()
      }
    }
    window.addEventListener('hero-robot-disappeared', onHeroDisappeared)
    if (window.__heroRobotGone && !heroRobotGoneRef.current) {
      onHeroDisappeared()
    }
    return () => window.removeEventListener('hero-robot-disappeared', onHeroDisappeared)
  }, [])

  // Trigger GPU-composited CSS slide-in every time you scroll to WHO I AM? + bio
  useEffect(() => {
    const el = aboutTextRef.current
    if (!el) return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setAboutRevealed(true)
        } else if (
          entry.boundingClientRect.top > window.innerHeight ||
          entry.boundingClientRect.bottom < 0
        ) {
          setAboutRevealed(false)
        }
      },
      { threshold: 0.16 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const updateCardDims = () => {
      const w = window.innerWidth
      if (w < 380) setCardDims({ width: 272, height: 358 })
      else if (w < 440) setCardDims({ width: 296, height: 390 })
      else setCardDims({ width: 320, height: 420 })
    }
    updateCardDims()
    window.addEventListener('resize', updateCardDims)
    return () => window.removeEventListener('resize', updateCardDims)
  }, [])

  // Keep perched sitting robot glued to the Experiences pill on window resize
  useEffect(() => {
    if (robotStage !== 'sitting') return undefined
    const onResize = () => {
      const target = measureSitTarget()
      if (!target) return
      setPortalPos(target)
      portalControls.set({ x: target.x, y: target.y })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [robotStage, measureSitTarget, portalControls])

  useEffect(() => {
    resetRobotLanding()
    if (typeof window !== 'undefined') {
      window.__experiencesRobotGone = false
    }
    return () => {
      seqCancelledRef.current = true
      clearTimeout(timerRef.current)
      clearTimeout(robotTimerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleMouseEnter = () => {
    isHoveredRef.current = true
    if (!isFlippedRef.current) {
      playPortraitVideo()
    }
  }

  const handleMouseLeave = () => {
    isHoveredRef.current = false
    stopPortraitVideo()
  }

  const handleFlipChange = (nextFlipped) => {
    isFlippedRef.current = nextFlipped
    setIsFlipped(nextFlipped)
    stopPortraitVideo()
    if (hasLeftCardRef.current) {
      if (!nextFlipped && isHoveredRef.current) {
        timerRef.current = setTimeout(() => {
          if (isHoveredRef.current && !isFlippedRef.current) {
            playPortraitVideo()
          }
        }, 280)
      }
      return
    }
    if (nextFlipped) {
      if (heroRobotGoneRef.current) {
        triggerRobotLanding()
      } else {
        resetRobotLanding()
      }
    } else {
      resetRobotLanding()
      if (isHoveredRef.current) {
        timerRef.current = setTimeout(() => {
          if (isHoveredRef.current && !isFlippedRef.current) {
            playPortraitVideo()
          }
        }, 280)
      }
    }
  }

  const robotFace = (
    <motion.div
      animate={shakeControls}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-[#0b121c] via-[#121a25] to-[#080c14]"
    >
      {/* Subtle ambient cyan energy glow behind robot */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.16, 1], opacity: [0.24, 0.44, 0.24] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-1/2 top-[50%] h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/30 blur-3xl"
      />

      {/* "I'm back!" speech bubble appearing right after impact landing */}
      <motion.div
        animate={backBubbleControls}
        initial={{ scale: 0.4, y: 10, opacity: 0 }}
        className="pointer-events-none absolute inset-x-0 top-20 z-30 flex justify-center"
        style={{ transformOrigin: 'bottom center' }}
      >
        <div className="relative flex items-center gap-1.5 whitespace-nowrap rounded-full border border-cyan-400/50 bg-[#0d1524]/90 px-4 py-1.5 text-sm font-bold tracking-wide text-white shadow-[0_0_20px_rgba(56,189,248,0.35)] backdrop-blur-md">
          <span>I&apos;m back!</span>
          <span role="img" aria-label="spark">⚡</span>
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b border-r border-cyan-400/50 bg-[#0d1524]"
          />
        </div>
      </motion.div>

      {/* Transparent Iron Man landing robot + standing transition before leap */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-3 pb-12 pt-24">
        <div ref={cardRobotRef} className="relative flex w-full max-w-[175px] items-center justify-center">
          {/* One-shot expanding shockwave burst on impact */}
          <motion.div
            aria-hidden="true"
            animate={burstControls}
            initial={{ scale: 0.3, opacity: 0 }}
            className="pointer-events-none absolute"
            style={{
              left: '14%',
              bottom: '-2%',
              width: 68,
              height: 16,
              borderRadius: '50%',
              border: '2px solid rgba(56, 189, 248, 0.9)',
              boxShadow: '0 0 22px rgba(56, 189, 248, 0.75)',
              transformOrigin: 'center center'
            }}
          />

          {/* Glowing inner energy ring seated directly beneath slammed fist */}
          <motion.div
            aria-hidden="true"
            animate={ringControls}
            initial={{ scale: 0.3, opacity: 0 }}
            className="pointer-events-none absolute"
            style={{
              left: '14%',
              bottom: '-1%',
              width: 68,
              height: 14,
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.6) 0%, rgba(56, 189, 248, 0.14) 55%, rgba(0, 0, 0, 0) 76%)',
              boxShadow: '0 0 0 1.5px rgba(56, 189, 248, 0.55), 0 0 18px rgba(56, 189, 248, 0.45)',
              transformOrigin: 'center center'
            }}
          />

          <motion.img
            src="/robot-hero-landing.png"
            alt={`${personalData.name} superhero landing robot`}
            draggable={false}
            decoding="async"
            animate={robotDropControls}
            initial={{ y: -280, scaleX: 0.88, scaleY: 1.14, opacity: 0 }}
            style={{ transformOrigin: '34% 96%' }}
            className="pointer-events-none relative z-10 block h-auto w-full select-none object-contain drop-shadow-[0_18px_30px_rgba(0,0,0,0.65)]"
          />

          {/* Standing robot shown seamlessly matching landing robot helmet scale */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[-12px] z-20 flex justify-center">
            <motion.img
              src="/robot-mascot.png"
              alt=""
              draggable={false}
              decoding="async"
              animate={standingControls}
              initial={{ x: -10, scaleX: 0.94, scaleY: 0.84, y: 18, opacity: 0 }}
              style={{
                width: STAND_W,
                height: STAND_H,
                transformOrigin: '51% 94%'
              }}
              className="pointer-events-none max-w-none select-none object-contain drop-shadow-[0_16px_26px_rgba(0,0,0,0.6)]"
            />
          </div>
        </div>
      </div>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 right-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md ring-1 ring-white/25"
      >
        <MdFlip size={16} />
      </span>
    </motion.div>
  )

  const portraitFace = (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-[#16181f] via-[#1c1f28] to-[#0f1116]">
      {/* Soft animated studio halo behind portrait */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.12, 1], opacity: [0.38, 0.58, 0.38] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-1/2 top-[44%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-500/25 blur-3xl"
      />

      {/* Top header */}
      <div className="relative z-20 flex items-center justify-between px-5 pt-5">
        <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-slate-200 backdrop-blur-sm">
          {personalData.designation}
        </span>
        <span
          aria-hidden="true"
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-400/50 bg-sky-500/20 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.45)] backdrop-blur-md"
        >
          <span className="absolute inset-0 rounded-full border border-sky-400/60 animate-ping opacity-60" />
          <MdFlip size={16} />
        </span>
      </div>

      {/* Transparent portrait video: static on frame 0 at rest, plays smoothly while hovered */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center">
        <video
          ref={portraitVideoRef}
          src="/transparent-portrait.webm"
          muted
          loop
          playsInline
          preload="auto"
          aria-label={`${personalData.name} portrait`}
          className="pointer-events-none h-full w-full select-none object-contain object-bottom drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
        />
      </div>

      {/* Subtle bottom vignette + flip hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between bg-gradient-to-t from-black/75 via-black/25 to-transparent px-5 pb-4 pt-12">
        <span className="text-xs font-semibold tracking-wide text-white/90">
          {personalData.name}
        </span>
        <span className="text-[11px] text-slate-300/90">
          Click to flip
        </span>
      </div>
    </div>
  )

  return (
    <div id="about" className="mt-8 lg:mt-10 mb-10 lg:mb-12 relative overflow-visible">
      <div className="hidden lg:flex flex-col items-center absolute top-16 -right-8">
        <span className="apple-glass-pill w-fit text-white rotate-90 p-2 px-5 text-xl rounded-full">
          <DecryptedText text="ABOUT ME" animateOn="view" revealDirection="center" />
        </span>
        <span className="h-36 w-[2px] bg-slate-200"></span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
        <div ref={aboutTextRef} className={`order-2 lg:order-1 ${aboutRevealed ? 'reveal-visible' : ''}`}>
          <p className="reveal-left font-semibold mb-5 text-slate-900 text-xl uppercase">
            Who I am?
          </p>
          <p className="reveal-left text-slate-600 text-sm lg:text-lg leading-relaxed" style={{ transitionDelay: '100ms' }}>
            {personalData.description}
          </p>
        </div>
        <div className="order-1 lg:order-2 flex flex-col items-center justify-center">
          <div
            className="relative inline-block"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <FlipCard
              front={portraitFace}
              back={robotFace}
              axis="y"
              flipOnClick
              draggable
              dragDistance={0}
              tilt
              tiltMax={12}
              glare
              glareOpacity={0.22}
              hoverScale={1.03}
              perspective={1100}
              stiffness={170}
              damping={20}
              width={cardDims.width}
              height={cardDims.height}
              radius={22}
              background="#1c1c1e"
              color="#f5f5f5"
              shadow
              shadowColor="#000000"
              shadowOpacity={0.32}
              onFlipChange={handleFlipChange}
              ariaLabel={`Flip ${personalData.name} profile card`}
            />
            {!isFlipped && !hasLeftCardRef.current && (
              <div className="pointer-events-none flex justify-center mt-5 md:mt-0 md:absolute md:right-full md:top-10 md:mr-5 z-30">
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0, x: -8, scale: 0.94 }}
                  animate={{ opacity: 1, x: [0, 5, 0], scale: 1 }}
                  transition={{
                    opacity: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
                    scale: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
                    x: { duration: 2.0, repeat: Infinity, ease: 'easeInOut' }
                  }}
                  className="relative inline-flex items-center gap-2.5 whitespace-nowrap rounded-full border border-sky-400/50 bg-slate-950/95 px-5 py-2.5 text-sm font-semibold tracking-wide text-white shadow-[0_10px_30px_rgba(14,165,233,0.3),0_4px_14px_rgba(15,23,42,0.22)] backdrop-blur-md"
                >
                  {/* Pointer triangle aimed up on mobile, RIGHT into the card on desktop */}
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 left-1/2 -translate-x-1/2 rotate-45 border-l border-t border-sky-400/50 bg-slate-950 h-3 w-3 md:top-1/2 md:left-auto md:-right-1.5 md:translate-x-0 md:-translate-y-1/2 md:border-l-0 md:border-r md:border-t"
                  />
                  <span>Flip to see surprise</span>
                  <MdFlip size={16} className="text-sky-300" />
                </motion.div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Glowing Iron Man jet contrail across the page during flight */}
      {typeof document !== 'undefined' &&
        flightPath &&
        createPortal(
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
            style={{ width: 1, height: 1, zIndex: 55 }}
          >
            <defs>
              <linearGradient id="ironJetTrail" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0)" />
                <stop offset="45%" stopColor="rgba(56, 189, 248, 0.45)" />
                <stop offset="100%" stopColor="rgba(224, 242, 254, 0.95)" />
              </linearGradient>
              <filter id="ironTrailGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <motion.path
              d={flightPath.d}
              fill="none"
              stroke="url(#ironJetTrail)"
              strokeWidth="6"
              strokeLinecap="round"
              filter="url(#ironTrailGlow)"
              initial={{ pathLength: 0, opacity: 0.95 }}
              animate={
                robotStage === 'sitting'
                  ? { pathLength: 1, opacity: 0 }
                  : { pathLength: 1, opacity: 0.92 }
              }
              transition={
                robotStage === 'sitting'
                  ? { opacity: { duration: 0.55, ease: 'easeOut' } }
                  : { pathLength: { duration: 1.24, ease: [0.35, 0.08, 0.25, 1] } }
              }
            />
          </svg>,
          document.body
        )}

      {/* Keep perched sitting robot glued to left line during sit/magic */}
      {typeof document !== 'undefined' &&
        (robotStage === 'jumping' || robotStage === 'sitting' || robotStage === 'magic') &&
        portalPos &&
        createPortal(
          <motion.div
            animate={portalControls}
            initial={
              robotStage === 'sitting' || robotStage === 'magic'
                ? { x: portalPos.x, y: portalPos.y, scale: 1, rotate: 0, opacity: 1 }
                : { x: portalPos.x, y: portalPos.y, scale: 1.0, rotate: 0, opacity: 1 }
            }
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: robotStage === 'sitting' || robotStage === 'magic' ? SIT_W : STAND_W,
              height: robotStage === 'sitting' || robotStage === 'magic' ? SIT_H : STAND_H,
              zIndex: 60,
              pointerEvents: 'none',
              transformOrigin: robotStage === 'sitting' || robotStage === 'magic' ? '50% 62%' : '51% 52%'
            }}
          >
            {/* Twin roaring Iron Man repulsor boot thrusters aligned to exact robot-mascot.png sneaker soles */}
            {robotStage === 'jumping' && (
              <>
                <motion.span
                  aria-hidden="true"
                  animate={{ scaleY: [0.85, 1.5, 0.95, 1.4], opacity: [0.88, 1, 0.88, 1] }}
                  transition={{ duration: 0.14, repeat: Infinity, ease: 'linear' }}
                  style={{
                    position: 'absolute',
                    left: '43%',
                    top: '91%',
                    width: 16,
                    height: 62,
                    marginLeft: -8,
                    borderRadius: '6px 6px 9999px 9999px',
                    background: 'linear-gradient(180deg, #ffffff 0%, #38bdf8 36%, rgba(56, 189, 248, 0) 100%)',
                    boxShadow: '0 0 22px rgba(56, 189, 248, 0.95)',
                    transformOrigin: 'top center'
                  }}
                />
                <motion.span
                  aria-hidden="true"
                  animate={{ scaleY: [1.4, 0.9, 1.5, 0.95], opacity: [1, 0.88, 1, 0.88] }}
                  transition={{ duration: 0.14, repeat: Infinity, ease: 'linear' }}
                  style={{
                    position: 'absolute',
                    left: '58%',
                    top: '91%',
                    width: 16,
                    height: 62,
                    marginLeft: -8,
                    borderRadius: '6px 6px 9999px 9999px',
                    background: 'linear-gradient(180deg, #ffffff 0%, #38bdf8 36%, rgba(56, 189, 248, 0) 100%)',
                    boxShadow: '0 0 22px rgba(56, 189, 248, 0.95)',
                    transformOrigin: 'top center'
                  }}
                />
                {/* Repulsor hand glow */}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '34%',
                    top: '67%',
                    width: 16,
                    height: 16,
                    borderRadius: '9999px',
                    background: 'radial-gradient(circle, #ffffff 0%, #38bdf8 50%, rgba(56,189,248,0) 75%)',
                    boxShadow: '0 0 14px rgba(56, 189, 248, 0.95)'
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '64%',
                    top: '67%',
                    width: 16,
                    height: 16,
                    borderRadius: '9999px',
                    background: 'radial-gradient(circle, #ffffff 0%, #38bdf8 50%, rgba(56,189,248,0) 75%)',
                    boxShadow: '0 0 14px rgba(56, 189, 248, 0.95)'
                  }}
                />
              </>
            )}

            {robotStage === 'sitting' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[68%] h-3 w-12 -translate-x-1/2 rounded-full"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0) 75%)'
                }}
              />
            )}
            {robotStage === 'magic' && (
              <>
                {/* Dark obsidian-emerald arcane vortex behind the robot */}
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.25, opacity: 0 }}
                  animate={{ scale: [0.25, 1.35, 1.5, 0.05], opacity: [0, 0.9, 0.85, 0] }}
                  transition={{ duration: 2.05, times: [0, 0.35, 0.72, 1], ease: 'easeInOut' }}
                  className="pointer-events-none absolute left-1/2 top-1/2 z-0 -ml-16 -mt-16 h-32 w-32 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(2, 6, 5, 0.95) 0%, rgba(5, 46, 22, 0.82) 38%, rgba(16, 185, 129, 0.28) 64%, rgba(16, 185, 129, 0) 80%)',
                    filter: 'blur(4px)'
                  }}
                />

                {/* Rotating geometric Doctor Doom arcane sigil (SVG) */}
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 160 160"
                  initial={{ scale: 0.3, opacity: 0, rotate: 0 }}
                  animate={{
                    scale: [0.3, 1.1, 1.15, 0.15],
                    opacity: [0, 0.92, 0.88, 0],
                    rotate: [0, 110]
                  }}
                  transition={{ duration: 2.0, times: [0, 0.32, 0.74, 1], ease: [0.22, 0.61, 0.36, 1] }}
                  className="pointer-events-none absolute left-1/2 top-1/2 z-0 -ml-[74px] -mt-[74px] h-[148px] w-[148px]"
                  style={{ filter: 'drop-shadow(0 0 10px rgba(16, 185, 129, 0.85))' }}
                >
                  <circle cx="80" cy="80" r="70" fill="none" stroke="#10b981" strokeWidth="1" strokeOpacity="0.8" />
                  <circle cx="80" cy="80" r="62" fill="none" stroke="#6ee7b7" strokeWidth="0.7" strokeDasharray="3 5" strokeOpacity="0.7" />
                  <polygon
                    points="80,14 137,47 137,113 80,146 23,113 23,47"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="1.1"
                    strokeOpacity="0.85"
                  />
                  <polygon
                    points="80,14 137,113 23,113"
                    fill="none"
                    stroke="#a7f3d0"
                    strokeWidth="0.8"
                    strokeOpacity="0.65"
                  />
                  <polygon
                    points="80,146 137,47 23,47"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="0.8"
                    strokeOpacity="0.65"
                  />
                  <circle cx="80" cy="80" r="34" fill="none" stroke="#34d399" strokeWidth="0.9" strokeOpacity="0.8" />
                </motion.svg>

                {/* Rising volumetric emerald-tinted dark smoke wisps */}
                {DOOM_SMOKE.map((sm, idx) => (
                  <motion.span
                    key={idx}
                    aria-hidden="true"
                    initial={{ x: sm.x * 0.4, y: 12, scale: 0.4, opacity: 0 }}
                    animate={{
                      x: sm.x,
                      y: sm.y,
                      scale: [0.4, 1.35, 1.7],
                      opacity: [0, 0.55, 0]
                    }}
                    transition={{ duration: 1.45, delay: sm.delay, ease: 'easeOut' }}
                    className="pointer-events-none absolute left-1/2 top-1/2 z-20 rounded-full"
                    style={{
                      width: sm.size,
                      height: sm.size,
                      marginLeft: -sm.size / 2,
                      marginTop: -sm.size / 2,
                      background:
                        'radial-gradient(circle, rgba(6, 78, 59, 0.65) 0%, rgba(2, 6, 5, 0.35) 55%, rgba(0, 0, 0, 0) 80%)',
                      filter: 'blur(6px)'
                    }}
                  />
                ))}

                {/* Razor-thin vertical arcane rift tear that snaps shut after robot collapses inside */}
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleY: 0, scaleX: 0.2, opacity: 0 }}
                  animate={{
                    scaleY: [0, 1.25, 1.4, 0],
                    scaleX: [0.2, 1.0, 0.35, 0],
                    opacity: [0, 1, 1, 0]
                  }}
                  transition={{ duration: 1.05, delay: 1.05, times: [0, 0.28, 0.68, 1], ease: [0.4, 0, 0.2, 1] }}
                  className="pointer-events-none absolute left-1/2 top-1/2 z-30 -ml-[3px] -mt-16 h-32 w-[6px] rounded-full"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(16,185,129,0) 0%, #34d399 24%, #ecfdf5 50%, #34d399 76%, rgba(16,185,129,0) 100%)',
                    boxShadow: '0 0 20px #10b981, 0 0 40px rgba(16, 185, 129, 0.7)'
                  }}
                />

                {/* Ground arcane energy ring directly beneath the robot's seated line */}
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: [0.3, 1.35, 0.2], opacity: [0, 0.85, 0] }}
                  transition={{ duration: 1.85, times: [0, 0.4, 1], ease: 'easeInOut' }}
                  className="pointer-events-none absolute left-1/2 top-[70%] z-0 -ml-14 h-5 w-28 rounded-full"
                  style={{
                    border: '1px solid rgba(52, 211, 153, 0.85)',
                    background: 'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.45) 0%, rgba(16, 185, 129, 0) 74%)',
                    boxShadow: '0 0 18px rgba(16, 185, 129, 0.6)'
                  }}
                />
              </>
            )}

            <motion.img
              src={robotStage === 'sitting' || robotStage === 'magic' ? '/robot-sitting.png' : '/robot-mascot.png'}
              alt={`${personalData.name} robot mascot sitting on Experiences`}
              draggable={false}
              decoding="async"
              animate={
                robotStage === 'magic'
                  ? {
                      y: [0, -10, -14, -14],
                      scaleX: [1, 1.02, 0.04, 0],
                      scaleY: [1, 1.04, 1.18, 0],
                      opacity: [1, 1, 0.9, 0],
                      filter: [
                        'brightness(1) blur(0px) drop-shadow(0 10px 18px rgba(15,23,42,0.32))',
                        'brightness(1.18) blur(0px) drop-shadow(0 0 18px rgba(16,185,129,0.75))',
                        'brightness(2.1) blur(4px) drop-shadow(0 0 28px rgba(52,211,153,1))',
                        'brightness(2.6) blur(8px) drop-shadow(0 0 32px rgba(16,185,129,1))'
                      ]
                    }
                  : {
                      y: 0,
                      rotate: 0,
                      scaleX: 1,
                      scaleY: 1,
                      opacity: 1,
                      filter: 'brightness(1) blur(0px) drop-shadow(0 10px 18px rgba(15,23,42,0.32))'
                    }
              }
              transition={
                robotStage === 'magic'
                  ? { duration: 1.55, delay: 0.25, times: [0, 0.42, 0.8, 1], ease: [0.4, 0, 0.2, 1] }
                  : { duration: 0.2 }
              }
              className="pointer-events-none relative z-10 h-full w-full select-none object-contain"
            />
          </motion.div>,
          document.body
        )}
    </div>
  )
}

export default AboutSection
