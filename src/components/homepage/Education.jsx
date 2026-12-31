import { useRef, useState } from "react"
import { educations } from "@/utils/data/educations"
import { FaGraduationCap, FaUniversity, FaCertificate, FaBookOpen, FaChevronLeft, FaChevronRight } from "react-icons/fa"
import lottieFile from '@/assets/lottie/study.json'
import AnimationLottie from "../helper/AnimationLottie"
import DecryptedText from "../DecryptedText"
import CardSwap, { Card } from "../CardSwap"
import EducationPullupRobot from "../EducationPullupRobot"

const EDUCATION_META = [
  { icon: FaGraduationCap, label: "Degree", accent: "text-blue-700 bg-blue-50/75 border-blue-200/70" },
  { icon: FaBookOpen, label: "Higher Secondary", accent: "text-indigo-700 bg-indigo-50/75 border-indigo-200/70" },
  { icon: FaCertificate, label: "Certification", accent: "text-cyan-800 bg-cyan-50/75 border-cyan-200/70" },
  { icon: FaCertificate, label: "Certification", accent: "text-violet-700 bg-violet-50/75 border-violet-200/70" }
]

function Education() {
  const cardSwapRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const handlePrev = () => cardSwapRef.current?.prev()
  const handleNext = () => cardSwapRef.current?.next()

  return (
    <div id="education" className="relative z-50 border-t my-12 lg:my-24 border-slate-200">
      <div className="flex justify-center -translate-y-[1px]">
        <div className="w-3/4">
          <div className="h-[1px] bg-gradient-to-r from-transparent via-slate-300 to-transparent w-full" />
        </div>
      </div>

      <div className="flex justify-center my-5 lg:py-8">
        <div className="flex items-center">
          <span id="education-bar-left" className="relative w-14 sm:w-36 lg:w-40 h-[2px] bg-slate-200 overflow-visible">
            <EducationPullupRobot />
          </span>
          <span className="apple-glass-pill relative z-10 w-fit text-white p-2 px-4 sm:px-5 text-lg sm:text-xl rounded-full">
            <DecryptedText text="Educations" animateOn="view" revealDirection="center" />
          </span>
          <span className="w-14 sm:w-36 lg:w-40 h-[2px] bg-slate-200"></span>
        </div>
      </div>

      <div className="pt-2 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="flex justify-center items-center">
            <div className="w-3/4 h-3/4">
              <AnimationLottie animationPath={lottieFile} />
            </div>
          </div>

          <div className="flex flex-col items-center w-full -mt-2 sm:-mt-8 lg:-mt-12">
            <div className="w-full h-[330px] sm:h-[460px] lg:h-[520px]">
              <CardSwap
                ref={cardSwapRef}
                width={460}
                height={320}
                cardDistance={40}
                verticalDistance={56}
                depth={90}
                skewAmount={6}
                visibleCards={4}
                cardRadius={18}
                delay={4000}
                speed={1}
                bounce={0.35}
                parallax={0.5}
                hoverSpread={0.12}
                dim={0.5}
                autoplay
                pauseOnHover
                draggable
                theme="light"
                onChange={setActiveIndex}
              >
                {educations.map((education, index) => {
                  const meta = EDUCATION_META[index] || EDUCATION_META[0]
                  const Icon = meta.icon
                  return (
                    <Card key={education.id}>
                      <div className="relative z-10 flex h-full w-full flex-col justify-between pt-3.5 px-5 pb-5 text-slate-900">
                        <div>
                          <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-900/10">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`inline-flex h-8 w-8 flex-none items-center justify-center rounded-full border backdrop-blur-sm ${meta.accent}`}>
                                <Icon size={14} />
                              </span>
                              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-800 truncate">
                                {education.duration}
                              </span>
                            </div>
                            <span className="text-xs font-medium text-slate-500 tabular-nums flex-none">
                              {String(index + 1).padStart(2, "0")} / {String(educations.length).padStart(2, "0")}
                            </span>
                          </div>

                          <h3 className="mt-3 text-lg sm:text-xl font-bold leading-snug text-slate-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.55)]">
                            {education.title}
                          </h3>

                          <div className="mt-2 flex items-start gap-2 text-sm font-medium text-slate-700">
                            <FaUniversity className="mt-0.5 flex-none text-slate-500" size={14} />
                            <span>{education.institution}</span>
                          </div>

                          {education.description && (
                            <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                              {education.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-900/10">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide backdrop-blur-sm ${meta.accent}`}>
                            {meta.label}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            Drag or click to cycle
                          </span>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </CardSwap>
            </div>
            <div className="mt-3 flex items-center gap-4">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous education card"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <FaChevronLeft size={13} />
              </button>

              <span className="min-w-[68px] text-center text-xs font-semibold tracking-wider text-slate-600 tabular-nums">
                {String(activeIndex + 1).padStart(2, "0")} / {String(educations.length).padStart(2, "0")}
              </span>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next education card"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                <FaChevronRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Education
