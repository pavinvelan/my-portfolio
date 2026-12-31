import { useEffect, useMemo, useRef, useState } from 'react'
import { MdCheck, MdContentCopy, MdReplay } from 'react-icons/md'

const CODER_LINES = [
  [
    { text: 'const ', cls: 'text-purple-700 font-semibold' },
    { text: 'coder', cls: 'text-slate-900' },
    { text: ' = {', cls: 'text-slate-500' },
  ],
  [
    { text: '  name', cls: 'text-slate-900' },
    { text: ': ', cls: 'text-slate-500' },
    { text: "'PAVINVELAN S K'", cls: 'text-amber-700' },
    { text: ',', cls: 'text-slate-500' },
  ],
  [
    { text: '  skills', cls: 'text-slate-900' },
    { text: ': [', cls: 'text-slate-500' },
    { text: "'React.js'", cls: 'text-amber-700' },
    { text: ', ', cls: 'text-slate-500' },
    { text: "'C#'", cls: 'text-amber-700' },
    { text: ', ', cls: 'text-slate-500' },
    { text: "'ASP.NET Core'", cls: 'text-amber-700' },
    { text: ',', cls: 'text-slate-500' },
  ],
  [
    { text: '    ', cls: '' },
    { text: "'Clean Architecture'", cls: 'text-amber-700' },
    { text: ', ', cls: 'text-slate-500' },
    { text: "'REST APIs'", cls: 'text-amber-700' },
    { text: ', ', cls: 'text-slate-500' },
    { text: "'Entity Framework Core'", cls: 'text-amber-700' },
    { text: ',', cls: 'text-slate-500' },
  ],
  [
    { text: '    ', cls: '' },
    { text: "'PostgreSQL'", cls: 'text-amber-700' },
    { text: ', ', cls: 'text-slate-500' },
    { text: "'Python'", cls: 'text-amber-700' },
    { text: ', ', cls: 'text-slate-500' },
    { text: "'Machine Learning'", cls: 'text-amber-700' },
    { text: ',', cls: 'text-slate-500' },
  ],
  [
    { text: '    ', cls: '' },
    { text: "'IoT'", cls: 'text-amber-700' },
    { text: ', ', cls: 'text-slate-500' },
    { text: "'Docker'", cls: 'text-amber-700' },
    { text: ', ', cls: 'text-slate-500' },
    { text: "'Git'", cls: 'text-amber-700' },
    { text: '],', cls: 'text-slate-500' },
  ],
  [
    { text: '  hardWorker', cls: 'text-slate-900' },
    { text: ': ', cls: 'text-slate-500' },
    { text: 'true', cls: 'text-orange-600' },
    { text: ',', cls: 'text-slate-500' },
  ],
  [
    { text: '  quickLearner', cls: 'text-slate-900' },
    { text: ': ', cls: 'text-slate-500' },
    { text: 'true', cls: 'text-orange-600' },
    { text: ',', cls: 'text-slate-500' },
  ],
  [
    { text: '  problemSolver', cls: 'text-slate-900' },
    { text: ': ', cls: 'text-slate-500' },
    { text: 'true', cls: 'text-orange-600' },
    { text: ',', cls: 'text-slate-500' },
  ],
  [
    { text: '  hireable', cls: 'text-emerald-700 font-semibold' },
    { text: ': ', cls: 'text-slate-500' },
    { text: 'function', cls: 'text-purple-700' },
    { text: '() {', cls: 'text-slate-500' },
  ],
  [
    { text: '    return', cls: 'text-purple-700' },
    { text: ' (', cls: 'text-slate-500' },
  ],
  [
    { text: '      ', cls: '' },
    { text: 'this.', cls: 'text-cyan-700' },
    { text: 'hardWorker', cls: 'text-slate-900' },
    { text: ' &&', cls: 'text-slate-500' },
  ],
  [
    { text: '      ', cls: '' },
    { text: 'this.', cls: 'text-cyan-700' },
    { text: 'problemSolver', cls: 'text-slate-900' },
    { text: ' &&', cls: 'text-slate-500' },
  ],
  [
    { text: '      ', cls: '' },
    { text: 'this.', cls: 'text-cyan-700' },
    { text: 'skills.length', cls: 'text-slate-900' },
    { text: ' >= ', cls: 'text-slate-500' },
    { text: '5', cls: 'text-orange-600' },
  ],
  [{ text: '    );', cls: 'text-slate-500' }],
  [{ text: '  }', cls: 'text-slate-500' }],
  [{ text: '};', cls: 'text-slate-500' }],
]

const OUTPUT_LINE = [
  { text: '> coder.hireable()', cls: 'text-slate-500' },
  { text: '  → ', cls: 'text-slate-400' },
  { text: 'true', cls: 'text-emerald-600 font-semibold' },
]

function flattenLine(tokens) {
  return tokens.map((t) => t.text).join('')
}

function sliceTokens(tokens, maxChars) {
  let remaining = maxChars
  const out = []
  for (const token of tokens) {
    if (remaining <= 0) break
    if (token.text.length <= remaining) {
      out.push(token)
      remaining -= token.text.length
    } else {
      out.push({ text: token.text.slice(0, remaining), cls: token.cls })
      remaining = 0
    }
  }
  return out
}

export default function TerminalReplay({
  charDelay = 16,
  linePause = 45,
  className = '',
}) {
  const plainCode = useMemo(
    () => CODER_LINES.map(flattenLine).join('\n'),
    []
  )
  const lineLengths = useMemo(
    () => CODER_LINES.map((tokens) => flattenLine(tokens).length),
    []
  )
  const totalChars = useMemo(
    () => lineLengths.reduce((sum, len) => sum + len + 1, 0),
    [lineLengths]
  )

  const [typedCount, setTypedCount] = useState(0)
  const [runId, setRunId] = useState(0)
  const [copied, setCopied] = useState(false)
  const [glare, setGlare] = useState({ x: 30, y: 20, active: false })
  const copyTimerRef = useRef(null)

  const isDone = typedCount >= totalChars

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      setTypedCount(totalChars)
      return undefined
    }

    setTypedCount(0)
    let cancelled = false
    let current = 0
    let timer = null

    const getLineIndexForCount = (count) => {
      let acc = 0
      for (let i = 0; i < lineLengths.length; i++) {
        acc += lineLengths[i] + 1
        if (count < acc) return { lineIndex: i, isEndOfLine: count === acc - 1 }
      }
      return { lineIndex: lineLengths.length - 1, isEndOfLine: true }
    }

    const step = () => {
      if (cancelled) return
      current += 1
      setTypedCount(current)
      if (current >= totalChars) return
      const { isEndOfLine } = getLineIndexForCount(current)
      timer = setTimeout(step, isEndOfLine ? linePause : charDelay)
    }

    timer = setTimeout(step, 180)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [runId, totalChars, lineLengths, charDelay, linePause])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const handleReplay = () => {
    setRunId((prev) => prev + 1)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainCode)
      setCopied(true)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  // Compute visible slice of each line from typedCount
  let remaining = typedCount
  const renderedLines = CODER_LINES.map((tokens, i) => {
    const lineLen = lineLengths[i]
    const shown = Math.max(0, Math.min(lineLen, remaining))
    const isActiveLine = remaining >= 0 && remaining <= lineLen && !isDone
    remaining -= lineLen + 1
    return {
      key: i,
      tokens: sliceTokens(tokens, shown),
      visible: shown > 0 || isActiveLine,
      isActiveLine,
    }
  })

  const handlePointerMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 100
    const y = ((e.clientY - r.top) / r.height) * 100
    setGlare({ x, y, active: true })
  }

  return (
    <div className={`relative isolate ${className}`.trim()}>
      {/* Soft ambient pastel refraction orbs behind the window so Apple Liquid Glass visibly bends light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 -top-8 -z-10 h-56 w-56 rounded-full opacity-55 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(125,211,252,0.72) 0%, rgba(186,230,253,0) 72%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 top-16 -z-10 h-60 w-60 rounded-full opacity-50 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(196,181,253,0.68) 0%, rgba(221,214,254,0) 72%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 left-1/3 -z-10 h-52 w-56 rounded-full opacity-45 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(110,231,183,0.58) 0%, rgba(167,243,208,0) 72%)' }}
      />

      <div
        aria-label="Interactive code terminal replay"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setGlare((g) => ({ ...g, active: false }))}
        className="relative overflow-hidden rounded-[26px] text-slate-900"
        style={{
          background:
            'linear-gradient(145deg, rgba(255,255,255,0.68) 0%, rgba(248,250,252,0.48) 52%, rgba(241,245,249,0.58) 100%)',
          backdropFilter: 'blur(28px) saturate(185%)',
          WebkitBackdropFilter: 'blur(28px) saturate(185%)',
          border: '1px solid rgba(255,255,255,0.88)',
          boxShadow:
            '0 28px 64px -20px rgba(15,23,42,0.16), 0 8px 24px -10px rgba(15,23,42,0.08), 0 0 0 1px rgba(15,23,42,0.06), inset 0 1.5px 0 rgba(255,255,255,0.98), inset 0 -1px 0 rgba(255,255,255,0.58), inset 1.5px 0 0 rgba(255,255,255,0.75), inset -1px 0 0 rgba(255,255,255,0.45)'
        }}
      >
        {/* Subtle curved diagonal Apple specular sheen across the upper glass */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-75"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.18) 38%, rgba(255,255,255,0) 64%)'
          }}
        />

        {/* Cursor-tracking liquid glass light reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: glare.active ? 1 : 0,
            background: `radial-gradient(380px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.14) 38%, rgba(255,255,255,0) 70%)`
          }}
        />

        <div
          className="relative z-10 flex items-center justify-between px-5 lg:px-6 py-3.5"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.22) 100%)',
            borderBottom: '1px solid rgba(15,23,42,0.06)',
            boxShadow: 'inset 0 -1px 0 rgba(255,255,255,0.7)'
          }}
        >
          <div className="flex items-center space-x-2">
            <span className="h-3 w-3 rounded-full bg-gradient-to-b from-[#ff7a72] to-[#ff4d45] shadow-[inset_0_1px_1px_rgba(255,255,255,0.65),0_1px_2px_rgba(239,68,68,0.3)]" />
            <span className="h-3 w-3 rounded-full bg-gradient-to-b from-[#ffd35c] to-[#f5b301] shadow-[inset_0_1px_1px_rgba(255,255,255,0.7),0_1px_2px_rgba(245,158,11,0.3)]" />
            <span className="h-3 w-3 rounded-full bg-gradient-to-b from-[#5be37a] to-[#27c93f] shadow-[inset_0_1px_1px_rgba(255,255,255,0.65),0_1px_2px_rgba(16,185,129,0.28)]" />
            <span className="ml-3 rounded-full border border-white/70 bg-white/45 px-2.5 py-0.5 text-[11px] font-mono font-medium text-slate-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-md">
              coder.js
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay typing animation"
              title="Replay"
              className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/55 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_6px_rgba(15,23,42,0.06)] backdrop-blur-md hover:bg-white/80 hover:text-slate-900 transition-all"
            >
              <MdReplay size={14} />
              <span className="hidden sm:inline">Replay</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy code"
              title="Copy code"
              className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/55 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_6px_rgba(15,23,42,0.06)] backdrop-blur-md hover:bg-white/80 hover:text-slate-900 transition-all"
            >
              {copied ? <MdCheck size={14} className="text-emerald-600" /> : <MdContentCopy size={14} />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 overflow-x-auto px-3.5 sm:px-5 lg:px-8 py-4 sm:py-5 lg:py-7 min-h-[260px] sm:min-h-[340px]">
          <pre className="m-0 font-mono text-[11px] sm:text-xs md:text-sm leading-relaxed">
            <code>
              {renderedLines.map((line) => (
                <div key={line.key} className={line.visible ? 'whitespace-pre' : 'h-[1.625em]'}>
                  {line.tokens.map((token, idx) => (
                    <span key={idx} className={token.cls}>
                      {token.text}
                    </span>
                  ))}
                  {line.isActiveLine && (
                    <span
                      aria-hidden="true"
                      className="inline-block w-[2px] h-[1.1em] align-[-0.18em] ml-[1px] bg-slate-900 animate-pulse"
                    />
                  )}
                </div>
              ))}
            </code>
          </pre>

          <div
            className={`mt-4 pt-3 font-mono text-xs md:text-sm transition-opacity duration-300 ${
              isDone ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              borderTop: '1px solid rgba(15,23,42,0.07)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.75)'
            }}
            aria-hidden={!isDone}
          >
            {OUTPUT_LINE.map((token, idx) => (
              <span key={idx} className={token.cls}>
                {token.text}
              </span>
            ))}
            {isDone && (
              <span
                aria-hidden="true"
                className="inline-block w-[2px] h-[1.1em] align-[-0.18em] ml-1.5 bg-emerald-600 animate-pulse"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
