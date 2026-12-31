import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { HiMenu, HiX } from 'react-icons/hi'
import PillNav from './PillNav'
import NeonLogo from './NeonLogo'

const NAV_ITEMS = [
  { label: 'ABOUT', href: '#about', sectionId: 'about' },
  { label: 'EXPERIENCE', href: '#experience', sectionId: 'experience' },
  { label: 'SKILLS', href: '#skills', sectionId: 'skills' },
  { label: 'EDUCATION', href: '#education', sectionId: 'education' },
  { label: 'PROJECTS', href: '#projects', sectionId: 'projects' },
]

function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [activeHref, setActiveHref] = useState(location.hash || '#')
  const clickScrollTimeoutRef = useRef(null)
  const isClickScrollingRef = useRef(false)

  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveHref('#')
    } else if (location.hash) {
      setActiveHref(location.hash)
    }
  }, [location.pathname, location.hash])

  useEffect(() => {
    if (location.pathname !== '/') return

    let rafId = null

    const updateActiveOnScroll = () => {
      rafId = null
      if (isClickScrollingRef.current) return

      const threshold = 180
      let current = '#'

      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.sectionId)
        if (!el) continue
        const top = el.getBoundingClientRect().top
        if (top <= threshold) {
          current = item.href
        }
      }

      setActiveHref((prev) => (prev === current ? prev : current))
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateActiveOnScroll)
      }
    }

    const cancelClickLock = () => {
      isClickScrollingRef.current = false
      if (clickScrollTimeoutRef.current) {
        clearTimeout(clickScrollTimeoutRef.current)
        clickScrollTimeoutRef.current = null
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('wheel', cancelClickLock, { passive: true })
    window.addEventListener('touchstart', cancelClickLock, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', cancelClickLock)
      window.removeEventListener('touchstart', cancelClickLock)
      if (rafId !== null) cancelAnimationFrame(rafId)
      cancelClickLock()
    }
  }, [location.pathname])

  const scrollToSection = (e, sectionId) => {
    e.preventDefault()
    setIsMobileMenuOpen(false)
    setActiveHref(`#${sectionId}`)

    // If we're not on the home page, navigate there first with the hash
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`)
      return
    }

    // Clear any stale hash from the URL bar so reloading stays at the top
    if (location.hash) {
      navigate('/', { replace: true })
    }

    isClickScrollingRef.current = true
    if (clickScrollTimeoutRef.current) {
      clearTimeout(clickScrollTimeoutRef.current)
    }
    clickScrollTimeoutRef.current = setTimeout(() => {
      isClickScrollingRef.current = false
      clickScrollTimeoutRef.current = null
    }, 800)

    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <nav className="bg-transparent relative z-50">
      <div className="flex flex-wrap items-center justify-between py-3 sm:py-4">
        <div className="flex flex-shrink-0 items-center">
          <Link
            to="/"
            className="inline-flex items-center"
            aria-label="PAVINVELAN S K - Home"
            onClick={() => {
              setIsMobileMenuOpen(false)
              setActiveHref('#')
              if (location.pathname === '/') {
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }
            }}
          >
            <div className="relative h-[52px] w-[126px] sm:h-[68px] sm:w-[168px]">
              <NeonLogo
                src="/pavin-logo-mask.png"
                colors={["#ffc9f4","#ea6fe0","#d351b6","#a6f3fa","#6fd6f7","#5aaef0","#2b4bb8","#121646"]}
                baseColor="#a855f7"
                heat={0.42}
                radius={1.25}
                softness={0.08}
                swell={0.03}
                idle="drift"
                speed={1.4}
                igniteOnClick
                scale={0.82}
                dpr={2}
                interactive
                intro
              />
            </div>
          </Link>
        </div>

        <div className="hidden md:block">
          <PillNav
            items={NAV_ITEMS}
            baseColor="#0f172a"
            pillColor="#f1f5f9"
            hoveredPillTextColor="#ffffff"
            pillTextColor="#0f172a"
            activeHref={activeHref}
            onItemClick={(e, item) => {
              if (item.sectionId) {
                scrollToSection(e, item.sectionId)
              }
            }}
          />
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md p-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400 md:hidden"
          aria-controls="navbar-default"
          aria-expanded={isMobileMenuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
        >
          {isMobileMenuOpen ? <HiX size={24} /> : <HiMenu size={24} />}
        </button>

        <ul
          className={`mt-3 w-full flex-col items-start gap-1 rounded-2xl border border-white/80 bg-white/90 p-2.5 text-sm shadow-xl backdrop-blur-xl transition-all duration-300 md:hidden ${
            isMobileMenuOpen ? 'flex opacity-100' : 'hidden opacity-0'
          }`}
          id="navbar-default"
        >
          {NAV_ITEMS.map((item) => (
            <li key={item.label} className="w-full">
              <a
                className="block w-full rounded-lg px-4 py-2.5 no-underline outline-none hover:bg-slate-100 hover:no-underline cursor-pointer"
                href={item.href}
                onClick={(e) => scrollToSection(e, item.sectionId)}
              >
                <div className="text-sm font-medium text-slate-800 transition-colors duration-300 hover:text-slate-950">
                  {item.label}
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

export default Navbar
