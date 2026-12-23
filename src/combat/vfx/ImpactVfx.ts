/**
 * Hit sparks, impact flashes and ground shockwaves: three additive instanced
 * pools, recycled round-robin, so a brawl costs three draw calls and never
 * allocates. Colours fade to black, which is invisible under additive blending.
 */
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, OctahedronGeometry,
  PlaneGeometry, Quaternion, RingGeometry, ShaderMaterial, Vector3,
} from 'three';
import type { Material, Scene } from 'three';

export type ImpactKind = 'light' | 'heavy' | 'blocked' | 'big' | 'parry';

interface PoolSpec {
  count: number;
  geometry: BufferGeometry;
  gravity: number;
  drag: number;
  /** 0 = shrink away over life; >1 = expand to this multiple. */
  grow: number;
  /** Default: plain additive colour. */
  material?: Material;
}

const IDENTITY = new Quaternion();
const m4 = new Matrix4();
const v3 = new Vector3();
const s3 = new Vector3();
const col = new Color();

class Pool {
  readonly mesh: InstancedMesh;
  private readonly pos: Float32Array;
  private readonly vel: Float32Array;
  private readonly rgb: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly size: Float32Array;
  private cursor = 0;
  private live = 0;

  constructor(private readonly spec: PoolSpec) {
    const n = spec.count;
    const mat = spec.material
      ?? new MeshBasicMaterial({ blending: AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
    this.mesh = new InstancedMesh(spec.geometry, mat, n);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.rgb = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.maxLife = new Float32Array(n);
    this.size = new Float32Array(n);
    m4.makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) {
      this.mesh.setMatrixAt(i, m4);
      this.mesh.setColorAt(i, col.setRGB(0, 0, 0));
    }
  }

  spawn(p: Vector3, vx: number, vy: number, vz: number, life: number, size: number, c: Color): void {
    const i = this.cursor;
    this.cursor = (i + 1) % this.spec.count;
    if (this.life[i] <= 0) this.live++;
    const k = i * 3;
    this.pos[k] = p.x; this.pos[k + 1] = p.y; this.pos[k + 2] = p.z;
    this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz;
    this.rgb[k] = c.r; this.rgb[k + 1] = c.g; this.rgb[k + 2] = c.b;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.size[i] = size;
  }

  update(dt: number): void {
    if (this.live === 0) return;
    for (let i = 0; i < this.spec.count; i++) {
      if (this.life[i] > 0) this.step(i, dt);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private step(i: number, dt: number): void {
    const { gravity, drag, grow } = this.spec;
    const k = i * 3;
    this.life[i] -= dt;
    const t = Math.max(0, this.life[i] / this.maxLife[i]);
    if (t === 0) this.live--;
    const damp = Math.max(0, 1 - drag * dt);
    this.vel[k] *= damp;
    this.vel[k + 1] = this.vel[k + 1] * damp + gravity * dt;
    this.vel[k + 2] *= damp;
    this.pos[k] += this.vel[k] * dt;
    this.pos[k + 1] = Math.max(0.02, this.pos[k + 1] + this.vel[k + 1] * dt);
    this.pos[k + 2] += this.vel[k + 2] * dt;
    const s = grow > 0 ? this.size[i] * (1 + (grow - 1) * (1 - t)) : this.size[i] * t;
    m4.compose(v3.set(this.pos[k], this.pos[k + 1], this.pos[k + 2]), IDENTITY, s3.setScalar(t > 0 ? s : 0));
    this.mesh.setMatrixAt(i, m4);
    this.mesh.setColorAt(i, col.setRGB(this.rgb[k] * t, this.rgb[k + 1] * t, this.rgb[k + 2] * t));
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as Material).dispose();
    this.mesh.dispose();
  }
}

interface KindSpec {
  sparks: number;
  speed: number;
  flash: number;
  ring: number;
  color: Color;
}

const KINDS: Readonly<Record<ImpactKind, KindSpec>> = {
  light: { sparks: 5, speed: 3.5, flash: 0.22, ring: 0, color: new Color(1.0, 0.85, 0.55) },
  heavy: { sparks: 9, speed: 5, flash: 0.36, ring: 0, color: new Color(1.0, 0.55, 0.2) },
  blocked: { sparks: 6, speed: 3, flash: 0.26, ring: 0, color: new Color(0.55, 0.75, 1.0) },
  parry: { sparks: 18, speed: 6, flash: 0.5, ring: 0.4, color: new Color(0.7, 1.0, 0.95) },
  big: { sparks: 16, speed: 7, flash: 0.6, ring: 0.5, color: new Color(1.0, 0.35, 0.1) },
};

/** Banknotes knocked out of a pocket. */
const NOTES: readonly Color[] = [new Color(0.55, 0.16, 0.12), new Color(0.12, 0.42, 0.2), new Color(0.6, 0.45, 0.1)];
const DUST = new Color(0.35, 0.3, 0.25);

function ringGeometry(): BufferGeometry {
  const g = new RingGeometry(0.8, 1, 32);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** A camera-facing burst: hot core, a few long spikes, each one turned differently. */
function starburst(): ShaderMaterial {
  return new ShaderMaterial({
    blending: AdditiveBlending, depthWrite: false, transparent: true,
    vertexShader: /* glsl */ `
      varying vec2 vP;
      varying vec3 vC;
      varying float vSpin;
      void main() {
        vP = position.xy;
        vC = instanceColor;
        vec3 at = instanceMatrix[3].xyz;
        vSpin = fract(at.x * 7.13 + at.y * 5.3 + at.z * 3.71) * 6.2832;
        vec4 c = modelViewMatrix * vec4(at, 1.0);
        // Out of the body it sits in, towards the eye.
        c.xyz += vec3(position.xy * length(instanceMatrix[0].xyz) * 2.2, 0.3);
        gl_Position = projectionMatrix * c;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP;
      varying vec3 vC;
      varying float vSpin;
      void main() {
        float r = length(vP);
        float a = atan(vP.y, vP.x) + vSpin;
        float spikes = pow(abs(cos(a * 2.0)), 40.0) + 0.6 * pow(abs(cos(a * 3.5 + 1.0)), 60.0);
        float core = exp(-r * r * 26.0);
        float rays = spikes * exp(-r * 4.2) * smoothstep(1.0, 0.7, r);
        gl_FragColor = vec4(vC * (core * 1.6 + rays * 2.2) + vec3(core * core), 1.0);
      }`,
  });
}

export class ImpactVfx {
  private readonly sparks = new Pool({ count: 64, geometry: new OctahedronGeometry(0.035), gravity: -9, drag: 2.5, grow: 0 });
  private readonly flashes = new Pool({ count: 16, geometry: new PlaneGeometry(2, 2), gravity: 0, drag: 0, grow: 1.5, material: starburst() });
  private readonly rings = new Pool({ count: 12, geometry: ringGeometry(), gravity: 0, drag: 0, grow: 4 });

  private readonly embers = new Pool({ count: 48, geometry: new OctahedronGeometry(0.02), gravity: 1.6, drag: 1.2, grow: 0 });
  private readonly notes = new Pool({ count: 40, geometry: new BoxGeometry(0.15, 0.004, 0.075), gravity: -2.2, drag: 1.8, grow: 0 });
  private readonly tint = new Color();
  private readonly spot = new Vector3();

  attach(scene: Scene): void {
    scene.add(this.sparks.mesh, this.flashes.mesh, this.rings.mesh, this.embers.mesh, this.notes.mesh);
  }

  impact(at: Vector3, kind: ImpactKind, rand: () => number = Math.random): void {
    const k = KINDS[kind];
    for (let i = 0; i < k.sparks; i++) {
      const a = rand() * Math.PI * 2;
      const up = 0.3 + rand() * 0.9;
      const sp = k.speed * (0.5 + rand() * 0.5);
      this.sparks.spawn(at, Math.sin(a) * sp, up * sp, Math.cos(a) * sp, 0.25 + rand() * 0.2, 1 + rand(), k.color);
    }
    this.flashes.spawn(at, 0, 0, 0, 0.12, k.flash, k.color);
    if (k.ring > 0) this.shockwave(at, k.ring, k.color);
  }

  /** A style switch: a ring and a gust of embers in the style's colour. */
  burst(at: Vector3, color: number, rand: () => number = Math.random): void {
    this.tint.set(color);
    this.shockwave(at, 0.45, this.tint);
    for (let i = 0; i < 14; i++) this.ember(at, color, rand, 1.6);
  }

  /** One ember of the fighting aura, rising off the body. */
  ember(at: Vector3, color: number, rand: () => number = Math.random, push = 0.5): void {
    this.tint.set(color).multiplyScalar(1.4);
    const a = rand() * Math.PI * 2;
    const r = 0.25 + rand() * 0.2;
    this.spot.set(at.x + Math.sin(a) * r, at.y + 0.1 + rand() * 1.4, at.z + Math.cos(a) * r);
    this.embers.spawn(this.spot, Math.sin(a) * push, 0.6 + rand(), Math.cos(a) * push, 0.5 + rand() * 0.5, 0.8 + rand(), this.tint);
  }

  /** Cash flying out of a beaten man. */
  cash(at: Vector3, count: number, rand: () => number = Math.random): void {
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const sp = 0.8 + rand() * 1.6;
      this.spot.set(at.x, at.y + 1.1, at.z);
      this.notes.spawn(this.spot, Math.sin(a) * sp, 2 + rand() * 2, Math.cos(a) * sp, 1.2 + rand() * 0.8, 1, NOTES[Math.floor(rand() * NOTES.length)]);
    }
  }

  /** A body or a table hitting the floor. */
  dust(at: Vector3): void {
    this.shockwave(at, 0.35, DUST);
  }

  private shockwave(at: Vector3, size: number, c: Color): void {
    v3.set(at.x, 0.05, at.z);
    this.rings.spawn(v3, 0, 0, 0, 0.35, size, c);
  }

  update(dt: number): void {
    this.sparks.update(dt);
    this.flashes.update(dt);
    this.rings.update(dt);
    this.embers.update(dt);
    this.notes.update(dt);
  }

  dispose(): void {
    this.sparks.dispose();
    this.flashes.dispose();
    this.rings.dispose();
    this.embers.dispose();
    this.notes.dispose();
  }
}
