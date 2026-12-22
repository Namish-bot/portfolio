/**
 * The wall behind the sculpture: hand-trowelled plaster in the current ground
 * colour, lit from the upper left, with the sculpture's shadow falling on it.
 * Injected into ShadowMaterial so three still supplies the shadow term.
 */
export const plasterHead = /* glsl */ `
  uniform vec3 uGround;
  uniform float uScroll;
  varying vec2 vWall;

  float pHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float pNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(pHash(i), pHash(i + vec2(1, 0)), f.x),
               mix(pHash(i + vec2(0, 1)), pHash(i + vec2(1, 1)), f.x), f.y);
  }
  // Long shallow strokes at two angles, then grit.
  float plaster(vec2 p) {
    vec2 a = vec2(p.x * 0.92 + p.y * 0.39, p.y * 0.92 - p.x * 0.39);
    vec2 b = vec2(p.x * 0.80 - p.y * 0.60, p.y * 0.80 + p.x * 0.60);
    return pNoise(a * vec2(0.55, 2.1)) * 0.5
         + pNoise(b * vec2(1.3, 4.6)) * 0.27
         + pNoise(p * 9.0) * 0.13 + pNoise(p * 27.0) * 0.10;
  }
`;

export const plasterBody = /* glsl */ `
  vec2 wp = vWall + vec2(0.0, -uScroll * 2.2);
  float h0 = plaster(wp);
  float lit = plaster(wp + vec2(-0.035, 0.035)) - h0;
  float pool = 1.0 - smoothstep(0.0, 11.0, length(vWall - vec2(-2.0, 2.5)));
  float shade = 0.90 + pool * 0.12 + (h0 - 0.5) * 0.12 - lit * 0.6;
  shade *= mix(0.68, 1.0, getShadowMask());
  gl_FragColor = vec4(uGround * shade, 1.0);
`;
