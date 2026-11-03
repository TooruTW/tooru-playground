// 物理：Matter.js 世界（俯視 2D）、邊界牆、固定步長更新
import Matter from 'matter-js';
import { PLANE_SIZE, SCALE } from './config.js';

const { Engine, Bodies, Composite } = Matter;

export const engine = Engine.create({ gravity: { x: 0, y: 0 } }); // 俯視，不需要重力

// 平面四邊的牆（放在平面外側，內緣剛好貼齊平面邊界）
const half = (PLANE_SIZE / 2) * SCALE;
const wallThickness = 1 * SCALE;
const wallLength = PLANE_SIZE * SCALE + wallThickness * 2;
const wallOffset = half + wallThickness / 2;
Composite.add(engine.world, [
  Bodies.rectangle(0, -wallOffset, wallLength, wallThickness, { isStatic: true }),
  Bodies.rectangle(0, wallOffset, wallLength, wallThickness, { isStatic: true }),
  Bodies.rectangle(-wallOffset, 0, wallThickness, wallLength, { isStatic: true }),
  Bodies.rectangle(wallOffset, 0, wallThickness, wallLength, { isStatic: true }),
]);

// 固定步長更新物理，避免不同螢幕更新率造成速度不一致
const STEP = 1000 / 60;
let accumulator = 0;

export function stepPhysics(deltaMs) {
  accumulator += Math.min(deltaMs, 100); // 切到背景回來時不要一次補太多步
  while (accumulator >= STEP) {
    Engine.update(engine, STEP);
    accumulator -= STEP;
  }
}
