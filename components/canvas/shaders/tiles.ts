/**
 * GLSL for the tile field. It is spliced into MeshPhysicalMaterial (and into the
 * shadow pass's depth material) through onBeforeCompile, so the tiles keep
 * three's PBR lighting, clearcoat and shadows while all motion runs on the GPU.
 */

export const tileVertexHead = /* glsl */ `
  uniform highp sampler2D uForms;
  uniform float uFormation;
  uniform float uTime;
  uniform float uVelocity;
  uniform float uCalm;
  uniform vec3  uHit;
  uniform float uHitStrength;
  uniform vec3  uPulse;
  uniform float uPulseAge;
  varying float vHeat;
  varying float vSeed;
  varying vec3  vTile;

  vec4 tileFetch(int f, int row) {
    return texelFetch(uForms, ivec2(gl_InstanceID, f * 3 + row), 0);
  }
  vec3 qRotate(vec4 q, vec3 v) {
    return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
  }
  vec4 qMul(vec4 a, vec4 b) {
    return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
  }
  vec4 qAxis(vec3 axis, float angle) {
    return vec4(axis * sin(angle * 0.5), cos(angle * 0.5));
  }

  void placeTile(out vec3 tPos, out vec4 tQuat, out float tScale) {
    int a = int(min(2.0, floor(uFormation)));
    vec4 A = tileFetch(a, 0),     B = tileFetch(a + 1, 0);
    vec4 qa = tileFetch(a, 1),    qb = tileFetch(a + 1, 1);
    vec4 ma = tileFetch(a, 2),    mb = tileFetch(a + 1, 2);
    float seed = ma.y;

    // Morph. Each tile leaves at its own moment and swings outward on the way.
    float k = smoothstep(seed * 0.35, seed * 0.35 + 0.65, uFormation - float(a));
    float flight = sin(k * 3.14159265);
    tPos = mix(A.xyz, B.xyz, k) * (1.0 + flight * (0.12 + seed * 0.4));
    tScale = mix(A.w, B.w, k);
    tQuat = normalize(mix(qa, dot(qa, qb) < 0.0 ? -qb : qb, k));
    tQuat = qMul(tQuat, qAxis(vec3(1.0, 0.0, 0.0), flight * (seed - 0.5) * 3.0));
    float heat = mix(ma.x, mb.x, k) * (1.0 - flight * 0.6);

    vec3 n = qRotate(tQuat, vec3(0.0, 0.0, 1.0));

    // Idle: a slow breath travelling through the surface.
    tPos += n * sin(uTime * 0.7 + dot(tPos, vec3(1.1, 0.8, 0.6))) * 0.022 * uCalm;

    // Scroll: tiles shear apart along the direction of travel, then settle.
    tPos.y += uVelocity * (seed - 0.5) * 0.95;
    tQuat = qMul(tQuat, qAxis(vec3(1.0, 0.0, 0.0), uVelocity * (0.35 + seed) * 0.9));

    // Pointer: tiles rise out of the surface and tip away from the contact point.
    vec3 away = tPos - uHit;
    float near = exp(-dot(away, away) / 0.17) * uHitStrength;
    tPos += n * near * 0.34;
    vec3 tipAxis = cross(n, away);
    float tipLen = length(tipAxis);
    if (tipLen > 1e-4) tQuat = qMul(qAxis(tipAxis / tipLen, near * tipLen * 1.6), tQuat);

    // Click: a ring that runs outward from the struck tile.
    float r = distance(tPos, uPulse) - uPulseAge * 4.2;
    float wave = exp(-r * r / 0.06) * exp(-uPulseAge * 1.7);
    tPos += n * wave * 0.42;

    vHeat = clamp(heat + near * 0.85 + wave * 0.9, 0.0, 1.0);
    vSeed = seed;
  }
`;

export const tileVertexBody = /* glsl */ `
  vec3 tPos; vec4 tQuat; float tScale;
  placeTile(tPos, tQuat, tScale);
  vTile = position;
`;

export const tileFragmentHead = /* glsl */ `
  uniform vec3 uTile;
  uniform vec3 uFleck;
  uniform vec3 uHeatLow;
  uniform vec3 uHeatHigh;
  uniform vec3 uRim;
  varying float vHeat;
  varying float vSeed;
  varying vec3  vTile;

  float gHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float gNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x),
               mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
  }
  // Distance between the two nearest cell centres: near zero along a crack.
  float gCrack(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float a = 8.0, b = 8.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      vec2 r = g + vec2(gHash(i + g), gHash(i + g + 57.0)) - f;
      float d = dot(r, r);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return sqrt(b) - sqrt(a);
  }
`;

/**
 * A reactive stoneware glaze, computed per pixel (no texture files).
 * It pools dark and light, carries iron specks, crazes into fine cracks, and
 * breaks thin and warm along the edges, as real glaze does. Fine detail fades
 * out before it gets smaller than a pixel, so distant tiles do not shimmer.
 */
export const tileFragmentColor = /* glsl */ `
  vec2 gp = vTile.xy + vTile.z * vec2(0.7, 0.4) + vSeed * 91.7;
  float gPixel = max(fwidth(vTile.x), fwidth(vTile.y));
  float gFine = 1.0 - smoothstep(0.03, 0.085, gPixel);
  float gSoft = 1.0 - smoothstep(0.12, 0.4, gPixel);

  float pool = gNoise(gp * 1.7) * 0.8 + gNoise(gp * 4.1 + 9.0) * 0.2;
  float crack = 1.0 - smoothstep(0.015, 0.075, gCrack(gp * 5.0));
  float speck = smoothstep(0.80, 0.90, gNoise(gp * 21.0)) * gFine;
  float edge = smoothstep(0.40, 0.495, max(abs(vTile.x), abs(vTile.y)) + (pool - 0.5) * 0.05);

  vec3 glaze = uTile * mix(0.74, 1.26, mix(0.5, smoothstep(0.2, 0.8, pool), gSoft));
  glaze *= 0.82 + vSeed * 0.36;
  glaze = mix(glaze, uFleck, speck * 0.18 + edge * 0.38 * gSoft);
  glaze *= 1.0 - crack * 0.22 * gFine;

  vec3 ramp = mix(uHeatLow, uHeatHigh, smoothstep(0.45, 1.0, vHeat + (pool - 0.5) * 0.35));
  float hot = smoothstep(0.06, 0.45, vHeat);
  // Molten tiles keep dark cracks, like cooling metal.
  diffuseColor.rgb = mix(glaze, ramp * (1.0 - crack * 0.55 * gFine), hot);
`;

/** Glossy where the glaze pooled, dry where it broke. */
export const tileFragmentRoughness = /* glsl */ `
  roughnessFactor = clamp(mix(0.46, 0.2, pool) + edge * 0.2, 0.08, 1.0);
`;

/** Relief from the same pattern: undulating surface, cracks cut in. */
export const tileFragmentNormal = /* glsl */ `
  {
    float h = pool * 0.030 * gSoft - crack * 0.010 * gFine;
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1);
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * 0.10;
    normal = normalize(abs(det) * normal - grad);
  }
`;

/** Fresnel rim picks up the wall colour; a soft shoulder replaces tone mapping. */
export const tileFragmentLight = /* glsl */ `
  float rim = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.0);
  outgoingLight = mix(outgoingLight, uRim, rim * 0.35);
  outgoingLight += ramp * hot * (1.0 - crack * 0.8 * gFine) * 0.42;
  vec3 over = max(outgoingLight - 0.72, 0.0);
  outgoingLight = min(outgoingLight, 0.72) + 0.28 * (1.0 - exp(-over / 0.28));
`;
