import { useEffect, useRef, useState } from 'react'
import { personalData } from '@/utils/data/personal-data'
import { BiLogoLinkedin } from "react-icons/bi"
import { CiLocationOn } from "react-icons/ci"
import { FaFacebook, FaWhatsapp } from 'react-icons/fa'
import { IoLogoGithub, IoMdCall } from "react-icons/io"
import { MdAlternateEmail } from "react-icons/md"
import ContactForm from './ContactForm'
import DecryptedText from '../DecryptedText'

function ContactSection() {
  const sectionRef = useRef(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true)
        } else if (
          entry.boundingClientRect.top > window.innerHeight ||
          entry.boundingClientRect.bottom < 0
        ) {
          setRevealed(false)
        }
      },
      { threshold: 0.14 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div id="contact" ref={sectionRef} className="my-12 lg:my-16 relative mt-48 sm:mt-40 lg:mt-44 text-slate-900">
      <div className="hidden lg:flex flex-col items-center absolute top-24 -right-8">
        <span className="apple-glass-pill w-fit text-white rotate-90 p-2 px-5 text-xl rounded-full">
          <DecryptedText text="CONTACT" animateOn="view" revealDirection="center" />
        </span>
        <span className="h-36 w-[2px] bg-slate-200"></span>
      </div>
      <div className={`grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center ${revealed ? 'reveal-visible' : ''}`}>
        <div className="reveal-left">
          <ContactForm />
        </div>

        <div className="lg:w-3/4">
          <div className="flex flex-col gap-5 lg:gap-9">
            <p className="reveal-right text-sm md:text-xl flex items-center gap-3" style={{ transitionDelay: '60ms' }}>
              <a href={`mailto:${personalData.email}`} aria-label="Send email">
                <MdAlternateEmail
                  className="bg-slate-100 p-2 rounded-full hover:bg-slate-900 hover:text-white hover:scale-110 transition-all duration-300 text-slate-800 cursor-pointer"
                  size={36}
                />
              </a>
              <a href={`mailto:${personalData.email}`} className="text-slate-800 hover:underline transition-colors break-all sm:break-normal min-w-0">
                {personalData.email}
              </a>
            </p>
            <p className="reveal-right text-sm md:text-xl flex items-center gap-3 text-slate-800" style={{ transitionDelay: '130ms' }}>
              <IoMdCall
                className="bg-slate-100 p-2 rounded-full hover:bg-slate-900 hover:text-white hover:scale-110 transition-all duration-300 text-slate-800 cursor-pointer"
                size={36}
              />
              <span>{personalData.phone}</span>
            </p>
            <p className="reveal-right text-sm md:text-xl flex items-center gap-3 text-slate-800" style={{ transitionDelay: '200ms' }}>
              <CiLocationOn
                className="bg-slate-100 p-2 rounded-full hover:bg-slate-900 hover:text-white hover:scale-110 transition-all duration-300 text-slate-800 cursor-pointer"
                size={36}
              />
              <span>{personalData.address}</span>
            </p>
          </div>
          <div
            className="reveal-right mt-8 lg:mt-16 flex flex-wrap justify-center lg:justify-start items-center gap-3 sm:gap-5 lg:gap-10"
            style={{ transitionDelay: '270ms' }}
          >
            <a target="_blank" rel="noopener noreferrer" href={personalData.github} aria-label="GitHub profile">
              <IoLogoGithub
                className="bg-slate-100 p-2 sm:p-3 rounded-full hover:bg-slate-900 hover:text-white hover:scale-110 transition-all duration-300 text-slate-800 cursor-pointer"
                size={40}
              />
            </a>
            <a target="_blank" rel="noopener noreferrer" href={personalData.linkedIn} aria-label="LinkedIn profile">
              <BiLogoLinkedin
                className="bg-slate-100 p-2 sm:p-3 rounded-full hover:bg-slate-900 hover:text-white hover:scale-110 transition-all duration-300 text-slate-800 cursor-pointer"
                size={40}
              />
            </a>
            {personalData.whatsapp && (
              <a target="_blank" rel="noopener noreferrer" href={personalData.whatsapp} aria-label="WhatsApp">
                <FaWhatsapp
                  className="bg-slate-100 p-2 sm:p-3 rounded-full hover:bg-slate-900 hover:text-white hover:scale-110 transition-all duration-300 text-slate-800 cursor-pointer"
                  size={40}
                />
              </a>
            )}
            <a target="_blank" rel="noopener noreferrer" href={personalData.facebook} aria-label="Facebook profile">
              <FaFacebook
                className="bg-slate-100 p-2 sm:p-3 rounded-full hover:bg-slate-900 hover:text-white hover:scale-110 transition-all duration-300 text-slate-800 cursor-pointer"
                size={40}
              />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ContactSection
