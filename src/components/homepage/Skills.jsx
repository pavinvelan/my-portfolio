import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { skillsData } from "@/utils/data/skills"
import { skillsImage } from "@/utils/skill-image"
import ConcaveCarousel from "../ConcaveCarousel"
import DecryptedText from "../DecryptedText"
import "../SkillsRobot.css"

function PusherRobot() {
  return (
    <div className="pusher-robot-wrap pusher-robot-arrive" aria-hidden="true">
      <span className="pusher-robot-shadow" />
      <span className="pusher-dust pusher-dust-a" />
      <span className="pusher-dust pusher-dust-b" />
      <div className="pusher-robot">
        <span className="pusher-robot-bubble">
          <span>Nice to meet you again</span>
          <span role="img" aria-label="wave">👋</span>
        </span>
        <img
          src="/robot-pusher-leg-r.png"
          alt=""
          draggable={false}
          decoding="async"
          className="pusher-robot-part pusher-robot-leg-r"
        />
        <img
          src="/robot-pusher-leg-l.png"
          alt=""
          draggable={false}
          decoding="async"
          className="pusher-robot-part pusher-robot-leg-l"
        />
        <img
          src="/robot-pusher-arm.png"
          alt=""
          draggable={false}
          decoding="async"
          className="pusher-robot-part pusher-robot-arm"
        />
        <img
          src="/robot-pusher-torso.png"
          alt=""
          draggable={false}
          decoding="async"
          className="pusher-robot-part pusher-robot-torso"
        />
      </div>
    </div>
  )
}

function Skills() {
  const hasPusherDoneRef = useRef(false)
  const [showPusherRobot, setShowPusherRobot] = useState(
    () => Boolean(typeof window !== 'undefined' && window.__experiencesRobotGone)
  )

  const handlePusherDone = useCallback(() => {
    hasPusherDoneRef.current = true
    setShowPusherRobot(false)
    if (typeof window !== 'undefined') {
      window.__skillsRobotGone = true
      window.dispatchEvent(new CustomEvent('skills-robot-disappeared'))
    }
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.__skillsRobotGone === 'undefined') {
      window.__skillsRobotGone = false
    }
    const onExperiencesDisappeared = () => {
      if (!hasPusherDoneRef.current && !window.__skillsRobotGone) {
        setShowPusherRobot(true)
      }
    }
    window.addEventListener('experiences-robot-disappeared', onExperiencesDisappeared)
    if (window.__experiencesRobotGone && !hasPusherDoneRef.current && !window.__skillsRobotGone) {
      setShowPusherRobot(true)
    }
    return () => window.removeEventListener('experiences-robot-disappeared', onExperiencesDisappeared)
  }, [])

  const carouselItems = useMemo(() => {
    const items = []
    skillsData.forEach((skill) => {
      items.push({
        key: skill,
        content: (
          <div className="skill-glass-card group flex h-full w-full flex-col items-center justify-center gap-4 rounded-2xl p-5 transition-all duration-300">
            <div className="skill-glass-icon relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110">
              <img
                src={skillsImage(skill)}
                alt={skill}
                draggable={false}
                width={40}
                height={40}
                className={`h-9 w-9 object-contain select-none ${skill.toLowerCase() === 'github' ? 'invert' : ''}`}
              />
            </div>
            <p className="relative z-10 text-center text-sm font-semibold leading-snug tracking-tight text-slate-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] sm:text-base">
              {skill}
            </p>
          </div>
        )
      })

      // Appear once after Experiences vanish, then never reappear once it exits off-screen left
      if (showPusherRobot && skill === 'React') {
        items.push({
          key: 'pusher-robot',
          width: 132,
          waveOnCenter: true,
          once: true,
          onPassComplete: handlePusherDone,
          content: <PusherRobot />
        })
      }
    })
    return items
  }, [showPusherRobot, handlePusherDone])

  return (
    <div id="skills" className="relative z-50 border-t my-12 lg:my-24 border-slate-200">
      <div className="flex justify-center -translate-y-[1px]">
        <div className="w-3/4">
          <div className="h-[1px] bg-gradient-to-r from-transparent via-slate-300 to-transparent w-full" />
        </div>
      </div>

      <div className="flex justify-center my-5 lg:py-8">
        <div className="flex items-center">
          <span className="w-24 h-[2px] bg-slate-200"></span>
          <span className="apple-glass-pill w-fit text-white p-2 px-5 text-xl rounded-full">
            <DecryptedText text="Skills" animateOn="view" revealDirection="center" />
          </span>
          <span className="w-24 h-[2px] bg-slate-200"></span>
        </div>
      </div>

      <div className="w-full my-6">
        <ConcaveCarousel
          items={carouselItems}
          cardWidth={172}
          cardHeight={190}
          gap={20}
          speed={72}
          curvature={0.95}
          perspective={920}
          pauseOnHover
        />
      </div>
    </div>
  )
}

export default Skills
