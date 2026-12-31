import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';

const ASPECT = 384 / 341;
const BOTTOM_PAD_RATIO = 21 / 341; // exact transparent bottom padding in robot PNGs
const ARM_PIVOT_X = (239 / 384) * 100; // exact shoulder joint center X (%)
const ARM_PIVOT_Y = (189 / 341) * 100; // exact shoulder joint center Y (%)

function getCapTopOffsetRatio(el, sample = 'HAN') {
  try {
    const style = getComputedStyle(el);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`.trim();
      const m = ctx.measureText(sample);
      const fontAsc = m.fontBoundingBoxAscent;
      const fontDesc = m.fontBoundingBoxDescent;
      const actualAsc = m.actualBoundingBoxAscent;
      if (fontAsc && fontDesc !== undefined && actualAsc) {
        const emHeight = fontAsc + fontDesc;
        if (emHeight > 0) {
          return Math.max(0, Math.min(0.45, (fontAsc - actualAsc) / emHeight));
        }
      }
    }
  } catch {
    // fallback below
  }
  return 0.28;
}

function HeroRobot({
  containerRef,
  helloRef,
  nameRef,
  bodySrc = '/robot-body.png',
  armSrc = '/robot-arm.png'
}) {
  const controls = useAnimationControls();
  const armControls = useAnimationControls();
  const shadowControls = useAnimationControls();
  const bubbleControls = useAnimationControls();
  const holeControls = useAnimationControls();
  const [coords, setCoords] = useState(null);
  const [replayTick, setReplayTick] = useState(0);
  const hasPlayedRef = useRef(false);

  const measure = useCallback(() => {
    const container = containerRef?.current;
    const helloEl = helloRef?.current;
    const nameEl = nameRef?.current;
    if (!container || !helloEl || !nameEl) return;

    const cRect = container.getBoundingClientRect();
    const hRect = helloEl.getBoundingClientRect();
    const svgEl = nameEl.querySelector('svg');
    const textEl = nameEl.querySelector('text');

    if (!cRect.width || !hRect.width) return;

    const isMobile = window.innerWidth < 640;
    const imgHeight = isMobile ? 76 : 114;
    const imgWidth = imgHeight * ASPECT;
    const footOffset = imgHeight * BOTTOM_PAD_RATIO;

    // Exact top of "Hello," glyph ink
    const helloCapRatio = getCapTopOffsetRatio(helloEl, 'H');
    const helloTop = hRect.top + hRect.height * helloCapRatio;
    const startX = hRect.left - cRect.left + hRect.width * 0.5 - imgWidth * 0.51;
    const startY = helloTop - cRect.top - imgHeight + footOffset + 2;

    // Exact top & right edge of SVG capital letters in "PAVINVELAN S K"
    let landTop = nameEl.getBoundingClientRect().top;
    let nameLeft = nameEl.getBoundingClientRect().left;
    let nameWidth = nameEl.getBoundingClientRect().width;
    let kRight = nameLeft + nameWidth;

    if (svgEl) {
      const sRect = svgEl.getBoundingClientRect();
      nameLeft = sRect.left;
      nameWidth = sRect.width;
      kRight = sRect.right;
      if (textEl) {
        const tRect = textEl.getBoundingClientRect();
        const capRatio = getCapTopOffsetRatio(textEl, 'HAN');
        landTop = tRect.height > 0 ? tRect.top + tRect.height * capRatio : sRect.top + sRect.height * 0.3;
        if (tRect.width > 0) {
          kRight = tRect.right;
        }
      } else {
        landTop = sRect.top + sRect.height * 0.3;
      }
    }

    // Landing spot over "PAVINVELAN" (clear of "Hello," / "This is")
    const landAnchorRatio = isMobile ? 0.56 : 0.52;
    const endX = nameLeft - cRect.left + nameWidth * landAnchorRatio - imgWidth * 0.51;
    const endY = landTop - cRect.top - imgHeight + footOffset + 2;

    // Position the portal hole cleanly to the right of "K" with generous air gap so it never touches "K"
    const holeW = isMobile ? 54 : 74;
    const holeH = isMobile ? 14 : 18;
    const holeGap = isMobile ? 12 : 20;
    const holeCenterX = kRight - cRect.left + holeGap + holeW / 2;
    const holeX = holeCenterX - imgWidth * 0.51;
    const holeCenterY = landTop - cRect.top + 3;
    const clipBottomY = holeCenterY + 2; // exact horizontal lip where robot disappears

    setCoords({
      startX,
      startY,
      endX,
      endY,
      holeX,
      holeCenterX,
      holeCenterY,
      holeW,
      holeH,
      clipBottomY,
      imgWidth,
      imgHeight,
      footOffset,
      isMobile
    });
  }, [containerRef, helloRef, nameRef]);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (containerRef?.current) ro.observe(containerRef.current);
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, containerRef]);

  useEffect(() => {
    if (!coords) return undefined;
    if (hasPlayedRef.current) return undefined;
    let cancelled = false;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const { startX, startY, endX, endY, holeX, imgHeight, isMobile } = coords;
    const peakY = Math.min(startY, endY) - (isMobile ? 26 : 34);
    const holeJumpPeakY = endY - (isMobile ? 36 : 48);
    const disappearY = endY + imgHeight + 16;

    const pause = (ms) => new Promise((r) => setTimeout(r, ms));

    const run = async () => {
      if (typeof window !== 'undefined') {
        window.__heroRobotGone = false;
      }
      if (reduce) {
        controls.set({ x: endX, y: endY, rotate: 0, scaleX: 1, scaleY: 1, opacity: 1 });
        armControls.set({ rotate: -108 });
        shadowControls.set({ x: endX, y: endY, scaleX: 1, opacity: 0.25 });
        bubbleControls.set({ opacity: 1, scale: 1, y: 0 });
        holeControls.set({ scaleX: 0, scaleY: 0, opacity: 0 });
        return;
      }

      // 0. Reset perched cleanly on "Hello,"
      holeControls.set({ scaleX: 0, scaleY: 0, opacity: 0 });
      bubbleControls.set({ opacity: 0, scale: 0.4, y: 6 });
      armControls.set({ rotate: 0 });
      shadowControls.set({ x: startX, y: startY, scaleX: 0.4, opacity: 0 });
      controls.set({ x: startX, y: startY, rotate: 0, scaleX: 0.5, scaleY: 0.5, opacity: 0 });

      await Promise.all([
        controls.start({
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
          transition: { type: 'spring', stiffness: 360, damping: 20 }
        }),
        shadowControls.start({
          scaleX: 1,
          opacity: 0.26,
          transition: { duration: 0.3, ease: 'easeOut' }
        })
      ]);
      if (cancelled) return;

      await pause(380);
      if (cancelled) return;

      // 1. Anticipation crouch on "Hello,"
      await Promise.all([
        controls.start({
          scaleX: 1.1,
          scaleY: 0.86,
          rotate: -5,
          transition: { duration: 0.22, ease: 'easeOut' }
        }),
        armControls.start({
          rotate: 14,
          transition: { duration: 0.22, ease: 'easeOut' }
        }),
        shadowControls.start({
          scaleX: 1.16,
          opacity: 0.32,
          transition: { duration: 0.22, ease: 'easeOut' }
        })
      ]);
      if (cancelled) return;

      // 2. Parabolic jump arc from "Hello," onto "PAVINVELAN"
      const midX = startX + (endX - startX) * 0.52;
      await Promise.all([
        controls.start({
          x: [startX, midX, endX],
          y: [startY, peakY, endY],
          scaleX: [0.92, 1.0, 0.94],
          scaleY: [1.1, 1.0, 1.07],
          rotate: [-6, 8, 2],
          transition: { duration: 0.72, ease: [0.22, 0.61, 0.36, 1], times: [0, 0.48, 1] }
        }),
        armControls.start({
          rotate: [-40, -78, -20],
          transition: { duration: 0.72, ease: 'easeInOut', times: [0, 0.5, 1] }
        }),
        shadowControls.start({
          x: [startX, midX, endX],
          y: [startY, endY - 4, endY],
          scaleX: [0.9, 0.38, 0.95],
          opacity: [0.2, 0.08, 0.26],
          transition: { duration: 0.72, ease: [0.22, 0.61, 0.36, 1], times: [0, 0.48, 1] }
        })
      ]);
      if (cancelled) return;

      // 3. Landing squash + rebound bounce
      await Promise.all([
        controls.start({
          scaleX: [1.15, 0.95, 1.03, 1],
          scaleY: [0.81, 1.06, 0.97, 1],
          y: [endY, endY - 6, endY + 1, endY],
          rotate: [4, -3, 1, 0],
          transition: { duration: 0.42, ease: 'easeOut', times: [0, 0.38, 0.74, 1] }
        }),
        armControls.start({
          rotate: [10, -14, 4, 0],
          transition: { duration: 0.42, ease: 'easeOut', times: [0, 0.38, 0.74, 1] }
        }),
        shadowControls.start({
          scaleX: [1.22, 0.85, 1.05, 1],
          opacity: [0.32, 0.16, 0.26, 0.26],
          transition: { duration: 0.42, ease: 'easeOut', times: [0, 0.38, 0.74, 1] }
        })
      ]);
      if (cancelled) return;

      // 4. Wave "Hi!" with speech bubble pop
      bubbleControls.start({
        opacity: 1,
        scale: 1,
        y: 0,
        transition: { type: 'spring', stiffness: 420, damping: 20 }
      });

      await armControls.start({
        rotate: -108,
        transition: { duration: 0.26, ease: 'easeOut' }
      });
      if (cancelled) return;

      await armControls.start({
        rotate: [-108, -124, -88, -124, -88, -116, -108],
        transition: { duration: 1.45, ease: 'easeInOut' }
      });
      if (cancelled) return;

      // Hide bubble & lower arm before walking
      await Promise.all([
        bubbleControls.start({
          opacity: 0,
          scale: 0.6,
          y: 4,
          transition: { duration: 0.2, ease: 'easeIn' }
        }),
        armControls.start({
          rotate: 0,
          transition: { duration: 0.24, ease: 'easeInOut' }
        })
      ]);
      if (cancelled) return;

      // Open portal hole near the right end of "PAVINVELAN S K"
      holeControls.start({
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        transition: { type: 'spring', stiffness: 280, damping: 18 }
      });

      // 5. Walk briskly across the top of the letters toward the edge of "K" (waddle steps!)
      const stopX = holeX - (isMobile ? 44 : 76);
      const w1 = endX + (stopX - endX) * 0.2;
      const w2 = endX + (stopX - endX) * 0.4;
      const w3 = endX + (stopX - endX) * 0.6;
      const w4 = endX + (stopX - endX) * 0.8;

      await Promise.all([
        controls.start({
          x: [endX, w1, w2, w3, w4, stopX],
          y: [endY, endY - 5, endY, endY - 5, endY, endY],
          rotate: [0, -5, 5, -5, 5, 0],
          scaleY: [1, 1.03, 0.96, 1.03, 0.96, 1],
          transition: { duration: 1.15, ease: 'linear' }
        }),
        armControls.start({
          rotate: [0, -18, 16, -18, 16, 0],
          transition: { duration: 1.15, ease: 'linear' }
        }),
        shadowControls.start({
          x: [endX, w1, w2, w3, w4, stopX],
          y: endY,
          scaleX: [1, 0.86, 1, 0.86, 1, 1],
          opacity: [0.26, 0.18, 0.26, 0.18, 0.26, 0.26],
          transition: { duration: 1.15, ease: 'linear' }
        })
      ]);
      if (cancelled) return;

      // 6. Cute anticipation crouch before leaping into the hole
      await Promise.all([
        controls.start({
          scaleX: 1.14,
          scaleY: 0.82,
          rotate: 6,
          transition: { duration: 0.2, ease: 'easeOut' }
        }),
        armControls.start({
          rotate: 18,
          transition: { duration: 0.2, ease: 'easeOut' }
        })
      ]);
      if (cancelled) return;

      // 7. Leap up and dive straight INTO the hole (clipped smoothly at the hole lip!)
      shadowControls.start({
        opacity: 0,
        transition: { duration: 0.2, ease: 'easeOut' }
      });

      await Promise.all([
        controls.start({
          x: [stopX, holeX, holeX],
          y: [endY, holeJumpPeakY, disappearY],
          rotate: [6, 14, 0],
          scaleX: [0.92, 0.98, 0.86],
          scaleY: [1.1, 1.02, 1.12],
          transition: {
            duration: 0.78,
            times: [0, 0.36, 1],
            ease: [0.3, 0.05, 0.8, 0.2]
          }
        }),
        armControls.start({
          rotate: [-95, -135, -145],
          transition: { duration: 0.78, times: [0, 0.4, 1], ease: 'easeOut' }
        })
      ]);
      if (cancelled) return;

      // 8. Close the hole cleanly shut and stay hidden
      await holeControls.start({
        scaleX: 0,
        scaleY: 0,
        opacity: 0,
        transition: { duration: 0.32, ease: 'easeIn' }
      });
      if (cancelled) return;
      controls.set({ opacity: 0 });
      hasPlayedRef.current = true;
      if (typeof window !== 'undefined') {
        window.__heroRobotGone = true;
        window.dispatchEvent(new CustomEvent('hero-robot-disappeared'));
      }
    };

    run();
    return () => {
      cancelled = true;
      controls.stop();
      armControls.stop();
      shadowControls.stop();
      bubbleControls.stop();
      holeControls.stop();
    };
  }, [coords, replayTick, controls, armControls, shadowControls, bubbleControls, holeControls]);

  if (!coords) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-visible" aria-hidden="true">
      {/* Dark portal hole (back half) positioned on the right edge of PAVINVELAN S K */}
      <motion.div
        animate={holeControls}
        initial={{ scaleX: 0, scaleY: 0, opacity: 0 }}
        style={{
          position: 'absolute',
          left: coords.holeCenterX - coords.holeW / 2,
          top: coords.holeCenterY - coords.holeH / 2,
          width: coords.holeW,
          height: coords.holeH,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, #020617 0%, #0f172a 68%, #1e293b 100%)',
          boxShadow: '0 0 0 2px rgba(56, 189, 248, 0.45), 0 0 16px rgba(56, 189, 248, 0.35), inset 0 4px 8px rgba(0, 0, 0, 0.9)',
          transformOrigin: 'center center',
          zIndex: 1
        }}
      />

      {/* Portal clipping plane: unclipped everywhere above/sides, cleanly slices right at the hole lip */}
      <div
        className="pointer-events-none absolute top-[-260px] overflow-hidden"
        style={{
          left: -120,
          right: -180,
          height: coords.clipBottomY + 260,
          zIndex: 2
        }}
      >
        <div className="relative h-full w-full" style={{ transform: 'translate(120px, 260px)' }}>
          {/* Grounded contact shadow */}
          <motion.div
            animate={shadowControls}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: coords.imgWidth * 0.42,
              height: 8,
              marginLeft: coords.imgWidth * 0.3,
              marginTop: coords.imgHeight - coords.footOffset - 3,
              borderRadius: '9999px',
              background: 'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0) 72%)',
              transformOrigin: 'center center'
            }}
          />

          {/* Articulated robot mascot */}
          <motion.button
            type="button"
            onClick={() => {
              hasPlayedRef.current = false;
              setReplayTick((t) => t + 1);
            }}
            animate={controls}
            title="Click to replay animation"
            className="pointer-events-auto cursor-pointer border-0 bg-transparent p-0 focus:outline-none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: coords.imgWidth,
              height: coords.imgHeight,
              transformOrigin: `51% ${100 - BOTTOM_PAD_RATIO * 100}%`
            }}
          >
            {/* Waving arm layer behind torso */}
            <motion.img
              src={armSrc}
              alt=""
              draggable={false}
              decoding="async"
              animate={armControls}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
              style={{
                transformOrigin: `${ARM_PIVOT_X}% ${ARM_PIVOT_Y}%`,
                zIndex: 0
              }}
            />

            {/* Main robot body layer */}
            <img
              src={bodySrc}
              alt="Pavinvelan robot mascot"
              draggable={false}
              decoding="async"
              className="pointer-events-none relative h-full w-full select-none object-contain"
              style={{ zIndex: 1 }}
            />

            {/* Speech bubble popping on wave */}
            <motion.span
              animate={bubbleControls}
              initial={{ opacity: 0, scale: 0.4, y: 6 }}
              className="pointer-events-none absolute flex items-center gap-1 whitespace-nowrap rounded-full border border-sky-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-md"
              style={{
                left: '74%',
                top: '-4%',
                transformOrigin: 'bottom left',
                zIndex: 2
              }}
            >
              <span>Hi!</span>
              <span role="img" aria-label="wave">👋</span>
            </motion.span>
          </motion.button>
        </div>
      </div>

      {/* Front lower rim lip of hole overlapping the sinking robot for genuine 3D depth */}
      <motion.div
        animate={holeControls}
        initial={{ scaleX: 0, scaleY: 0, opacity: 0 }}
        style={{
          position: 'absolute',
          left: coords.holeCenterX - coords.holeW / 2,
          top: coords.holeCenterY,
          width: coords.holeW,
          height: coords.holeH / 2 + 1,
          borderRadius: '0 0 50% 50% / 0 0 100% 100%',
          borderBottom: '2px solid rgba(56, 189, 248, 0.55)',
          borderLeft: '1.5px solid rgba(15, 23, 42, 0.65)',
          borderRight: '1.5px solid rgba(15, 23, 42, 0.65)',
          transformOrigin: 'top center',
          zIndex: 3
        }}
      />
    </div>
  );
}

export default HeroRobot;
