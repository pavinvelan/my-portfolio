import { useEffect, useRef } from 'react'

const GlowCard = ({ children, identifier }) => {
  const containerRef = useRef(null)
  const cardRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    const card = cardRef.current
    if (!container || !card) return

    const CONFIG = {
      proximity: 40,
      spread: 80,
      blur: 8,
      gap: 32,
      vertical: false,
    }

    container.style.setProperty('--gap', CONFIG.gap)
    container.style.setProperty('--blur', CONFIG.blur)
    container.style.setProperty('--spread', CONFIG.spread)
    container.style.setProperty('--direction', CONFIG.vertical ? 'column' : 'row')
    card.style.setProperty('--active', '0')

    let isActive = false
    let rafId = null
    let lastX = 0
    let lastY = 0

    const update = () => {
      rafId = null
      const bounds = card.getBoundingClientRect()

      const within =
        lastX > bounds.left - CONFIG.proximity &&
        lastX < bounds.left + bounds.width + CONFIG.proximity &&
        lastY > bounds.top - CONFIG.proximity &&
        lastY < bounds.top + bounds.height + CONFIG.proximity

      if (within) {
        if (!isActive) {
          isActive = true
          card.style.setProperty('--active', '1')
        }
        const centerX = bounds.left + bounds.width * 0.5
        const centerY = bounds.top + bounds.height * 0.5
        let angle = (Math.atan2(lastY - centerY, lastX - centerX) * 180) / Math.PI
        if (angle < 0) angle += 360
        card.style.setProperty('--start', `${angle + 90}`)
      } else if (isActive) {
        isActive = false
        card.style.setProperty('--active', '0')
      }
    }

    const onPointerMove = (event) => {
      lastX = event.clientX
      lastY = event.clientY
      if (rafId === null) {
        rafId = requestAnimationFrame(update)
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [identifier])

  return (
    <div ref={containerRef} className={`glow-container-${identifier} glow-container`}>
      <article
        ref={cardRef}
        className={`glow-card glow-card-${identifier} apple-glass h-fit cursor-pointer transition-colors duration-300 relative text-slate-900 rounded-2xl hover:border-transparent w-full`}
      >
        <div className="glows"></div>
        {children}
      </article>
    </div>
  )
}

export default GlowCard
