"use client";
import { useEffect, useRef } from 'react';
import { Renderer, Geometry, Program, Mesh, Vec2, Color } from 'ogl';

const VERTEX_SHADER = `
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0, 1);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec3 uBaseColor;
  uniform vec3 uVaporColor;
  uniform float uSpeed;
  uniform float uSwirl;
  uniform float uIntensity;

  varying vec2 vUv;

  // --- Simplex Noise ---
  vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy) );
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m; m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 a0 = x - floor(x + 0.5);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    vec2 uv = vUv;
    float ratio = uResolution.x / max(uResolution.y, 1.0);
    vec2 pos = vec2(uv.x * ratio, uv.y);

    float t = uTime * uSpeed * 0.2;

    // --- SMOKY SWIRL MATH ---
    float angle = snoise(pos * 0.5 + t) * uSwirl;
    float ca = cos(angle);
    float sa = sin(angle);
    vec2 warpedPos = pos * mat2(ca, -sa, sa, ca);

    // --- MULTI-LAYERED SMOKE ---
    float n1 = snoise(warpedPos - t);
    float n2 = snoise(warpedPos * 2.1 + n1 + (t * 0.5));
    float n3 = snoise(warpedPos * 4.0 - n2);

    // --- EROSION / SILK FOLD MASK ---
    float folds = smoothstep(-0.08, 0.48, n2 * n3);
    float drift = smoothstep(-0.4, 0.6, n1) * 0.3;
    float smokeMask = clamp(folds + drift, 0.0, 1.0);

    // Gentle fade at top and bottom edges
    smokeMask *= 0.65 + 0.35 * (smoothstep(0.0, 0.22, uv.y) * smoothstep(1.0, 0.78, uv.y));

    // --- RICHER SILKY SHADE ---
    vec3 color = mix(uBaseColor, uVaporColor, smokeMask * 0.58);

    // --- CREST HIGHLIGHT (separate from shadow folds for silky depth) ---
    float sheen = pow(max(0.0, n2 * -n3), 3.0) * uIntensity * 0.3;
    color = mix(color, vec3(0.98, 0.99, 1.0), clamp(sheen, 0.0, 0.55));

    // Subtle film grain for tactile texture
    float grain = (fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.015;
    color += grain;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// Render the soft silk shader at half resolution and ~30fps for smooth low-GPU playback
const RENDER_SCALE = 0.5;
const TARGET_FRAME_MS = 1000 / 30;

const CarbonVapor = ({
    baseColor = "#eef2f6",
    vaporColor = "#64748b",
    speed = 0.5,
    swirl = 2.0,
    intensity = 1.2,
}) => {
    const containerRef = useRef(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let renderer;
        try {
            renderer = new Renderer({
                alpha: false,
                antialias: false,
                dpr: RENDER_SCALE,
                powerPreference: 'low-power',
            });
        } catch {
            return;
        }

        const gl = renderer.gl;
        gl.canvas.style.width = '100%';
        gl.canvas.style.height = '100%';
        gl.canvas.style.display = 'block';
        container.appendChild(gl.canvas);

        const geometry = new Geometry(gl, {
            position: { size: 2, data: new Float32Array([-1, -1, 3, -1, -1, 3]) },
            uv: { size: 2, data: new Float32Array([0, 0, 2, 0, 0, 2]) },
        });

        const program = new Program(gl, {
            vertex: VERTEX_SHADER,
            fragment: FRAGMENT_SHADER,
            uniforms: {
                uTime: { value: 0 },
                uResolution: { value: new Vec2(window.innerWidth, window.innerHeight) },
                uBaseColor: { value: new Color(baseColor) },
                uVaporColor: { value: new Color(vaporColor) },
                uSpeed: { value: speed },
                uSwirl: { value: swirl },
                uIntensity: { value: intensity },
            },
        });

        const mesh = new Mesh(gl, { geometry, program });

        const renderFrame = (timeSec) => {
            program.uniforms.uTime.value = timeSec;
            renderer.render({ scene: mesh });
        };

        const resize = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            renderer.setSize(w, h);
            gl.canvas.style.width = '100%';
            gl.canvas.style.height = '100%';
            program.uniforms.uResolution.value.set(w, h);
            renderFrame(program.uniforms.uTime.value);
        };
        window.addEventListener('resize', resize, { passive: true });
        resize();

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        if (prefersReducedMotion) {
            renderFrame(0);
            return () => {
                window.removeEventListener('resize', resize);
                gl.getExtension('WEBGL_lose_context')?.loseContext();
                if (container.contains(gl.canvas)) container.removeChild(gl.canvas);
            };
        }

        let requestId = null;
        let lastFrameTs = 0;

        const update = (t) => {
            if (document.hidden) {
                requestId = null;
                return;
            }
            requestId = requestAnimationFrame(update);
            if (t - lastFrameTs < TARGET_FRAME_MS) return;
            lastFrameTs = t;
            renderFrame(t * 0.001);
        };

        const onVisibilityChange = () => {
            if (document.hidden) {
                if (requestId !== null) {
                    cancelAnimationFrame(requestId);
                    requestId = null;
                }
            } else if (requestId === null) {
                lastFrameTs = 0;
                requestId = requestAnimationFrame(update);
            }
        };

        document.addEventListener('visibilitychange', onVisibilityChange);
        requestId = requestAnimationFrame(update);

        return () => {
            window.removeEventListener('resize', resize);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            if (requestId !== null) cancelAnimationFrame(requestId);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
            if (container.contains(gl.canvas)) container.removeChild(gl.canvas);
        };
    }, [baseColor, vaporColor, speed, swirl, intensity]);

    return (
        <div
            ref={containerRef}
            className="fixed inset-0 w-full h-full pointer-events-none -z-10"
            style={{ backgroundColor: baseColor, contain: 'strict' }}
        />
    );
};

export default CarbonVapor;
