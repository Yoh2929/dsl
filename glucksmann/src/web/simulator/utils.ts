import { Entities } from "./entities.js"

export class Vector {
    x:number;
    y:number;

    static fromAngle(rad:number, norm:number) : Vector {
        return new Vector(Math.cos(rad) * norm, Math.sin(rad) * norm);
    }

    static null() : Vector{
        return new Vector(0,0);
    }

    constructor(x:number, y:number){
        this.x = x;
        this.y = y;
    }

    plus(other:Vector) : Vector{
        return new Vector(this.x + other.x, this.y + other.y);
    }

    minus(other:Vector) : Vector{
        return new Vector(this.x - other.x, this.y - other.y);
    }

    scale(factor: number) : Vector{
        return new Vector(this.x * factor, this.y * factor);
    }

    projX() : Vector{
        return new Vector(this.x, 0);
    }

    projY() : Vector{
        return new Vector(0, this.y);
    }

    norm() : number{
        return Math.sqrt(this.x*this.x + this.y*this.y);
    }
}

export class Ray {
    origin:Vector;
    vector:Vector;

    constructor(origin:Vector, vector:Vector){
        this.origin = origin;
        this.vector = vector;
    }

    intersect(entities:Entities[]){
        let pois:Vector[] = [];
        for (var i = 0; i < entities.length; i++) {
            let e = entities[i];
            let entityPOI = e.intersect(this);
            console.log(entityPOI)
            pois = pois.concat(entityPOI);
        }

        return this.findClosestIntersection(pois);
    }

    findClosestIntersection(pois: Vector[]) : Vector | undefined {
        let idx = 0;
        let minDist = Infinity;
        if (pois.length > 0) {
            for (var i = 0; i < pois.length; i++) {
                let d = this.origin.minus(pois[i]).norm();
                if (d < minDist) {
                    minDist = d;
                    idx = i;
                }
            }
            return pois[idx];
        } else {
            return undefined;
        }
    }

    getPoiFinder() : (p1: Vector, p2: Vector) => Vector | undefined {
        return (p1: Vector, p2: Vector) : Vector | undefined => {
            const r = this.vector;
            const s = p2.minus(p1);
            const den = r.x * s.y - r.y * s.x;
            if (Math.abs(den) < 1e-9) return undefined;

            const q = p1.minus(this.origin);
            const u = (q.x * s.y - q.y * s.x) / den;
            const t = (q.x * r.y - q.y * r.x) / den;

            if (u >= 0 && u <= 1 && t >= 0 && t <= 1) {
                return this.origin.plus(r.scale(u));
            }
            return undefined;
        };
    }
}