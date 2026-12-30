// Promień wskaźnika w powierzchni mózgu. Trójkąty leżą w pliku kolejno po powierzchni, więc sześćdziesiąt cztery sąsiednie mieszczą się
// w małym pudełku: promień pyta najpierw pudełka, a trójkąty tylko w tych, przez które przechodzi. Wynik jest ten sam co w THREE.Mesh
import * as THREE from 'three';
const ILE = 64;
export function szybkiPromien(mesh) {
  const pudla = new WeakMap();
  const licz = (ind, pos) => {
    const n = Math.ceil(ind.length / (ILE * 3)), b = new Float32Array(n * 6);
    for (let c = 0; c < n; c++) {
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let f = c * ILE * 3, e = Math.min(ind.length, f + ILE * 3); f < e; f++) {
        const i = ind[f] * 3, x = pos[i], y = pos[i + 1], z = pos[i + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      b.set([x0, y0, z0, x1, y1, z1], c * 6);
    }
    return b;
  };
  mesh.raycast = (rc, wynik) => {
    const ind = mesh.geometry.index.array, pos = mesh.geometry.getAttribute('position').array;
    if (!pudla.has(ind)) pudla.set(ind, licz(ind, pos));
    const b = pudla.get(ind), { origin: o, direction: d } = rc.ray, ix = 1 / d.x, iy = 1 / d.y, iz = 1 / d.z;
    for (let c = 0, q = 0; q < b.length; c++, q += 6) {
      let t0 = rc.near, t1 = rc.far, a = (b[q] - o.x) * ix, z = (b[q + 3] - o.x) * ix;
      if (a > z) { const t = a; a = z; z = t; } if (a > t0) t0 = a; if (z < t1) t1 = z; if (t0 > t1) continue;
      a = (b[q + 1] - o.y) * iy; z = (b[q + 4] - o.y) * iy;
      if (a > z) { const t = a; a = z; z = t; } if (a > t0) t0 = a; if (z < t1) t1 = z; if (t0 > t1) continue;
      a = (b[q + 2] - o.z) * iz; z = (b[q + 5] - o.z) * iz;
      if (a > z) { const t = a; a = z; z = t; } if (a > t0) t0 = a; if (z < t1) t1 = z; if (t0 > t1) continue;
      for (let f = c * ILE * 3, e = Math.min(ind.length, f + ILE * 3); f < e; f += 3) {
        const A = ind[f] * 3, B = ind[f + 1] * 3, C = ind[f + 2] * 3, ax = pos[A], ay = pos[A + 1], az = pos[A + 2];
        const e1x = pos[B] - ax, e1y = pos[B + 1] - ay, e1z = pos[B + 2] - az, e2x = pos[C] - ax, e2y = pos[C + 1] - ay, e2z = pos[C + 2] - az;
        const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (det === 0) continue;
        const sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = (sx * px + sy * py + sz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d.x * qx + d.y * qy + d.z * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det;
        if (t < rc.near || t > rc.far) continue;
        wynik.push({ distance: t, point: new THREE.Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t), object: mesh, faceIndex: f / 3, face: { a: ind[f], b: ind[f + 1], c: ind[f + 2] } });
      }
    }
  };
}
