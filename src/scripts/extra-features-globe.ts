import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  HalfFloatType,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedInterleavedBuffer,
  InstancedMesh,
  InterleavedBufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PMREMGenerator,
  PerspectiveCamera,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Sphere,
  SphereGeometry,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  BackSide,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  KernelSize,
  NoiseEffect,
  RenderPass,
} from 'postprocessing';
import { GLOBE_TEXTURE_URLS } from '../data/home/extra-features';
import {
  CITY_COORDS,
  DATACENTER_COORDS,
  ORDER_ARCS,
} from '../data/home/extra-features-coords';

interface CreateGlobeOptions {
  stage: HTMLElement;
  mount: HTMLElement;
  factoidElements: HTMLElement[];
  onDraggingChange: (dragging: boolean) => void;
}

interface GlobeResources {
  globeEnvMap: Texture;
  equirectangularMap: Texture;
  landColors: Texture;
  waterColors: Texture;
  cityDot: Texture;
}

const DEG2RAD = Math.PI / 180;

function latLngToVector3(lat: number, lng: number, radius: number): Vector3 {
  const latRad = MathUtils.degToRad(lat);
  const lngRad = MathUtils.degToRad(-lng);
  return new Vector3(
    Math.cos(latRad) * Math.cos(lngRad) * radius,
    Math.sin(latRad) * radius,
    Math.cos(latRad) * Math.sin(lngRad) * radius,
  );
}

function latLngToPoint(lat: number, lng: number): [number, number, number] {
  const phi = (90 - lat) * DEG2RAD;
  const theta = (lng + 180) * DEG2RAD;
  return [
    -(Math.sin(phi) * Math.cos(theta)),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta),
  ];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.min(Math.max(t, 0), 1);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function haversineInterpolate(a: [number, number], b: [number, number]) {
  const x0 = a[0] * DEG2RAD;
  const y0 = a[1] * DEG2RAD;
  const x1 = b[0] * DEG2RAD;
  const y1 = b[1] * DEG2RAD;
  const cy0 = Math.cos(y0);
  const sy0 = Math.sin(y0);
  const cy1 = Math.cos(y1);
  const sy1 = Math.sin(y1);
  const kx0 = cy0 * Math.cos(x0);
  const ky0 = cy0 * Math.sin(x0);
  const kx1 = cy1 * Math.cos(x1);
  const ky1 = cy1 * Math.sin(x1);

  const sinHalfY = Math.sin((y1 - y0) * 0.5);
  const sinHalfX = Math.sin((x1 - x0) * 0.5);
  const d = 2 * Math.asin(Math.sqrt(sinHalfY * sinHalfY + cy0 * cy1 * sinHalfX * sinHalfX));
  const sinD = Math.sin(d);

  return (t: number): Vector3 => {
    if (!d) return new Vector3(kx0, sy0, -ky0);
    const angle = t * d;
    const A = Math.sin(d - angle) / sinD;
    const B = Math.sin(angle) / sinD;
    return new Vector3(A * kx0 + B * kx1, A * sy0 + B * sy1, -(A * ky0 + B * ky1));
  };
}

function createArcCurve(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  radius: number,
  minHeight: number,
  maxHeight: number,
) {
  const start = latLngToVector3(fromLat, fromLng, radius);
  const end = latLngToVector3(toLat, toLng, radius);
  const distance = start.distanceTo(end);
  const ratio = clamp(distance / (radius * 2), 0, 1);
  const height = lerp(minHeight, maxHeight, ratio * ratio);
  const interp = haversineInterpolate([toLng, toLat], [fromLng, fromLat]);
  return {
    start,
    midCoord1: interp(0.25).multiplyScalar(radius + height),
    midCoord2: interp(0.75).multiplyScalar(radius + height),
    end,
    distance,
  };
}

// --- Globe Sphere Shader ---
const GLOBE_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vReflectLand;
varying vec3 vReflectWater;
varying vec3 vPosition;
varying float vNoiseQualityFresnel;
varying vec2 vNoiseQualityBounds;

const float uRoughness = 0.45;
const float uRoughness2 = 1.0;

uniform float uNoiseQuality;
uniform mat3 envMapRotation;

vec3 inverseTransformDirection(in vec3 dir, in mat4 matrix) {
  return normalize((vec4(dir, 0.0) * matrix).xyz);
}

vec3 calculateReflection(vec3 viewDir, vec3 n, float rough) {
  vec3 reflectVec = reflect(-viewDir, n);
  reflectVec = normalize(mix(reflectVec, n, rough * rough));
  reflectVec = inverseTransformDirection(reflectVec, viewMatrix);
  reflectVec = (viewMatrix * vec4(envMapRotation * reflectVec, 0.0)).xyz;
  return reflectVec;
}

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec3 viewNormal = normalize(normalMatrix * normal);
  vec3 viewDir = normalize(-mvPosition.xyz);

  vUv = uv;
  vPosition = mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;

  vReflectLand = calculateReflection(viewDir, viewNormal, uRoughness2);
  vReflectWater = calculateReflection(viewDir, viewNormal, uRoughness);

  float lower = mix(0.45, 0.0, uNoiseQuality);
  float higher = mix(0.65, 1.0, uNoiseQuality);
  vNoiseQualityBounds = vec2(lower, higher);

  vNoiseQualityFresnel = 1.0 - dot(viewNormal, viewDir);
  vNoiseQualityFresnel = 1.0 - pow(vNoiseQualityFresnel, mix(0.25, 3.0, uNoiseQuality)) * 1.5;
  vNoiseQualityFresnel = clamp(vNoiseQualityFresnel, 0.0, 1.0);
}
`;

const GLOBE_FRAG = /* glsl */ `
#include <common>
#include <cube_uv_reflection_fragment>

const float uShoreThreshold = 0.39;
const float uWaterShadowMultiplier = 1.2;
const float uRoughness = 0.45;
const float uEnvMapIntensity = 0.02;
const float uNoiseScale = 1500.0;
const float uNoiseStrength = 0.75;
const float uBloomIntensity = 2.6;

const float uRoughness2 = 1.0;
const float uEnvMapIntensity2 = 0.19;
const float uNoiseScale2 = 2000.0;
const float uNoiseStrength2 = 1.0;
const float uBloomIntensity2 = 1.28;

varying vec2 vUv;
varying vec3 vReflectLand;
varying vec3 vReflectWater;
varying vec3 vPosition;
varying vec2 vNoiseQualityBounds;
varying float vNoiseQualityFresnel;

uniform sampler2D uEquirectangularMap;
uniform sampler2D uWaterColors;
uniform sampler2D uLandColors;
uniform float uNoiseQuality;
uniform float uTime;
uniform sampler2D envMap;
uniform float uLandEnvMultiplier;

float psrdnoise(vec2 x, float alpha, out vec2 gradient) {
  vec2 uv = vec2(x.x + x.y * 0.5, x.y);
  vec2 i0 = floor(uv);
  vec2 f0 = fract(uv);
  float cmp = step(f0.y, f0.x);
  vec2 o1 = vec2(cmp, 1.0 - cmp);
  vec2 i1 = i0 + o1;
  vec2 i2 = i0 + vec2(1.0, 1.0);

  vec2 v0 = vec2(i0.x - i0.y * 0.5, i0.y);
  vec2 v1 = vec2(v0.x + o1.x - o1.y * 0.5, v0.y + o1.y);
  vec2 v2 = vec2(v0.x + 0.5, v0.y + 1.0);

  vec2 x0 = x - v0;
  vec2 x1 = x - v1;
  vec2 x2 = x - v2;

  vec3 iu = vec3(i0.x, i1.x, i2.x);
  vec3 iv = vec3(i0.y, i1.y, i2.y);

  vec3 hash = mod(iu, 289.0);
  hash = mod((hash * 51.0 + 2.0) * hash + iv, 289.0);
  hash = mod((hash * 34.0 + 10.0) * hash, 289.0);

  vec3 psi = hash * 0.07482 + alpha;
  vec3 gx = cos(psi);
  vec3 gy = sin(psi);

  vec2 g0 = vec2(gx.x, gy.x);
  vec2 g1 = vec2(gx.y, gy.y);
  vec2 g2 = vec2(gx.z, gy.z);

  vec3 w = max(0.8 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)), 0.0);
  vec3 w2 = w * w;
  vec3 w4 = w2 * w2;
  vec3 gdotx = vec3(dot(g0, x0), dot(g1, x1), dot(g2, x2));
  float n = dot(w4, gdotx);

  vec3 w3 = w2 * w;
  vec3 dw = -8.0 * w3 * gdotx;
  vec2 dn0 = w4.x * g0 + dw.x * x0;
  vec2 dn1 = w4.y * g1 + dw.y * x1;
  vec2 dn2 = w4.z * g2 + dw.z * x2;
  gradient = 10.9 * (dn0 + dn1 + dn2);

  return 10.9 * n;
}

float luma(vec3 color) {
  return dot(color, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec4 equirectangularMapColor = texture2D(uEquirectangularMap, vUv);
  float mixFactor = step(uShoreThreshold, equirectangularMapColor.r);
  float roughnessFactor = mix(uRoughness2, uRoughness, mixFactor);
  float customEnvMapIntensity = mix(uEnvMapIntensity2 * uLandEnvMultiplier, uEnvMapIntensity, mixFactor);
  float bloomIntensity = mix(uBloomIntensity2, uBloomIntensity, mixFactor);

  vec4 envMapColor = vec4(customEnvMapIntensity);
  roughnessFactor *= mix(1.15, 1.0, uNoiseQuality);

  if (equirectangularMapColor.r > uShoreThreshold) {
    envMapColor *= textureCubeUV(envMap, vReflectWater, roughnessFactor);
  } else {
    envMapColor *= textureCubeUV(envMap, vReflectLand, roughnessFactor);
  }

  vec2 v = vec2(uNoiseScale * vUv);
  vec2 g;
  float noise = 0.5 + 0.4 * psrdnoise(v, 2.0 * uTime, g);
  noise *= uNoiseStrength;
  noise = mix(vNoiseQualityBounds.x, vNoiseQualityBounds.y, noise);
  noise = mix(0.5, noise, vNoiseQualityFresnel);
  noise *= uNoiseStrength;

  float adjustedBrightness = luma(envMapColor.rgb) * (1.0 - equirectangularMapColor.b * uWaterShadowMultiplier);
  float lerpFactor = clamp(noise * adjustedBrightness, 0.0, 1.0);

  if (equirectangularMapColor.r > uShoreThreshold) {
    gl_FragColor.rgb = texture2D(uWaterColors, vec2(lerpFactor, 0.5)).rgb;
  } else {
    gl_FragColor.rgb = texture2D(uLandColors, vec2(lerpFactor, 0.5)).rgb;
  }

  gl_FragColor.rgb *= bloomIntensity;
  gl_FragColor.a = 1.0;
  gl_FragColor = linearToOutputTexel(gl_FragColor);
}
`;

class GlobeMesh extends Object3D {
  material: MeshStandardMaterial;
  shader: WebGLProgramParametersWithUniforms | null = null;
  highlightTime = 0;
  highlightTarget = 0;
  spinTime = 0;
  isSpinning = false;

  constructor(resources: GlobeResources) {
    super();
    resources.equirectangularMap.minFilter = LinearMipmapLinearFilter;
    resources.equirectangularMap.magFilter = LinearFilter;
    resources.waterColors.minFilter = LinearFilter;
    resources.waterColors.magFilter = LinearFilter;
    resources.landColors.minFilter = LinearFilter;
    resources.landColors.magFilter = LinearFilter;

    this.material = new MeshStandardMaterial();
    this.material.onBeforeCompile = (shader) => {
      this.shader = shader;
      Object.assign(shader.uniforms, {
        uTime: { value: 0 },
        uEquirectangularMap: { value: resources.equirectangularMap },
        uWaterColors: { value: resources.waterColors },
        uLandColors: { value: resources.landColors },
        uNoiseQuality: { value: 1 },
        uLandEnvMultiplier: { value: 1 },
      });
      shader.vertexShader = GLOBE_VERT;
      shader.fragmentShader = GLOBE_FRAG;
    };

    const sphere = new Mesh(new IcosahedronGeometry(1, 14), this.material);
    sphere.renderOrder = 0;
    sphere.rotation.set(0, Math.PI, 0);
    this.add(sphere);

    const backingMat = new ShaderMaterial({
      vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'void main(){gl_FragColor=vec4(0.0,0.0,0.0,0.01);}',
      transparent: true,
      side: BackSide,
    });
    const backing = new Mesh(new SphereGeometry(2, 10, 10), backingMat);
    backing.renderOrder = -1;
    this.add(backing);
  }

  update(height: number, pixelRatio: number, elapsed: number, delta: number) {
    if (!this.shader) return;
    const quality = (clamp(height * pixelRatio, 400, 1800) - 400) / (1800 - 400);
    this.shader.uniforms.uNoiseQuality.value = quality;
    this.shader.uniforms.uTime.value = elapsed;

    if (this.highlightTarget !== this.highlightTime) {
      const dir = this.highlightTarget > this.highlightTime ? 1 : -1;
      this.highlightTime = clamp(this.highlightTime + (dir * delta) / 0.4, 0, 1);
      this.shader.uniforms.uLandEnvMultiplier.value = lerp(1, 3, this.highlightTime);
    }

    if (this.isSpinning) {
      this.spinTime += delta / 1.5;
      if (this.spinTime > 1) {
        this.isSpinning = false;
      } else {
        this.rotateY(-Math.sin(Math.PI * this.spinTime) * 0.1);
      }
    }
  }

  spin() {
    this.isSpinning = true;
    this.spinTime = 0;
  }

  highlightLand() {
    this.highlightTarget = 1;
  }

  unhighlightLand() {
    this.highlightTarget = 0;
  }

  destroy() {
    this.material.dispose();
    this.shader = null;
  }
}

class ArcsSystem extends Object3D {
  maxArcs = 1000;
  duration = 1;
  minHeight = 0;
  maxHeight = 1;
  instances: { startTime: number }[];
  mesh: InstancedMesh;
  timeUniform = { value: 0 };

  constructor() {
    super();
    const segments = 30;
    const geo = new BufferGeometry();
    const indices = new Uint16Array(segments * 6);
    const positions = new Float32Array((segments + 1) * 2 * 3);
    const uvs = new Float32Array((segments + 1) * 2 * 2);

    for (let i = 0, j = 0; j < segments * 6; i += 2, j += 6) {
      indices[j] = i;
      indices[j + 1] = i + 1;
      indices[j + 2] = i + 2;
      indices[j + 3] = i + 2;
      indices[j + 4] = i + 1;
      indices[j + 5] = i + 3;
    }
    for (let i = 0; i <= segments; i++) {
      const v = i / segments;
      uvs[i * 4] = 0;
      uvs[i * 4 + 1] = v;
      uvs[i * 4 + 2] = 1;
      uvs[i * 4 + 3] = v;
    }

    geo.setIndex(new BufferAttribute(indices, 1));
    geo.setAttribute('position', new BufferAttribute(positions, 3));
    geo.setAttribute('uv', new BufferAttribute(uvs, 2));

    const interleaved = new InstancedInterleavedBuffer(new Float32Array(this.maxArcs * 15), 15);
    geo.setAttribute('startPos', new InterleavedBufferAttribute(interleaved, 3, 0));
    geo.setAttribute('midCoord1', new InterleavedBufferAttribute(interleaved, 3, 3));
    geo.setAttribute('midCoord2', new InterleavedBufferAttribute(interleaved, 3, 6));
    geo.setAttribute('endPos', new InterleavedBufferAttribute(interleaved, 3, 9));
    geo.setAttribute('startTime', new InterleavedBufferAttribute(interleaved, 1, 12));
    geo.setAttribute('distance', new InterleavedBufferAttribute(interleaved, 1, 13));

    for (let i = 0; i < this.maxArcs; i++) {
      (geo.attributes.startTime as InterleavedBufferAttribute).setX(i, -2);
    }

    const mat = new ShaderMaterial({
      uniforms: {
        uTime: this.timeUniform,
        thickness: { value: 0.0018 },
        noiseScale: { value: { x: 800, y: 800 } },
        opacity: { value: 1 },
        duration: { value: 1 },
        color: { value: new Color(0xffffff) },
      },
      vertexShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        uniform float thickness;
        uniform vec3 color;
        uniform float opacity;
        uniform float duration;
        uniform vec2 noiseScale;
        attribute vec3 startPos;
        attribute vec3 midCoord1;
        attribute vec3 midCoord2;
        attribute vec3 endPos;
        attribute float startTime;
        attribute float distance;
        varying vec3 vColor;
        varying float age;
        varying vec2 vUv;
        varying float vAlpha;
        varying vec2 vNoiseScale;

        vec3 cubicBezier(vec3 a, vec3 b, vec3 c, vec3 d, float t) {
          float u = 1.0 - t;
          return u*u*u*a + 3.0*u*u*t*b + 3.0*u*t*t*c + t*t*t*d;
        }
        vec3 cubicBezierTangent(vec3 a, vec3 b, vec3 c, vec3 d, float t) {
          float u = 1.0 - t;
          return normalize(-3.0*u*u*a + 3.0*(3.0*t*t - 4.0*t + 1.0)*b + 3.0*(2.0*t - 3.0*t*t)*c + 3.0*t*t*d);
        }

        void main() {
          age = clamp((uTime - startTime) / duration, 0.0, 2.0);
          if (age <= 0.0 || age >= 2.0) return;
          float t = uv.y;
          float side = 2.0 * uv.x - 1.0;
          vec3 pos = (modelMatrix * vec4(cubicBezier(startPos, midCoord1, midCoord2, endPos, t), 1.0)).xyz;
          vec3 dir = (modelMatrix * vec4(cubicBezierTangent(startPos, midCoord1, midCoord2, endPos, t), 1.0)).xyz;
          vec3 look = normalize(pos - cameraPosition);
          vec3 offset = cross(look, dir * side);
          vec3 adjusted = pos + normalize(offset) * thickness;
          vUv = uv;
          vAlpha = opacity;
          vColor = color;
          vNoiseScale = vec2(thickness * 2.0, distance) * noiseScale;
          gl_Position = projectionMatrix * viewMatrix * vec4(adjusted, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        varying vec2 vUv;
        varying float age;
        varying vec2 vNoiseScale;
        float rand(vec2 n) { return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453); }
        float noise(vec2 n) {
          const vec2 d = vec2(0.0, 1.0);
          vec2 b = floor(n), f = smoothstep(vec2(0.0), vec2(1.0), fract(n));
          return mix(mix(rand(b), rand(b + d.yx), f.x), mix(rand(b + d.xy), rand(b + d.yy), f.x), f.y);
        }
        float ramp(float t) {
          float v = step(0.0, t) * (1.0 - step(1.0, t));
          return smoothstep(0.0, 1.0, (1.0 - t)) * v;
        }
        void main() {
          if (age <= 0.0 || age >= 2.0) discard;
          float r = ramp(age - vUv.y);
          float n = noise(vUv * vNoiseScale);
          float alpha = step(1.0 - r, n);
          gl_FragColor = vec4(vColor, alpha * vAlpha);
        }
      `,
      depthWrite: false,
      transparent: true,
    });

    this.instances = Array.from({ length: this.maxArcs }, () => ({ startTime: -1e4 }));
    this.mesh = new InstancedMesh(geo, mat, this.maxArcs);
    this.add(this.mesh);
  }

  update(delta: number) {
    this.timeUniform.value += delta;
  }

  send(arc: { fromLat: number; fromLng: number; toLat: number; toLng: number }) {
    const idx = this.instances.findIndex(
      (item) => item.startTime < 0 || this.timeUniform.value - item.startTime >= 2,
    );
    if (idx < 0) return null;

    const startTime = this.timeUniform.value + Math.random() * 2;
    this.instances[idx].startTime = startTime;
    const { start, midCoord1, midCoord2, end, distance } = createArcCurve(
      arc.fromLat,
      arc.fromLng,
      arc.toLat,
      arc.toLng,
      1,
      this.minHeight,
      this.maxHeight,
    );

    const attrs = this.mesh.geometry.attributes;
    (attrs.startPos as InterleavedBufferAttribute).setXYZ(idx, start.x, start.y, start.z);
    (attrs.midCoord1 as InterleavedBufferAttribute).setXYZ(idx, midCoord1.x, midCoord1.y, midCoord1.z);
    (attrs.midCoord2 as InterleavedBufferAttribute).setXYZ(idx, midCoord2.x, midCoord2.y, midCoord2.z);
    (attrs.endPos as InterleavedBufferAttribute).setXYZ(idx, end.x, end.y, end.z);
    (attrs.startTime as InterleavedBufferAttribute).setX(idx, startTime);
    (attrs.distance as InterleavedBufferAttribute).setX(idx, distance);
    (attrs.startPos as InterleavedBufferAttribute).data.needsUpdate = true;

    return {
      impactPosition: [end.x, end.y, end.z] as [number, number, number],
      impactTime: startTime + this.duration,
    };
  }

  destroy() {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
    this.mesh.dispose();
  }
}

class DotField extends Points {
  targetScale: number;
  scaleMultiplier: number;

  constructor(options: {
    resources: GlobeResources;
    data: readonly [number, number][];
    color?: string;
    dotSize?: number;
    bloomIntensity?: number;
    offset?: number;
    hidden?: boolean;
  }) {
    const {
      resources,
      data,
      color = '#ffb670',
      dotSize = 12,
      bloomIntensity = 2,
      offset = 0.001,
      hidden = false,
    } = options;
    const coords: number[] = [];
    const r = 1 + offset;
    for (const [lat, lng] of data) {
      const [x, y, z] = latLngToPoint(lat, lng);
      coords.push(x * r, y * r, z * r);
    }

    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(coords), 3));
    geo.computeBoundingSphere();

    const initialScale = hidden ? 0 : 1;
    const mat = new ShaderMaterial({
      uniforms: {
        size: { value: dotSize },
        color: { value: new Color(color) },
        dotTexture: { value: resources.cityDot },
        alphaTest: { value: 0.9 },
        bloomIntensity: { value: bloomIntensity },
        scaleMultiplier: { value: initialScale },
      },
      vertexShader: /* glsl */ `
        uniform float size;
        uniform float scaleMultiplier;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (size / -mvPosition.z) * scaleMultiplier;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 color;
        uniform sampler2D dotTexture;
        uniform float alphaTest;
        uniform float bloomIntensity;
        void main() {
          gl_FragColor = texture2D(dotTexture, gl_PointCoord);
          if (gl_FragColor.a < alphaTest) discard;
          gl_FragColor.rgb = color * bloomIntensity;
        }
      `,
      transparent: true,
    });

    super(geo, mat);
    this.renderOrder = 1;
    this.scaleMultiplier = initialScale;
    this.targetScale = initialScale;
  }

  animateIn() {
    this.targetScale = 1;
  }

  animateOut() {
    this.targetScale = 0;
  }

  update(delta: number) {
    if (this.scaleMultiplier !== this.targetScale) {
      const dir = this.targetScale > this.scaleMultiplier ? 1 : -1;
      this.scaleMultiplier = clamp(this.scaleMultiplier + (dir * delta) / 0.4, 0, 1);
      (this.material as ShaderMaterial).uniforms.scaleMultiplier.value = this.scaleMultiplier;
    }
  }

  destroy() {
    this.geometry.dispose();
    (this.material as ShaderMaterial).dispose();
  }
}

class ImpactParticles extends Object3D {
  maxParticles = 2000;
  duration = 1;
  elapsed = 0;
  particles: { startTime: number }[];
  mesh: Points;

  constructor(resources: GlobeResources, size: number) {
    super();
    const geo = new BufferGeometry();
    const pos = new Float32Array(this.maxParticles * 3);
    const times = new Float32Array(this.maxParticles).fill(-this.duration * 2);
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('startTime', new BufferAttribute(times, 1));
    geo.boundingSphere = new Sphere(new Vector3(0, 0, 0), 1.5);

    const mat = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        duration: { value: this.duration },
        size: { value: size },
        color: { value: new Color('#ffb670') },
        map: { value: resources.cityDot },
        alphaTest: { value: 0.9 },
        bloomIntensity: { value: 2.4 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float duration;
        uniform float size;
        attribute float startTime;
        varying float t;
        float easeOutBack(float x) { float s = 1.70158; x -= 1.0; return x*x*((s+1.0)*x+s)+1.0; }
        float easeInBack(float x) { float s = 2.70158; return x*x*((s+1.0)*x-s); }
        void main() {
          t = clamp((uTime - startTime) / duration, 0.0, 2.0);
          if (t <= 0.0 || t >= 2.0) return;
          float s;
          if (t < 0.4) s = easeOutBack(clamp(t / 0.4, 0.0, 1.0));
          else if (t < 1.5) s = 1.0;
          else s = 1.0 - easeInBack(clamp((t - 1.5) / 0.5, 0.0, 1.0));
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = s * 1.75 * size * (1.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform sampler2D map;
        uniform float alphaTest;
        uniform vec3 color;
        uniform float bloomIntensity;
        varying float t;
        void main() {
          if (t <= 0.0 || t >= 2.0) discard;
          gl_FragColor = texture2D(map, gl_PointCoord);
          if (gl_FragColor.a < alphaTest) discard;
          gl_FragColor.rgb = color * bloomIntensity;
        }
      `,
      transparent: true,
    });

    this.mesh = new Points(geo, mat);
    this.mesh.renderOrder = 1;
    this.add(this.mesh);
    this.particles = Array.from({ length: this.maxParticles }, () => ({ startTime: -1e4 }));
  }

  send(impact: { impactPosition: [number, number, number]; impactTime: number }) {
    const idx = this.particles.findIndex(
      (p) => p.startTime < 0 || this.elapsed - p.startTime >= 2,
    );
    if (idx < 0) return;
    this.particles[idx].startTime = impact.impactTime;
    const [x, y, z] = impact.impactPosition;
    const attrs = this.mesh.geometry.attributes;
    (attrs.position as BufferAttribute).setXYZ(idx, x * 1.001, y * 1.001, z * 1.001);
    (attrs.startTime as BufferAttribute).setX(idx, impact.impactTime);
    attrs.position.needsUpdate = true;
    attrs.startTime.needsUpdate = true;
  }

  update(delta: number) {
    this.elapsed += delta;
    (this.mesh.material as ShaderMaterial).uniforms.uTime.value = this.elapsed;
  }

  destroy() {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
  }
}

class FireworksSystem extends Object3D {
  mesh: InstancedMesh;
  instances: { startTime: number }[];
  timeUniform = { value: 0 };
  duration = 2.1;

  constructor(count = 50) {
    super();
    const geo = new BufferGeometry();
    const indices: number[] = [];
    const positions: number[] = [];
    const isBurst: number[] = [];
    const tangents: number[] = [];
    const uvs: number[] = [];

    const addTrail = (pts: Vector3[], burst: boolean) => {
      const base = positions.length / 3;
      let tangent = new Vector3();
      for (let i = 0; i < pts.length; i++) {
        positions.push(pts[i].x, pts[i].y, pts[i].z);
        positions.push(pts[i].x, pts[i].y, pts[i].z);
        uvs.push(-1, i / (pts.length - 1), 1, i / (pts.length - 1));
        isBurst.push(burst ? 1 : 0, burst ? 1 : 0);
        if (i < pts.length - 1) {
          tangent = pts[i + 1].clone().sub(pts[i]).normalize();
        }
        tangents.push(tangent.x, tangent.y, tangent.z, tangent.x, tangent.y, tangent.z);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        indices.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2);
        indices.push(base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3);
      }
    };

    addTrail([new Vector3(0, 0, 0), new Vector3(1, 1, 1)], false);
    const burstShape = new IcosahedronGeometry(1, 1);
    const burstPos = burstShape.attributes.position;
    const dirs: Vector3[] = [];
    for (let i = 0; i < burstPos.count; i++) {
      const v = new Vector3().fromBufferAttribute(burstPos, i).normalize();
      if (!dirs.some((d) => d.equals(v))) dirs.push(v);
    }
    burstShape.dispose();

    for (const d of dirs) {
      const pts: Vector3[] = [];
      for (let step = 0; step <= 5; step++) {
        const t = step / 5;
        pts.push(d.clone().multiplyScalar(t).sub(new Vector3(0, 0.9 * 0.5 * t * t, 0)));
      }
      addTrail(pts, true);
    }

    geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    geo.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
    geo.setAttribute('trailTangent', new BufferAttribute(new Float32Array(tangents), 3));
    geo.setAttribute('isBurstTrail', new BufferAttribute(new Float32Array(isBurst), 1));
    geo.setIndex(indices);

    const instBuf = new InstancedInterleavedBuffer(new Float32Array(count * 5), 5);
    const defCol = new Color(0xf5bfbe);
    for (let i = 0; i < count; i++) {
      instBuf.array[i * 5] = -100;
      instBuf.array[i * 5 + 1] = 1;
      instBuf.array[i * 5 + 2] = defCol.r;
      instBuf.array[i * 5 + 3] = defCol.g;
      instBuf.array[i * 5 + 4] = defCol.b;
    }
    geo.setAttribute('startTime', new InterleavedBufferAttribute(instBuf, 1, 0));
    geo.setAttribute('sizeModifier', new InterleavedBufferAttribute(instBuf, 1, 1));
    geo.setAttribute('color', new InterleavedBufferAttribute(instBuf, 3, 2));

    const mat = new ShaderMaterial({
      uniforms: { uTime: this.timeUniform },
      vertexShader: /* glsl */ `
        uniform float uTime;
        attribute float startTime;
        attribute float sizeModifier;
        attribute vec3 color;
        attribute vec3 trailTangent;
        attribute float isBurstTrail;
        varying vec2 vUv;
        varying vec3 vColor;
        varying float t;
        varying float vIsBurstTrail;
        float easeOutCubic(float x) { x -= 1.0; return x*x*x + 1.0; }
        void main() {
          vColor = color;
          vUv = uv;
          vIsBurstTrail = isBurstTrail;
          bool burstTrail = isBurstTrail > 0.0;
          float elapsed = uTime - startTime;
          t = burstTrail ? (elapsed - 0.6) / 1.5 : elapsed;
          if (t <= 0.0 || t >= 1.0) return;
          vec3 burstOrigin = vec3(1.0, 5.5 * sizeModifier, 0.0);
          vec3 adj = burstTrail ? position * 3.0 + burstOrigin : position * burstOrigin;
          t = easeOutCubic(t);
          vec3 localCam = vec3(inverse(instanceMatrix * modelMatrix) * vec4(cameraPosition, 1.0));
          vec3 look = normalize(adj - localCam);
          vec3 tangent = burstTrail ? trailTangent : normalize(burstOrigin);
          adj += normalize(cross(look, tangent * uv.x)) * 0.02;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(adj, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying float vIsBurstTrail;
        varying float t;
        varying vec3 vColor;
        float rand(vec2 n) { return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453); }
        float noise(vec2 n) {
          const vec2 d = vec2(0.0, 1.0);
          vec2 b = floor(n), f = smoothstep(vec2(0.0), vec2(1.0), fract(n));
          return mix(mix(rand(b), rand(b + d.yx), f.x), mix(rand(b + d.xy), rand(b + d.yy), f.x), f.y);
        }
        void main() {
          if (vUv.y > t) discard;
          float n = 1.0 - noise(vUv * vec2(10.0, 100.0));
          float delayStart = vIsBurstTrail > 0.0 ? 0.15 : 0.25;
          float delayFactor = (pow(t, 3.0 * (vIsBurstTrail > 0.0 ? 1.0 : 1.3)) - delayStart) / (1.0 - delayStart);
          if (n > smoothstep(0.0, t, vUv.y - delayFactor)) discard;
          float colorFactor = clamp(1.0 - (t - vUv.y), 0.0, 1.0);
          float bloom = 9.0 * pow(colorFactor, 18.0) * (1.0 - smoothstep(0.85, 1.0, t));
          gl_FragColor = vec4(vColor + vColor * bloom, 1.0);
        }
      `,
      depthWrite: false,
      transparent: true,
    });

    this.mesh = new InstancedMesh(geo, mat, count);
    this.add(this.mesh);
    this.instances = Array.from({ length: count }, () => ({ startTime: -1e4 }));
  }

  launch(lat: number, lng: number, burstCount = 3) {
    const palette = [12619775, 16750284, 16423423];
    for (let k = 0; k < burstCount; k++) {
      const idx = this.instances.findIndex(
        (i) => i.startTime < 0 || this.timeUniform.value - i.startTime >= this.duration,
      );
      if (idx < 0) continue;

      const startTime = this.timeUniform.value + k * 0.25;
      this.instances[idx].startTime = startTime;

      const pos = latLngToVector3(lat, lng, 1);
      const mat = new Matrix4();
      mat.setPosition(pos);
      const rot = new Matrix4().makeRotationFromEuler(
        new Euler(Math.PI * 0.5, MathUtils.degToRad(Math.random() * 360), 0, 'XYZ'),
      );
      mat.lookAt(pos, new Vector3(0, 0, 0), this.mesh.up);
      mat.multiply(rot);
      mat.scale(new Vector3(0.1, 0.1, 0.1));
      this.mesh.setMatrixAt(idx, mat);
      this.mesh.instanceMatrix.needsUpdate = true;

      const col = new Color(palette[Math.floor(Math.random() * palette.length)]).offsetHSL(
        (Math.random() * 2 - 1) * 0.01,
        0,
        0,
      );
      const attrs = this.mesh.geometry.attributes;
      (attrs.startTime as InterleavedBufferAttribute).setX(idx, startTime);
      (attrs.sizeModifier as InterleavedBufferAttribute).setX(idx, 1 - Math.random() * 0.5);
      (attrs.color as InterleavedBufferAttribute).setXYZ(idx, col.r, col.g, col.b);
      (attrs.startTime as InterleavedBufferAttribute).data.needsUpdate = true;
    }
  }

  update(delta: number) {
    this.timeUniform.value += delta;
  }

  destroy() {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
    this.mesh.dispose();
  }
}

function attachBubbleEmitter(layer: HTMLElement) {
  const src = layer.dataset.efBubbleSrc;
  if (!src) return { start: () => {}, stop: () => {} };

  let interval: number | undefined;
  const timers = new Set<number>();

  const spawn = () => {
    const el = document.createElement('div');
    const x = Math.random() * 100;
    const speed = Math.random() + 1;
    el.className = 'absolute size-[20px] bg-contain bg-no-repeat';
    el.style.top = '100px';
    el.style.left = `${x}%`;
    el.style.backgroundImage = `url(${src})`;
    el.style.animation = `${x < 50 ? 'ef-bubble-left' : 'ef-bubble-right'} ${speed}s linear`;
    layer.appendChild(el);

    const t = window.setTimeout(() => {
      timers.delete(t);
      el.remove();
    }, 1000);
    timers.add(t);
  };

  return {
    start: () => {
      if (interval !== undefined) return;
      layer.classList.remove('opacity-0', 'w-0');
      layer.classList.add('opacity-100', 'w-full', 'absolute', 'h-[300%]', 'left-0', 'top-[-175%]');
      interval = window.setInterval(spawn, 100);
    },
    stop: () => {
      if (interval !== undefined) {
        window.clearInterval(interval);
        interval = undefined;
      }
      layer.classList.remove('opacity-100');
      layer.classList.add('opacity-0');
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
      layer.innerHTML = '';
    },
  };
}

export async function createInteractiveGlobe({
  stage,
  mount,
  factoidElements,
  onDraggingChange,
}: CreateGlobeOptions) {
  const scene = new Scene();
  const width = mount.clientWidth || stage.clientWidth || 1368;
  const height = mount.clientHeight || stage.clientHeight || 1368;

  const camera = new PerspectiveCamera(20, width / height, 0.005, 200);
  camera.position.set(-0.72, 1.55, 3.5);
  camera.lookAt(0, 0, 0);

  const renderer = new WebGLRenderer({
    powerPreference: 'high-performance',
    antialias: false,
    depth: false,
    stencil: false,
    alpha: true,
  });
  renderer.toneMapping = 4; // ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.75;
  renderer.shadowMap.enabled = false;
  mount.appendChild(renderer.domElement);

  const css2dRenderer = new CSS2DRenderer();
  css2dRenderer.setSize(width, height);
  css2dRenderer.domElement.style.position = 'absolute';
  css2dRenderer.domElement.style.top = '0';
  css2dRenderer.domElement.style.pointerEvents = 'none';
  css2dRenderer.domElement.style.zIndex = '20';
  mount.appendChild(css2dRenderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = -0.5;

  // Load resources
  const hdrLoader = new HDRLoader();
  const texLoader = new TextureLoader();
  const [rawEnvMap, equirectangularMap, landColors, waterColors, cityDot] = await Promise.all([
    hdrLoader.loadAsync(GLOBE_TEXTURE_URLS.globeEnvMap),
    texLoader.loadAsync(GLOBE_TEXTURE_URLS.equirectangularMap),
    texLoader.loadAsync(GLOBE_TEXTURE_URLS.landColors),
    texLoader.loadAsync(GLOBE_TEXTURE_URLS.waterColors),
    texLoader.loadAsync(GLOBE_TEXTURE_URLS.cityDot),
  ]);

  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const globeEnvMap = pmrem.fromEquirectangular(rawEnvMap).texture;
  rawEnvMap.dispose();
  pmrem.dispose();

  const resources: GlobeResources = {
    globeEnvMap,
    equirectangularMap,
    landColors,
    waterColors,
    cityDot,
  };

  scene.environment = globeEnvMap;
  scene.environmentRotation = new Euler(0, -1.13, 0);

  const globe = new GlobeMesh(resources);
  scene.add(globe);

  const arcs = new ArcsSystem();
  globe.add(arcs);

  const dpr = Math.min(window.devicePixelRatio, 2);
  const impactParticles = new ImpactParticles(resources, dpr > 1.5 ? 16 : 12);
  globe.add(impactParticles);

  const cities = new DotField({ resources, data: CITY_COORDS, dotSize: dpr > 1.5 ? 15 : 12 });
  globe.add(cities);

  const fireworks = new FireworksSystem();
  globe.add(fireworks);

  const datacenters = new DotField({
    resources,
    data: DATACENTER_COORDS,
    color: '#bd83ff',
    dotSize: dpr > 1.5 ? 60 : 40,
    bloomIntensity: 4,
    offset: 0.01,
    hidden: true,
  });
  globe.add(datacenters);

  const hitbox = new Mesh(new SphereGeometry(1.3, 16, 16), new MeshBasicMaterial());
  hitbox.visible = false;
  globe.add(hitbox);

  // Postprocessing
  const composer = new EffectComposer(renderer, {
    multisampling: 0,
    stencilBuffer: false,
    frameBufferType: HalfFloatType,
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new EffectPass(
      camera,
      new BloomEffect({
        luminanceThreshold: 0.3,
        luminanceSmoothing: 1,
        intensity: 2.33,
        kernelSize: KernelSize.VERY_SMALL,
        mipmapBlur: true,
        radius: 0.7,
        blendFunction: BlendFunction.SCREEN,
        levels: 8,
      }),
    ),
  );
  composer.addPass(
    new EffectPass(
      camera,
      new NoiseEffect({ blendFunction: BlendFunction.ADD, premultiply: true }),
    ),
  );

  // Factoids CSS2D setup
  const radius = 1.4;
  const yPos = radius * Math.sin(Math.PI / 12);
  const angleStep = (2 * Math.PI) / Math.max(1, factoidElements.length);

  interface FactoidState {
    el: HTMLElement;
    polarEl: HTMLElement | null;
    edgeEl: HTMLElement | null;
    obj: CSS2DObject;
    lastDot: number;
    lastAzimuth: number;
    zone: 'FRONT' | 'BEHIND' | 'EDGE';
    hoverable: boolean;
    lastOpacity: string;
    lastScale: string;
    lastTranslate: string;
    lastPolarOpacity: string;
  }

  const factoidStates: FactoidState[] = factoidElements.map((el, i) => {
    const angle = i * angleStep;
    const obj = new CSS2DObject(el);
    obj.position.set(radius * Math.cos(angle), yPos, radius * Math.sin(angle));
    scene.add(obj);

    const polarEl = el.firstElementChild instanceof HTMLElement ? el.firstElementChild : null;
    const edgeEl = polarEl?.firstElementChild instanceof HTMLElement ? polarEl.firstElementChild : null;

    const trigger = el.querySelector<HTMLElement>('[data-ef-factoid-trigger]');
    const id = trigger?.dataset.efFactoidId ?? trigger?.dataset.efFactoidTrigger;
    const bubblesEl = el.querySelector<HTMLElement>('[data-ef-bubbles-layer]');
    const bubbles = bubblesEl ? attachBubbleEmitter(bubblesEl) : null;

    trigger?.addEventListener('pointerover', (e) => {
      if (isDragging) return;
      e.stopPropagation();
      controls.autoRotate = false;
      bubbles?.start();
      if (id === 'first-sale') {
        [
          [43.722952, -79.38854],
          [39.762107, -104.875855],
          [20.675992, -103.335793],
          [40.283191, -3.796681],
          [48.345511, 10.885344],
        ].forEach(([lat, lng]) => fireworks.launch(lat, lng, 3));
      } else if (id === '175-countries') {
        globe.spin();
        globe.highlightLand();
      }
    });

    trigger?.addEventListener('pointerout', (e) => {
      if (isDragging) return;
      e.stopPropagation();
      controls.autoRotate = true;
      bubbles?.stop();
      if (id === '175-countries') {
        globe.unhighlightLand();
      }
    });

    return {
      el,
      polarEl,
      edgeEl,
      obj,
      lastDot: 0,
      lastAzimuth: 0,
      zone: 'EDGE',
      hoverable: false,
      lastOpacity: '',
      lastScale: '',
      lastTranslate: '',
      lastPolarOpacity: '',
    };
  });

  // Interaction & Resize
  const raycaster = new Raycaster();
  const mouse = new Vector2(1, 1);
  let isHovering = false;
  let isDragging = false;
  let scale = 1;
  let targetScale = 1;
  let paused = true;
  let rafId: number | undefined;
  let lastNow = performance.now();
  let elapsed = 0;
  let timeSinceArc = 0;

  const onControlsStart = () => {
    isDragging = true;
    onDraggingChange(true);
    document.body.style.cursor = 'grabbing';
    factoidStates.forEach((f) => {
      f.el.style.pointerEvents = 'none';
    });
  };

  const onControlsEnd = () => {
    isDragging = false;
    onDraggingChange(false);
    if (isHovering) document.body.style.cursor = 'grab';
    factoidStates.forEach((f) => {
      f.el.style.pointerEvents = 'auto';
    });
  };

  controls.addEventListener('start', onControlsStart);
  controls.addEventListener('end', onControlsEnd);

  const onMouseMove = (e: MouseEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    isHovering = raycaster.intersectObject(hitbox).length > 0;
    if (isHovering) {
      controls.autoRotate = false;
      targetScale = 1.02;
      document.body.style.cursor = isDragging ? 'grabbing' : 'grab';
    } else if (!(e.relatedTarget instanceof Element && e.relatedTarget.closest('.factoid'))) {
      controls.autoRotate = true;
      targetScale = 1;
      document.body.style.cursor = '';
    }
  };

  const onMouseOut = (e: MouseEvent) => {
    if (e.relatedTarget instanceof Element && e.relatedTarget.closest('.factoid')) return;
    controls.autoRotate = true;
    isHovering = false;
    targetScale = 1;
    document.body.style.cursor = '';
  };

  renderer.domElement.addEventListener('mousemove', onMouseMove);
  renderer.domElement.addEventListener('mouseout', onMouseOut);

  const resize = () => {
    const w = mount.clientWidth;
    const h = mount.clientHeight;
    if (!w || !h) return;
    camera.zoom = window.innerWidth < 640 ? 0.25 : 0.35;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    css2dRenderer.setSize(w, h);
    composer.setSize(w, h);
  };
  window.addEventListener('resize', resize);
  resize();

  const updateFactoids = () => {
    const polarAngle = controls.getPolarAngle();
    let polarOpacity = '1';
    if (polarAngle < 1) polarOpacity = String(clamp(1 - (1 - polarAngle) / 0.2, 0, 1));
    else if (polarAngle > 1.5) polarOpacity = String(clamp(1 - (polarAngle - 1.5) / 0.2, 0, 1));

    const edgeStart = window.innerWidth >= 1200 ? 0.9 : 1;
    const camDir = camera.position.clone().normalize();
    const azimuth = controls.getAzimuthalAngle();

    for (const f of factoidStates) {
      if (f.polarEl && f.lastPolarOpacity !== polarOpacity) {
        f.polarEl.style.opacity = polarOpacity;
        f.lastPolarOpacity = polarOpacity;
      }
      if (!f.edgeEl) continue;

      const dot = f.obj.position.clone().normalize().dot(camDir);
      let azDiff = azimuth - f.lastAzimuth;
      if (azDiff > Math.PI) azDiff -= 2 * Math.PI;
      else if (azDiff < -Math.PI) azDiff += 2 * Math.PI;
      const azDir = azDiff >= 0 ? 1 : -1;
      const dotDir = dot - f.lastDot >= 0 ? 1 : -1;
      const valence = azDir === dotDir ? 1 : -1;

      if (dot > edgeStart - 0.1 && !f.hoverable) {
        f.hoverable = true;
        f.el.classList.remove('!pointer-events-none');
      } else if (dot <= edgeStart - 0.1 && f.hoverable) {
        f.hoverable = false;
        f.el.classList.add('!pointer-events-none');
      }

      if (dot > edgeStart) {
        if (f.zone !== 'FRONT') {
          f.zone = 'FRONT';
          f.edgeEl.style.opacity = '1';
          f.edgeEl.style.scale = '1';
          f.edgeEl.style.translate = '0 0';
          f.lastOpacity = '1';
          f.lastScale = '1';
          f.lastTranslate = '0 0';
        }
      } else if (dot < 0) {
        if (f.zone !== 'BEHIND') {
          f.zone = 'BEHIND';
          f.edgeEl.style.opacity = '0';
          f.lastOpacity = '0';
        }
      } else {
        f.zone = 'EDGE';
        const progress = 1 - dot / edgeStart;
        const nextScale = String((1 - progress * 0.5) ** 0.5);
        const nextOpacity = String((1 - progress) ** 4);
        const nextTranslate = `${valence * progress * progress * -200}px ${progress * progress * -200}px`;
        if (f.lastScale !== nextScale) {
          f.edgeEl.style.scale = nextScale;
          f.lastScale = nextScale;
        }
        if (f.lastOpacity !== nextOpacity) {
          f.edgeEl.style.opacity = nextOpacity;
          f.lastOpacity = nextOpacity;
        }
        if (f.lastTranslate !== nextTranslate) {
          f.edgeEl.style.translate = nextTranslate;
          f.lastTranslate = nextTranslate;
        }
      }

      f.lastDot = dot;
      f.lastAzimuth = azimuth;
    }
  };

  const tick = (now: number) => {
    if (paused || document.hidden) {
      rafId = undefined;
      return;
    }

    const delta = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    elapsed += delta;

    controls.update();
    globe.update(renderer.domElement.clientHeight, renderer.getPixelRatio(), elapsed, delta);

    timeSinceArc += delta;
    if (timeSinceArc > 0.01) {
      timeSinceArc = 0;
      const ord = ORDER_ARCS[Math.floor(Math.random() * ORDER_ARCS.length)];
      const impact = arcs.send({
        toLat: ord[0],
        toLng: ord[1],
        fromLat: ord[2],
        fromLng: ord[3],
      });
      if (impact) impactParticles.send(impact);
    }

    arcs.update(delta);
    impactParticles.update(delta);
    cities.update(delta);
    datacenters.update(delta);
    fireworks.update(delta);

    scale = lerp(scale, targetScale, clamp(delta * 5, 0, 1));
    globe.scale.set(scale, scale, scale);

    composer.render(delta);
    css2dRenderer.render(scene, camera);
    updateFactoids();

    rafId = requestAnimationFrame(tick);
  };

  const play = () => {
    if (!paused) return;
    paused = false;
    lastNow = performance.now();
    if (rafId === undefined) rafId = requestAnimationFrame(tick);
  };

  const pause = () => {
    paused = true;
    if (rafId !== undefined) {
      cancelAnimationFrame(rafId);
      rafId = undefined;
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
        rafId = undefined;
      }
    } else if (!paused && rafId === undefined) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const destroy = () => {
    pause();
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('resize', resize);
    controls.removeEventListener('start', onControlsStart);
    controls.removeEventListener('end', onControlsEnd);
    renderer.domElement.removeEventListener('mousemove', onMouseMove);
    renderer.domElement.removeEventListener('mouseout', onMouseOut);
    controls.dispose();
    globe.destroy();
    arcs.destroy();
    cities.destroy();
    datacenters.destroy();
    impactParticles.destroy();
    fireworks.destroy();
    hitbox.geometry.dispose();
    (hitbox.material as MeshBasicMaterial).dispose();
    globeEnvMap.dispose();
    equirectangularMap.dispose();
    landColors.dispose();
    waterColors.dispose();
    cityDot.dispose();
    composer.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    css2dRenderer.domElement.remove();
  };

  play();
  return { play, pause, destroy };
}