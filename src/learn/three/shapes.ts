/** Многогранники для глав «Векторы и геометрия»: параллелограмм, тетраэдр, рёбра параллелепипеда. Координаты задачи (z вверх). */
import * as THREE from 'three';
import { v3 } from './stage';

function translucent(color: number, opacity: number) {
  return new THREE.MeshStandardMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8, emissive: color, emissiveIntensity: 0.2 });
}

/** Многоугольник/многогранник с меняющимися вершинами: faces — тройки индексов. */
export class Poly3 extends THREE.Mesh {
  private pos: THREE.BufferAttribute;
  private edges: THREE.LineSegments;
  private edgePos: THREE.BufferAttribute;
  private edgeIdx: number[][];

  constructor(color: number, vertexCount: number, faces: number[][], edgeIdx: number[][], opacity = 0.3) {
    const geo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(vertexCount * 3), 3);
    geo.setAttribute('position', pos);
    geo.setIndex(faces.flat());
    super(geo, translucent(color, opacity));
    this.pos = pos;
    this.edgeIdx = edgeIdx;
    const eg = new THREE.BufferGeometry();
    this.edgePos = new THREE.BufferAttribute(new Float32Array(edgeIdx.length * 6), 3);
    eg.setAttribute('position', this.edgePos);
    this.edges = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
    this.add(this.edges);
  }

  setPoints(pts: readonly (readonly number[])[]) {
    const scene = pts.map((p) => v3(p));
    scene.forEach((p, i) => this.pos.setXYZ(i, p.x, p.y, p.z));
    this.pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
    this.edgeIdx.forEach(([a, b], k) => {
      this.edgePos.setXYZ(2 * k, scene[a].x, scene[a].y, scene[a].z);
      this.edgePos.setXYZ(2 * k + 1, scene[b].x, scene[b].y, scene[b].z);
    });
    this.edgePos.needsUpdate = true;
    this.edges.geometry.computeBoundingSphere();
  }

  setColor(color: number) {
    (this.material as THREE.MeshStandardMaterial).color.setHex(color);
    (this.material as THREE.MeshStandardMaterial).emissive.setHex(color);
    (this.edges.material as THREE.LineBasicMaterial).color.setHex(color);
  }
}

/** Параллелограмм O, a, a + b, b. */
export function makeParallelogram(color: number, opacity = 0.3) {
  return new Poly3(color, 4, [[0, 1, 2], [0, 2, 3]], [[0, 1], [1, 2], [2, 3], [3, 0]], opacity);
}

/** Тетраэдр из четырёх вершин. */
export function makeTetra(color: number, opacity = 0.35) {
  return new Poly3(color, 4, [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]], [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], opacity);
}

/** Рёбра параллелепипеда на векторах a, b, c из начала координат. */
export class BoxEdges extends THREE.LineSegments {
  private pos: THREE.BufferAttribute;

  constructor(color: number, opacity = 0.7) {
    const geo = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(12 * 6), 3);
    geo.setAttribute('position', pos);
    super(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    this.pos = pos;
  }

  set(a: number[], b: number[], c: number[]) {
    const s = (...vs: number[][]) => [0, 1, 2].map((i) => vs.reduce((acc, v) => acc + v[i], 0));
    const O = [0, 0, 0];
    const V = [O, a, b, c, s(a, b), s(a, c), s(b, c), s(a, b, c)].map((p) => v3(p));
    const E = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 4], [2, 6], [3, 5], [3, 6], [4, 7], [5, 7], [6, 7]];
    E.forEach(([i, j], k) => {
      this.pos.setXYZ(2 * k, V[i].x, V[i].y, V[i].z);
      this.pos.setXYZ(2 * k + 1, V[j].x, V[j].y, V[j].z);
    });
    this.pos.needsUpdate = true;
    this.geometry.computeBoundingSphere();
  }
}
