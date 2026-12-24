import React, { useEffect, useRef } from 'react';
import { Renderer, Program, Mesh, Triangle } from 'ogl';
import { createFrameLoop } from './LiquidGradient';

const UniverseTheme: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  const ctnDom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctn = ctnDom.current;
    if (!ctn) return;

    let renderer: Renderer;
    try {
      renderer = new Renderer({ alpha: true, dpr: Math.min(window.devicePixelRatio || 1, 1.5) });
      if (!renderer.gl) return;
    } catch {
      return;
    }
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 1);

    const geometry = new Triangle(gl);

    const program = new Program(gl, {
      vertex: `
        attribute vec2 uv;
        attribute vec2 position;
        void main() {
          gl_Position = vec4(position, 0, 1);
        }
      `,
      fragment: `
        precision highp float;

        uniform vec2 iResolution;
        uniform float iTime;

        vec3 hash( vec3 p ) {
          p = vec3( dot(p,vec3(127.1,311.7, 74.7)),
                    dot(p,vec3(269.5,183.3,246.1)),
                    dot(p,vec3(113.5,271.9,124.6)));
          return -1.0 + 2.0*fract(sin(p)*43758.5453123);
        }

        float noise( in vec3 p ) {
          vec3 i = floor( p );
          vec3 f = fract( p );
          vec3 u = f*f*(3.0-2.0*f);
          return mix( mix( mix( dot( hash( i + vec3(0.0,0.0,0.0) ), f - vec3(0.0,0.0,0.0) ),
                              dot( hash( i + vec3(1.0,0.0,0.0) ), f - vec3(1.0,0.0,0.0) ), u.x),
                         mix( dot( hash( i + vec3(0.0,1.0,0.0) ), f - vec3(0.0,1.0,0.0) ),
                              dot( hash( i + vec3(1.0,1.0,0.0) ), f - vec3(1.0,1.0,0.0) ), u.x), u.y),
                    mix( mix( dot( hash( i + vec3(0.0,0.0,1.0) ), f - vec3(0.0,0.0,1.0) ),
                              dot( hash( i + vec3(1.0,0.0,1.0) ), f - vec3(1.0,0.0,1.0) ), u.x),
                         mix( dot( hash( i + vec3(0.0,1.0,1.0) ), f - vec3(0.0,1.0,1.0) ),
                              dot( hash( i + vec3(1.0,1.0,1.0) ), f - vec3(1.0,1.0,1.0) ), u.x), u.y), u.z );
        }

        void main() {
          vec2 uv = gl_FragCoord.xy / iResolution.xy;
          vec3 stars_direction = normalize(vec3(uv * 2.0 - 1.0, 1.0));
          float stars_threshold = 8.0;
          float stars_exposure = 200.0;
          float stars = pow(clamp(noise(stars_direction * 200.0), 0.0, 1.0), stars_threshold) * stars_exposure;
          stars *= mix(0.4, 1.4, noise(stars_direction * 100.0 + vec3(iTime)));
          gl_FragColor = vec4(vec3(stars), 1.0);
        }
      `,
      uniforms: {
        iTime: { value: 0 },
        iResolution: { value: [gl.canvas.width, gl.canvas.height] },
      },
    });

    const mesh = new Mesh(gl, { geometry, program });

    const resize = () => {
      renderer.setSize(ctn.offsetWidth || 1, ctn.offsetHeight || 1);
      program.uniforms.iResolution.value = [gl.canvas.width, gl.canvas.height];
    };
    resize();
    ctn.appendChild(gl.canvas);

    const loop = createFrameLoop((time) => {
      program.uniforms.iTime.value = time * 2;
      renderer.render({ scene: mesh });
    });
    const observer = new ResizeObserver(() => {
      resize();
      loop.redraw();
    });
    observer.observe(ctn);
    const onLost = (event: Event) => {
      event.preventDefault();
      loop.dispose();
      gl.canvas.style.display = 'none';
    };
    gl.canvas.addEventListener('webglcontextlost', onLost);

    return () => {
      gl.canvas.removeEventListener('webglcontextlost', onLost);
      loop.dispose();
      observer.disconnect();
      geometry.remove();
      program.remove();
      gl.canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return (
    <div className="w-full h-full relative" style={{ background: 'radial-gradient(ellipse at 50% 40%, #0b1020, #000 70%)' }}>
      <div ref={ctnDom} className="w-full h-full" />
      <div style={{
            position: 'absolute', 
            bottom: '10px', 
            right: '15px', 
            fontSize: '11px', 
            fontFamily: 'monospace',
            color: 'rgba(255,255,255,0.7)',
            pointerEvents: 'none',
            textAlign: 'right',
            zIndex: 20
        }}>
            Built by <span style={{fontWeight: 'bold'}}>Flávio Aquila</span>
      </div>
    </div>
  );
};

export default UniverseTheme;
