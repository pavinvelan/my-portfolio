import { useEffect, useRef } from 'react';

const CARD_GAP = 22;

function normalizeOffset(offset, totalWidth) {
  let o = ((offset % totalWidth) + totalWidth) % totalWidth;
  if (o > totalWidth / 2) o -= totalWidth;
  return o;
}

function ConcaveCarousel({
  items = [],
  cardWidth = 176,
  cardHeight = 196,
  gap = CARD_GAP,
  speed = 46, // px per second auto-scroll
  curvature = 0.92, // 0 = flat, ~1 = strong concave gallery curve wrapping around viewer
  perspective = 920,
  pauseOnHover = true,
  className = ''
}) {
  const stageRef = useRef(null);
  const itemRefs = useRef([]);
  const stateRef = useRef({
    scroll: 0,
    velocity: 0,
    hovered: false,
    dragging: false,
    dragStartX: 0,
    dragStartScroll: 0,
    lastX: 0,
    lastTime: 0,
    inView: true,
    enteredOnce: new Set(),
    completedOnce: new Set()
  });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !items.length) return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    // Compute cumulative slot center offsets so custom-width items (like the pusher robot) space evenly
    const widths = items.map((item) => item.width ?? cardWidth);
    let cursor = 0;
    const centers = widths.map((w) => {
      const c = cursor + w / 2;
      cursor += w + gap;
      return c;
    });
    const totalWidth = cursor;
    let raf = 0;
    let lastTs = 0;

    const applyTransforms = () => {
      const stageWidth = stage.clientWidth || 1000;
      // Cylinder radius proportional to viewport width so curvature feels consistent on mobile & desktop
      const radius = Math.max(460, stageWidth * 0.72) / Math.max(0.25, curvature);
      const maxVisibleAngle = Math.min(1.18, (stageWidth * 0.62) / radius + 0.25);

      let retiredDelta = 0;
      const retiredCallbacks = [];

      items.forEach((item, idx) => {
        const el = itemRefs.current[idx];
        if (!el) return;

        const raw = centers[idx] - stateRef.current.scroll;
        const xArc = normalizeOffset(raw, totalWidth);
        const theta = xArc / radius;
        const absTheta = Math.abs(theta);
        const screenX = radius * Math.sin(Math.min(absTheta, Math.PI / 2)) * (xArc < 0 ? -1 : 1);
        const pastLeftEdge = xArc < 0 && (screenX < -(stageWidth * 0.5 + 48) || absTheta > maxVisibleAngle - 0.08);

        // One-shot item (e.g., pusher robot): retire permanently the moment it leaves the left edge
        if (item.once) {
          const itemKey = item.key ?? idx;
          if (stateRef.current.completedOnce.has(itemKey)) {
            el.style.visibility = 'hidden';
            if (item.waveOnCenter) el.classList.remove('is-waving');
            return;
          }
          if (absTheta < maxVisibleAngle - 0.1 && Math.abs(screenX) < stageWidth * 0.48) {
            stateRef.current.enteredOnce.add(itemKey);
          } else if (stateRef.current.enteredOnce.has(itemKey) && pastLeftEdge) {
            stateRef.current.completedOnce.add(itemKey);
            el.style.visibility = 'hidden';
            if (item.waveOnCenter) el.classList.remove('is-waving');
            retiredDelta += widths[idx] + gap;
            if (item.onPassComplete) retiredCallbacks.push(item.onPassComplete);
            return;
          }
        }

        if (absTheta > maxVisibleAngle + 0.18) {
          el.style.visibility = 'hidden';
          if (item.waveOnCenter) el.classList.remove('is-waving');
          return;
        }

        // Toggle waving class when the pusher robot enters the viewer's center zone
        if (item.waveOnCenter) {
          const isInCenter = xArc > -240 && xArc < 220;
          el.classList.toggle('is-waving', isInCenter);
        }

        // Concave cylindrical wall curving INWARD toward the viewer
        const x = radius * Math.sin(theta);
        const z = radius * (1 - Math.cos(theta)) * 0.95;
        const rotateYDeg = (-theta * 180) / Math.PI;
        const fade = absTheta > maxVisibleAngle - 0.24
          ? Math.max(0, 1 - (absTheta - (maxVisibleAngle - 0.24)) / 0.34)
          : 1;

        el.style.visibility = 'visible';
        el.style.opacity = fade.toFixed(3);
        el.style.zIndex = String(item.waveOnCenter ? 160 + Math.round(absTheta * 40) : Math.round(100 + absTheta * 40));
        el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, 0px, ${z.toFixed(2)}px) rotateY(${rotateYDeg.toFixed(2)}deg)`;
      });

      if (retiredDelta) {
        // Compensate scroll after laying out current frame so visible cards stay pixel-locked
        stateRef.current.scroll -= retiredDelta;
        retiredCallbacks.forEach((cb) => cb());
      }
    };

    const tick = (ts) => {
      const s = stateRef.current;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 1 / 60;
      lastTs = ts;

      if (s.inView && !document.hidden) {
        if (!s.dragging) {
          if (Math.abs(s.velocity) > 0.5) {
            s.scroll += s.velocity * dt;
            s.velocity *= Math.pow(0.06, dt); // smooth friction inertia
          } else {
            s.velocity = 0;
            if (!reduce && !(pauseOnHover && s.hovered)) {
              s.scroll += speed * dt;
            }
          }
        }
        applyTransforms();
      }

      raf = requestAnimationFrame(tick);
    };

    const onPointerDown = (e) => {
      if (e.button > 0) return;
      const s = stateRef.current;
      s.dragging = true;
      s.velocity = 0;
      s.dragStartX = e.clientX;
      s.dragStartScroll = s.scroll;
      s.lastX = e.clientX;
      s.lastTime = performance.now();
      stage.style.cursor = 'grabbing';
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        // ignore if pointer capture unsupported
      }
    };

    const onPointerMove = (e) => {
      const s = stateRef.current;
      if (!s.dragging) return;
      const now = performance.now();
      const dx = e.clientX - s.dragStartX;
      s.scroll = s.dragStartScroll - dx;
      const dt = Math.max(8, now - s.lastTime) / 1000;
      s.velocity = -(e.clientX - s.lastX) / dt;
      s.lastX = e.clientX;
      s.lastTime = now;
      applyTransforms();
    };

    const onPointerUp = (e) => {
      const s = stateRef.current;
      if (!s.dragging) return;
      s.dragging = false;
      stage.style.cursor = 'grab';
      try {
        if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onEnter = () => {
      stateRef.current.hovered = true;
    };
    const onLeave = () => {
      stateRef.current.hovered = false;
    };

    const io = new IntersectionObserver((entries) => {
      const visible = entries.some((entry) => entry.isIntersecting);
      stateRef.current.inView = visible;
      if (!visible) {
        const entry = entries[entries.length - 1];
        // If user scrolled down past Skills after seeing the once-item, finish its handoff
        if (entry && entry.boundingClientRect.top < 0) {
          items.forEach((item, idx) => {
            if (!item.once) return;
            const itemKey = item.key ?? idx;
            if (stateRef.current.enteredOnce.has(itemKey) && !stateRef.current.completedOnce.has(itemKey)) {
              stateRef.current.completedOnce.add(itemKey);
              stateRef.current.scroll -= widths[idx] + gap;
              item.onPassComplete?.();
            }
          });
        }
      }
    });
    io.observe(stage);

    const ro = new ResizeObserver(applyTransforms);
    ro.observe(stage);

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);
    stage.addEventListener('pointerenter', onEnter);
    stage.addEventListener('pointerleave', onLeave);

    applyTransforms();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerUp);
      stage.removeEventListener('pointerenter', onEnter);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, [items, cardWidth, gap, speed, curvature, pauseOnHover]);

  return (
    <div
      ref={stageRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Skills gallery"
      className={`relative w-full select-none overflow-hidden ${className}`}
      style={{
        height: cardHeight + 110,
        perspective: `${perspective}px`,
        perspectiveOrigin: '50% 50%',
        cursor: 'grab',
        touchAction: 'pan-y'
      }}
    >
      {items.map((item, idx) => (
        <div
          key={item.key ?? idx}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          className="absolute left-1/2 top-1/2 will-change-transform"
          style={{
            width: item.width ?? cardWidth,
            height: cardHeight,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden'
          }}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}

export default ConcaveCarousel;
