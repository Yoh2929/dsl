import { BaseScene } from './src/web/simulator/scene.js';

const scene = new BaseScene();

scene.robot.move(300);
scene.robot.turn(90);
scene.robot.move(300);

console.log(scene.timestamps.map(t => ({
    time: t.time,
    x: Math.round(t.pos.x),
    y: Math.round(t.pos.y),
    degres: Math.round(t.rad * 180 / Math.PI)
})));