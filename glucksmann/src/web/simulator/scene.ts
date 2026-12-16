import * as Entities from "./entities.js"
import { Vector } from "./utils.js"


export interface Scene{
    size:Vector;
    entities:Entities.Entities[];
    robot: Entities.Robot;
    time:number;
    timestamps:Array<Entities.Timestamp>;
}

export class BaseScene{
    size:Vector;
    entities:Entities.Entities[] = [];
    robot: Entities.Robot;
    time:number = 0;
    timestamps:Array<Entities.Timestamp> = [];

    constructor(size:Vector = new Vector(10000,10000)){
        this.size = size;
        this.robot = new Entities.Robot(this.size.scale(0.5), new Vector(250,250), 0, 30, this)
        this.entities.push(new Entities.Wall(Vector.null(), this.size.projX()));
        this.entities.push(new Entities.Wall(Vector.null(), this.size.projY()));
        this.entities.push(new Entities.Wall(this.size,     this.size.projY()));
        this.entities.push(new Entities.Wall(this.size,     this.size.projX()));
        this.timestamps.push(new Entities.Timestamp(0, this.robot));
    }
}

// You can add new Scenes here

function addSquare(scene: BaseScene, x: number, y: number, s: number) {
    scene.entities.push(new Entities.Wall(new Vector(x, y),         new Vector(x + s, y)));
    scene.entities.push(new Entities.Wall(new Vector(x + s, y),     new Vector(x + s, y + s)));
    scene.entities.push(new Entities.Wall(new Vector(x + s, y + s), new Vector(x, y + s)));
    scene.entities.push(new Entities.Wall(new Vector(x, y + s),     new Vector(x, y)));
}

export class SquaresScene extends BaseScene {
    constructor(size: Vector = new Vector(10000, 10000)) {
        super(size);
        const cx = size.x / 2;
        const cy = size.y / 2;
        const s = 500;

        addSquare(this, cx - 1200, cy - s / 2, s);
        addSquare(this, cx + 700,  cy - s / 2, s);
        addSquare(this, cx - s / 2, cy - 1200, s);
        addSquare(this, cx - s / 2, cy + 700,  s);
    }
}

export class ObstacleScene extends BaseScene {
    constructor(size: Vector = new Vector(10000, 10000)) {
        super(size);
        addSquare(this, 7000, 4700, 600);
        addSquare(this, 3500, 2000, 800);
        addSquare(this, 3000, 7500, 800);
        addSquare(this, 6200, 8000, 800);
    }
}

export function createScene(name: string): BaseScene {
    return name === "obstacle" ? new ObstacleScene() : new SquaresScene();
}