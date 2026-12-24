import React, { useEffect, useRef, useState } from 'react';
import { Renderer, Program, Mesh, Triangle } from 'ogl';

export type LiquidVariant = 'magma' | 'arctic' | 'candy' | 'ocean' | 'glass';

export function createFrameLoop(draw: (time: number, delta: number) => void) {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0;
  let last = 0;
  let time = 8;
  let disposed = false;

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const tick = (now: number) => {
    const delta = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    time += delta;
    draw(time, delta);
    raf = query.matches || document.hidden ? 0 : requestAnimationFrame(tick);
  };
  const start = () => {
    if (disposed || raf || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    stop();
    start();
  };

  document.addEventListener('visibilitychange', sync);
  query.addEventListener('change', sync);
  start();

  return {
    redraw: () => {
      if (!disposed && !raf) draw(time, 0);
    },
    dispose: () => {
      disposed = true;
      stop();
      document.removeEventListener('visibilitychange', sync);
      query.removeEventListener('change', sync);
    },
  };
}

const VERTEX = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const HEADER = `
precision highp float;
uniform float uTime;
uniform vec2 uResolution;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= 0.5;
  }
  return v;
}
`;

const FOOTER = `
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 p = vec2((uv.x - 0.5) * uResolution.x / uResolution.y, uv.y - 0.5);
  vec3 color = scene(uv, p, uTime);
  color *= 1.0 - 0.25 * smoothstep(0.45, 1.15, length(p));
  color += (hash(gl_FragCoord.xy) - 0.5) / 128.0;
  gl_FragColor = vec4(color, 1.0);
}
`;

const SCENES: Record<LiquidVariant, string> = {
  magma: `
vec3 scene(vec2 uv, vec2 p, float t) {
  vec2 s = p * 2.2;
  vec2 q = vec2(fbm(s + vec2(0.0, -t * 0.07)), fbm(s + vec2(5.2, 1.3) - t * 0.04));
  vec2 r = vec2(fbm(s + 2.5 * q + vec2(1.7, 9.2) - vec2(0.0, t * 0.09)), fbm(s + 2.5 * q + vec2(8.3, 2.8)));
  float n = fbm(s + 2.8 * r);
  float rise = pow(1.0 - clamp(uv.y, 0.0, 1.0), 1.7);
  float heat = rise * (0.35 + 1.5 * smoothstep(0.25, 0.8, n));
  float vein = pow(1.0 - abs(2.0 * fbm(s * 1.4 + 3.0 * r) - 1.0), 8.0) * rise;
  vec3 color = vec3(0.012, 0.004, 0.003);
  color = mix(color, vec3(0.486, 0.176, 0.071), smoothstep(0.05, 0.6, heat));
  color = mix(color, vec3(0.961, 0.341, 0.008), smoothstep(0.55, 1.15, heat));
  color += vec3(1.0, 0.55, 0.12) * vein * 0.45;
  return color;
}
`,
  arctic: `
vec3 scene(vec2 uv, vec2 p, float t) {
  vec3 color = mix(vec3(0.008, 0.035, 0.085), vec3(0.004, 0.012, 0.035), uv.y);
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float sway = fbm(vec2(p.x * 1.1 + k * 3.7, t * 0.05 + k)) - 0.5;
    float base = 0.42 + k * 0.13 + sway * 0.55 + 0.07 * sin(p.x * 2.3 + t * 0.16 + k * 2.0);
    float d = uv.y - base;
    float curtain = smoothstep(-0.035, 0.015, d) * exp(-max(d, 0.0) * (4.2 - k * 0.6));
    float rays = 0.45 + 0.8 * fbm(vec2(p.x * 11.0 + sway * 7.0 + k * 9.0, t * 0.1));
    vec3 tint = mix(vec3(0.224, 0.824, 0.29), vec3(0.118, 0.565, 1.0), clamp(d * 3.2 + k * 0.28, 0.0, 1.0));
    color += tint * curtain * rays * (0.5 - k * 0.1);
  }
  return color;
}
`,
  candy: `
float height(vec2 p, float t) {
  vec2 w = vec2(noise(p * 1.3 + t * 0.035), noise(p * 1.3 + vec2(4.0, 2.0) - t * 0.03));
  return 0.8 * sin((p.x * 0.9 + p.y * 1.4) * 5.6 + w.x * 3.2 + t * 0.14) + 0.3 * sin((p.x - p.y * 0.6) * 3.0 + w.y * 2.6 - t * 0.1);
}
vec3 scene(vec2 uv, vec2 p, float t) {
  float e = 0.012;
  float h = height(p, t);
  vec3 n = normalize(vec3(h - height(p + vec2(e, 0.0), t), h - height(p + vec2(0.0, e), t), e * 4.0));
  vec3 light = normalize(vec3(-0.5, 0.65, 0.6));
  float diffuse = clamp(dot(n, light), 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 40.0);
  float band = p.x * 0.75 - p.y * 0.35 + 0.35 * (noise(p * 1.2 + vec2(t * 0.02, 3.0)) - 0.5) + 0.08 * h;
  vec3 tint = mix(vec3(0.66, 0.45, 0.98), vec3(0.96, 0.46, 0.93), smoothstep(-0.42, -0.02, band));
  tint = mix(tint, vec3(0.38, 0.9, 0.62), smoothstep(0.1, 0.5, band));
  float fold = smoothstep(-0.9, 1.0, h);
  vec3 color = tint * (0.16 + 0.42 * diffuse + 0.26 * fold * fold) + vec3(1.0, 0.95, 1.0) * spec * 0.35;
  color *= mix(0.7, 1.05, smoothstep(0.1, 0.75, length(p * vec2(0.8, 1.1))));
  return color;
}
`,
  ocean: `
vec3 scene(vec2 uv, vec2 p, float t) {
  vec3 color = mix(vec3(0.06, 0.16, 0.4), vec3(0.012, 0.04, 0.13), smoothstep(0.35, 1.0, uv.y));
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    float level = 0.72 - k * 0.15;
    float wave = level + 0.055 * sin(p.x * (2.0 + k * 0.45) + t * (0.16 + k * 0.035) + k * 1.9) + 0.09 * (fbm(vec2(p.x * 1.4 + k * 5.0 - t * 0.04, t * 0.03)) - 0.5);
    float d = wave - uv.y;
    float fill = smoothstep(-0.003, 0.003, d);
    vec3 top = mix(vec3(0.055, 0.647, 0.914), vec3(0.118, 0.227, 0.541), k / 4.0) * (0.78 - k * 0.07);
    vec3 body = mix(top, vec3(0.012, 0.05, 0.17), smoothstep(0.0, 0.3, d));
    color = mix(color, body, fill * 0.9);
    color += vec3(0.133, 0.827, 0.933) * exp(-abs(d) * 160.0) * (0.3 - k * 0.035);
  }
  return color;
}
`,
  glass: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float ribs = 22.0;
  float cell = fract(p.x * ribs * 0.5);
  float bend = (cell - 0.5);
  vec2 q = p + vec2(bend * 0.16, 0.0);
  vec2 a = vec2(sin(t * 0.09) * 0.55, cos(t * 0.07) * 0.22 + 0.12);
  vec2 b = vec2(cos(t * 0.06 + 2.0) * 0.6, sin(t * 0.08) * 0.25 - 0.22);
  float glowA = exp(-dot((q - a) * vec2(1.6, 1.0), (q - a) * vec2(1.6, 1.0)) * 5.0);
  float glowB = exp(-dot((q - b) * vec2(1.2, 1.5), (q - b) * vec2(1.2, 1.5)) * 6.0);
  float mist = fbm(q * 1.6 + vec2(t * 0.025, 0.0));
  vec3 color = mix(vec3(0.055, 0.068, 0.088), vec3(0.14, 0.165, 0.2), mist);
  color += vec3(0.886, 0.91, 0.941) * glowA * 0.34;
  color += vec3(0.58, 0.639, 0.722) * glowB * 0.36;
  float shade = 0.74 + 0.26 * sin(cell * 3.14159265);
  color *= shade;
  color += vec3(0.8, 0.84, 0.9) * pow(1.0 - abs(cell - 0.18) * 2.0, 18.0) * step(abs(cell - 0.18), 0.5) * (0.04 + 0.2 * (glowA + glowB));
  return color;
}
`,
};

const LiquidGradient: React.FC<{ variant: LiquidVariant; fallback: string }> = ({ variant, fallback }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    setLost(false);

    let renderer: Renderer;
    try {
      renderer = new Renderer({ dpr: 1, alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
      if (!renderer.gl) throw new Error('webgl');
    } catch {
      setLost(true);
      return;
    }

    const gl = renderer.gl;
    const canvas = gl.canvas as HTMLCanvasElement;
    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX,
      fragment: HEADER + SCENES[variant] + FOOTER,
      uniforms: { uTime: { value: 0 }, uResolution: { value: [1, 1] } },
      depthTest: false,
      depthWrite: false,
    });
    if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
      setLost(true);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return;
    }
    const mesh = new Mesh(gl, { geometry, program });

    let disposed = false;
    const onLost = (event: Event) => {
      event.preventDefault();
      if (disposed) return;
      loop.dispose();
      canvas.style.display = 'none';
      setLost(true);
    };

    const resize = () => {
      const width = container.clientWidth || 1;
      const height = container.clientHeight || 1;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6;
      renderer.setSize(Math.round(width * scale), Math.round(height * scale));
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      program.uniforms.uResolution.value = [canvas.width, canvas.height];
    };

    resize();
    container.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', onLost);
    const loop = createFrameLoop((time) => {
      program.uniforms.uTime.value = time;
      renderer.render({ scene: mesh });
    });
    const observer = new ResizeObserver(() => {
      resize();
      loop.redraw();
    });
    observer.observe(container);

    return () => {
      disposed = true;
      loop.dispose();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      geometry.remove();
      program.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, [variant]);

  return (
    <div className="w-full h-full absolute inset-0 overflow-hidden" style={{ background: fallback }} data-fallback={lost || undefined} aria-hidden="true">
      <div ref={ref} className="w-full h-full" />
    </div>
  );
};

export default LiquidGradient;
