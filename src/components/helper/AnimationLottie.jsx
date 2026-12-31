import { useEffect, useRef } from 'react'
import Lottie from 'lottie-react'

const AnimationLottie = ({ animationPath, width }) => {
  const wrapperRef = useRef(null)
  const lottieRef = useRef(null)

  useEffect(() => {
    const el = wrapperRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!lottieRef.current) return
        if (entry.isIntersecting) {
          lottieRef.current.play()
        } else {
          lottieRef.current.pause()
        }
      },
      { threshold: 0.05 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={wrapperRef} style={{ width: width || '95%' }}>
      <Lottie
        lottieRef={lottieRef}
        loop={true}
        autoplay={true}
        animationData={animationPath}
        style={{ width: '100%' }}
      />
    </div>
  )
}

export default AnimationLottie
