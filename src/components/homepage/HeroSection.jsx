import { useRef } from "react"
import { personalData } from "@/utils/data/personal-data"
import { BsGithub, BsLinkedin } from "react-icons/bs"
import { FaFacebook, FaWhatsapp } from "react-icons/fa"
import { MdDownload } from "react-icons/md"
import { RiContactsFill } from "react-icons/ri"
import DecryptedText from "../DecryptedText"
import { StrokeFill } from "@/components/ui/stroke-fill"
import { CreepyButton } from "@/components/ui/creepy-button"
import TerminalReplay from "@/components/TerminalReplay"
import HeroRobot from "@/components/HeroRobot"

function HeroSection() {
  const heroLeftRef = useRef(null)
  const helloRef = useRef(null)
  const nameRef = useRef(null)

  const scrollToContact = (e) => {
    e.preventDefault()
    const element = document.getElementById('contact')
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <section className="relative flex flex-col items-center justify-between pt-2 pb-2 sm:pt-4 lg:pt-6 lg:pb-4">

      <div className="grid grid-cols-1 items-start lg:grid-cols-2 lg:gap-12 gap-y-8 sm:gap-y-6 w-full">
        <div
          ref={heroLeftRef}
          className="relative overflow-visible order-2 lg:order-1 flex flex-col items-start justify-center px-1 pb-4 pt-6 sm:p-2 sm:pb-4 lg:pt-8"
        >
          <HeroRobot containerRef={heroLeftRef} helloRef={helloRef} nameRef={nameRef} />

          <h1 className="text-[1.7rem] leading-9 font-bold text-slate-900 sm:text-3xl sm:leading-10 md:font-extrabold lg:text-[2.6rem] lg:leading-[3.5rem]">
            <span ref={helloRef} className="inline-block">
              <DecryptedText text="Hello," speed={60} animateOn="view" sequential={true} revealDirection="start" className="text-slate-900" />
            </span>
            <br />
            <DecryptedText text="This is" speed={60} animateOn="view" sequential={true} revealDirection="start" className="text-slate-900" />
          </h1>

          <div ref={nameRef} className="my-1 py-2 sm:my-2 sm:py-3 w-full flex justify-start sm:-ml-[0.1em]">
            <StrokeFill text={personalData.name} duration={3} />
          </div>

          <p className="text-[1.55rem] leading-9 font-bold text-slate-900 sm:text-3xl sm:leading-10 md:font-extrabold lg:text-[2.6rem] lg:leading-[3.5rem]">
            <DecryptedText text={"I'm a Professional "} speed={50} animateOn="view" sequential={true} revealDirection="start" className="text-slate-900" />
            <DecryptedText text={personalData.designation} speed={40} animateOn="view" sequential={true} revealDirection="center" className="text-slate-500" />
          </p>

          <div className="my-5 sm:my-6 flex items-center gap-5">
            <a
              href={personalData.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              className="transition-all text-slate-600 hover:text-slate-900 hover:scale-125 duration-300"
            >
              <BsGithub size={30} />
            </a>
            <a
              href={personalData.linkedIn}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
              className="transition-all text-slate-600 hover:text-slate-900 hover:scale-125 duration-300"
            >
              <BsLinkedin size={30} />
            </a>
            <a
              href={personalData.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook profile"
              className="transition-all text-slate-600 hover:text-slate-900 hover:scale-125 duration-300"
            >
              <FaFacebook size={30} />
            </a>
            <a
              href={personalData.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="transition-all text-slate-600 hover:text-slate-900 hover:scale-125 duration-300"
            >
              <FaWhatsapp size={30} />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <CreepyButton
              href="#contact"
              onClick={scrollToContact}
              className="animate-neon-glow bg-slate-900 rounded-full transition-all duration-300 overflow-hidden"
              coverClassName="px-5 py-3 text-xs sm:px-7 md:px-8 md:py-4 bg-slate-900 rounded-full border-none text-center md:text-sm font-medium uppercase tracking-wider text-white no-underline transition-all duration-200 ease-out md:font-semibold flex items-center gap-2 lg:pr-10"
            >
              <span className="whitespace-nowrap">Contact me</span>
              <RiContactsFill size={16} />
            </CreepyButton>

            {personalData.resume && (
              <CreepyButton
                href={personalData.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="animate-neon-glow bg-slate-900 rounded-full transition-all duration-300 overflow-hidden"
                coverClassName="px-5 py-3 text-xs sm:px-7 md:px-8 md:py-4 bg-slate-900 rounded-full border-none text-center md:text-sm font-medium uppercase tracking-wider text-white no-underline transition-all duration-200 ease-out md:font-semibold flex items-center gap-2 lg:pr-10"
              >
                <span className="whitespace-nowrap">Get Resume</span>
                <MdDownload size={16} />
              </CreepyButton>
            )}
          </div>
        </div>

        <div className="order-1 lg:order-2 w-full">
          <TerminalReplay />
        </div>
      </div>
    </section>
  )
}

export default HeroSection
