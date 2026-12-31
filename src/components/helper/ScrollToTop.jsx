import { useEffect, useState } from "react"
import { FaArrowUp } from "react-icons/fa6"

const DEFAULT_BTN_CLS =
  "fixed bottom-5 right-4 sm:bottom-8 sm:right-6 z-50 flex items-center rounded-full bg-slate-900 text-white shadow-lg p-3 sm:p-4 hover:scale-110 transition-transform duration-300 ease-out"
const SCROLL_THRESHOLD = 50

const ScrollToTop = () => {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > SCROLL_THRESHOLD)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])

  const onClickBtn = () => window.scrollTo({ top: 0, behavior: "smooth" })

  return (
    <button
      type="button"
      aria-label="Scroll to top"
      className={isVisible ? DEFAULT_BTN_CLS : `${DEFAULT_BTN_CLS} hidden`}
      onClick={onClickBtn}
    >
      <FaArrowUp />
    </button>
  )
}

export default ScrollToTop
