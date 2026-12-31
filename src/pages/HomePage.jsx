import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import HeroSection from '@/components/homepage/HeroSection'
import AboutSection from '@/components/homepage/AboutSection'
import Experience from '@/components/homepage/Experience'
import Skills from '@/components/homepage/Skills'
import Projects from '@/components/homepage/Projects'
import Education from '@/components/homepage/Education'
import ContactSection from '@/components/homepage/ContactSection'

function HomePage() {
  const { hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    const id = hash.slice(1)
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }, [hash])

  return (
    <div>
      <HeroSection />
      <AboutSection />
      <Experience />
      <Skills />
      <Projects />
      <Education />
      <ContactSection />
    </div>
  )
}

export default HomePage
