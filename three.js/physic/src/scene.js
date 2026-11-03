// 渲染：場景、鏡頭、光源、地面
import * as THREE from 'three';
import { PLANE_SIZE } from './config.js';

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202530);

// 鏡頭：俯視、從垂直往 +z 方向傾斜 45 度，固定看向原點（不提供操控，鏡頭鎖定）
export const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const camDistance = 24;
const tilt = THREE.MathUtils.degToRad(45);
camera.position.set(0, camDistance * Math.cos(tilt), camDistance * Math.sin(tilt));
camera.lookAt(0, 0, 0);

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// 視窗縮放時保持全畫面
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 光源
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
dirLight.position.set(5, 10, 5);
dirLight.castShadow = true;
// 陰影範圍預設只有 ±5，擴大到涵蓋整個平面
Object.assign(dirLight.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
scene.add(dirLight);

// 水平平面（PlaneGeometry 預設是直立的 XY 平面，繞 X 軸轉 -90° 變成水平）
const plane = new THREE.Mesh(
  new THREE.PlaneGeometry(PLANE_SIZE, PLANE_SIZE),
  new THREE.MeshStandardMaterial({ color: 0x808890 })
);
plane.rotation.x = -Math.PI / 2;
plane.receiveShadow = true;
scene.add(plane);

// 輔助格線
const grid = new THREE.GridHelper(PLANE_SIZE, PLANE_SIZE, 0x444444, 0x444444);
grid.position.y = 0.001; // 稍微抬高，避免與平面 z-fighting
scene.add(grid);
