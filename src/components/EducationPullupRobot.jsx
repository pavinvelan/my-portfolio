import { useEffect, useRef, useState } from 'react';

const SVG_W = 128;
const SVG_H = 136;
const BAR_Y = 38;
const DISPLAY_SCALE = 1.24;
const HAND_L = { x: 35, y: BAR_Y };
const HAND_R = { x: 93, y: BAR_Y };
const L1 = 15.5; // true chubby mascot upper-arm proportion
const L2 = 15.5; // true chubby mascot forearm proportion

// Larger body scaling matching true 384x341 mascot proportions with compact arms
const BODY_W = 114;
const BODY_H = Math.round(BODY_W * (341 / 384) * 10) / 10; // 101.2
const SCALE = BODY_W / 384;
const BODY_LEFT = 64 - 196 * SCALE; // center robot torso cleanly at x=64
const SHOULDER_DX_L = 164 * SCALE;
const SHOULDER_DX_R = 226 * SCALE;
const SHOULDER_DY = 178 * SCALE;

const RY_HANG = 11;  // bottom dead-hang (arms straight, face peering right below bar)
const RY_TOP = -13;  // top chin-over-bar (cyan eyes & smile clear cleanly above bar!)
const CYCLE_MS = 2350;
const PULLUP_REPS = 3;
const PULLUPS_MS = CYCLE_MS * PULLUP_REPS;
const WAVE_MS = 2500;
const VANISH_MS = 720;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

// 2-bone inverse kinematics solver: computes outward elbow position
function solveElbow(shoulder, hand, l1, l2, side) {
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const rawDist = Math.hypot(dx, dy);
  const maxDist = (l1 + l2) * 0.99;
  const minDist = Math.abs(l1 - l2) + 0.5;
  const d = Math.max(minDist, Math.min(maxDist, rawDist));

  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / (rawDist || 1);
  const uy = dy / (rawDist || 1);
  const midX = shoulder.x + a * ux;
  const midY = shoulder.y + a * uy;

  // Perpendicular outward direction (left elbow bends left, right elbow bends right)
  const px = -uy;
  const py = ux;
  const sign = side === 'left' ? (px < 0 ? 1 : -1) : (px > 0 ? 1 : -1);

  return {
    x: midX + sign * h * px,
    y: midY + sign * h * py
  };
}

function computePose(progress) {
  let lift = 0;
  let barFlex = 0;
  let showRep = false;
  let repOpacity = 0;

  if (progress < 0.14) {
    lift = 0;
    barFlex = 0.6;
  } else if (progress < 0.5) {
    const t = (progress - 0.14) / 0.36;
    lift = easeOutCubic(t);
    barFlex = 0.6 + Math.sin(t * Math.PI) * 2.2;
  } else if (progress < 0.66) {
    const t = (progress - 0.5) / 0.16;
    lift = 1 + Math.sin(t * Math.PI) * 0.04;
    barFlex = 1.2;
    showRep = true;
    repOpacity = t < 0.25 ? t / 0.25 : t > 0.72 ? (1 - t) / 0.28 : 1;
  } else if (progress < 0.96) {
    const t = (progress - 0.66) / 0.3;
    lift = 1 - easeInOutSine(t);
    barFlex = 0.6 + Math.sin(t * Math.PI) * 1.0;
  } else {
    lift = 0;
    barFlex = 0.5;
  }

  return { lift, barFlex, showRep, repOpacity };
}

function renderBoneImage(href, p1, p2, thickness, flipY, key) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const sx = (len / 64) * 1.06;
  const sy = (thickness / 96) * (flipY ? -1 : 1);

  return (
    <g
      key={key}
      transform={`translate(${mx.toFixed(2)} ${my.toFixed(2)}) rotate(${ang.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`}
    >
      <image href={href} x={-60} y={-48} width={120} height={96} preserveAspectRatio="none" />
    </g>
  );
}

function EducationPullupRobot() {
  const wrapRef = useRef(null);
  const [visible, setVisible] = useState(
    () => Boolean(typeof window !== 'undefined' && window.__projectsRobotArrived && !window.__educationRobotGone)
  );
  const [gone, setGone] = useState(
    () => Boolean(typeof window !== 'undefined' && window.__educationRobotGone)
  );
  const [pose, setPose] = useState({
    phase: 'pullups', // 'pullups' | 'wave' | 'vanish'
    ry: RY_HANG,
    sway: 0,
    pivotX: 64,
    barFlex: 0.6,
    repCount: 0,
    repOpacity: 0,
    repLift: 0,
    handR: { x: HAND_R.x, y: HAND_R.y },
    rightGrabbing: true,
    waveAngle: 0,
    byeOpacity: 0,
    byeLift: 0,
    bodyOpacity: 1,
    vanishY: 0,
    vanishScale: 1,
    puffProgress: 0
  });

  useEffect(() => {
    const onArrived = () => {
      if (!window.__educationRobotGone) setVisible(true);
    };
    window.addEventListener('projects-robot-arrived-education', onArrived);
    if (window.__projectsRobotArrived && !window.__educationRobotGone) setVisible(true);
    return () => window.removeEventListener('projects-robot-arrived-education', onArrived);
  }, []);

  useEffect(() => {
    if (!visible || gone) return undefined;
    const el = wrapRef.current;
    if (!el) return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduce) {
      setPose((prev) => ({ ...prev, ry: -1, sway: 0, barFlex: 1.0, repCount: 1, repOpacity: 0, repLift: 0 }));
      return undefined;
    }

    let inView = true;
    const io = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
    });
    io.observe(el);

    let raf = 0;
    let lastTs = performance.now();
    let activeMs = 0;

    const tick = (now) => {
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;

      if (inView && !document.hidden) {
        activeMs += dt;

        if (activeMs < PULLUPS_MS) {
          // Stage 1: Perform 3 crisp pull-ups
          const cycle = Math.floor(activeMs / CYCLE_MS);
          const progress = (activeMs % CYCLE_MS) / CYCLE_MS;
          const { lift, barFlex, showRep, repOpacity } = computePose(progress);
          const ry = RY_HANG + (RY_TOP - RY_HANG) * lift;
          const sway = Math.sin((activeMs / 1450) * Math.PI) * (1.7 - lift * 0.9);
          const repLift = showRep ? Math.max(0, (progress - 0.5) / 0.16) * 8 : 0;
          setPose({
            phase: 'pullups',
            ry,
            sway,
            pivotX: 64,
            barFlex,
            repCount: cycle + 1,
            repOpacity,
            repLift,
            handR: { x: HAND_R.x, y: HAND_R.y + barFlex * 0.65 },
            rightGrabbing: true,
            waveAngle: 0,
            byeOpacity: 0,
            byeLift: 0,
            bodyOpacity: 1,
            vanishY: 0,
            vanishScale: 1,
            puffProgress: 0
          });
        } else if (activeMs < PULLUPS_MS + WAVE_MS) {
          // Stage 2: Hang from left hand, release right hand & wave "Bye! 👋"
          const wt = (activeMs - PULLUPS_MS) / WAVE_MS; // 0 -> 1
          // Natural open-hand wave right beside his shoulder/helmet (comfortably inside IK reach!)
          const releaseT = Math.min(1, wt / 0.2);
          const releaseEase = easeOutCubic(releaseT);
          const waveRamp = wt < 0.18 ? 0 : wt < 0.28 ? (wt - 0.18) / 0.1 : wt > 0.84 ? Math.max(0, (1 - wt) / 0.16) : 1;
          const waveOsc = Math.sin(Math.max(0, wt - 0.18) * Math.PI * 6.5) * waveRamp;

          // Keep wrist comfortably within right-arm reach (shoulderR ~73,65) and clearly below/beside the bar
          const waveTargetX = 99 + waveOsc * 5.2;
          const waveTargetY = 53 - Math.abs(waveOsc) * 3.5;
          const handRx = HAND_R.x + (waveTargetX - HAND_R.x) * releaseEase;
          const handRy = HAND_R.y + (waveTargetY - HAND_R.y) * releaseEase;

          // Gentle natural gravity pendulum tilt hanging purely from left hand (HAND_L)
          const sway = -4.2 * releaseEase + waveOsc * 1.4;
          const barFlex = 0.55 + (1 - releaseEase) * 0.25;

          const byeOpacity =
            wt < 0.16 ? 0 : wt < 0.28 ? (wt - 0.16) / 0.12 : wt > 0.84 ? (1 - wt) / 0.16 : 1;
          const byeLift = wt > 0.16 ? Math.min(1, (wt - 0.16) / 0.68) * 3.5 : 0;

          setPose({
            phase: 'wave',
            ry: RY_HANG + releaseEase * 1.8,
            sway,
            pivotX: HAND_L.x,
            barFlex,
            repCount: PULLUP_REPS,
            repOpacity: 0,
            repLift: 0,
            handR: { x: handRx, y: handRy },
            rightGrabbing: releaseT < 0.18,
            waveAngle: waveOsc * 26,
            byeOpacity,
            byeLift,
            bodyOpacity: 1,
            vanishY: 0,
            vanishScale: 1,
            puffProgress: 0
          });
        } else if (activeMs < PULLUPS_MS + WAVE_MS + VANISH_MS) {
          // Stage 3: Release bar & disappear cleanly with soft sparkle puff
          const vt = (activeMs - PULLUPS_MS - WAVE_MS) / VANISH_MS; // 0 -> 1
          const vEase = easeOutCubic(vt);
          setPose({
            phase: 'vanish',
            ry: RY_HANG + 1.5,
            sway: -3.4 * (1 - vEase),
            pivotX: HAND_L.x,
            barFlex: 0.55 * (1 - vEase),
            repCount: PULLUP_REPS,
            repOpacity: 0,
            repLift: 0,
            handR: { x: 96, y: 54 },
            rightGrabbing: false,
            waveAngle: 0,
            byeOpacity: 0,
            byeLift: 5,
            bodyOpacity: Math.max(0, 1 - easeOutCubic(Math.min(1, vt / 0.78))),
            vanishY: vEase * 24,
            vanishScale: 1 - vEase * 0.12,
            puffProgress: vt
          });
        } else {
          // Stage 4: Gone permanently after waving bye
          if (typeof window !== 'undefined') {
            window.__educationRobotGone = true;
            window.dispatchEvent(new CustomEvent('education-robot-disappeared'));
          }
          setGone(true);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [visible, gone]);

  if (!visible || gone) return null;

  const shoulderL = { x: BODY_LEFT + SHOULDER_DX_L, y: pose.ry + SHOULDER_DY };
  const shoulderR = { x: BODY_LEFT + SHOULDER_DX_R, y: pose.ry + SHOULDER_DY };
  const handL = { x: HAND_L.x, y: HAND_L.y + pose.barFlex * 0.65 };
  const handR = pose.handR;

  const elbowL = solveElbow(shoulderL, handL, L1, L2, 'left');
  const elbowR = solveElbow(shoulderR, handR, L1, L2, 'right');

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 select-none"
      style={{
        width: SVG_W * DISPLAY_SCALE,
        height: SVG_H * DISPLAY_SCALE,
        marginTop: -BAR_Y * DISPLAY_SCALE
      }}
    >
      <svg
        width={SVG_W * DISPLAY_SCALE}
        height={SVG_H * DISPLAY_SCALE}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="overflow-visible"
        style={{ display: 'block' }}
      >
        <defs>
          <linearGradient id="barGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(148,163,184,0)" />
            <stop offset="20%" stopColor="#94a3b8" />
            <stop offset="50%" stopColor="#475569" />
            <stop offset="80%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="rgba(148,163,184,0)" />
          </linearGradient>
          <filter id="pullupShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#0f172a" floodOpacity="0.18" />
          </filter>
        </defs>

        {/* Robot arms & body rendered BEHIND the pull-up bar */}
        <g
          opacity={pose.bodyOpacity}
          transform={`translate(0 ${pose.vanishY.toFixed(2)}) translate(64 72) scale(${pose.vanishScale.toFixed(3)}) translate(-64 -72) rotate(${pose.sway.toFixed(2)} ${pose.pivotX} ${BAR_Y})`}
          filter="url(#pullupShadow)"
        >
          {/* Left arm (always gripping the bar during pull-ups & wave) */}
          {renderBoneImage('/robot-pullup-upper.png', shoulderL, elbowL, 14.5, false, 'upper-l')}
          <circle cx={elbowL.x} cy={elbowL.y} r="3.4" fill="#141d2c" />
          {renderBoneImage('/robot-pullup-forearm.png', elbowL, handL, 16.0, false, 'forearm-l')}

          {/* Right arm (releases bar & waves Bye!) */}
          {renderBoneImage('/robot-pullup-upper.png', shoulderR, elbowR, 14.5, true, 'upper-r')}
          <circle cx={elbowR.x} cy={elbowR.y} r="3.4" fill="#141d2c" />
          {renderBoneImage('/robot-pullup-forearm.png', elbowR, handR, 16.0, true, 'forearm-r')}

          {/* Crisp armless robot torso/head/legs moving smoothly up & down */}
          <image
            href="/robot-pullup-body.png"
            x={BODY_LEFT}
            y={pose.ry}
            width={BODY_W}
            height={BODY_H}
            preserveAspectRatio="xMidYMid meet"
          />

          {/* Open 3D-shaded mascot hand waving naturally once released from the pull-up bar */}
          {!pose.rightGrabbing && (
            <g transform={`translate(${handR.x.toFixed(2)} ${handR.y.toFixed(2)}) rotate(${(pose.waveAngle + 28).toFixed(1)})`}>
              {/* Soft palm base matching robot's dark slate-charcoal joints */}
              <ellipse cx="0" cy="-1.5" rx="4.6" ry="5.0" fill="#1e293b" stroke="#0f172a" strokeWidth="0.6" />
              {/* Spread rounded waving fingers */}
              <rect x="-4.4" y="-8.2" width="2.2" height="6.2" rx="1.1" transform="rotate(-18 -3.3 -4.5)" fill="#1e293b" stroke="#0f172a" strokeWidth="0.5" />
              <rect x="-1.9" y="-9.6" width="2.2" height="7.4" rx="1.1" transform="rotate(-4 -0.8 -5)" fill="#334155" stroke="#0f172a" strokeWidth="0.5" />
              <rect x="0.7" y="-9.2" width="2.2" height="7.1" rx="1.1" transform="rotate(9 1.8 -4.8)" fill="#1e293b" stroke="#0f172a" strokeWidth="0.5" />
              <rect x="3.0" y="-7.6" width="2.0" height="5.6" rx="1.0" transform="rotate(24 4 -4.2)" fill="#1e293b" stroke="#0f172a" strokeWidth="0.5" />
              {/* Opposable thumb */}
              <rect x="-6.4" y="-3.2" width="2.2" height="4.8" rx="1.1" transform="rotate(-48 -5.3 -1.2)" fill="#334155" stroke="#0f172a" strokeWidth="0.5" />
              {/* Subtle glossy cyan-white rim reflection matching robot shell */}
              <ellipse cx="-1.3" cy="-2.6" rx="1.5" ry="2.2" fill="rgba(186,230,253,0.22)" />
            </g>
          )}
        </g>

        {/* Elastic flexing bar kept strictly inside the left divider line */}
        <path
          d={`M 10 ${BAR_Y} Q 64 ${BAR_Y + pose.barFlex * 1.8} ${SVG_W - 10} ${BAR_Y}`}
          fill="none"
          stroke="url(#barGlow)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Real 3D dark charcoal clenched left fist wrapping over the FRONT of the bar */}
        {pose.phase !== 'vanish' && (
          <image
            href="/robot-pullup-fist.png"
            x={handL.x - 5.8}
            y={handL.y - 5.0}
            width={11.6}
            height={10.0}
            preserveAspectRatio="xMidYMid meet"
          />
        )}

        {/* Right clenched fist over the bar only while holding with both hands */}
        {pose.rightGrabbing && (
          <g transform={`translate(${handR.x.toFixed(2)} ${handR.y.toFixed(2)}) scale(-1 1)`}>
            <image
              href="/robot-pullup-fist.png"
              x={-5.8}
              y={-5.0}
              width={11.6}
              height={10.0}
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        )}

        {/* Effort / rep badge popping softly beside the helmet at the top of each pull-up */}
        {pose.repOpacity > 0.02 && (
          <g
            transform={`translate(108 ${Math.max(6, pose.ry + 22 - pose.repLift)})`}
            opacity={pose.repOpacity}
          >
            <rect
              x="-14"
              y="-10"
              width="28"
              height="18"
              rx="9"
              fill="#ffffff"
              stroke="#bae6fd"
              strokeWidth="1.2"
            />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill="#0284c7"
            >
              ×{pose.repCount}
            </text>
          </g>
        )}

        {/* Minimal crisp "Bye." speech bubble matching portfolio style */}
        {pose.byeOpacity > 0.02 && (
          <g
            transform={`translate(106 ${Math.max(4, 18 - pose.byeLift)})`}
            opacity={pose.byeOpacity}
          >
            {/* Subtle soft drop shadow */}
            <rect
              x="-20"
              y="-9.5"
              width="40"
              height="19"
              rx="9.5"
              fill="#0f172a"
              opacity="0.1"
              transform="translate(0 1.5)"
            />
            <path
              d="M -4 9.5 L -1 13.5 L 3 9.5 Z"
              fill="#ffffff"
              stroke="rgba(15,23,42,0.14)"
              strokeWidth="0.8"
            />
            <rect
              x="-20"
              y="-9.5"
              width="40"
              height="19"
              rx="9.5"
              fill="#ffffff"
              stroke="rgba(15,23,42,0.14)"
              strokeWidth="0.9"
            />
            <rect x="-5" y="8" width="9" height="2" fill="#ffffff" />
            <text
              x="0"
              y="3.2"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              letterSpacing="0.02em"
              fill="#0f172a"
            >
              Bye.
            </text>
          </g>
        )}

        {/* Subtle cyan sparkle puff when vanishing cleanly after waving */}
        {pose.phase === 'vanish' && pose.puffProgress > 0 && (
          <g opacity={Math.max(0, 1 - pose.puffProgress)}>
            <circle
              cx="64"
              cy="76"
              r={10 + pose.puffProgress * 34}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={Math.max(0.4, 2.2 * (1 - pose.puffProgress))}
            />
            <circle cx={42 - pose.puffProgress * 18} cy={62 - pose.puffProgress * 14} r="2.2" fill="#7dd3fc" />
            <circle cx={88 + pose.puffProgress * 16} cy={58 - pose.puffProgress * 16} r="2.0" fill="#38bdf8" />
            <circle cx={64 + pose.puffProgress * 6} cy={46 - pose.puffProgress * 18} r="2.2" fill="#bae6fd" />
            <circle cx={50 - pose.puffProgress * 10} cy={92 + pose.puffProgress * 10} r="1.8" fill="#7dd3fc" />
            <circle cx={78 + pose.puffProgress * 12} cy={90 + pose.puffProgress * 12} r="2.0" fill="#38bdf8" />
          </g>
        )}
      </svg>
    </div>
  );
}

export default EducationPullupRobot;
