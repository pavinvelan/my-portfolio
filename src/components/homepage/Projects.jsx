import { useEffect, useMemo, useState } from 'react'
import { projectsData } from '@/utils/data/projects-data'
import { personalData } from '@/utils/data/personal-data'
import LiquidDrag from '@/components/LiquidDrag'
import ProjectBiscuitRobot from '@/components/ProjectBiscuitRobot'
import DecryptedText from '../DecryptedText'

const PROJECT_THEMES = {
  1: { background: '#b7dfe7', color: '#0d2630' },
  2: { background: '#f4d0b1', color: '#301c15' },
  3: { background: '#c7e5d0', color: '#10281c' },
  4: { background: '#c7cfee', color: '#171a2a' },
  5: { background: '#e2d4f0', color: '#241432' },
  6: { background: '#e8decc', color: '#2a231c' },
  7: { background: '#f0cddb', color: '#2d1522' },
  8: { background: '#e1ebcd', color: '#1d2914' },
  9: { background: '#cfe3f5', color: '#102336' },
}

const Projects = () => {
  const [showCookieRobot, setShowCookieRobot] = useState(
    () => Boolean(typeof window !== 'undefined' && window.__skillsRobotGone)
  )

  useEffect(() => {
    const onSkillsDisappeared = () => {
      setShowCookieRobot(true)
    }
    window.addEventListener('skills-robot-disappeared', onSkillsDisappeared)
    if (window.__skillsRobotGone) {
      setShowCookieRobot(true)
    }
    return () => window.removeEventListener('skills-robot-disappeared', onSkillsDisappeared)
  }, [])

  const items = useMemo(
    () =>
      projectsData.map((project, idx) => {
        const theme = PROJECT_THEMES[project.id] || {
          background: '#f1f5f9',
          color: '#0f172a',
        }
        return {
          title: project.name,
          description: project.description,
          tools: project.tools,
          label: `PROJECT ${String(idx + 1).padStart(2, '0')} / ${String(projectsData.length).padStart(2, '0')}`,
          repoUrl: project.code || personalData.github,
          repoLabel: project.code ? 'GitHub Repo' : 'View on GitHub',
          background: theme.background,
          color: theme.color,
          alt: project.description,
        }
      }),
    []
  )

  return (
    <div id="projects" className="relative z-50 my-12 lg:my-24">
      <div className="mb-10">
        <div className="flex items-center justify-start relative">
          <span className="apple-glass-pill w-fit text-white px-5 py-3 text-xl rounded-full">
            <DecryptedText text="PROJECTS" animateOn="view" revealDirection="start" />
          </span>
          <span className="flex-1 h-[2px] bg-slate-200 ml-4"></span>
        </div>
      </div>

      <div className="relative">
        <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-[0_16px_48px_rgba(15,23,42,0.1)] h-[410px] sm:h-[460px] lg:h-[500px]">
          <LiquidDrag
            layout="split"
            items={items}
            initialIndex={0}
            duration={0.85}
            dragSensitivity={1}
            distortion={1}
            dispersion={1}
            shine={1}
            titleSize={1}
            imageSize={1}
            rotateImages={false}
            fontFamily="Helvetica Neue, Arial, sans-serif"
            fontWeight={600}
            maxDpr={2}
            draggable
            keyboard
            showArrows
            showDots
            loop
            ariaLabel="Projects carousel"
          />
        </div>
        {showCookieRobot && <ProjectBiscuitRobot />}
      </div>
    </div>
  )
}

export default Projects
