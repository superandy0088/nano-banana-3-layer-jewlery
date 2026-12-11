const VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vScreenUv;
  void main() {
    vScreenUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vScreenUv;

  uniform sampler2D uDayBare;
  uniform sampler2D uDayFull;
  uniform sampler2D uNightBare;
  uniform sampler2D uNightFull;
  uniform sampler2D uNormalsBare;
  uniform sampler2D uNormalsFull;
  uniform sampler2D uDepthBare;
  uniform sampler2D uDepthFull;
  uniform sampler2D uMasksWrist;
  uniform sampler2D uMasksRings;
  uniform sampler2D uPerception;

  uniform vec2 uResolution;
  uniform vec2 uImageSize;
  uniform vec2 uPointer;       // normalized -1..1
  uniform float uTime;
  uniform float uNightMix;     // 0 = day, 1 = night
  uniform vec3 uWristOn;       // b1, b2, b3 (0..1)
  uniform vec4 uRingsOn;       // r1, r2, r3, r4 (0..1)
  uniform float uHoverId;      // 0..7
  uniform float uZoom;         // 1.0 = wide, >1.0 = macro zoom
  uniform vec2 uFocus;         // normalized image focus point (0..1, top-down)
  uniform float uInspectMix;   // 0 = photograph, 1 = 5-column inspector
  uniform float uSplitX;       // 0.08..0.65 split position in screen X

  // Compute object-cover UV mapping with zoom and focus (top-down image coords)
  vec2 screenToImageUv(vec2 screenUv) {
    float viewAspect = uResolution.x / max(uResolution.y, 1.0);
    float imgAspect = uImageSize.x / max(uImageSize.y, 1.0);

    vec2 uv = vec2(screenUv.x, 1.0 - screenUv.y);
    if (viewAspect > imgAspect) {
      float scaleY = imgAspect / viewAspect;
      uv.y = (uv.y - 0.5) * scaleY + 0.5;
    } else {
      float scaleX = viewAspect / imgAspect;
      uv.x = (uv.x - 0.5) * scaleX + 0.5;
    }

    // Apply camera zoom centered on focus point (offset slightly right when zoomed so left spec panel breathes)
    if (uZoom > 1.001) {
      vec2 screenTarget = vec2(0.64, 0.50);
      uv = uFocus + (uv - screenTarget) / uZoom;
    }
    return uv;
  }

  float getItemToggle(float instId) {
    if (instId < 0.5) return 0.0;
    if (instId < 1.5) return uWristOn.x;
    if (instId < 2.5) return uWristOn.y;
    if (instId < 3.5) return uWristOn.z;
    if (instId < 4.5) return uRingsOn.x;
    if (instId < 5.5) return uRingsOn.y;
    if (instId < 6.5) return uRingsOn.z;
    return uRingsOn.w;
  }

  vec3 depthToEditorialRamp(float d) {
    // Karmelita-inspired editorial depth palette: deep indigo far -> copper/amber mid -> warm cream near
    vec3 c0 = vec3(0.085, 0.165, 0.285); // deep navy-indigo wall
    vec3 c1 = vec3(0.240, 0.315, 0.435); // slate mid-far
    vec3 c2 = vec3(0.760, 0.470, 0.275); // warm terracotta/copper
    vec3 c3 = vec3(0.875, 0.645, 0.390); // warm amber hand
    vec3 c4 = vec3(0.955, 0.905, 0.815); // luminous warm cream foreground

    if (d < 0.28) return mix(c0, c1, smoothstep(0.04, 0.28, d));
    if (d < 0.56) return mix(c1, c2, smoothstep(0.28, 0.56, d));
    if (d < 0.78) return mix(c2, c3, smoothstep(0.56, 0.78, d));
    return mix(c3, c4, smoothstep(0.78, 0.98, d));
  }

  vec3 materialColor(float matId) {
    if (matId < 0.5) return vec3(0.082, 0.082, 0.090); // Wall
    if (matId < 1.5) return vec3(0.165, 0.155, 0.145); // Table
    if (matId < 2.5) return vec3(0.425, 0.320, 0.260); // Skin
    if (matId < 3.5) return vec3(0.675, 0.545, 0.485); // Fingernail
    if (matId < 4.5) return vec3(0.910, 0.710, 0.280); // 18k Yellow Gold
    if (matId < 5.5) return vec3(0.755, 0.835, 0.925); // 18k White Gold
    return vec3(0.460, 0.960, 1.000);                  // Diamond (vivid cyan)
  }

  vec3 instanceColor(float instId) {
    if (instId < 1.5) return vec3(1.000, 0.780, 0.360);
    if (instId < 2.5) return vec3(0.955, 0.575, 0.340);
    if (instId < 3.5) return vec3(0.470, 0.840, 1.000);
    if (instId < 4.5) return vec3(1.000, 0.885, 0.500);
    if (instId < 5.5) return vec3(0.530, 1.000, 0.930);
    if (instId < 6.5) return vec3(1.000, 0.620, 0.770);
    return vec3(0.690, 0.640, 1.000);
  }

  // Procedural 4-point optical diffraction starburst for diamonds
  vec3 computeDiamondStarburst(vec2 uv, vec3 lightDir, vec3 normal, float activeFlare, float nightMix) {
    vec2 px = 1.0 / uImageSize;
    float glint = 0.0;
    vec3 spectral = vec3(0.0);

    // Sample cross + diagonal star rays around bright diamond facets
    vec2 d1 = vec2(1.0, 0.0);
    vec2 d2 = vec2(0.0, 1.0);
    vec2 d3 = normalize(vec2(0.7, 0.7));
    vec2 d4 = normalize(vec2(0.7, -0.7));

    float viewPulse = 0.65 + 0.35 * sin(uTime * 1.9 + uv.x * 42.0 + uv.y * 28.0 + uPointer.x * 6.0);
    float lightAlign = pow(max(dot(normal, normalize(lightDir + vec3(0.0, 0.0, 1.0))), 0.0), 10.0);

    for (int i = 1; i <= 5; i++) {
      float fi = float(i);
      float w = exp(-fi * 0.52) * 0.24;
      float stepLen = fi * 2.2;

      float fA = texture2D(uPerception, clamp(uv + d1 * px * stepLen, 0.002, 0.998)).a
               + texture2D(uPerception, clamp(uv - d1 * px * stepLen, 0.002, 0.998)).a;
      float fB = texture2D(uPerception, clamp(uv + d2 * px * stepLen, 0.002, 0.998)).a
               + texture2D(uPerception, clamp(uv - d2 * px * stepLen, 0.002, 0.998)).a;
      float fC = texture2D(uPerception, clamp(uv + d3 * px * stepLen * 0.75, 0.002, 0.998)).a
               + texture2D(uPerception, clamp(uv - d3 * px * stepLen * 0.75, 0.002, 0.998)).a;
      float fD = texture2D(uPerception, clamp(uv + d4 * px * stepLen * 0.75, 0.002, 0.998)).a
               + texture2D(uPerception, clamp(uv - d4 * px * stepLen * 0.75, 0.002, 0.998)).a;

      // Only let starburst radiate from toggled-on items
      float instA = floor(texture2D(uPerception, clamp(uv + d1 * px * stepLen, 0.002, 0.998)).b * 255.0 / 32.0 + 0.5);
      float instB = floor(texture2D(uPerception, clamp(uv - d1 * px * stepLen, 0.002, 0.998)).b * 255.0 / 32.0 + 0.5);
      float maskOn = max(getItemToggle(instA), getItemToggle(instB));

      float ray = (fA + fB + (fC + fD) * 0.55) * w * maskOn;
      glint += ray;

      // Subtle prismatic dispersion on outer rays
      spectral += vec3(
        ray * (1.0 + 0.22 * sin(fi * 1.1 + uPointer.x * 4.0)),
        ray * 1.0,
        ray * (1.0 + 0.26 * cos(fi * 1.1 - uPointer.y * 4.0))
      );
    }

    float boost = mix(0.65, 1.35, nightMix);
    float shimmer = (0.35 + 1.15 * lightAlign) * viewPulse * boost;
    vec3 coreFire = vec3(1.0, 0.97, 0.93) * activeFlare * pow(max(dot(normal, normalize(lightDir + vec3(0.0, 0.0, 1.0))), 0.0), 22.0) * 1.45 * boost;
    return coreFire + spectral * shimmer * 0.65;
  }

  void main() {
    vec2 baseUv = screenToImageUv(vScreenUv);

    // 1. Sample depth for 2.5D cursor parallax (subtle, editorial, never warps edges)
    float preDepth = texture2D(uDepthFull, clamp(baseUv, 0.002, 0.998)).r;
    float parallaxScale = mix(0.016, 0.006, clamp((uZoom - 1.0) * 0.5, 0.0, 1.0)) * (1.0 - uInspectMix * 0.35);
    vec2 parallaxOffset = vec2(-uPointer.x, uPointer.y * 0.72) * (preDepth - 0.45) * parallaxScale;
    // Slight inward overscan so parallax never exposes border clamp streaks
    vec2 uv = (baseUv - 0.5) * 0.968 + 0.5 + parallaxOffset;
    uv = clamp(uv, 0.002, 0.998);

    // 2. Sample masks & perception maps
    vec4 wMask = texture2D(uMasksWrist, uv);
    vec4 rMask = texture2D(uMasksRings, uv);
    vec4 perc  = texture2D(uPerception, uv);

    float itemAlpha = clamp(
      wMask.r * uWristOn.x +
      wMask.g * uWristOn.y +
      wMask.b * uWristOn.z +
      rMask.r * uRingsOn.x +
      rMask.g * uRingsOn.y +
      rMask.b * uRingsOn.z +
      rMask.a * uRingsOn.w,
      0.0, 1.0
    );

    float matBare = floor(perc.r * 255.0 / 36.0 + 0.5);
    float matFull = floor(perc.g * 255.0 / 36.0 + 0.5);
    float instId  = floor(perc.b * 255.0 / 32.0 + 0.5);
    float instOn  = getItemToggle(instId);
    float activeInst = instOn > 0.35 ? instId : 0.0;
    float activeMat  = activeInst > 0.5 ? matFull : matBare;
    float activeFlare = perc.a * instOn;

    // 3. Composite Day & Night photographic bases
    vec3 dayBare   = texture2D(uDayBare, uv).rgb;
    vec3 dayFull   = texture2D(uDayFull, uv).rgb;
    vec3 nightBare = texture2D(uNightBare, uv).rgb;
    vec3 nightFull = texture2D(uNightFull, uv).rgb;

    vec3 dayComp   = mix(dayBare, dayFull, itemAlpha);
    vec3 nightComp = mix(nightBare, nightFull, itemAlpha);
    vec3 photo     = mix(dayComp, nightComp, uNightMix);

    // 4. Composite Normals & Depth dynamically per active layers
    vec3 normBare = texture2D(uNormalsBare, uv).rgb;
    vec3 normFull = texture2D(uNormalsFull, uv).rgb;
    vec3 normRGB  = mix(normBare, normFull, max(itemAlpha, instOn));
    vec3 N        = normalize(normRGB * 2.0 - 1.0);

    float depthBare = texture2D(uDepthBare, uv).r;
    float depthFull = texture2D(uDepthFull, uv).r;
    float depthVal  = mix(depthBare, depthFull, max(itemAlpha, instOn));

    // 5. Real-time normal-driven dynamic specular sheen & diamond sparkles!
    vec3 lightDir = normalize(vec3(
      -0.38 + uPointer.x * 0.72 + sin(uTime * 0.7) * 0.06,
       0.48 - uPointer.y * 0.55 + cos(uTime * 0.5) * 0.05,
       0.82
    ));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 H = normalize(lightDir + viewDir);
    float specMetal = pow(max(dot(N, H), 0.0), 42.0);
    float specSkin  = pow(max(dot(N, H), 0.0), 14.0);

    // Subtle moving warm studio light across skin & table
    vec3 lightTint = mix(vec3(1.0, 0.97, 0.92), vec3(1.0, 0.80, 0.56), uNightMix);
    if (activeMat > 1.5 && activeMat < 3.5) {
      photo += lightTint * specSkin * mix(0.035, 0.065, uNightMix);
    }

    // Metallic glint on 18k Yellow Gold & White Gold
    if (activeMat > 3.5 && activeMat < 5.5) {
      vec3 metalTint = activeMat < 4.5
        ? mix(vec3(1.0, 0.88, 0.58), vec3(1.0, 0.78, 0.42), uNightMix)
        : mix(vec3(0.95, 0.98, 1.0), vec3(1.0, 0.92, 0.82), uNightMix);
      photo += metalTint * specMetal * mix(0.24, 0.42, uNightMix) * instOn;
    }

    // Diamond brilliance + optical starburst diffraction
    vec3 sparkle = computeDiamondStarburst(uv, lightDir, N, activeFlare, uNightMix);
    photo += sparkle;

    // Subtle refined luminous highlight on hovered jewellery piece (wide mode only)
    if (uHoverId > 0.5 && abs(activeInst - uHoverId) < 0.25 && uInspectMix < 0.1 && uZoom < 1.05) {
      float rim = pow(1.0 - max(dot(N, viewDir), 0.0), 2.0);
      photo += mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.88, 0.70), uNightMix) * (0.09 + 0.14 * rim);
    }

    // Gentle vignette in Night mode for cinematic depth
    float distCenter = length(vScreenUv - vec2(0.5, 0.5));
    photo *= 1.0 - distCenter * distCenter * mix(0.06, 0.22, uNightMix);

    // 6. 5-Column Interactive 3D Layer Map Inspector (Hold Spacebar)
    vec3 finalColor = photo;
    if (uInspectMix > 0.001) {
      vec3 inspectCol = photo;
      float sx = vScreenUv.x;

      if (sx >= uSplitX) {
        float t = clamp((sx - uSplitX) / max(1.0 - uSplitX, 0.001), 0.0, 0.9999);
        float band = floor(t * 4.0);

        if (band < 0.5) {
          // Column 1: NORMALS
          inspectCol = normRGB;
        } else if (band < 1.5) {
          // Column 2: DEPTH
          inspectCol = depthToEditorialRamp(depthVal);
        } else if (band < 2.5) {
          // Column 3: MATERIALS
          vec3 mCol = materialColor(activeMat);
          // Subtle shaded relief so material forms still feel sculptural
          float shade = 0.86 + 0.18 * max(N.z, 0.0);
          inspectCol = mCol * shade;
        } else {
          // Column 4: INSTANCES
          float lum = dot(photo, vec3(0.299, 0.587, 0.114));
          vec3 monoBg = vec3(lum * 0.42 + 0.04);
          if (activeInst > 0.5) {
            vec3 iCol = instanceColor(activeInst);
            float pulse = (uHoverId > 0.5 && abs(activeInst - uHoverId) < 0.25) ? 1.25 : 1.0;
            inspectCol = iCol * (0.88 + 0.18 * max(N.z, 0.0)) * pulse;
          } else {
            inspectCol = monoBg;
          }
        }
      }

      // Crisp 1px hairlines between inspector columns
      float pxW = 1.0 / max(uResolution.x, 1.0);
      if (abs(sx - uSplitX) < pxW * 1.1) {
        inspectCol = vec3(0.95, 0.93, 0.90);
      } else if (sx > uSplitX) {
        float colW = (1.0 - uSplitX) * 0.25;
        for (int k = 1; k <= 3; k++) {
          float divX = uSplitX + colW * float(k);
          if (abs(sx - divX) < pxW * 0.85) {
            inspectCol = mix(inspectCol, vec3(1.0, 1.0, 1.0), 0.35);
          }
        }
      }

      finalColor = mix(photo, inspectCol, uInspectMix);
    }

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const TEXTURE_MANIFEST = [
  { key: 'dayBare',     uniform: 'uDayBare',     url: '/assets/base_day_bare.webp',     linear: true },
  { key: 'dayFull',     uniform: 'uDayFull',     url: '/assets/base_day_full.webp',     linear: true },
  { key: 'nightBare',   uniform: 'uNightBare',   url: '/assets/base_night_bare.webp',   linear: true },
  { key: 'nightFull',   uniform: 'uNightFull',   url: '/assets/base_night_full.webp',   linear: true },
  { key: 'normalsBare', uniform: 'uNormalsBare', url: '/assets/normals_bare.webp',      linear: true },
  { key: 'normalsFull', uniform: 'uNormalsFull', url: '/assets/normals_full.webp',      linear: true },
  { key: 'depthBare',   uniform: 'uDepthBare',   url: '/assets/depth_bare.webp',        linear: true },
  { key: 'depthFull',   uniform: 'uDepthFull',   url: '/assets/depth_full.webp',        linear: true },
  { key: 'masksWrist',  uniform: 'uMasksWrist',  url: '/assets/masks_wrist.png',        linear: true },
  { key: 'masksRings',  uniform: 'uMasksRings',  url: '/assets/masks_rings.png',        linear: true },
  { key: 'perception',  uniform: 'uPerception',  url: '/assets/maps_perception.png',    linear: false },
];

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error('Shader compile failed: ' + info);
  }
  return shader;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error('Failed to load ' + url + ': ' + err));
    img.src = url;
  });
}

function extractCpuBuffer(img, targetW = 672, targetH = 378) {
  const c = document.createElement('canvas');
  c.width = targetW;
  c.height = targetH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return {
    width: targetW,
    height: targetH,
    data: ctx.getImageData(0, 0, targetW, targetH).data,
  };
}

export class LayerCompositor {
  constructor(canvas, onReady) {
    this.canvas = canvas;
    this.onReady = onReady;
    this.gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!this.gl) {
      throw new Error('WebGL is not supported in this browser.');
    }

    this.imageSize = [1344, 756];
    this.cpuPerc = null;
    this.cpuDepthBare = null;
    this.cpuDepthFull = null;
    this.ready = false;
    this.destroyed = false;
    this.rafId = 0;

    // Animated render state (smoothly lerped toward target)
    this.current = {
      pointer: [0, 0],
      nightMix: 0,
      wristOn: [1, 1, 1],
      ringsOn: [1, 1, 1, 1],
      zoom: 1,
      focus: [0.5, 0.5],
      inspectMix: 0,
      splitX: 0.215,
    };
    this.target = {
      pointer: [0, 0],
      nightMix: 0,
      wristOn: [1, 1, 1],
      ringsOn: [1, 1, 1, 1],
      hoverId: 0,
      zoom: 1,
      focus: [0.5, 0.5],
      inspectMix: 0,
      splitX: 0.215,
    };

    this.initProgram();
    this.loadAllTextures();
  }

  initProgram() {
    const gl = this.gl;
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error('Program link failed: ' + gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);
    this.program = program;

    const verts = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.uniforms = {};
    const names = [
      'uResolution', 'uImageSize', 'uPointer', 'uTime', 'uNightMix',
      'uWristOn', 'uRingsOn', 'uHoverId', 'uZoom', 'uFocus',
      'uInspectMix', 'uSplitX',
      ...TEXTURE_MANIFEST.map((t) => t.uniform),
    ];
    for (const name of names) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
  }

  async loadAllTextures() {
    const gl = this.gl;
    const loaded = await Promise.all(
      TEXTURE_MANIFEST.map(async (item, unit) => {
        const img = await loadImage(item.url);
        return { item, unit, img };
      })
    );
    if (this.destroyed) return;

    this.textures = [];
    for (const { item, unit, img } of loaded) {
      if (item.key === 'dayFull') {
        this.imageSize = [img.naturalWidth || 1344, img.naturalHeight || 756];
      }
      if (item.key === 'perception') {
        this.cpuPerc = extractCpuBuffer(img, 672, 378);
      } else if (item.key === 'depthBare') {
        this.cpuDepthBare = extractCpuBuffer(img, 672, 378);
      } else if (item.key === 'depthFull') {
        this.cpuDepthFull = extractCpuBuffer(img, 672, 378);
      }

      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const filter = item.linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.uniform1i(this.uniforms[item.uniform], unit);
      this.textures.push(tex);
    }

    this.ready = true;
    if (this.onReady) this.onReady();
    this.startLoop();
  }

  setTargets(next) {
    Object.assign(this.target, next);
  }

  // Convert normalized screen coordinates (0..1 top-down) -> image UV matching shader cover-fit & zoom
  screenToImageUv(normX, normY) {
    const viewW = this.canvas.clientWidth || 1;
    const viewH = this.canvas.clientHeight || 1;
    const viewAspect = viewW / viewH;
    const imgAspect = this.imageSize[0] / this.imageSize[1];

    let u = normX;
    let v = normY;
    if (viewAspect > imgAspect) {
      const scaleY = imgAspect / viewAspect;
      v = (v - 0.5) * scaleY + 0.5;
    } else {
      const scaleX = viewAspect / imgAspect;
      u = (u - 0.5) * scaleX + 0.5;
    }

    if (this.current.zoom > 1.001) {
      u = this.current.focus[0] + (u - 0.64) / this.current.zoom;
      v = this.current.focus[1] + (v - 0.50) / this.current.zoom;
    }

    // Match subtle overscan
    u = (u - 0.5) * 0.968 + 0.5;
    v = (v - 0.5) * 0.968 + 0.5;
    return [Math.min(0.998, Math.max(0.002, u)), Math.min(0.998, Math.max(0.002, v))];
  }

  // Fast CPU query of exact active instance, material, and metric depth at cursor
  sampleAtScreen(normX, normY, activeFlags) {
    if (!this.cpuPerc || !this.cpuDepthBare || !this.cpuDepthFull) {
      return { instanceId: 0, materialId: 0, distanceMeters: 0.65 };
    }
    const [u, v] = this.screenToImageUv(normX, normY);
    const w = this.cpuPerc.width;
    const h = this.cpuPerc.height;
    const px = Math.min(w - 1, Math.max(0, Math.floor(u * w)));
    const py = Math.min(h - 1, Math.max(0, Math.floor(v * h)));
    const idx = (py * w + px) * 4;

    const matBare = Math.round(this.cpuPerc.data[idx] / 36);
    const matFull = Math.round(this.cpuPerc.data[idx + 1] / 36);
    const rawInst = Math.round(this.cpuPerc.data[idx + 2] / 32);

    const isInstActive = rawInst > 0 && activeFlags[rawInst - 1];
    const instanceId = isInstActive ? rawInst : 0;
    const materialId = isInstActive ? matFull : matBare;

    const dRaw = (isInstActive ? this.cpuDepthFull.data[idx] : this.cpuDepthBare.data[idx]) / 255;
    // Map normalized depth (0 = far plaster wall ~1.45m, 1 = near table foreground ~0.42m)
    const distanceMeters = 1.46 - dRaw * 1.02;

    return { instanceId, materialId, distanceMeters };
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  startLoop() {
    const startTime = performance.now();
    const lerp = (a, b, t) => a + (b - a) * t;

    const frame = (now) => {
      if (this.destroyed) return;
      this.resize();

      const c = this.current;
      const t = this.target;
      c.pointer[0] = lerp(c.pointer[0], t.pointer[0], 0.085);
      c.pointer[1] = lerp(c.pointer[1], t.pointer[1], 0.085);
      c.nightMix   = lerp(c.nightMix, t.nightMix, 0.09);
      c.zoom       = lerp(c.zoom, t.zoom, 0.11);
      c.focus[0]   = lerp(c.focus[0], t.focus[0], 0.11);
      c.focus[1]   = lerp(c.focus[1], t.focus[1], 0.11);
      c.inspectMix = lerp(c.inspectMix, t.inspectMix, 0.18);
      c.splitX     = lerp(c.splitX, t.splitX, 0.25);

      for (let i = 0; i < 3; i++) c.wristOn[i] = lerp(c.wristOn[i], t.wristOn[i], 0.18);
      for (let i = 0; i < 4; i++) c.ringsOn[i] = lerp(c.ringsOn[i], t.ringsOn[i], 0.18);

      const gl = this.gl;
      gl.useProgram(this.program);
      gl.uniform2f(this.uniforms.uResolution, this.canvas.width, this.canvas.height);
      gl.uniform2f(this.uniforms.uImageSize, this.imageSize[0], this.imageSize[1]);
      gl.uniform2f(this.uniforms.uPointer, c.pointer[0], c.pointer[1]);
      gl.uniform1f(this.uniforms.uTime, (now - startTime) * 0.001);
      gl.uniform1f(this.uniforms.uNightMix, c.nightMix);
      gl.uniform3f(this.uniforms.uWristOn, c.wristOn[0], c.wristOn[1], c.wristOn[2]);
      gl.uniform4f(this.uniforms.uRingsOn, c.ringsOn[0], c.ringsOn[1], c.ringsOn[2], c.ringsOn[3]);
      gl.uniform1f(this.uniforms.uHoverId, t.hoverId || 0);
      gl.uniform1f(this.uniforms.uZoom, c.zoom);
      gl.uniform2f(this.uniforms.uFocus, c.focus[0], c.focus[1]);
      gl.uniform1f(this.uniforms.uInspectMix, c.inspectMix);
      gl.uniform1f(this.uniforms.uSplitX, c.splitX);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.textures) {
      for (const tex of this.textures) this.gl.deleteTexture(tex);
    }
  }
}
