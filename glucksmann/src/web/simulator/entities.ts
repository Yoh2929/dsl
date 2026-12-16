import { Vector, Ray } from './utils.js';
import { Scene } from "./scene.js"

export interface Entities {
    type:string;
    pos:Vector;
    size:Vector;

    intersect(ray: Ray) : Vector[];
}

export class Robot implements Entities{
    type:string = "Robot";
    scene:Scene;
    pos:Vector;
    size:Vector;
    rad:number;
    speed:number;
    debugRay?: { from: Vector; to: Vector; hit?: Vector };
  
    constructor(pos:Vector, size:Vector, angle:number, speed:number, scene:Scene) {
        this.pos = pos;
        this.size = size;
        this.rad = angle * Math.PI / 180;
        this.speed = speed;
        this.scene = scene;
    }
  
    intersect(ray :Ray) : Vector[] {
        return [] as Vector[];
    }

    turn(angle: number): void {
        this.rad += angle * Math.PI / 180;
        this.scene.timestamps.push(new Timestamp(this.scene.time, this));
    }

    // Simulaiton du sensors de distance devant le robot
    sensorDistance(dir: number): number {
        const angle = dir >= 0 ? this.rad : this.rad + Math.PI;
        const front = this.pos.plus(Vector.fromAngle(angle, this.size.x / 2));
        const ray = new Ray(front, Vector.fromAngle(angle, 10000));

        let nearest = Infinity;
        let hit: Vector | undefined;
        for (const e of this.scene.entities) {
            if (e.type === "Robot") continue;
            for (const p of e.intersect(ray)) {
                const dx = p.x - front.x, dy = p.y - front.y;
                const forward = dx * Math.cos(angle) + dy * Math.sin(angle);
                if (forward < 0) continue;
                const d = Math.hypot(dx, dy);
                if (d < nearest) { nearest = d; hit = p; }
            }
        }

        this.debugRay = { from: front, to: front.plus(Vector.fromAngle(angle, 10000)), hit };
        return nearest;
    }

    move(dist: number): void {
        // Detection de collision avec les murs
        const dir = dist >= 0 ? 1 : -1;
        const stopDistance = 30; // le robot s'arrête à 3 cm du mur
        const free = Math.max(0, this.sensorDistance(dir) - stopDistance);
        const real = Math.min(Math.abs(dist), free);

        this.pos = this.pos.plus(Vector.fromAngle(this.rad, real * dir));
        this.scene.time += real / this.speed * 1000;
        this.scene.timestamps.push(new Timestamp(this.scene.time, this));
    }

    side(dist: number): void {
        this.pos = this.pos.plus(Vector.fromAngle(this.rad + Math.PI / 2, dist));
        this.scene.time += Math.abs(dist) / this.speed * 1000;
        this.scene.timestamps.push(new Timestamp(this.scene.time, this));
    }

    getRay(){
        return new Ray(this.pos, Vector.fromAngle(this.rad, 10000));
    }
}

export class Timestamp extends Robot{
    time:number;
    
    constructor(time:number, robot:Robot){
        super(robot.pos.scale(1), robot.size.scale(1), robot.rad, robot.speed, robot.scene);
        this.rad = robot.rad;
        this.time = time;
    }
}

export class Block implements Entities{
    type:string = "Block";
    pos:Vector;
    size:Vector;
  
    constructor(pos:Vector, size:Vector) {
        this.pos = pos;
        this.size = size;
    }  
  
    intersect(ray :Ray) : Vector[] {

        let getPOI = ray.getPoiFinder()  
        let pois:(Vector|undefined)[] = new Array(4);
        pois[0] = getPOI(this.pos,                            this.pos.plus(this.size.projX()));
        pois[1] = getPOI(this.pos,                            this.pos.plus(this.size.projY()));
        pois[2] = getPOI(this.pos.plus(this.size.projX()),    this.pos.plus(this.size));
        pois[3] = getPOI(this.pos.plus(this.size.projY()),    this.pos.plus(this.size));

        return pois.filter(x => x !== undefined) as Vector[];
    }
}

export class Wall implements Entities{
    type:string = "Wall";
    pos:Vector;
    size:Vector;

    constructor(p1:Vector, p2:Vector) {
        this.pos = p1;
        this.size = p2;
    }
      
    intersect(ray:Ray) : Vector[] {
        const poi = ray.getPoiFinder()(this.pos, this.size);
        return poi ? ([poi] as Vector[]) : ([] as Vector[]);
    }
}