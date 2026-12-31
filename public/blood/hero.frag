#version 300 es
precision highp float;
in vec2 v_uv;
uniform vec2 uRes;
uniform float uScale;
uniform float uTime, uEmerge, uStir;
uniform vec4 uPulses[6];
uniform vec2 uDrop;
uniform sampler2D uNoise, uField;
out vec4 o;
const vec3 BG = vec3(10. / 255.);
const vec3 WINE = vec3(28., 7., 11.) / 255.;
const float UNIT = 900.;
const float PULSE = 2.5;
float fbm(vec2 p) {
  return texture(uNoise, p).r * .5
    + texture(uNoise, p * 2.07 + vec2(.31, .67)).g * .3
    + texture(uNoise, p * 4.13 + vec2(.83, .19)).b * .2;
}
void main() {
  vec2 view = uRes / uScale;
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale;
  float U = min(view.x, view.y);
  float t = uTime;
  vec4 raw = texture(uField, p / view);
  vec2 fv = (raw.xy - 0.50196078) * 4.015748;
  vec2 fd = (raw.zw - 0.50196078) * 2.007874;
  vec2 D = fd * U / (1. + length(fd) / .11);
  float crest = clamp(length(fv) / .28, 0., 1.) * .34;
  vec2 s = p / UNIT;
  vec2 wob = (vec2(texture(uNoise, s * 2.4).r, texture(uNoise, s * 2.4 + .5).g) - .5) * 3.8;
  vec2 pulseDisp = vec2(0.);
  float rawSwell = 0.;
  float dropBloom = 0.;
  for (int i = 0; i < 6; i++) {
    float age = uPulses[i].z;
    if (age < 0. || age >= PULSE) continue;
    float k = age / PULSE;
    vec2 dp = p - uPulses[i].xy;
    float dist = length(dp);
    vec2 dir = dp / max(dist, 1.0);
    float reach = (.015 + .66 * (1. - pow(1. - k, 2.0))) * UNIT;
    float band = (.09 + .18 * k) * UNIT;
    float warpN = (fbm(s * .85 + vec2(float(i) * .19, t * .018)) - .5) * 92.;
    float off = (dist + warpN - reach) / band;
    float w = exp(-off * off) * pow(1. - k, 1.35) * smoothstep(0., .08, k) * uPulses[i].w;
    vec2 tang = vec2(-dir.y, dir.x);
    pulseDisp += (dir * 54.0 + tang * (warpN * 0.24)) * w;
    rawSwell += w;
    float bloomStr = max(0., uPulses[i].w - 0.95);
    if (bloomStr > 0.) {
      float rad = 36. + 175. * (1. - pow(1. - k, 2.4));
      float fringe = (fbm(s * 2.1 + vec2(float(i) * .37, -t * .025)) - .5) * 68.;
      float core = exp(-pow(max(0., dist + fringe) / rad, 2.0));
      dropBloom += core * smoothstep(0., .05, k) * pow(1. - k, 1.45) * bloomStr;
    }
  }
  float swell = 1. - exp(-rawSwell * 1.15);
  float bloom = 1. - exp(-dropBloom * 1.9);
  vec2 sq = (p - D - pulseDisp + wob) / UNIT;
  float a = clamp((texture(uNoise, s * .3 + vec2(.17, .53)).a * .75 + texture(uNoise, s * .7 + vec2(.6, .2)).r * .25 - .25) / .5, 0., 1.);
  float lc = smoothstep(a * .6, a * .6 + .4, uEmerge);
  vec2 flow = vec2(fbm(sq * .45 + vec2(t * .011, 0.)), fbm(sq * .45 + vec2(.5, .9) - vec2(0., t * .009))) - .5;
  vec2 sp = sq * vec2(.3, .16);
  float m = texture(uNoise, sp + flow * .16 + vec2(t * .0009, -t * .0013)).r * .66
    + texture(uNoise, sp * 2.07 + flow * .22 + vec2(.31, .67 - t * .0021)).g * .26
    + texture(uNoise, sp * 4.13 + flow * .2 + vec2(.83, .19)).b * .08;
  vec2 sd = (p - uDrop - vec2(150., 190.)) / vec2(520., 430.);
  m += .17 * exp(-dot(sd, sd));
  float pool = smoothstep(.45, .75, m);
  float body = .8 + .2 * fbm(sq * 1.1 + flow * .4 + vec2(0., t * .004));
  float silt = .035 + .085 * smoothstep(.35, .8, fbm(sq * .35 + flow * .6 + vec2(-t * .003, t * .002)));
  float dens = (pool * body + silt) * pow(lc, .7);
  vec2 rd = p - uDrop;
  float near = exp(-dot(rd, rd) / (.11 * UNIT * UNIT));
  float stir = clamp(length(D + pulseDisp * .5) / (.025 * U), 0., 1.);
  dens *= .62 + .58 * near + .34 * stir + crest * .5 + .2 * uStir * near + .68 * swell;
  dens = clamp(dens + crest * .05 + bloom * .58, 0., 1.);
  vec3 col = mix(BG, WINE, dens);
  col += vec3(28., 4., 8.) / 255. * swell * smoothstep(.05, .48, dens);
  col += vec3(72., 10., 20.) / 255. * bloom * (.35 + .65 * smoothstep(.08, .62, dens));
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  col += (ign - .5) / 255. * smoothstep(0., .04, dens);
  o = vec4(col, 1.);
}
