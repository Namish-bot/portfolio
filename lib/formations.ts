import * as THREE from "three";

/**
 * The sculpture is always the same 1,020 tiles. Only their arrangement changes.
 * 1020 = 51 x 20 (band) = 34 x 30 (sheet) = 15 x 68 (banks), and a golden-angle bloom
 */
export const TILE_COUNT = 1020;
export const FORMATION_COUNT = 4;
export const TILE_DEPTH = 0.28;

const ROWS = 3; // texture rows per formation: position+scale, quaternion, heat+seed

export type Formations = {
  texture: THREE.DataTexture;
  /** Same numbers as the texture, for CPU raycasting. */
  data: Float32Array;
};

type Tile = { p: THREE.Vector3; q: THREE.Quaternion; s: number; heat: number };

const Z = new THREE.Vector3(0, 0, 1);

function hash(i: number) {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

/** A twisted machined band: a rounded-rectangle section swept round a ring with a half turn. */
function band(): Tile[] {
  const AROUND = 51, ACROSS = 20;
  const R = 1.95, a = 1.12, b = 0.4, n = 5;

  // Walk the superellipse by arc length, so tiles stay evenly spaced at the corners.
  const fine: THREE.Vector2[] = [];
  const M = 2000;
  for (let i = 0; i <= M; i++) {
    const t = (i / M) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    fine.push(new THREE.Vector2(
      a * Math.sign(c) * Math.abs(c) ** (2 / n),
      b * Math.sign(s) * Math.abs(s) ** (2 / n),
    ));
  }
  const len = [0];
  for (let i = 1; i <= M; i++) len.push(len[i - 1] + fine[i].distanceTo(fine[i - 1]));
  const total = len[M];
  const section = (u: number) => {
    const target = (((u % 1) + 1) % 1) * total;
    let i = len.findIndex((l) => l >= target);
    i = Math.max(1, i);
    const f = (target - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return fine[i - 1].clone().lerp(fine[i], f);
  };
  const point = (u: number, v: number) => {
    const phi = u * Math.PI * 2;
    const twist = u * Math.PI + 0.5;
    const c = section(v);
    const x = c.x * Math.cos(twist) - c.y * Math.sin(twist);
    const y = c.x * Math.sin(twist) + c.y * Math.cos(twist);
    return new THREE.Vector3((R + x) * Math.cos(phi), (R + x) * Math.sin(phi), y);
  };

  const out: Tile[] = [];
  const e = 0.004;
  for (let i = 0; i < AROUND; i++) {
    for (let j = 0; j < ACROSS; j++) {
      const u = i / AROUND, v = (j + 0.5) / ACROSS;
      const p = point(u, v);
      const tu = point(u + e, v).sub(point(u - e, v));
      const tv = point(u, v + e).sub(point(u, v - e)).normalize();
      const arc = tu.length() / (2 * e) / AROUND;
      const normal = new THREE.Vector3().crossVectors(tu.normalize(), tv).normalize();
      // Re-square the frame: twist makes the two tangents slightly oblique.
      const y = new THREE.Vector3().crossVectors(normal, tu).normalize();
      const q = new THREE.Quaternion().setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(tu, y, normal),
      );
      out.push({ p, q, s: Math.min(arc, total / ACROSS) * 0.93, heat: 0 });
    }
  }
  // The defect: one warm spot on the band's lower left flank.
  const centre = point(0.62, 0.72);
  out.forEach((t) => (t.heat = Math.exp(-t.p.distanceToSquared(centre) / 0.16)));
  return out;
}

/** An image as a vision transformer sees it: a sheet of patches, the anomaly in relief. */
function sheet(): Tile[] {
  const W = 34, H = 30, gap = 0.172;
  const out: Tile[] = [];
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = (i - (W - 1) / 2) * gap, y = (j - (H - 1) / 2) * gap;
      const h =
        Math.exp(-((x - 0.95) ** 2 / 0.42 + (y - 0.6) ** 2 / 0.2)) +
        0.55 * Math.exp(-((x - 0.1) ** 2 / 0.12 + (y - 0.15) ** 2 / 0.3));
      const heat = Math.min(1, h);
      out.push({
        p: new THREE.Vector3(x, y, heat * 0.95),
        q: new THREE.Quaternion(),
        s: 0.158,
        heat,
      });
    }
  }
  return out;
}

/** Fifteen towers, one per MVTec AD category: LIAD's per-product memory banks. */
function banks(): Tile[] {
  const flat = new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(0, 1, 0));
  const out: Tile[] = [];
  for (let k = 0; k < 15; k++) {
    const cx = ((k % 5) - 2) * 1.12, cz = (Math.floor(k / 5) - 1) * 1.12;
    const step = 0.098 + hash(k + 3) * 0.085;
    for (let t = 0; t < 68; t++) {
      const layer = Math.floor(t / 4);
      const heat = k === 7 ? Math.max(0, (layer - 9) / 7) : 0;
      out.push({
        p: new THREE.Vector3(
          cx + ((t % 2) - 0.5) * 0.345,
          layer * step - 1.1,
          cz + ((Math.floor(t / 2) % 2) - 0.5) * 0.345,
        ),
        q: flat.clone(),
        s: 0.325,
        heat,
      });
    }
  }
  return out;
}

/** A seed head: every tile placed by the golden angle, opening like petals toward the rim. */
function bloom(): Tile[] {
  const out: Tile[] = [];
  const reach = 2.35;
  for (let i = 0; i < TILE_COUNT; i++) {
    const r = reach * Math.sqrt((i + 0.5) / TILE_COUNT);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const n = r / reach;
    const radial = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    const normal = radial.clone().multiplyScalar(-0.15 + n * 1.15).add(new THREE.Vector3(0, 0, 1 - n * 0.45)).normalize();
    const side = new THREE.Vector3().crossVectors(Z, radial).normalize();
    const up = new THREE.Vector3().crossVectors(normal, side).normalize();
    out.push({
      p: radial.multiplyScalar(r).setZ(0.75 * Math.cos(n * 1.45) + n ** 6 * 0.35),
      q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, normal)),
      s: 0.085 + n * 0.06,
      heat: Math.exp(-n * n * 9),
    });
  }
  return out;
}

export function buildFormations(): Formations {
  const all = [band(), sheet(), banks(), bloom()];
  const height = FORMATION_COUNT * ROWS;
  const data = new Float32Array(TILE_COUNT * height * 4);
  all.forEach((tiles, f) => {
    tiles.forEach((t, i) => {
      const row = (r: number) => ((f * ROWS + r) * TILE_COUNT + i) * 4;
      data.set([t.p.x, t.p.y, t.p.z, t.s], row(0));
      data.set([t.q.x, t.q.y, t.q.z, t.q.w], row(1));
      data.set([t.heat, hash(i), 0, 0], row(2));
    });
  });
  const texture = new THREE.DataTexture(
    data, TILE_COUNT, height, THREE.RGBAFormat, THREE.FloatType,
  );
  texture.needsUpdate = true;
  return { texture, data };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** CPU mirror of the morph in shaders/tiles.ts. Keep the two in step. */
export function tilePosition(
  { data }: Formations, i: number, formation: number, out: THREE.Vector3,
) {
  const a = Math.min(FORMATION_COUNT - 2, Math.floor(formation));
  const pa = (a * ROWS * TILE_COUNT + i) * 4;
  const pb = pa + ROWS * TILE_COUNT * 4;
  const seed = data[((a * ROWS + 2) * TILE_COUNT + i) * 4 + 1];
  const k = smooth(seed * 0.35, seed * 0.35 + 0.65, formation - a);
  out.set(
    data[pa] + (data[pb] - data[pa]) * k,
    data[pa + 1] + (data[pb + 1] - data[pa + 1]) * k,
    data[pa + 2] + (data[pb + 2] - data[pa + 2]) * k,
  );
  out.multiplyScalar(1 + Math.sin(k * Math.PI) * (0.12 + seed * 0.4));
  return out;
}
