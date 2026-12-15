import { PEPTIDE_RESIDUES, PEPTIDE_HBONDS, computePeptidePose } from './peptide-data.js';

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform int uMode;
uniform float uProgress;
uniform float uUnfold;
uniform float uTime;
uniform vec2 uObjOffset;
uniform float uObjScale;
uniform vec4 uBounds;
uniform vec4 uCA[20];
uniform vec4 uSC1[20];
uniform vec4 uSC2[20];
uniform vec4 uHB[8];

// Smooth polynomial minimum returning (dist, blendWeight)
vec2 smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return vec2(mix(b, a, h) - k * h * (1.0 - h), h);
}

float sminF(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float sdSphere(vec3 p, vec3 c, float r) {
  return length(p - c) - r;
}

// Organic nacre micro-sculpting (subtle flow grooves, not blobby spheres)
float organicDetail(vec3 p) {
  float f = sin(p.x * 11.5 + sin(p.y * 8.0)) * cos(p.y * 10.5 - p.z * 7.5);
  float g = sin(p.z * 16.0 + p.x * 12.0) * 0.5;
  return (f * 0.65 + g * 0.35) * 0.011;
}

// Scene distance + auxiliary material attributes: x = dist, y = matID/polarity, z = residueFlow, w = hbondGlow
vec4 mapScene(vec3 p) {
  if (uMode == 0) {
    // MODE 0: Molecular Surface (Solvent-Excluded Nacre Peptide)
    float d = 1e5;
    float flow = 0.0;
    for (int i = 0; i < 19; i++) {
      float seg = sdCapsule(p, uCA[i].xyz, uCA[i + 1].xyz, 0.165);
      vec2 sm = smin(d, seg, 0.22);
      d = sm.x;
      flow = mix(flow, float(i) / 19.0, sm.y);
    }
    for (int i = 0; i < 20; i++) {
      float r1 = uSC1[i].w;
      if (r1 > 0.15) {
        float scA = sdCapsule(p, uCA[i].xyz, uSC1[i].xyz, r1 * 0.92);
        vec2 sm1 = smin(d, scA, 0.21);
        d = sm1.x;
        if (uSC2[i].w > 0.05) {
          float scB = sdCapsule(p, uSC1[i].xyz, uSC2[i].xyz, uSC2[i].w * 0.88);
          d = sminF(d, scB, 0.19);
        }
      }
    }
    d += organicDetail(p);
    return vec4(d, 0.0, flow, 0.0);
  } else if (uMode == 1) {
    // MODE 1: Frosted Glass Atoms (Space-filling residue clusters, zero steel rods)
    float d = 1e5;
    float matW = 0.0;
    for (int i = 0; i < 19; i++) {
      float link = sdCapsule(p, uCA[i].xyz, uCA[i + 1].xyz, 0.088);
      d = sminF(d, link, 0.08);
    }
    for (int i = 0; i < 20; i++) {
      float atomCA = sdSphere(p, uCA[i].xyz, 0.135);
      vec2 smCA = smin(d, atomCA, 0.075);
      d = smCA.x;
      matW = mix(matW, 0.12, smCA.y);

      float cls = uCA[i].w; // 0=hydrophobic, 1=polar, 2=aromatic, 3=charged
      float targetM = cls > 2.5 ? 0.95 : (cls > 1.5 ? 0.55 : (cls > 0.5 ? 0.78 : 0.25));
      if (uSC1[i].w > 0.15) {
        float s1 = sdSphere(p, uSC1[i].xyz, uSC1[i].w * 0.78);
        vec2 sm1 = smin(d, s1, 0.07);
        d = sm1.x;
        matW = mix(matW, targetM * 0.7, sm1.y);
        if (uSC2[i].w > 0.05) {
          float s2 = sdSphere(p, uSC2[i].xyz, uSC2[i].w * 0.74);
          vec2 sm2 = smin(d, s2, 0.065);
          d = sm2.x;
          matW = mix(matW, targetM, sm2.y);
        }
      }
    }
    return vec4(d, matW, 0.0, 0.0);
  } else {
    // MODE 2: Backbone & Sidechains (Polypeptide backbone + translucent residues + breaking H-bonds)
    float dBack = 1e5;
    for (int i = 0; i < 19; i++) {
      float seg = sdCapsule(p, uCA[i].xyz, uCA[i + 1].xyz, 0.095);
      dBack = sminF(dBack, seg, 0.065);
    }
    float dSC = 1e5;
    float clsMix = 0.0;
    for (int i = 0; i < 20; i++) {
      float cls = uCA[i].w;
      if (uSC1[i].w > 0.15) {
        float stem = sdCapsule(p, uCA[i].xyz, uSC1[i].xyz, uSC1[i].w * 0.52);
        vec2 smS = smin(dSC, stem, 0.05);
        dSC = smS.x;
        clsMix = mix(clsMix, cls / 3.0, smS.y);
        if (uSC2[i].w > 0.05) {
          float tip = sdSphere(p, uSC2[i].xyz, uSC2[i].w * 0.66);
          vec2 smT = smin(dSC, tip, 0.055);
          dSC = smT.x;
          clsMix = mix(clsMix, cls / 3.0, smT.y);
        }
      }
    }
    float dHB = 1e5;
    float hbActive = 0.0;
    for (int k = 0; k < 8; k++) {
      float stretch = uHB[k].w;
      if (stretch < 1.55) {
        int ia = int(uHB[k].x + 0.5);
        int ib = int(uHB[k].y + 0.5);
        float fade = 1.0 - smoothstep(1.05, 1.55, stretch);
        float rad = 0.022 * fade;
        if (rad > 0.003) {
          float hb = sdCapsule(p, uCA[ia].xyz, uCA[ib].xyz, rad);
          if (hb < dHB) {
            dHB = hb;
            hbActive = fade;
          }
        }
      }
    }
    float d = dBack;
    float matId = 0.0; // 0 = backbone, 1 = sidechain, 2 = hbond
    vec2 smAll = smin(dBack, dSC, 0.05);
    d = smAll.x;
    matId = smAll.y < 0.5 ? 1.0 : 0.0;
    if (dHB < d) {
      d = dHB;
      matId = 2.0;
    }
    return vec4(d, matId, clsMix, hbActive);
  }
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(0.0028, -0.0028);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

float calcAO(vec3 p, vec3 n) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.04 + 0.11 * float(i);
    float d = mapScene(p + h * n).x;
    occ += (h - d) * sca;
    sca *= 0.65;
  }
  return clamp(1.0 - 2.1 * occ, 0.0, 1.0);
}

float calcShadow(vec3 ro, vec3 rd) {
  float res = 1.0;
  float t = 0.06;
  for (int i = 0; i < 16; i++) {
    float h = mapScene(ro + rd * t).x;
    res = min(res, 6.5 * h / t);
    t += clamp(h, 0.04, 0.28);
    if (res < 0.05 || t > 2.8) break;
  }
  return clamp(res, 0.15, 1.0);
}

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

// Studio pale ice-blue background + subtle depth-of-field bokeh peptides in Act 1
vec3 renderBackground(vec2 suv, vec2 pOffset) {
  vec3 topCol = uMode == 1 ? vec3(0.955, 0.978, 0.996) : vec3(0.925, 0.958, 0.988);
  vec3 botCol = uMode == 1 ? vec3(0.840, 0.905, 0.965) : vec3(0.775, 0.870, 0.935);
  vec3 bg = mix(botCol, topCol, clamp(vUv.y * 0.95 + 0.05, 0.0, 1.0));

  // Soft cyan/teal studio glow behind the subject
  float dHero = length((suv - pOffset) * vec2(0.85, 1.0));
  vec3 glowCol = uMode == 2 ? vec3(0.78, 0.92, 0.93) : vec3(0.80, 0.92, 0.95);
  bg = mix(bg, glowCol, exp(-dHero * dHero * 1.45) * 0.55);

  // Subtle out-of-focus background peptides during opening frame (Act 1)
  float bgFade = 1.0 - smoothstep(0.05, 0.45, uProgress);
  if (bgFade > 0.01) {
    vec2 c1 = vec2(-0.68, -0.32) + pOffset * 0.25;
    vec2 c2 = vec2(0.86, 0.48) - pOffset * 0.2;
    float b1 = exp(-dot(suv - c1, suv - c1) * 14.0);
    float b2 = exp(-dot(suv - c2, suv - c2) * 19.0);
    float b3 = exp(-dot(suv - (c1 + vec2(0.14, 0.12)), suv - (c1 + vec2(0.14, 0.12))) * 26.0);
    vec3 bokeh = vec3(0.97, 0.95, 0.94);
    vec3 bokehTeal = vec3(0.68, 0.87, 0.90);
    bg = mix(bg, bokeh, b1 * 0.34 * bgFade);
    bg = mix(bg, bokehTeal, b2 * 0.32 * bgFade);
    bg = mix(bg, bokeh, b3 * 0.24 * bgFade);
  }
  return bg;
}

void main() {
  vec2 suv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  // Perspective ray in local object-centered frame
  vec2 pOff = uObjOffset * vec2(uRes.x / min(uRes.x, uRes.y), uRes.y / min(uRes.x, uRes.y));
  vec3 bg = renderBackground(suv, pOff);

  vec2 localUv = (suv - pOff) / uObjScale;
  vec3 ro = vec3(0.0, 0.0, 5.2);
  vec3 rd = normalize(vec3(localUv * 1.18, -2.5));

  // Bounding sphere early exit for high frame rates
  vec3 oc = ro - uBounds.xyz;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - uBounds.w * uBounds.w;
  float disc = b * b - c;
  if (disc < 0.0) {
    fragColor = vec4(bg, 1.0);
    return;
  }

  float tStart = max(0.0, -b - sqrt(disc));
  float tEnd = -b + sqrt(disc);
  float t = tStart;
  vec4 hit = vec4(1e5);
  bool didHit = false;

  for (int i = 0; i < 68; i++) {
    vec3 pos = ro + rd * t;
    hit = mapScene(pos);
    if (hit.x < 0.0028) {
      didHit = true;
      break;
    }
    t += hit.x * 0.92;
    if (t > tEnd) break;
  }

  if (!didHit) {
    // Subtle soft halo close to silhouette
    fragColor = vec4(bg, 1.0);
    return;
  }

  vec3 pos = ro + rd * t;
  vec3 n = calcNormal(pos);
  float ao = calcAO(pos, n);

  vec3 keyDir = normalize(vec3(-0.62, 0.84, 0.72));
  vec3 fillDir = normalize(vec3(0.80, -0.35, 0.48));
  vec3 rimDir = normalize(vec3(0.35, 0.55, -0.76));

  float diffKey = max(dot(n, keyDir), 0.0);
  float wrapKey = clamp(dot(n, keyDir) * 0.5 + 0.5, 0.0, 1.0);
  float diffFill = max(dot(n, fillDir), 0.0);
  float sh = calcShadow(pos + n * 0.015, keyDir);

  vec3 hKey = normalize(keyDir - rd);
  vec3 hFill = normalize(fillDir - rd);
  float ndv = max(dot(n, -rd), 0.0);
  float fresnel = pow(1.0 - ndv, 2.8);

  vec3 col = bg;

  if (uMode == 0) {
    // LUMEN MOLECULAR SURFACE: Nacre ivory + rose/gold iridescence + luminous petrol-teal pockets
    vec3 ivory = vec3(0.99, 0.96, 0.91);
    vec3 deepTeal = vec3(0.035, 0.33, 0.40);
    vec3 midTeal = vec3(0.16, 0.59, 0.62);
    vec3 roseGold = vec3(0.98, 0.79, 0.84);
    vec3 mintRim = vec3(0.68, 0.95, 0.92);

    // Crevices glow deep petrol-teal instead of black
    float cavity = smoothstep(0.15, 0.92, ao);
    vec3 baseCol = mix(deepTeal, ivory, cavity);
    baseCol = mix(baseCol, midTeal, (1.0 - cavity) * 0.38 * wrapKey);

    // Thin-film pearl iridescence on ridges
    float iridPhase = dot(n, vec3(0.4, 0.7, 0.5)) * 2.2 + hit.z * 3.1 + uTime * 0.15;
    vec3 irid = mix(roseGold, mintRim, 0.5 + 0.5 * sin(iridPhase));

    float spec = pow(max(dot(n, hKey), 0.0), 42.0) * 0.65;
    float softSpec = pow(max(dot(n, hKey), 0.0), 12.0) * 0.22;
    float rim = pow(max(dot(n, rimDir), 0.0), 2.0) * fresnel;

    col = baseCol * (0.38 + 0.62 * wrapKey * sh)
        + midTeal * diffFill * 0.24 * ao
        + irid * fresnel * (0.48 + 0.35 * diffKey)
        + vec3(1.0, 0.97, 0.93) * spec * sh
        + roseGold * softSpec
        + mintRim * rim * 0.45;
  } else if (uMode == 1) {
    // FROSTED GLASS ATOMS: Translucent crystal backbone + aqua polar clusters + spectral dispersion
    float matW = hit.y;
    vec3 crystalClear = vec3(0.93, 0.97, 1.00);
    vec3 pearlMilky = vec3(0.96, 0.95, 0.97);
    vec3 aquaCore = vec3(0.11, 0.63, 0.66);

    vec3 bodyCol = mix(crystalClear, pearlMilky, smoothstep(0.1, 0.6, matW));
    bodyCol = mix(bodyCol, aquaCore, smoothstep(0.55, 1.0, matW) * 0.78);

    // Beer-Lambert thickness & aqua internal glow
    float depthTint = (1.0 - ndv) * 0.45 + (1.0 - ao) * 0.65;
    vec3 absorb = mix(vec3(0.92, 0.97, 1.0), vec3(0.18, 0.66, 0.70), clamp(depthTint, 0.0, 1.0));

    // Prismatic rainbow edge dispersion echoing Chameleon logo
    float dispPhase = n.x * 3.0 + n.y * 2.4 + uTime * 0.15;
    vec3 prism = 0.5 + 0.5 * cos(dispPhase + vec3(0.0, 2.05, 4.18));
    prism = mix(vec3(0.75, 0.95, 0.98), prism, 0.65);

    float specSharp = pow(max(dot(n, hKey), 0.0), 96.0) * 1.15;
    float specFill = pow(max(dot(n, hFill), 0.0), 36.0) * 0.45;

    col = bodyCol * absorb * (0.42 + 0.58 * wrapKey)
        + prism * fresnel * 0.58
        + vec3(1.0) * specSharp * sh
        + vec3(0.84, 0.96, 1.0) * specFill;
  } else {
    // BACKBONE & SIDECHAINS: Porcelain polypeptide tube + glassy sidechain lobes + H-bond glow
    float matId = hit.y;
    if (matId > 1.5) {
      // Glowing cyan-mint native hydrogen bond filament
      float pulse = 0.75 + 0.25 * sin(uTime * 2.5 + pos.x * 4.0);
      col = mix(vec3(0.10, 0.74, 0.72), vec3(0.78, 1.0, 0.97), fresnel * 0.7 + 0.3) * (1.15 * pulse);
    } else if (matId > 0.5) {
      // Translucent amino-acid sidechain lobe
      float cls = hit.z;
      vec3 scTint = mix(vec3(0.95, 0.96, 0.98), vec3(0.24, 0.70, 0.72), smoothstep(0.2, 0.9, cls));
      vec3 roseTint = vec3(0.94, 0.80, 0.88);
      scTint = mix(scTint, roseTint, smoothstep(0.45, 0.75, cls) * (1.0 - smoothstep(0.75, 1.0, cls)) * 0.55);
      float spec = pow(max(dot(n, hKey), 0.0), 64.0) * 0.9;
      col = scTint * (0.38 + 0.62 * wrapKey * sh) * mix(vec3(0.18, 0.52, 0.58), vec3(1.0), ao)
          + vec3(0.82, 0.96, 0.98) * fresnel * 0.55
          + vec3(1.0) * spec * sh;
    } else {
      // Continuous polypeptide N->C backbone
      vec3 porcel = vec3(0.98, 0.96, 0.93);
      vec3 tealShadow = vec3(0.05, 0.38, 0.44);
      vec3 baseCol = mix(tealShadow, porcel, smoothstep(0.12, 0.9, ao));
      float spec = pow(max(dot(n, hKey), 0.0), 48.0) * 0.75;
      col = baseCol * (0.40 + 0.60 * wrapKey * sh)
          + vec3(0.97, 0.84, 0.76) * fresnel * 0.42
          + vec3(1.0) * spec * sh;
    }
  }

  // Soft distance atmospheric blend at very far depth so edges stay airy
  float depthFade = smoothstep(5.4, 7.6, t);
  col = mix(col, bg, depthFade * 0.35);

  // Subtle color grading & gamma
  col = pow(aces(col), vec3(1.0 / 2.2));
  fragColor = vec4(col, 1.0);
}
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error('Shader compile failed: ' + log);
  }
  return s;
}

export function initRenderer(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });

  if (!gl) {
    return initFallback2D(canvas);
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, VERT_SRC));
  gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error('Program link failed: ' + gl.getProgramInfoLog(prog));
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const locs = {
    uRes: gl.getUniformLocation(prog, 'uRes'),
    uMode: gl.getUniformLocation(prog, 'uMode'),
    uProgress: gl.getUniformLocation(prog, 'uProgress'),
    uUnfold: gl.getUniformLocation(prog, 'uUnfold'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uObjOffset: gl.getUniformLocation(prog, 'uObjOffset'),
    uObjScale: gl.getUniformLocation(prog, 'uObjScale'),
    uBounds: gl.getUniformLocation(prog, 'uBounds'),
    uCA: gl.getUniformLocation(prog, 'uCA'),
    uSC1: gl.getUniformLocation(prog, 'uSC1'),
    uSC2: gl.getUniformLocation(prog, 'uSC2'),
    uHB: gl.getUniformLocation(prog, 'uHB')
  };

  const caBuf = new Float32Array(20 * 4);
  const sc1Buf = new Float32Array(20 * 4);
  const sc2Buf = new Float32Array(20 * 4);
  const hbBuf = new Float32Array(8 * 4);

  // Compute native H-bond reference distances
  const nativeHB = PEPTIDE_HBONDS.map(([a, b]) => {
    const pa = PEPTIDE_RESIDUES[a].ca;
    const pb = PEPTIDE_RESIDUES[b].ca;
    const dx = pa[0] - pb[0], dy = pa[1] - pb[1], dz = pa[2] - pb[2];
    return Math.hypot(dx, dy, dz);
  });

  return {
    isWebGL: true,
    draw({ mode, progress, unfold, time, width, height, offsetX, offsetY, scale, orbitX, orbitY }) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);

      const pose = computePeptidePose(unfold, orbitX, orbitY);
      let maxR = 0.4;
      for (let i = 0; i < 20; i++) {
        const res = PEPTIDE_RESIDUES[i];
        const c = pose.ca[i], s1 = pose.sc1[i], s2 = pose.sc2[i];
        caBuf[i * 4] = c[0]; caBuf[i * 4 + 1] = c[1]; caBuf[i * 4 + 2] = c[2]; caBuf[i * 4 + 3] = res.cls;
        sc1Buf[i * 4] = s1[0]; sc1Buf[i * 4 + 1] = s1[1]; sc1Buf[i * 4 + 2] = s1[2]; sc1Buf[i * 4 + 3] = res.r1;
        sc2Buf[i * 4] = s2[0]; sc2Buf[i * 4 + 1] = s2[1]; sc2Buf[i * 4 + 2] = s2[2]; sc2Buf[i * 4 + 3] = res.r2;
        maxR = Math.max(maxR, Math.hypot(c[0], c[1], c[2]) + 0.55);
      }

      for (let k = 0; k < 8; k++) {
        const [a, b] = PEPTIDE_HBONDS[k];
        const pa = pose.ca[a], pb = pose.ca[b];
        const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
        hbBuf[k * 4] = a;
        hbBuf[k * 4 + 1] = b;
        hbBuf[k * 4 + 2] = nativeHB[k];
        hbBuf[k * 4 + 3] = d / Math.max(nativeHB[k], 1e-4);
      }

      gl.uniform2f(locs.uRes, width, height);
      gl.uniform1i(locs.uMode, mode);
      gl.uniform1f(locs.uProgress, progress);
      gl.uniform1f(locs.uUnfold, unfold);
      gl.uniform1f(locs.uTime, time);
      gl.uniform2f(locs.uObjOffset, offsetX, offsetY);
      gl.uniform1f(locs.uObjScale, scale);
      gl.uniform4f(locs.uBounds, 0.0, 0.0, 0.0, maxR + 0.35);
      gl.uniform4fv(locs.uCA, caBuf);
      gl.uniform4fv(locs.uSC1, sc1Buf);
      gl.uniform4fv(locs.uSC2, sc2Buf);
      gl.uniform4fv(locs.uHB, hbBuf);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}

// Graceful 2D Canvas fallback if WebGL2 is disabled or unavailable
function initFallback2D(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    isWebGL: false,
    draw({ mode, unfold, width, height, offsetX, offsetY, scale, orbitX, orbitY }) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#eef6fc');
      grad.addColorStop(1, '#c8e0f0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const pose = computePeptidePose(unfold, orbitX, orbitY);
      const minDim = Math.min(width, height);
      const cx = width * 0.5 + offsetX * minDim;
      const cy = height * 0.5 - offsetY * minDim;
      const proj = p => [
        cx + p[0] * minDim * 0.24 * scale,
        cy - p[1] * minDim * 0.24 * scale,
        p[2]
      ];

      const pts = pose.ca.map((p, i) => ({ i, p: proj(p), sc: proj(pose.sc2[i]), res: PEPTIDE_RESIDUES[i] }));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.p[0], pt.p[1]) : ctx.lineTo(pt.p[0], pt.p[1]));
      ctx.strokeStyle = mode === 1 ? 'rgba(130, 195, 210, 0.65)' : 'rgba(18, 95, 108, 0.45)';
      ctx.lineWidth = minDim * 0.045 * scale;
      ctx.stroke();

      pts.sort((a, b) => a.p[2] - b.p[2]).forEach(({ p, sc, res }) => {
        const rad = minDim * 0.032 * scale * (0.9 + p[2] * 0.12);
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(sc[0], sc[1]);
        ctx.strokeStyle = 'rgba(0, 102, 95, 0.35)';
        ctx.lineWidth = Math.max(2, rad * 0.45);
        ctx.stroke();

        const g = ctx.createRadialGradient(p[0] - rad * 0.3, p[1] - rad * 0.3, rad * 0.1, p[0], p[1], rad);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.65, res.cls >= 2 ? '#c4ece9' : '#f4efe7');
        g.addColorStop(1, '#125e6b');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p[0], p[1], Math.max(4, rad), 0, Math.PI * 2);
        ctx.fill();
      });
    }
  };
}
