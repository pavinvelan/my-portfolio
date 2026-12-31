import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useAnimationControls } from 'framer-motion';
import './ProjectBiscuitRobot.css';

const FLY_W = 116;
const FLY_H = Math.round(FLY_W * (341 / 384)); // 103px exact ratio of robot-mascot.png

function ProjectBiscuitRobot() {
  const hostRef = useRef(null);
  const launchedRef = useRef(false);
  const mountedAtRef = useRef(performance.now());
  const timerRef = useRef(null);
  const cancelledRef = useRef(false);

  const [phase, setPhase] = useState(() =>
    typeof window !== 'undefined' && window.__projectsRobotArrived ? 'gone' : 'eating'
  );
  const [portalPos, setPortalPos] = useState(null);
  const [flightPath, setFlightPath] = useState(null);
  const portalControls = useAnimationControls();

  const launchFlightToEducation = useCallback(() => {
    if (launchedRef.current || cancelledRef.current) return;
    const hostEl = hostRef.current;
    const targetEl = document.getElementById('education-bar-left');
    if (!hostEl || !targetEl) return;

    launchedRef.current = true;
    const hr = hostEl.getBoundingClientRect();
    const tr = targetEl.getBoundingClientRect();

    // Start directly at the seated robot center on the Projects card rim
    const startCx = hr.left + window.scrollX + hr.width / 2;
    const startCy = hr.top + window.scrollY + hr.height * 0.48;
    // Land directly at the Education left pull-up bar center
    const endCx = tr.left + window.scrollX + tr.width / 2;
    const endCy = tr.top + window.scrollY + tr.height / 2 + 12;

    const startX = startCx - FLY_W / 2;
    const startY = startCy - FLY_H / 2;
    const endX = endCx - FLY_W / 2;
    const endY = endCy - FLY_H / 2;

    // Dramatic Iron Man banking arc: lift slightly off ledge -> sweep down-left -> flare & grab bar!
    const liftX = startX - 24;
    const liftY = startY - 48;
    const apexX = (startX + endX) * 0.46;
    const apexY = startY + (endY - startY) * 0.32 - 36;
    const brakeX = endX + 20;
    const brakeY = endY - 18;

    setFlightPath({
      d: `M ${startCx.toFixed(1)} ${(startCy + 20).toFixed(1)} Q ${(apexX + FLY_W / 2).toFixed(1)} ${(apexY + FLY_H * 0.55).toFixed(1)} ${endCx.toFixed(1)} ${(endCy + 10).toFixed(1)}`
    });
    setPortalPos({ x: startX, y: startY });
    setPhase('flying');

    const run = async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (cancelledRef.current) return;

      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduce) {
        setFlightPath(null);
        setPhase('gone');
        window.__projectsRobotArrived = true;
        window.dispatchEvent(new CustomEvent('projects-robot-arrived-education'));
        return;
      }

      portalControls.set({ x: startX, y: startY, scale: 0.96, rotate: 0, opacity: 1 });
      await portalControls.start({
        x: [startX, liftX, apexX, brakeX, endX],
        y: [startY, liftY, apexY, brakeY, endY],
        scale: [0.96, 1.0, 0.92, 0.86, 0.8],
        // Bank forward-left nose-down across the gap, then swing upright to catch the bar!
        rotate: [0, -28, -58, -18, 0],
        transition: {
          duration: 1.18,
          times: [0, 0.16, 0.54, 0.85, 1],
          ease: [0.35, 0.08, 0.25, 1]
        }
      });
      if (cancelledRef.current) return;

      // Seamless handoff onto the pull-up bar!
      setPhase('gone');
      window.__projectsRobotArrived = true;
      window.dispatchEvent(new CustomEvent('projects-robot-arrived-education'));

      timerRef.current = setTimeout(() => {
        if (!cancelledRef.current) setFlightPath(null);
      }, 600);
    };

    run();
  }, [portalControls]);

  useEffect(() => {
    cancelledRef.current = false;
    if (typeof window !== 'undefined' && typeof window.__projectsRobotArrived === 'undefined') {
      window.__projectsRobotArrived = false;
    }
    if (phase !== 'eating') return undefined;

    const targetEl = document.getElementById('education-bar-left');
    if (!targetEl) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        if (!hit || launchedRef.current) return;

        // Ensure the robot finishes at least a quick munch before blasting off to Educations
        const elapsed = performance.now() - mountedAtRef.current;
        const waitMs = Math.max(0, 1400 - elapsed);
        if (waitMs === 0) {
          launchFlightToEducation();
        } else {
          clearTimeout(timerRef.current);
          timerRef.current = setTimeout(launchFlightToEducation, waitMs);
        }
      },
      { threshold: 0.45, rootMargin: '0px 0px -60px 0px' }
    );
    io.observe(targetEl);

    return () => {
      cancelledRef.current = true;
      clearTimeout(timerRef.current);
      io.disconnect();
    };
  }, [phase, launchFlightToEducation]);

  return (
    <>
      <div ref={hostRef} aria-hidden="true" className="project-biscuit-robot">
        {phase === 'eating' && (
          <>
            <span className="pbr-bubble">
              <span>Nom nom!</span>
              <span role="img" aria-label="cookie">🍪</span>
            </span>

            <span className="pbr-shadow" />
          </>
        )}

        <span className={`pbr-packet-shadow ${phase === 'gone' ? 'is-gone' : ''}`} />

        {/* Back layer of open 3D biscuit packet (fades away once robot lands on pull-up bar) */}
        <img
          src="/biscuit-packet-back.png"
          alt=""
          draggable={false}
          decoding="async"
          className={`pbr-packet pbr-packet-back ${phase === 'eating' ? '' : phase === 'gone' ? 'is-gone' : 'is-still'}`}
        />

        {phase === 'eating' && (
          <>
            <div className="pbr-body-wrap">
              <img
                src="/robot-cookie-body.png"
                alt=""
                draggable={false}
                decoding="async"
                className="pbr-body"
              />
            </div>

            <div className="pbr-arm-pivot">
              <img
                src="/robot-cookie-arm-empty.png"
                alt=""
                draggable={false}
                decoding="async"
                className="pbr-arm pbr-arm-empty"
              />
              <img
                src="/robot-cookie-arm.png"
                alt=""
                draggable={false}
                decoding="async"
                className="pbr-arm pbr-arm-cookie"
              />
            </div>

            {/* Tiny golden crumbs falling softly from the bitten edge of the cookie */}
            <span className="pbr-crumb pbr-crumb-1" />
            <span className="pbr-crumb pbr-crumb-2" />
            <span className="pbr-crumb pbr-crumb-3" />
          </>
        )}

        {/* Front royal-blue & gold wrapper layer */}
        <img
          src="/biscuit-packet-front.png"
          alt=""
          draggable={false}
          decoding="async"
          className={`pbr-packet pbr-packet-front ${phase === 'eating' ? '' : phase === 'gone' ? 'is-gone' : 'is-still'}`}
        />
      </div>

      {/* Glowing Iron Man jet contrail across the gap to Educations */}
      {typeof document !== 'undefined' &&
        flightPath &&
        createPortal(
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
            style={{ width: 1, height: 1, zIndex: 65 }}
          >
            <defs>
              <linearGradient id="projJetTrail" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0)" />
                <stop offset="45%" stopColor="rgba(56, 189, 248, 0.48)" />
                <stop offset="100%" stopColor="rgba(224, 242, 254, 0.96)" />
              </linearGradient>
              <filter id="projTrailGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <motion.path
              d={flightPath.d}
              fill="none"
              stroke="url(#projJetTrail)"
              strokeWidth="6"
              strokeLinecap="round"
              filter="url(#projTrailGlow)"
              initial={{ pathLength: 0, opacity: 0.95 }}
              animate={
                phase === 'gone'
                  ? { pathLength: 1, opacity: 0 }
                  : { pathLength: 1, opacity: 0.92 }
              }
              transition={
                phase === 'gone'
                  ? { opacity: { duration: 0.55, ease: 'easeOut' } }
                  : { pathLength: { duration: 1.18, ease: [0.35, 0.08, 0.25, 1] } }
              }
            />
          </svg>,
          document.body
        )}

      {/* Flying Iron Man portal robot soaring straight to the Educations pull-up bar */}
      {typeof document !== 'undefined' &&
        phase === 'flying' &&
        portalPos &&
        createPortal(
          <motion.div
            animate={portalControls}
            initial={{ x: portalPos.x, y: portalPos.y, scale: 0.96, rotate: 0, opacity: 1 }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: FLY_W,
              height: FLY_H,
              zIndex: 70,
              pointerEvents: 'none',
              transformOrigin: '51% 52%'
            }}
          >
            {/* Twin roaring Iron Man cyan repulsor boot thrusters */}
            <motion.span
              aria-hidden="true"
              animate={{ scaleY: [0.85, 1.55, 0.95, 1.45], opacity: [0.88, 1, 0.88, 1] }}
              transition={{ duration: 0.14, repeat: Infinity, ease: 'linear' }}
              style={{
                position: 'absolute',
                left: '43%',
                top: '91%',
                width: 11,
                height: 44,
                marginLeft: -5.5,
                borderRadius: '5px 5px 9999px 9999px',
                background: 'linear-gradient(180deg, #ffffff 0%, #38bdf8 36%, rgba(56, 189, 248, 0) 100%)',
                boxShadow: '0 0 18px rgba(56, 189, 248, 0.95)',
                transformOrigin: 'top center'
              }}
            />
            <motion.span
              aria-hidden="true"
              animate={{ scaleY: [1.45, 0.9, 1.55, 0.95], opacity: [1, 0.88, 1, 0.88] }}
              transition={{ duration: 0.14, repeat: Infinity, ease: 'linear' }}
              style={{
                position: 'absolute',
                left: '58%',
                top: '91%',
                width: 11,
                height: 44,
                marginLeft: -5.5,
                borderRadius: '5px 5px 9999px 9999px',
                background: 'linear-gradient(180deg, #ffffff 0%, #38bdf8 36%, rgba(56, 189, 248, 0) 100%)',
                boxShadow: '0 0 18px rgba(56, 189, 248, 0.95)',
                transformOrigin: 'top center'
              }}
            />
            {/* Hand repulsor glows */}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '34%',
                top: '67%',
                width: 12,
                height: 12,
                borderRadius: '9999px',
                background: 'radial-gradient(circle, #ffffff 0%, #38bdf8 50%, rgba(56,189,248,0) 75%)',
                boxShadow: '0 0 12px rgba(56, 189, 248, 0.95)'
              }}
            />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '64%',
                top: '67%',
                width: 12,
                height: 12,
                borderRadius: '9999px',
                background: 'radial-gradient(circle, #ffffff 0%, #38bdf8 50%, rgba(56,189,248,0) 75%)',
                boxShadow: '0 0 12px rgba(56, 189, 248, 0.95)'
              }}
            />

            <img
              src="/robot-mascot.png"
              alt=""
              draggable={false}
              decoding="async"
              className="pointer-events-none h-full w-full select-none object-contain drop-shadow-[0_12px_20px_rgba(15,23,42,0.28)]"
            />
          </motion.div>,
          document.body
        )}
    </>
  );
}

export default ProjectBiscuitRobot;
