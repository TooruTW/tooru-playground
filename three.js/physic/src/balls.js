// 球體：建立 three.js mesh + Matter.js 剛體，並負責同步位置、開始、重置
import * as THREE from 'three';
import Matter from 'matter-js';
import { PLANE_SIZE, SCALE } from './config.js';

const { Bodies, Body, Composite } = Matter;

// 四個角的球體，各自不同顏色與大小
const sphereDefs = [
  { x: -1, z: -1, radius: 0.4, color: 0xe0604a }, // 紅
  { x:  1, z: -1, radius: 0.7, color: 0x4a90e0 }, // 藍
  { x: -1, z:  1, radius: 1.0, color: 0x5cc26b }, // 綠
  { x:  1, z:  1, radius: 1.4, color: 0xf0c040 }, // 黃
];

const MASS = 1;   // 四顆球統一重量（不依大小計算）
const SPEED = 16; // 開始時的初速（Matter 單位：px / step）

export function createBalls(scene, engine) {
  return sphereDefs.map(({ x, z, radius, color }) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 32, 16),
      new THREE.MeshStandardMaterial({ color })
    );
    mesh.castShadow = true;
    scene.add(mesh);

    // 往內縮一個半徑，讓球完整落在平面上
    const corner = PLANE_SIZE / 2 - radius;
    const startPos = { x: x * corner * SCALE, y: z * corner * SCALE };
    const body = Bodies.circle(startPos.x, startPos.y, radius * SCALE, {
      restitution: 1, // 彈性（1 = 碰撞不損失速度）
      friction: 0,
      frictionAir: 0.003, // 模擬滾動阻力，讓球慢慢停下（越小減速越慢）
    });
    Body.setMass(body, MASS);
    Composite.add(engine.world, body);

    return { mesh, body, radius, startPos };
  });
}

// 開始：每顆球都朝正中間 (0, 0) 以相同速度出發
export function startBalls(balls) {
  for (const { body } of balls) {
    const { x, y } = body.position;
    const len = Math.hypot(x, y) || 1;
    Body.setVelocity(body, { x: (-x / len) * SPEED, y: (-y / len) * SPEED });
  }
}

// 重置：放回起始位置並停止
export function resetBalls(balls) {
  for (const { body, startPos } of balls) {
    Body.setPosition(body, startPos);
    Body.setVelocity(body, { x: 0, y: 0 });
    Body.setAngle(body, 0);
    Body.setAngularVelocity(body, 0);
  }
}

// 把物理位置同步到 three.js mesh
export function syncBalls(balls) {
  for (const { mesh, body, radius } of balls) {
    mesh.position.set(body.position.x / SCALE, radius, body.position.y / SCALE);
  }
}
