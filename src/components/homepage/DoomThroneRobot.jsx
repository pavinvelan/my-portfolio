import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const SMOKE_PUFFS = [
  { x: -50, y: -42, size: 52, delay: 0.3 },
  { x: 48, y: -52, size: 50, delay: 0.42 },
  { x: -28, y: -82, size: 56, delay: 0.56 },
  { x: 28, y: -24, size: 46, delay: 0.36 },
  { x: -8, y: -102, size: 52, delay: 0.72 },
  { x: 54, y: -14, size: 42, delay: 0.62 },
  { x: -52, y: -10, size: 40, delay: 0.52 },
  { x: 10, y: -62, size: 58, delay: 0.24 },
  { x: -16, y: -34, size: 54, delay: 0.96 },
  { x: 20, y: -44, size: 52, delay: 1.02 }
]

const SPARKS = [
  { x: -38, y: -20, dx: -18, dy: -76, delay: 0.35, dur: 1.1 },
  { x: -18, y: -12, dx: -6, dy: -94, delay: 0.54, dur: 1.05 },
  { x: 8, y: -14, dx: 8, dy: -104, delay: 0.45, dur: 1.2 },
  { x: 30, y: -20, dx: 18, dy: -82, delay: 0.68, dur: 1.0 },
  { x: 44, y: -16, dx: 12, dy: -66, delay: 0.4, dur: 0.95 },
  { x: -46, y: -12, dx: -14, dy: -58, delay: 0.76, dur: 1.1 },
  { x: 0, y: -10, dx: -4, dy: -110, delay: 0.85, dur: 1.05 },
  { x: -26, y: -44, dx: -22, dy: -58, delay: 0.92, dur: 0.95 },
  { x: 26, y: -46, dx: 22, dy: -54, delay: 1.04, dur: 0.95 }
]

const BLAST_DEBRIS = [
  { dx: -68, dy: -54, color: '#34d399', size: 6 },
  { dx: -44, dy: -82, color: '#38bdf8', size: 5 },
  { dx: -82, dy: -18, color: '#a7f3d0', size: 5 },
  { dx: -28, dy: -66, color: '#ffffff', size: 7 },
  { dx: -56, dy: 12, color: '#10b981', size: 5 },
  { dx: 18, dy: -58, color: '#38bdf8', size: 5 },
  { dx: 34, dy: -34, color: '#34d399', size: 4 },
  { dx: -16, dy: -94, color: '#ecfdf5', size: 6 }
]

// Stage 1: Empty default throne -> Dr Doom magic spell -> full 1:1 seated Doom
const DOOM_TOTAL_SEC = 3.2
const EMPTY_HOLD_MS = 900

// Stage 2 (on Contact Form submit — enters directly as Iron Man, zero suit-up morph):
//  dive     (0.0s - 1.25s) : Iron Man rockets straight down from sky with jet boot thrusters
//  blast    (1.25s - 2.65s): Right palm repulsor fires straight left, knocking Doom spinning off throne!
//  victory  (2.65s+)       : Iron Man stands victorious beside the empty Iron Throne
function DoomThroneRobot() {
  const reduceMotion = useReducedMotion()
  const hostRef = useRef(null)
  const heroRef = useRef(null)
  const delayTimerRef = useRef(null)
  const endTimerRef = useRef(null)
  const battleTimersRef = useRef([])

  const [phase, setPhase] = useState(reduceMotion ? 'idle' : 'empty')
  const [runId, setRunId] = useState(0)
  const [battleStage, setBattleStage] = useState('none') // 'none' | 'dive' | 'blast' | 'victory'
  const [battleRunId, setBattleRunId] = useState(0)
  const [beamGeom, setBeamGeom] = useState(null)

  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const battleStageRef = useRef(battleStage)
  battleStageRef.current = battleStage
  const eduGoneRef = useRef(Boolean(typeof window !== 'undefined' && window.__educationRobotGone))
  const inViewRef = useRef(false)

  const clearTimers = useCallback(() => {
    clearTimeout(delayTimerRef.current)
    clearTimeout(endTimerRef.current)
    delayTimerRef.current = null
  }, [])

  const clearBattleTimers = useCallback(() => {
    battleTimersRef.current.forEach((id) => clearTimeout(id))
    battleTimersRef.current = []
  }, [])

  const triggerPlay = useCallback(
    (delayMs = EMPTY_HOLD_MS) => {
      clearTimers()
      if (reduceMotion) {
        setPhase('idle')
        return
      }
      setPhase('empty')
      const begin = () => {
        delayTimerRef.current = null
        setRunId((n) => n + 1)
        setPhase('playing')
        endTimerRef.current = setTimeout(() => {
          setPhase('idle')
        }, DOOM_TOTAL_SEC * 1000 + 80)
      }
      if (delayMs > 0) {
        delayTimerRef.current = setTimeout(begin, delayMs)
      } else {
        begin()
      }
    },
    [clearTimers, reduceMotion]
  )

  // Measure exact card-relative coordinates from Iron Man's palm repulsor to Doctor Doom's chest
  const measureBeam = useCallback(() => {
    const doomEl = hostRef.current
    const heroEl = heroRef.current
    const cardEl = doomEl?.parentElement
    if (!doomEl || !heroEl || !cardEl) return null
    const cr = cardEl.getBoundingClientRect()
    const dr = doomEl.getBoundingClientRect()
    const hr = heroEl.getBoundingClientRect()

    // Exact palm repulsor on robot-iron-man.png (left ~11%, top ~49%)
    const x1 = hr.left - cr.left + hr.width * 0.11
    const y1 = hr.top - cr.top + hr.height * 0.49
    // Exact glowing P chest on Doom seated inside throne (center X, top ~54%)
    const x2 = dr.left - cr.left + dr.width * 0.5
    const y2 = dr.top - cr.top + dr.height * 0.54
    return { x1, y1, x2, y2, w: cr.width, h: cr.height }
  }, [])

  const triggerBattle = useCallback(() => {
    clearTimers()
    clearBattleTimers()

    if (reduceMotion) {
      setPhase('defeated')
      setBattleStage('victory')
      return
    }

    // Ensure Doom is visibly seated on the throne if the user submitted immediately
    setPhase('idle')
    setBattleRunId((n) => n + 1)
    setBattleStage('dive')

    battleTimersRef.current.push(
      setTimeout(() => {
        setBeamGeom(measureBeam())
        setBattleStage('blast')
      }, 1250),
      setTimeout(() => {
        setPhase('defeated')
      }, 1780),
      setTimeout(() => {
        setBattleStage('victory')
      }, 2800)
    )
  }, [clearBattleTimers, clearTimers, measureBeam, reduceMotion])

  useEffect(() => {
    const urls = [
      '/robot-doom-throne-empty-front.png',
      '/robot-doom-seated-only.png',
      '/robot-iron-man.png',
      '/robot-iron-man-jericho.png'
    ]
    urls.forEach((src) => {
      const img = new Image()
      img.src = src
    })
  }, [])

  useEffect(() => {
    const el = hostRef.current
    if (!el || reduceMotion) return undefined

    const maybeStartDoom = () => {
      if (
        battleStageRef.current === 'none' &&
        eduGoneRef.current &&
        inViewRef.current &&
        phaseRef.current === 'empty' &&
        !delayTimerRef.current
      ) {
        triggerPlay(EMPTY_HOLD_MS)
      }
    }

    const onEduGone = () => {
      eduGoneRef.current = true
      maybeStartDoom()
    }

    window.addEventListener('education-robot-disappeared', onEduGone)
    if (window.__educationRobotGone) {
      eduGoneRef.current = true
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting
        if (battleStageRef.current !== 'none') return
        if (entry.isIntersecting) {
          maybeStartDoom()
        } else if (entry.boundingClientRect.top > window.innerHeight + 220) {
          clearTimers()
          setPhase('empty')
        }
      },
      { threshold: 0.25 }
    )
    io.observe(el)
    return () => {
      window.removeEventListener('education-robot-disappeared', onEduGone)
      io.disconnect()
      clearTimers()
    }
  }, [clearTimers, reduceMotion, triggerPlay])

  // Listen for successful Contact form submission -> trigger Educations robot -> Iron Man beats Doom!
  useEffect(() => {
    const onSubmitted = () => {
      triggerBattle()
    }
    window.addEventListener('contact-form-submitted', onSubmitted)
    return () => {
      window.removeEventListener('contact-form-submitted', onSubmitted)
      clearBattleTimers()
    }
  }, [clearBattleTimers, triggerBattle])

  const handleReplayThrone = () => {
    if (battleStage !== 'victory') return
    clearBattleTimers()
    setBattleStage('none')
    setBeamGeom(null)
    triggerPlay(450)
  }

  const doomHit = battleStage === 'blast'

  return (
    <>
      {/* 1. Doctor Doom's straight-on Latverian Iron Throne beside "CONTACT WITH ME" */}
      <div
        ref={hostRef}
        onClick={handleReplayThrone}
        title={battleStage === 'victory' ? 'Click to summon Doctor Doom again' : undefined}
        aria-hidden="true"
        className={`absolute right-2 sm:right-auto sm:left-[206px] bottom-[calc(100%-1px)] z-20 w-[96px] sm:w-[130px] h-[135px] sm:h-[183px] select-none ${
          battleStage === 'victory' ? 'cursor-pointer' : 'pointer-events-none'
        }`}
      >
        {/* Grounded contact shadow resting directly on the flat top border of the card */}
        <span
          className="pointer-events-none absolute bottom-[-3px] left-0 right-0 mx-auto h-[7px] sm:h-[8px] w-[104px] sm:w-[128px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.4) 0%, rgba(15, 23, 42, 0.15) 58%, rgba(15, 23, 42, 0) 82%)'
          }}
        />

        {/* Challenge prompt badge sitting beside Doctor Doom once he reigns on the throne */}
        {phase === 'idle' && battleStage === 'none' && (
          <div className="pointer-events-none absolute bottom-full right-0 mb-2 sm:bottom-[42%] sm:right-auto sm:left-full sm:mb-0 sm:ml-3.5 z-30">
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex items-center gap-2 whitespace-nowrap rounded-full border border-emerald-400/50 bg-[#040d09]/95 px-3 sm:px-3.5 py-1 sm:py-1.5 text-[10px] sm:text-xs font-semibold tracking-wide text-emerald-100 shadow-[0_8px_24px_rgba(16,185,129,0.24)] backdrop-blur-sm"
            >
              <span>Complete the contact form to beat Doom</span>
              <span
                aria-hidden="true"
                className="hidden sm:block absolute -left-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-b border-l border-emerald-400/50 bg-[#040d09]"
              />
            </motion.div>
          </div>
        )}

        {/* Background magic layer (z-0): strictly BEHIND the always-visible empty throne */}
        {phase === 'playing' && (
          <div key={`mass-doom-bg-${runId}`} className="pointer-events-none absolute inset-0 z-0">
            <motion.svg
              viewBox="0 0 180 34"
              initial={{ scaleX: 0.12, opacity: 0 }}
              animate={{
                scaleX: [0.12, 1.08, 1.24, 1.05, 0.25],
                opacity: [0, 1, 0.95, 0.65, 0]
              }}
              transition={{ duration: DOOM_TOTAL_SEC, times: [0, 0.22, 0.52, 0.8, 1], ease: 'easeInOut' }}
              className="pointer-events-none absolute bottom-[-11px] left-1/2 -ml-[78px] sm:-ml-[92px] h-[28px] w-[156px] sm:w-[184px]"
              style={{ filter: 'drop-shadow(0 0 9px rgba(16, 185, 129, 0.85))' }}
            >
              <ellipse cx="90" cy="17" rx="84" ry="12" fill="rgba(16,185,129,0.14)" stroke="#10b981" strokeWidth="1.25" />
              <ellipse cx="90" cy="17" rx="66" ry="8.5" fill="none" stroke="#6ee7b7" strokeWidth="0.9" strokeDasharray="5 5" />
              <ellipse cx="90" cy="17" rx="40" ry="5" fill="rgba(5,46,22,0.28)" stroke="#34d399" strokeWidth="0.8" />
            </motion.svg>

            <motion.div
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{
                scale: [0.2, 1.18, 1.32, 1.06, 0.28],
                opacity: [0, 0.82, 0.86, 0.54, 0]
              }}
              transition={{ duration: DOOM_TOTAL_SEC, times: [0, 0.22, 0.52, 0.8, 1], ease: 'easeInOut' }}
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-[82px] sm:-ml-[94px] -mt-[86px] sm:-mt-[96px] h-[172px] sm:h-[192px] w-[164px] sm:w-[188px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(2, 6, 5, 0.86) 0%, rgba(5, 46, 22, 0.66) 40%, rgba(16, 185, 129, 0.28) 68%, rgba(16, 185, 129, 0) 82%)',
                filter: 'blur(7px)'
              }}
            />

            <motion.svg
              viewBox="0 0 180 180"
              initial={{ scale: 0.22, opacity: 0, rotate: 0 }}
              animate={{
                scale: [0.22, 1.04, 1.18, 1.0, 0.3],
                opacity: [0, 0.95, 0.92, 0.55, 0],
                rotate: [0, 175]
              }}
              transition={{ duration: DOOM_TOTAL_SEC, times: [0, 0.22, 0.54, 0.82, 1], ease: 'easeInOut' }}
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-[88px] sm:-ml-[102px] -mt-[88px] sm:-mt-[102px] h-[176px] sm:h-[204px] w-[176px] sm:w-[204px]"
              style={{ filter: 'drop-shadow(0 0 12px rgba(16, 185, 129, 0.85))' }}
            >
              <circle cx="90" cy="90" r="80" fill="none" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.86" />
              <circle cx="90" cy="90" r="70" fill="none" stroke="#6ee7b7" strokeWidth="0.8" strokeDasharray="4 6" strokeOpacity="0.74" />
              <polygon
                points="90,14 156,52 156,128 90,166 24,128 24,52"
                fill="none"
                stroke="#34d399"
                strokeWidth="1.2"
                strokeOpacity="0.88"
              />
              <polygon points="90,14 156,128 24,128" fill="none" stroke="#a7f3d0" strokeWidth="0.8" strokeOpacity="0.65" />
              <polygon points="90,166 156,52 24,52" fill="none" stroke="#10b981" strokeWidth="0.8" strokeOpacity="0.65" />
              <circle cx="90" cy="90" r="38" fill="none" stroke="#34d399" strokeWidth="0.95" strokeOpacity="0.8" />
            </motion.svg>
          </div>
        )}

        {/* DEFAULT EMPTY IRON THRONE (z-10) — ALWAYS rock-solid & motionless on the card border */}
        <img
          src="/robot-doom-throne-empty-front.png"
          alt="Latverian Iron Throne"
          draggable={false}
          decoding="async"
          className="pointer-events-none relative z-10 h-full w-full object-contain object-bottom"
          style={{
            filter: 'drop-shadow(0 12px 22px rgba(15, 23, 42, 0.28))'
          }}
        />

        {/* Subtle sovereign emerald glow behind the throne spires when Doom reigns */}
        {phase === 'idle' && (
          <motion.span
            aria-hidden="true"
            animate={reduceMotion ? undefined : { opacity: [0.16, 0.34, 0.16], scale: [0.96, 1.05, 0.96] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute left-0 right-0 top-[20%] mx-auto z-0 h-[96px] w-[96px] sm:h-[116px] sm:w-[116px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(16, 185, 129, 0.32) 0%, rgba(16, 185, 129, 0) 72%)',
              filter: 'blur(9px)'
            }}
          />
        )}

        {/* Seated Doctor Doom robot (z-20) — full 1:1 scale arrival, knocked spinning off throne when blasted */}
        {(phase === 'playing' || phase === 'idle') && (
          <motion.div
            key={`doom-body-${runId}-${battleRunId}`}
            initial={
              phase === 'idle'
                ? { opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }
                : { opacity: 0, scale: 1, x: 0, y: 0, rotate: 0 }
            }
            animate={
              doomHit
                ? {
                    x: [0, 6, -42, -110, -165],
                    y: [0, 0, -28, -96, -155],
                    rotate: [0, 8, -42, -135, -230],
                    scale: [1, 1.04, 0.92, 0.56, 0.2],
                    opacity: [1, 1, 0.95, 0.6, 0],
                    filter: [
                      'brightness(1) contrast(1) blur(0px)',
                      'brightness(2.5) contrast(1.2) blur(0px) drop-shadow(0 0 26px rgba(56,189,248,1))',
                      'brightness(1.8) contrast(1.1) blur(1px) drop-shadow(0 0 20px rgba(52,211,153,0.9))',
                      'brightness(1.4) contrast(1) blur(3px)',
                      'brightness(1) contrast(1) blur(6px)'
                    ]
                  }
                : phase === 'playing'
                  ? {
                      opacity: [0, 0, 0.85, 1, 1],
                      scale: 1,
                      x: 0,
                      y: 0,
                      rotate: 0,
                      filter: [
                        'brightness(0.15) contrast(1.4) blur(6px) drop-shadow(0 0 26px rgba(16,185,129,0.95))',
                        'brightness(0.15) contrast(1.4) blur(6px) drop-shadow(0 0 26px rgba(16,185,129,0.95))',
                        'brightness(0.75) contrast(1.18) blur(2px) drop-shadow(0 0 18px rgba(16,185,129,0.65))',
                        'brightness(1) contrast(1) blur(0px) drop-shadow(0 4px 10px rgba(15,23,42,0.22))',
                        'brightness(1) contrast(1) blur(0px) drop-shadow(0 4px 10px rgba(15,23,42,0.22))'
                      ]
                    }
                  : {
                      opacity: 1,
                      scale: 1,
                      x: 0,
                      y: 0,
                      rotate: 0,
                      filter: 'brightness(1) contrast(1) blur(0px) drop-shadow(0 4px 10px rgba(15,23,42,0.22))'
                    }
            }
            transition={
              doomHit
                ? {
                    duration: 1.05,
                    delay: 0.34,
                    times: [0, 0.14, 0.42, 0.76, 1],
                    ease: [0.3, 0, 0.7, 1]
                  }
                : phase === 'playing'
                  ? {
                      duration: DOOM_TOTAL_SEC,
                      times: [0, 0.34, 0.56, 0.78, 1],
                      ease: [0.22, 1, 0.36, 1]
                    }
                  : { duration: 0.2 }
            }
            className="pointer-events-none absolute inset-0 z-20"
          >
            <img
              src="/robot-doom-seated-only.png"
              alt="Doctor Doom robot sitting on Iron Throne"
              draggable={false}
              decoding="async"
              className="h-full w-full object-contain object-bottom"
            />

            {phase === 'idle' && !doomHit && (
              <span
                className="doom-finger-pulse absolute z-20 rounded-full border-[1.5px] border-emerald-400/90"
                style={{
                  right: '11%',
                  top: '57%',
                  width: 17,
                  height: 17,
                  boxShadow: '0 0 14px rgba(16, 185, 129, 0.85)'
                }}
              />
            )}
          </motion.div>
        )}

        {/* Razor-thin vertical emerald rift tear (z-[15] — BEHIND Doom so it never cuts across his face!) */}
        {phase === 'playing' && (
          <motion.span
            key={`rift-${runId}`}
            initial={{ scaleY: 0, scaleX: 0.2, opacity: 0 }}
            animate={{
              scaleY: [0, 1.08, 1.12, 0.05],
              scaleX: [0.2, 1, 0.35, 0],
              opacity: [0, 0.95, 0.75, 0]
            }}
            transition={{ duration: 1.25, times: [0, 0.3, 0.7, 1], ease: [0.4, 0, 0.2, 1] }}
            className="pointer-events-none absolute bottom-[18px] left-0 right-0 mx-auto z-[15] h-[130px] sm:h-[158px] w-[4px] rounded-full"
            style={{
              background:
                'linear-gradient(180deg, rgba(16,185,129,0) 0%, #34d399 22%, #ecfdf5 50%, #34d399 78%, rgba(16,185,129,0) 100%)',
              boxShadow: '0 0 18px #10b981, 0 0 36px rgba(16, 185, 129, 0.75)'
            }}
          />
        )}

        {/* Foreground magic VFX during Doom's arrival */}
        {phase === 'playing' && (
          <div key={`mass-doom-fg-${runId}`} className="pointer-events-none absolute inset-0 z-30">
            <motion.svg
              viewBox="0 0 180 180"
              initial={{ opacity: 0, scale: 0.72 }}
              animate={{ opacity: [0, 0.95, 0.2, 1, 0], scale: [0.72, 1.04, 1.08, 1.14, 1.2] }}
              transition={{ duration: 1.05, delay: 0.62, times: [0, 0.2, 0.4, 0.62, 1], ease: 'easeOut' }}
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-[86px] sm:-ml-[98px] -mt-[86px] sm:-mt-[98px] h-[172px] sm:h-[196px] w-[172px] sm:w-[196px]"
              style={{ filter: 'drop-shadow(0 0 8px #34d399)' }}
            >
              <polyline points="42,26 58,62 46,78 66,118 52,146" fill="none" stroke="#a7f3d0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="138,24 122,58 134,76 116,116 128,148" fill="none" stroke="#6ee7b7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </motion.svg>

            <motion.span
              initial={{ scaleX: 0.2, opacity: 0 }}
              animate={{ scaleX: [0.2, 1.75, 2.2], opacity: [0, 0.92, 0] }}
              transition={{ duration: 0.75, delay: DOOM_TOTAL_SEC * 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute bottom-[-2px] left-0 right-0 mx-auto h-[3px] w-[112px] sm:w-[134px] rounded-full"
              style={{
                background: 'linear-gradient(90deg, rgba(16,185,129,0) 0%, #34d399 28%, #ecfdf5 50%, #34d399 72%, rgba(16,185,129,0) 100%)',
                boxShadow: '0 0 18px rgba(16, 185, 129, 0.9)'
              }}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.35 }}
              animate={{ opacity: [0, 0.55, 0], scale: [0.35, 1.32, 1.6] }}
              transition={{ duration: 0.78, delay: DOOM_TOTAL_SEC * 0.34, times: [0, 0.28, 1], ease: 'easeOut' }}
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-[62px] -mt-[62px] h-[124px] w-[124px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(209, 250, 229, 0.78) 0%, rgba(16, 185, 129, 0.52) 38%, rgba(16, 185, 129, 0) 74%)',
                filter: 'blur(9px)'
              }}
            />

            {SMOKE_PUFFS.map((sm, idx) => (
              <motion.span
                key={`smoke-${idx}`}
                initial={{ x: sm.x * 0.3, y: 10, scale: 0.4, opacity: 0 }}
                animate={{
                  x: sm.x,
                  y: sm.y,
                  scale: [0.4, 1.4, 1.7],
                  opacity: [0, 0.62, 0]
                }}
                transition={{ duration: 1.5, delay: sm.delay, ease: 'easeOut' }}
                className="pointer-events-none absolute bottom-[12px] left-1/2 rounded-full"
                style={{
                  width: sm.size,
                  height: sm.size,
                  marginLeft: -sm.size / 2,
                  background:
                    'radial-gradient(circle, rgba(6, 78, 59, 0.72) 0%, rgba(2, 6, 5, 0.38) 56%, rgba(0, 0, 0, 0) 80%)',
                  filter: 'blur(7px)'
                }}
              />
            ))}

            {SPARKS.map((sp, idx) => (
              <motion.span
                key={`spark-${idx}`}
                initial={{ x: sp.x, y: sp.y, opacity: 0, scale: 0.4 }}
                animate={{
                  x: sp.x + sp.dx,
                  y: sp.y + sp.dy,
                  opacity: [0, 1, 0.85, 0],
                  scale: [0.4, 1.2, 0.7, 0.2]
                }}
                transition={{ duration: sp.dur, delay: sp.delay, ease: 'easeOut' }}
                className="pointer-events-none absolute bottom-[12px] left-1/2 h-[4px] w-[4px] rounded-full bg-emerald-200"
                style={{
                  boxShadow: '0 0 8px #10b981, 0 0 14px rgba(52, 211, 153, 0.9)'
                }}
              />
            ))}
          </div>
        )}

        {/* Repulsor blast impact burst right at Doctor Doom's chest! */}
        {doomHit && (
          <div key={`impact-${battleRunId}`} className="pointer-events-none absolute inset-0 z-40">
            <motion.div
              initial={{ scale: 0.15, opacity: 0 }}
              animate={{ scale: [0.15, 1.65, 2.2], opacity: [0, 0.95, 0] }}
              transition={{ duration: 0.72, delay: 0.34, times: [0, 0.3, 1], ease: 'easeOut' }}
              className="pointer-events-none absolute left-1/2 top-[52%] -ml-[52px] -mt-[52px] h-[104px] w-[104px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(56,189,248,0.85) 32%, rgba(16,185,129,0.5) 58%, rgba(16,185,129,0) 78%)',
                filter: 'blur(5px)'
              }}
            />
            <motion.span
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: [0.2, 1.85], opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.65, delay: 0.35, ease: 'easeOut' }}
              className="pointer-events-none absolute left-1/2 top-[52%] -ml-[42px] -mt-[42px] h-[84px] w-[84px] rounded-full border-2 border-cyan-300"
              style={{ boxShadow: '0 0 18px rgba(56, 189, 248, 0.9)' }}
            />
            {BLAST_DEBRIS.map((d, idx) => (
              <motion.span
                key={`debris-${idx}`}
                initial={{ x: 0, y: 0, scale: 0.6, opacity: 0 }}
                animate={{
                  x: [0, d.dx],
                  y: [0, d.dy],
                  scale: [0.6, 1.2, 0.2],
                  opacity: [0, 1, 0]
                }}
                transition={{ duration: 0.78, delay: 0.36 + idx * 0.02, ease: 'easeOut' }}
                className="pointer-events-none absolute left-1/2 top-[52%] rounded-full"
                style={{
                  width: d.size,
                  height: d.size,
                  backgroundColor: d.color,
                  boxShadow: `0 0 10px ${d.color}`
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* 2. Exact pixel-aligned Iron Man repulsor laser beam straight across the card edge into Doom */}
      {battleStage === 'blast' && beamGeom && (
        <svg
          key={`beam-${battleRunId}`}
          width={beamGeom.w}
          height={beamGeom.h}
          viewBox={`0 0 ${beamGeom.w} ${beamGeom.h}`}
          className="pointer-events-none absolute left-0 top-0 z-30 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="repulsorOuter" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="35%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>
            <filter id="beamGlow" x="-40%" y="-200%" width="180%" height="500%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer cyan plasma beam */}
          <motion.line
            x1={beamGeom.x1}
            y1={beamGeom.y1}
            x2={beamGeom.x2}
            y2={beamGeom.y2}
            stroke="url(#repulsorOuter)"
            strokeWidth="12"
            strokeLinecap="round"
            filter="url(#beamGlow)"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: [0, 1, 1, 1], opacity: [0, 1, 0.95, 0], strokeWidth: [8, 15, 11, 2] }}
            transition={{ duration: 0.72, delay: 0.24, times: [0, 0.2, 0.7, 1], ease: 'easeOut' }}
          />
          {/* Razor white-hot core */}
          <motion.line
            x1={beamGeom.x1}
            y1={beamGeom.y1}
            x2={beamGeom.x2}
            y2={beamGeom.y2}
            stroke="#ffffff"
            strokeWidth="5"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: [0, 1, 1, 1], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.68, delay: 0.24, times: [0, 0.2, 0.72, 1], ease: 'easeOut' }}
          />
        </svg>
      )}

      {/* 3. Dedicated hero diving in on Contact Submit -> Iron Man Nano Suit-Up -> Victory Idle */}
      {battleStage !== 'none' && (
        <div
          ref={heroRef}
          key={`hero-${battleRunId}`}
          aria-hidden="true"
          className="pointer-events-none absolute right-2 sm:right-6 bottom-[calc(100%-1px)] z-20 w-[86px] sm:w-[106px] h-[122px] sm:h-[150px] select-none"
        >
          {/* Grounded contact shadow under Hero / Iron Man boots */}
          <motion.span
            initial={{ opacity: 0, scaleX: 0.2 }}
            animate={
              battleStage === 'dive'
                ? { opacity: [0, 0.2, 0.95], scaleX: [0.2, 0.4, 1] }
                : { opacity: 1, scaleX: 1 }
            }
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-[-3px] left-0 right-0 mx-auto h-[7px] w-[76px] sm:w-[94px] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.38) 0%, rgba(15, 23, 42, 0.14) 58%, rgba(15, 23, 42, 0) 82%)'
            }}
          />

          {/* Cyan sky contrail & landing impact ring during Dive */}
          {battleStage === 'dive' && (
            <>
              <motion.span
                initial={{ opacity: 0, scaleY: 0.2 }}
                animate={{ opacity: [0, 0.85, 0], scaleY: [0.2, 1.15, 0.3] }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
                className="pointer-events-none absolute bottom-[26px] left-0 right-0 mx-auto h-[260px] w-[16px] origin-bottom rounded-full"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(56,189,248,0) 0%, rgba(56,189,248,0.5) 60%, rgba(255,255,255,0.85) 100%)',
                  filter: 'blur(4px)'
                }}
              />
              <motion.span
                initial={{ scaleX: 0.2, opacity: 0 }}
                animate={{ scaleX: [0.2, 1.6, 2.0], opacity: [0, 0.9, 0] }}
                transition={{ duration: 0.6, delay: 0.62, ease: 'easeOut' }}
                className="pointer-events-none absolute bottom-[-2px] left-0 right-0 mx-auto h-[4px] w-[88px] sm:w-[108px] rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(56,189,248,0) 0%, #38bdf8 30%, #e0f2fe 50%, #38bdf8 70%, rgba(56,189,248,0) 100%)',
                  boxShadow: '0 0 16px rgba(56, 189, 248, 0.9)'
                }}
              />
            </>
          )}

          {/* Iron Man himself rockets straight down, fires repulsor, then strikes Tony Stark Jericho pose */}
          <motion.div
            key={
              battleStage === 'dive'
                ? 'iron-dive'
                : battleStage === 'victory'
                  ? 'iron-stark'
                  : 'iron-ready'
            }
            initial={
              battleStage === 'dive'
                ? { y: -340, scale: 0.96, opacity: 0.25, rotate: 6, x: 0 }
                : battleStage === 'victory'
                  ? { y: 0, scale: 0.96, opacity: 0.85, rotate: 0, x: 0 }
                  : { y: 0, scale: 1, opacity: 1, rotate: 0, x: 0 }
            }
            animate={
              battleStage === 'dive'
                ? {
                    y: [-340, 8, -4, 0],
                    scale: [0.96, 1.05, 0.98, 1],
                    opacity: [0.25, 1, 1, 1],
                    rotate: [6, -2, 1, 0],
                    x: 0
                  }
                : battleStage === 'blast'
                  ? {
                      y: 0,
                      scale: 1,
                      opacity: 1,
                      rotate: 0,
                      // Subtle realistic recoil pushing slightly right as palm repulsor fires left!
                      x: [0, 0, 5, 2, 0]
                    }
                  : battleStage === 'victory'
                    ? { y: 0, scale: [0.96, 1.03, 1], opacity: 1, rotate: 0, x: 0 }
                    : { y: 0, scale: 1, opacity: 1, rotate: 0, x: 0 }
            }
            transition={
              battleStage === 'dive'
                ? { duration: 0.92, times: [0, 0.68, 0.86, 1], ease: [0.22, 1, 0.36, 1] }
                : battleStage === 'blast'
                  ? { duration: 0.85, times: [0, 0.25, 0.38, 0.72, 1], ease: 'easeOut' }
                  : battleStage === 'victory'
                    ? { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.2 }
            }
            className="pointer-events-none absolute inset-0 z-20 origin-bottom"
          >
            {battleStage === 'victory' ? (
              <>
                {/* Iconic Tony Stark "I am Iron Man." speech bubble above helmet */}
                <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-40">
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.45, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="relative flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-400/60 bg-[#1a0a0a]/95 px-3.5 py-1.5 text-[11px] sm:text-xs font-bold tracking-wide text-amber-100 shadow-[0_8px_24px_rgba(239,68,68,0.28)] backdrop-blur-sm"
                  >
                    <span>I am Iron Man.</span>
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b border-r border-amber-400/60 bg-[#1a0a0a]"
                    />
                  </motion.div>
                </div>

                {/* Symmetrical Tony Stark Jericho arms-wide pose (688x700) matched to exact hero height */}
                <div
                  className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-full"
                  style={{ aspectRatio: '688 / 700' }}
                >
                  <img
                    src="/robot-iron-man-jericho.png"
                    alt="Iron Man robot in Tony Stark Jericho pose"
                    draggable={false}
                    decoding="async"
                    className="h-full w-full object-contain object-bottom"
                  />

                  {/* Subtle breathing cyan repulsor glow on BOTH upward-facing open palms */}
                  <motion.span
                    aria-hidden="true"
                    animate={reduceMotion ? undefined : { scale: [0.85, 1.2, 0.85], opacity: [0.35, 0.78, 0.35] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-30 -ml-[8px] -mt-[8px] h-[16px] w-[16px] rounded-full"
                    style={{
                      left: '11.2%',
                      top: '50.8%',
                      background: 'radial-gradient(circle, #ffffff 0%, #38bdf8 48%, rgba(56,189,248,0) 78%)',
                      boxShadow: '0 0 12px rgba(56, 189, 248, 0.85)'
                    }}
                  />
                  <motion.span
                    aria-hidden="true"
                    animate={reduceMotion ? undefined : { scale: [0.85, 1.2, 0.85], opacity: [0.35, 0.78, 0.35] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
                    className="pointer-events-none absolute z-30 -ml-[8px] -mt-[8px] h-[16px] w-[16px] rounded-full"
                    style={{
                      left: '88.8%',
                      top: '50.8%',
                      background: 'radial-gradient(circle, #ffffff 0%, #38bdf8 48%, rgba(56,189,248,0) 78%)',
                      boxShadow: '0 0 12px rgba(56, 189, 248, 0.85)'
                    }}
                  />

                  {/* Breathing cyan glow on the triangular "P" chest arc reactor */}
                  <motion.span
                    aria-hidden="true"
                    animate={reduceMotion ? undefined : { opacity: [0.28, 0.65, 0.28], scale: [0.9, 1.15, 0.9] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-30 -ml-[11px] -mt-[11px] h-[22px] w-[22px] rounded-full"
                    style={{
                      left: '50%',
                      top: '55.2%',
                      background: 'radial-gradient(circle, rgba(224,242,254,0.88) 0%, rgba(56,189,248,0.42) 55%, rgba(56,189,248,0) 80%)'
                    }}
                  />
                </div>
              </>
            ) : (
              <>
                <img
                  src="/robot-iron-man.png"
                  alt="Iron Man robot hero"
                  draggable={false}
                  decoding="async"
                  className="h-full w-full object-contain object-bottom"
                />

                {/* Twin cyan landing boot thrusters during Iron Man's sky descent */}
                {battleStage === 'dive' && (
                  <motion.span
                    animate={{ opacity: [0.95, 0.45, 0], scaleY: [1.35, 0.75, 0] }}
                    transition={{ duration: 0.78, ease: 'easeOut' }}
                    className="pointer-events-none absolute bottom-[-12px] left-0 right-0 mx-auto h-[38px] w-[54px] origin-top rounded-full"
                    style={{
                      background:
                        'radial-gradient(ellipse at top, #ffffff 0%, #38bdf8 48%, rgba(56,189,248,0) 80%)',
                      filter: 'blur(2px)'
                    }}
                  />
                )}

                {/* Charging cyan-white glow right on Iron Man's extended right repulsor palm */}
                <motion.span
                  aria-hidden="true"
                  animate={
                    battleStage === 'blast'
                      ? { scale: [1, 2.2, 2.8, 1], opacity: [0.7, 1, 1, 0.55] }
                      : reduceMotion
                        ? undefined
                        : { scale: [0.85, 1.15, 0.85], opacity: [0.35, 0.7, 0.35] }
                  }
                  transition={
                    battleStage === 'blast'
                      ? { duration: 0.88, times: [0, 0.24, 0.45, 1], ease: 'easeOut' }
                      : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="pointer-events-none absolute z-30 -ml-[10px] -mt-[10px] h-[20px] w-[20px] rounded-full"
                  style={{
                    left: '11%',
                    top: '49%',
                    background: 'radial-gradient(circle, #ffffff 0%, #38bdf8 48%, rgba(56,189,248,0) 78%)',
                    boxShadow: '0 0 16px rgba(56, 189, 248, 0.95)'
                  }}
                />

                {/* Subtle breathing cyan glow over his triangular "P" chest arc reactor */}
                <motion.span
                  aria-hidden="true"
                  animate={reduceMotion ? undefined : { opacity: [0.25, 0.58, 0.25], scale: [0.9, 1.12, 0.9] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute z-30 -ml-[11px] -mt-[11px] h-[22px] w-[22px] rounded-full"
                  style={{
                    left: '58%',
                    top: '51%',
                    background: 'radial-gradient(circle, rgba(224,242,254,0.85) 0%, rgba(56,189,248,0.4) 55%, rgba(56,189,248,0) 80%)'
                  }}
                />
              </>
            )}
          </motion.div>
        </div>
      )}
    </>
  )
}

export default DoomThroneRobot
