import { Uniform } from "three";
import { BlendFunction, Effect, EffectAttribute } from "postprocessing";

/**
 * Post pass driven by scroll speed: the frame bows like a sheet being pulled,
 * with a slight colour split toward the edges. At rest it is a clean image plus
 * very fine grain, which also hides banding in the flat ground.
 */
const fragment = /* glsl */ `
  uniform float uVelocity;
  uniform float uSeed;

  float grain(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453);
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    float x = uv.x - 0.5;
    float bow = uVelocity * (0.25 - x * x) * 0.16;
    vec2 p = clamp(vec2(uv.x, uv.y + bow), 0.0, 1.0);
    float split = uVelocity * abs(x) * 0.012;
    vec3 c;
    c.r = texture2D(inputBuffer, vec2(p.x, p.y + split)).r;
    c.g = texture2D(inputBuffer, p).g;
    c.b = texture2D(inputBuffer, vec2(p.x, p.y - split)).b;
    c += (grain(gl_FragCoord.xy) - 0.5) * 0.014;
    outputColor = vec4(c, inputColor.a);
  }
`;

export class VelocityLensEffect extends Effect {
  constructor() {
    super("VelocityLensEffect", fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([
        ["uVelocity", new Uniform(0)],
        ["uSeed", new Uniform(0)],
      ]),
    });
  }

  set(velocity: number, seed: number) {
    this.uniforms.get("uVelocity")!.value = velocity;
    this.uniforms.get("uSeed")!.value = seed;
  }
}
