import { useEffect, useState } from "react"
import { experiences } from "@/utils/data/experience"
import experienceAnimation from '@/assets/lottie/code.json'
import AnimationLottie from "../helper/AnimationLottie"
import DecryptedText from "../DecryptedText"
import Folder from "../Folder"

function ExperienceCardContent({ experience }) {
  return (
    <div
      className="flex h-full w-full flex-col box-border text-left"
      style={{
        padding: 'calc(9px * var(--folder-scale)) calc(9px * var(--folder-scale))',
        gap: 'calc(3px * var(--folder-scale))'
      }}
    >
      <div
        className="font-semibold uppercase tracking-tight text-blue-600"
        style={{
          fontSize: 'calc(5.8px * var(--folder-scale))',
          lineHeight: 1.2
        }}
      >
        {experience.duration}
      </div>

      <div
        className="font-bold text-slate-900"
        style={{
          fontSize: 'calc(8.2px * var(--folder-scale))',
          lineHeight: 1.15
        }}
      >
        {experience.title}
      </div>

      <div
        className="font-medium text-slate-600"
        style={{
          fontSize: 'calc(6px * var(--folder-scale))',
          lineHeight: 1.25
        }}
      >
        {experience.company}
      </div>

      <div
        className="w-full bg-slate-200 flex-none"
        style={{
          height: '1px',
          margin: 'calc(2px * var(--folder-scale)) 0'
        }}
      />

      {experience.description && (
        <p
          className="text-slate-600 m-0"
          style={{
            fontSize: 'calc(5.7px * var(--folder-scale))',
            lineHeight: 1.32
          }}
        >
          {experience.description}
        </p>
      )}
    </div>
  )
}

function Experience() {
  const [folderSize, setFolderSize] = useState(2.0)

  useEffect(() => {
    const updateSize = () => {
      if (window.innerWidth < 480) setFolderSize(1.15)
      else if (window.innerWidth < 640) setFolderSize(1.4)
      else if (window.innerWidth < 1024) setFolderSize(1.75)
      else setFolderSize(2.0)
    }
    updateSize()
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  const folderItems = experiences.map(experience => ({
    title: experience.title,
    content: <ExperienceCardContent experience={experience} />
  }))

  return (
    <div id="experience" className="relative z-50 border-t my-8 lg:my-12 border-slate-200">
      <div className="flex justify-center mt-5 mb-2 lg:pt-6 lg:pb-2">
        <div className="flex items-center">
          <span id="experiences-line-left" className="w-12 sm:w-24 h-[2px] bg-slate-200"></span>
          <span id="experiences-pill" className="apple-glass-pill w-fit text-white p-2 px-4 sm:px-5 text-lg sm:text-xl rounded-full">
            <DecryptedText text="Experiences" animateOn="view" revealDirection="center" />
          </span>
          <span className="w-12 sm:w-24 h-[2px] bg-slate-200"></span>
        </div>
      </div>

      <div className="pt-2 pb-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-center">
          <div className="flex justify-center items-center">
            <div className="w-full h-full -my-4 lg:-my-8">
              <AnimationLottie animationPath={experienceAnimation} width="100%" />
            </div>
          </div>

          <div className="flex flex-col items-center justify-center pt-14 pb-6 lg:pt-16 lg:pb-8">
            <Folder
              label="Experiences"
              frontLabel="Open me"
              items={folderItems}
              mode="flap"
              variant="solid"
              layout="spread"
              color="#3d8bff"
              paperColor="#ffffff"
              tabPosition="right"
              openOn="click"
              size={folderSize}
              frost={0.25}
              tilt={0.5}
              speed={1}
              bounce={0.4}
              peek
              intro
              draggable
              zoomOnClick
              theme="light"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default Experience
