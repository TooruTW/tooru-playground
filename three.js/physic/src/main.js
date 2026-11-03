// 進入點：組裝場景、物理、球體、介面，並跑主迴圈
import { scene, camera, renderer } from './scene.js';
import { engine, stepPhysics } from './physics.js';
import { createBalls, startBalls, resetBalls, syncBalls } from './balls.js';
import { setupControls } from './ui.js';

const balls = createBalls(scene, engine);

setupControls({
  onStart: () => startBalls(balls),
  onReset: () => resetBalls(balls),
});

let lastTime = performance.now();
renderer.setAnimationLoop((now) => {
  stepPhysics(now - lastTime);
  lastTime = now;
  syncBalls(balls);
  renderer.render(scene, camera);
});
