import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const params = new URLSearchParams(location.search);
const MODEL_URL = params.get('model') || '';
const MODE = params.get('mode') || 'xray';
const BADGE = params.get('badge') || 'KESİT // 01';
const TITLE = params.get('title') || 'YAPISAL ANALİZ';
const DUR = Number(params.get('dur') || '8.0');
window.DUR = DUR;

const W = 1040;
const H = 680;
const canvas = document.getElementById('gl');
document.getElementById('badge-txt').textContent = BADGE;
document.getElementById('title-txt').textContent = TITLE;
const statusEl = document.getElementById('status-pill');

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = (t, a, b) => {
  const u = clamp((t - a) / Math.max(0.0001, b - a));
  return u * u * (3 - 2 * u);
};
const lerp = (a, b, u) => a + (b - a) * u;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 200);

scene.add(new THREE.AmbientLight(0x88b4e6, 0.7));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x00e5ff, 1.4);
rimLight.position.set(-6, 3, -5);
scene.add(rimLight);
const warmFill = new THREE.DirectionalLight(0xffb040, 0.7);
warmFill.position.set(2, -4, 5);
scene.add(warmFill);

const root = new THREE.Group();
scene.add(root);

const outerMeshes = [];
const meshEntries = [];

function normalizeModel(obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = 4.2 / maxDim;
  obj.scale.multiplyScalar(scale);
  obj.position.sub(center.multiplyScalar(scale));

  obj.traverse((node) => {
    if (!node.isMesh) return;
    const origPos = node.position.clone();
    const nBox = new THREE.Box3().setFromObject(node);
    const nCenter = nBox.getCenter(new THREE.Vector3());
    const dir = nCenter.lengthSq() > 0.001 ? nCenter.clone().normalize() : new THREE.Vector3(0, 1, 0);
    const isOuter = /hull|skin|fuselage|shell|body|outer|wing/i.test(node.name || '');

    if (node.material) {
      node.material = node.material.clone();
      node.material.transparent = true;
    }
    meshEntries.push({ node, origPos, dir, isOuter });
    if (isOuter) outerMeshes.push(node);

    const edges = new THREE.EdgesGeometry(node.geometry, 25);
    const line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.28 })
    );
    node.add(line);
  });
}

function buildFallbackAerospace() {
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x6f7f90, roughness: 0.45, metalness: 0.55, transparent: true, opacity: 0.95,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffc21a, emissive: 0xffc21a, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.75,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 3.6, 24), hullMat);
  body.rotation.z = Math.PI / 2;
  body.name = 'fuselage_hull';

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.65, -2.0);
  wingShape.lineTo(-0.35, -2.0);
  wingShape.lineTo(-0.55, 0.0);
  wingShape.lineTo(-0.35, 2.0);
  wingShape.lineTo(0.65, 2.0);
  wingShape.lineTo(0.45, 0.0);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02 });
  wingGeo.rotateX(Math.PI / 2);
  const wing = new THREE.Mesh(wingGeo, hullMat.clone());
  wing.position.set(0.0, 0.04, 0.0);
  wing.name = 'main_wing';

  const tailGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.05, bevelEnabled: false });
  tailGeo.scale(0.32, 0.36, 1.0);
  tailGeo.rotateX(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, hullMat.clone());
  tail.position.set(-1.5, 0.28, 0.0);
  tail.name = 'tail_stabilizer';

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 2.1, 18), coreMat);
  core.rotation.z = Math.PI / 2;
  core.name = 'internal_core';
  root.add(body, wing, tail, core);
  normalizeModel(root);
}

if (MODEL_URL) {
  const loader = new GLTFLoader();
  await new Promise((resolve) => {
    loader.load(
      MODEL_URL,
      (gltf) => {
        root.add(gltf.scene);
        normalizeModel(root);
        resolve();
      },
      undefined,
      () => {
        buildFallbackAerospace();
        resolve();
      }
    );
  });
} else {
  buildFallbackAerospace();
}

window.render = function (t) {
  const u = clamp(t / DUR);
  const xray = ss(t, 0.8, 2.4);

  for (const item of meshEntries) {
    if (MODE === 'xray') {
      const targetOp = (item.isOuter || outerMeshes.length === 0) ? lerp(0.95, 0.16, xray) : 0.98;
      if (item.node.material) {
        item.node.material.opacity = targetOp;
        item.node.material.depthWrite = targetOp > 0.4;
      }
    } else if (MODE === 'exploded') {
      const exp = ss(t, 0.6, 2.8) * (1 - ss(t, DUR - 1.6, DUR - 0.4));
      item.node.position.copy(item.origPos).addScaledVector(item.dir, exp * 0.55);
    }
  }

  statusEl.textContent = MODE === 'exploded' ? 'PARÇA ANALİZİ // AKTİF' : 'X-RAY // AKTİF';
  const az = lerp(0.45, 1.35, u);
  const dist = lerp(6.8, 5.8, ss(t, 0.4, DUR * 0.6));
  camera.position.set(Math.sin(az) * dist, lerp(1.4, 1.0, u), Math.cos(az) * dist);
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
};

window.render(0);
window.READY = true;
