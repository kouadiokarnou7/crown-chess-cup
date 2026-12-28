"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshIcon, SparklesIcon } from "@/components/ui/Icons";

export type CameraPreset = "crown" | "board" | "panoramic";

interface PresetConfig {
  label: string;
  yaw: number;
  pitch: number;
  dist: number;
  targetY: number;
}

export const CAMERA_PRESETS: Record<CameraPreset, PresetConfig> = {
  crown: {
    label: "Vue Couronne",
    yaw: 0.42,
    pitch: 0.31,
    dist: 5.25,
    targetY: 1.02,
  },
  board: {
    label: "Vue Échiquier",
    yaw: 0.82,
    pitch: 0.72,
    dist: 6.4,
    targetY: 0.55,
  },
  panoramic: {
    label: "Vue Royale",
    yaw: -0.48,
    pitch: 0.2,
    dist: 5.85,
    targetY: 0.96,
  },
};

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform float u_yaw;
uniform float u_pitch;
uniform float u_dist;
uniform float u_targetY;
uniform float u_shiftX;

const float MAX_DIST = 26.0;
const int MAX_STEPS = 72;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float sdCappedCylinder(vec3 p, float h, float r) {
  vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdConeCapped(vec3 p, float h, float r1, float r2) {
  vec2 q = vec2(length(p.xz), p.y);
  vec2 k1 = vec2(r2, h);
  vec2 k2 = vec2(r2 - r1, 2.0 * h);
  vec2 ca = vec2(q.x - min(q.x, (q.y < 0.0) ? r1 : r2), abs(q.y) - h);
  vec2 cb = q - k1 + k2 * clamp(dot(k1 - q, k2) / dot(k2, k2), 0.0, 1.0);
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}

// Roi Couronné en Or 24K au centre
float sdKing(vec3 p) {
  float base1 = sdCappedCylinder(p - vec3(0.0, 0.08, 0.0), 0.08, 0.44);
  float base2 = sdConeCapped(p - vec3(0.0, 0.24, 0.0), 0.12, 0.41, 0.28);
  float ring1 = sdTorus(p - vec3(0.0, 0.36, 0.0), vec2(0.28, 0.045));
  float stem = sdConeCapped(p - vec3(0.0, 0.85, 0.0), 0.48, 0.25, 0.15);
  float collar1 = sdTorus(p - vec3(0.0, 1.32, 0.0), vec2(0.24, 0.045));
  float collar2 = sdTorus(p - vec3(0.0, 1.40, 0.0), vec2(0.19, 0.032));
  float head = sdConeCapped(p - vec3(0.0, 1.66, 0.0), 0.24, 0.17, 0.31);

  float angle = atan(p.z, p.x);
  float crownWave = 0.065 * cos(angle * 6.0);
  float crownRim = sdCappedCylinder(p - vec3(0.0, 1.90 + crownWave * 0.5, 0.0), 0.08 + crownWave * 0.45, 0.30);
  float crownHollow = sdCappedCylinder(p - vec3(0.0, 1.95, 0.0), 0.14, 0.21);
  float crown = max(crownRim, -crownHollow);

  float dome = length(p - vec3(0.0, 1.88, 0.0)) - 0.16;
  float crossV = sdRoundBox(p - vec3(0.0, 2.24, 0.0), vec3(0.045, 0.19, 0.045), 0.014);
  float crossH = sdRoundBox(p - vec3(0.0, 2.28, 0.0), vec3(0.14, 0.042, 0.042), 0.014);

  float d = smin(base1, base2, 0.04);
  d = smin(d, ring1, 0.03);
  d = smin(d, stem, 0.05);
  d = smin(d, collar1, 0.03);
  d = smin(d, collar2, 0.025);
  d = smin(d, head, 0.04);
  d = min(d, crown);
  d = smin(d, dome, 0.03);
  d = min(d, min(crossV, crossH));
  return d;
}

float sdGuardian(vec3 p) {
  float base = sdConeCapped(p - vec3(0.0, 0.16, 0.0), 0.16, 0.34, 0.23);
  float stem = sdConeCapped(p - vec3(0.0, 0.64, 0.0), 0.38, 0.21, 0.14);
  float neck = sdTorus(p - vec3(0.0, 1.02, 0.0), vec2(0.18, 0.036));
  float head = sdConeCapped(p - vec3(0.0, 1.24, 0.0), 0.18, 0.15, 0.23);
  float angle = atan(p.z, p.x);
  float crenellation = 0.035 * step(0.0, cos(angle * 5.0));
  float top = sdCappedCylinder(p - vec3(0.0, 1.43 + crenellation * 0.5, 0.0), 0.06 + crenellation * 0.5, 0.22);
  float d = smin(base, stem, 0.04);
  d = smin(d, neck, 0.025);
  d = smin(d, head, 0.035);
  d = min(d, top);
  return d;
}

float sdPawn(vec3 p) {
  float base = sdConeCapped(p - vec3(0.0, 0.12, 0.0), 0.12, 0.26, 0.18);
  float stem = sdConeCapped(p - vec3(0.0, 0.46, 0.0), 0.26, 0.16, 0.095);
  float collar = sdTorus(p - vec3(0.0, 0.72, 0.0), vec2(0.13, 0.028));
  float orb = length(p - vec3(0.0, 0.89, 0.0)) - 0.145;
  float d = smin(base, stem, 0.03);
  d = smin(d, collar, 0.02);
  d = smin(d, orb, 0.02);
  return d;
}

vec2 mapScene(vec3 p) {
  float boardTop = sdRoundBox(p - vec3(0.0, -0.10, 0.0), vec3(2.55, 0.08, 2.55), 0.02);
  float boardFrame = sdRoundBox(p - vec3(0.0, -0.17, 0.0), vec3(2.78, 0.10, 2.78), 0.035);
  float boardSub = sdRoundBox(p - vec3(0.0, -0.30, 0.0), vec3(2.50, 0.06, 2.50), 0.02);

  vec2 res = vec2(boardTop, 1.0);
  if (boardFrame < res.x) res = vec2(boardFrame, 2.0);
  if (boardSub < res.x) res = vec2(boardSub, 4.0);

  float kingFloat = 0.035 * sin(u_time * 1.4);
  float kingD = sdKing(p - vec3(0.0, kingFloat, 0.0));
  if (kingD < res.x) res = vec2(kingD, 3.0);

  vec3 gPos1 = p - vec3(-1.24, 0.0, -0.62);
  vec3 gPos2 = p - vec3(1.24, 0.0, -0.62);
  float g1 = sdGuardian(gPos1);
  float g2 = sdGuardian(gPos2);
  float gMin = min(g1, g2);
  if (gMin < res.x) {
    float ring1 = sdTorus(gPos1 - vec3(0.0, 1.02, 0.0), vec2(0.185, 0.038));
    float ring2 = sdTorus(gPos2 - vec3(0.0, 1.02, 0.0), vec2(0.185, 0.038));
    float matId = (min(ring1, ring2) < gMin + 0.012) ? 3.0 : 4.0;
    res = vec2(gMin, matId);
  }

  float pawnGold1 = sdPawn(p - vec3(-0.62, 0.0, 1.24));
  float pawnGold2 = sdPawn(p - vec3(1.24, 0.0, 0.62));
  float pGold = min(pawnGold1, pawnGold2);
  if (pGold < res.x) res = vec2(pGold, 3.0);

  float pawnDark1 = sdPawn(p - vec3(-1.86, 0.0, 0.62));
  float pawnDark2 = sdPawn(p - vec3(0.62, 0.0, -1.86));
  float pDark = min(pawnDark1, pawnDark2);
  if (pDark < res.x) res = vec2(pDark, 4.0);

  return res;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0022, -0.0022);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 24; i++) {
    float h = mapScene(ro + rd * t).x;
    res = min(res, 10.0 * h / t);
    t += clamp(h, 0.04, 0.35);
    if (res < 0.005 || t > maxt) break;
  }
  return clamp(res, 0.0, 1.0);
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.05 + 0.14 * float(i);
    float d = mapScene(pos + h * nor).x;
    occ += (h - d) * sca;
    sca *= 0.65;
  }
  return clamp(1.0 - 2.2 * occ, 0.15, 1.0);
}

float marblePattern(vec2 p) {
  float v = sin(p.x * 3.5 + sin(p.y * 2.8) * 1.4);
  v += 0.5 * sin(p.y * 6.0 - p.x * 4.2);
  return 0.5 + 0.5 * sin(v * 2.5);
}

vec3 getMaterialColor(vec3 p, float matId, out float metalness, out float roughness) {
  if (matId < 1.5) {
    vec2 cell = floor((p.xz + 2.48) / 0.62);
    float checker = mod(cell.x + cell.y, 2.0);
    float vein = marblePattern(p.xz * 1.4);
    vec2 frac = abs(fract((p.xz + 2.48) / 0.62) - 0.5);
    float grout = smoothstep(0.47, 0.495, max(frac.x, frac.y));

    vec3 darkTile = mix(vec3(0.032, 0.032, 0.045), vec3(0.075, 0.068, 0.052), vein * 0.35);
    vec3 lightTile = mix(vec3(0.56, 0.43, 0.17), vec3(0.84, 0.69, 0.32), vein * 0.55);
    vec3 col = mix(darkTile, lightTile, checker);
    col = mix(col, vec3(0.92, 0.76, 0.34), grout * 0.35);

    metalness = mix(0.28, 0.72, checker);
    roughness = mix(0.16, 0.24, checker);
    return col;
  } else if (matId < 2.5) {
    metalness = 0.90;
    roughness = 0.22;
    return vec3(0.76, 0.58, 0.20);
  } else if (matId < 3.5) {
    metalness = 0.94;
    roughness = 0.15;
    return vec3(0.96, 0.77, 0.31);
  } else {
    metalness = 0.35;
    roughness = 0.14;
    return vec3(0.052, 0.052, 0.068);
  }
}

vec3 shade(vec3 p, vec3 n, vec3 v, float matId) {
  float metalness, roughness;
  vec3 albedo = getMaterialColor(p, matId, metalness, roughness);
  float ao = calcAO(p, n);

  vec3 lKeyDir = normalize(vec3(2.8, 5.2, 3.0));
  vec3 lKeyCol = vec3(1.58, 1.34, 0.88);

  vec3 lRimDir = normalize(vec3(-3.5, 2.4, -2.6));
  vec3 lRimCol = vec3(0.95, 0.66, 0.22);

  vec3 lFillDir = normalize(vec3(0.0, 2.0, -4.0));
  vec3 lFillCol = vec3(0.22, 0.26, 0.42);

  float sha = calcSoftShadow(p + n * 0.015, lKeyDir, 0.06, 8.0);

  vec3 F0 = mix(vec3(0.05), albedo, metalness);
  float shininess = mix(96.0, 18.0, roughness);

  vec3 hKey = normalize(lKeyDir + v);
  float diffKey = max(dot(n, lKeyDir), 0.0);
  float specKey = pow(max(dot(n, hKey), 0.0), shininess);
  vec3 col = (albedo * (1.0 - metalness * 0.72) * diffKey + F0 * specKey * 2.15) * lKeyCol * sha;

  vec3 hRim = normalize(lRimDir + v);
  float diffRim = max(dot(n, lRimDir), 0.0);
  float specRim = pow(max(dot(n, hRim), 0.0), shininess * 0.7);
  col += (albedo * (1.0 - metalness * 0.75) * diffRim + F0 * specRim * 1.35) * lRimCol;

  float diffFill = max(dot(n, lFillDir), 0.0);
  col += albedo * diffFill * lFillCol * 0.45;

  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  col += mix(vec3(0.18, 0.14, 0.06), vec3(1.0, 0.82, 0.36), metalness) * fresnel * 0.48;

  col += albedo * vec3(0.11, 0.09, 0.06) * ao;
  return col * ao;
}

vec3 backgroundSky(vec2 uv) {
  // Halo doré décalé vers la zone du Roi (côté droit sur grand écran)
  vec2 focal = vec2(0.5 + u_shiftX * 0.22, 0.48);
  vec2 c = uv - focal;
  float r = length(c);
  vec3 bg = mix(vec3(0.055, 0.045, 0.028), vec3(0.015, 0.015, 0.022), smoothstep(0.0, 0.92, r));
  float halo = exp(-r * r * 4.5) * 0.36;
  bg += vec3(0.90, 0.70, 0.25) * halo;

  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float px = fract(sin(fi * 78.233) * 43758.5453);
    float py = fract(sin(fi * 19.19) * 19283.21 + u_time * (0.022 + 0.01 * mod(fi, 3.0)));
    vec2 p = vec2(px, py);
    float d = length((uv - p) * vec2(u_res.x / max(u_res.y, 1.0), 1.0));
    float twinkle = 0.45 + 0.55 * sin(u_time * 2.1 + fi * 3.1);
    bg += vec3(1.0, 0.84, 0.38) * smoothstep(0.011, 0.0, d) * 0.6 * twinkle;
  }
  return bg;
}

void main() {
  // Décale l'axe optique vers la droite sur desktop pour laisser le texte respirer à gauche
  // tout en étendant l'échiquier 3D et l'ambiance derrière tout l'écran !
  vec2 screenCenter = vec2(0.5 + u_shiftX * 0.21, 0.5);
  vec2 p = (gl_FragCoord.xy - screenCenter * u_res.xy) / min(u_res.x, u_res.y);

  vec3 ta = vec3(0.0, u_targetY, 0.0);
  vec3 ro = ta + vec3(
    u_dist * cos(u_pitch) * sin(u_yaw),
    u_dist * sin(u_pitch),
    u_dist * cos(u_pitch) * cos(u_yaw)
  );

  vec3 ww = normalize(ta - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);
  vec3 rd = normalize(p.x * uu + p.y * vv + 1.65 * ww);

  vec3 col = backgroundSky(v_uv);

  float t = 0.0;
  float matId = -1.0;
  for (int i = 0; i < MAX_STEPS; i++) {
    vec3 pos = ro + rd * t;
    vec2 hit = mapScene(pos);
    if (hit.x < 0.0022) {
      matId = hit.y;
      break;
    }
    t += hit.x * 0.92;
    if (t > MAX_DIST) break;
  }

  if (matId > 0.0) {
    vec3 pos = ro + rd * t;
    vec3 nor = calcNormal(pos);
    vec3 viewDir = -rd;
    col = shade(pos, nor, viewDir, matId);

    if (matId < 1.5 || abs(matId - 3.0) < 0.5) {
      vec3 rrd = reflect(rd, nor);
      float rt = 0.04;
      float rMat = -1.0;
      for (int j = 0; j < 26; j++) {
        vec3 rpos = pos + nor * 0.012 + rrd * rt;
        vec2 rhit = mapScene(rpos);
        if (rhit.x < 0.006) {
          rMat = rhit.y;
          break;
        }
        rt += rhit.x;
        if (rt > 8.0) break;
      }
      if (rMat > 0.0) {
        vec3 rpos = pos + nor * 0.012 + rrd * rt;
        vec3 rnor = calcNormal(rpos);
        vec3 reflCol = shade(rpos, rnor, -rrd, rMat);
        float reflStrength = (matId < 1.5) ? 0.34 : 0.25;
        col = mix(col, reflCol, reflStrength);
      }
    }

    float fog = exp(-0.0075 * t * t);
    col = mix(backgroundSky(v_uv), col, fog);
  }

  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));

  gl_FragColor = vec4(col, 1.0);
}
`;

interface RoyalChessSceneProps {
  mode?: "background" | "card";
}

export function RoyalChessScene({ mode = "background" }: RoyalChessSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPreset>("crown");
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglFallback, setWebglFallback] = useState(false);

  const targetCameraRef = useRef({
    yaw: CAMERA_PRESETS.crown.yaw,
    pitch: CAMERA_PRESETS.crown.pitch,
    dist: CAMERA_PRESETS.crown.dist,
    targetY: CAMERA_PRESETS.crown.targetY,
  });

  const currentCameraRef = useRef({
    yaw: CAMERA_PRESETS.crown.yaw,
    pitch: CAMERA_PRESETS.crown.pitch,
    dist: CAMERA_PRESETS.crown.dist,
    targetY: CAMERA_PRESETS.crown.targetY,
  });

  const autoRotateRef = useRef(true);
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const hoverOffsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  const applyPreset = (next: CameraPreset) => {
    setPreset(next);
    const cfg = CAMERA_PRESETS[next];
    targetCameraRef.current = {
      yaw: cfg.yaw,
      pitch: cfg.pitch,
      dist: cfg.dist,
      targetY: cfg.targetY,
    };
  };

  // Parallaxe globale douce à la souris quand la scène est en arrière-plan
  useEffect(() => {
    if (mode !== "background") return;
    const handleWindowMove = (e: PointerEvent) => {
      if (isDraggingRef.current) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = -(e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 1.4;
      hoverOffsetRef.current = { x: nx, y: ny };
    };
    window.addEventListener("pointermove", handleWindowMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleWindowMove);
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });

    if (!gl) {
      setWebglFallback(true);
      return;
    }

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setWebglFallback(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglFallback(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglFallback(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, "a_pos");
    gl.useProgram(program);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_res");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uYaw = gl.getUniformLocation(program, "u_yaw");
    const uPitch = gl.getUniformLocation(program, "u_pitch");
    const uDist = gl.getUniformLocation(program, "u_dist");
    const uTargetY = gl.getUniformLocation(program, "u_targetY");
    const uShiftX = gl.getUniformLocation(program, "u_shiftX");

    let shiftTarget = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const w = Math.max(240, Math.floor(rect.width * dpr));
      const h = Math.max(240, Math.floor(rect.height * dpr));
      shiftTarget = mode === "background" && rect.width >= 1024 ? 1 : 0;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    let rafId = 0;
    const startTime = performance.now();
    let lastFrameTime = startTime;
    let currentShift = shiftTarget;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!isVisible) return;

      const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
      lastFrameTime = now;
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) / 1000;

      if (
        autoRotateRef.current &&
        !isDraggingRef.current &&
        !prefersReducedMotion
      ) {
        targetCameraRef.current.yaw += dt * 0.22;
      }

      const tgt = targetCameraRef.current;
      const cur = currentCameraRef.current;
      const smooth = 1 - Math.exp(-6.0 * dt);

      cur.yaw += (tgt.yaw + hoverOffsetRef.current.x * 0.2 - cur.yaw) * smooth;
      cur.pitch +=
        (Math.max(
          0.14,
          Math.min(1.05, tgt.pitch + hoverOffsetRef.current.y * 0.1)
        ) -
          cur.pitch) *
        smooth;
      cur.dist += (tgt.dist - cur.dist) * smooth;
      cur.targetY += (tgt.targetY - cur.targetY) * smooth;
      currentShift += (shiftTarget - currentShift) * smooth;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uYaw, cur.yaw);
      gl.uniform1f(uPitch, cur.pitch);
      gl.uniform1f(uDist, cur.dist);
      gl.uniform1f(uTargetY, cur.targetY);
      gl.uniform1f(uShiftX, currentShift);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [mode]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    targetCameraRef.current.yaw -= dx * 0.008;
    targetCameraRef.current.pitch = Math.max(
      0.14,
      Math.min(1.05, targetCameraRef.current.pitch + dy * 0.006)
    );
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const isBg = mode === "background";

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={
        isBg
          ? "absolute inset-0 w-full h-full overflow-hidden bg-[#050507] select-none cursor-grab active:cursor-grabbing"
          : "relative w-full h-[460px] rounded-3xl overflow-hidden border border-[#d4af37]/30 bg-[#07070b] select-none cursor-grab active:cursor-grabbing touch-none"
      }
    >
      {webglFallback ? (
        <div className="absolute inset-0 flex items-center justify-end pr-12 bg-[radial-gradient(circle_at_70%_50%,rgba(212,175,55,0.18),#050507_70%)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/image01.png"
            alt="Blason officiel Crown Chess Cup Édition 01"
            className="size-72 object-contain opacity-45"
          />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Scène 3D interactive de l'échiquier royal Crown Chess Cup en arrière-plan. Glissez pour faire pivoter le Roi couronné."
          className="block w-full h-full"
        />
      )}

      {/* Voiles de lisibilité cinématographiques (contraste WCAG 4.5:1 sur le texte à gauche, vue 3D dégagée à droite) */}
      {isBg && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050507]/95 via-[#050507]/68 to-[#050507]/15 lg:via-[#050507]/52 lg:to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050507] via-[#050507]/70 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#050507]/75 to-transparent" />
        </>
      )}

      {/* Dock flottant des contrôles 3D en bas à droite */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute bottom-5 right-4 sm:right-6 z-20 flex flex-wrap items-center gap-2"
      >
        <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md border border-[#d4af37]/25 px-3 py-1.5 text-[11px] font-medium text-[#f7df8b]">
          <SparklesIcon className="size-3.5 text-[#d4af37]" />
          <span>3D Interactive • Glissez le décor</span>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-black/75 backdrop-blur-md border border-[#d4af37]/30 p-1">
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => {
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b] ${
                  active
                    ? "bg-[#d4af37] text-[#08070a]"
                    : "text-zinc-300 hover:text-[#f7df8b]"
                }`}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={
              autoRotate
                ? "Mettre la rotation 3D en pause"
                : "Activer la rotation 3D automatique"
            }
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7df8b] ${
              autoRotate
                ? "text-[#f7df8b] bg-[#d4af37]/20"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <RefreshIcon className="size-3.5" />
            <span>{autoRotate ? "Auto" : "Fixe"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
