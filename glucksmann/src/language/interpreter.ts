import type {
    Program, Block, Statement, Expression, FunctionDef,
} from './generated/ast.js';
import {
    isMovement, isRotation, isSetSpeed, isVariableDeclaration, isAssignment,
    isLoop, isIf, isReturn, isFunctionCall,
    isNumberLiteral, isBooleanLiteral, isUnitCast, isBinaryExpression,
    isUnaryExpression, isVariableRef, isTimeSensor, isDistanceSensor,
} from './generated/ast.js';
import { BaseScene } from '../web/simulator/scene.js';

// Signal utilisé pour interrompre l'exécution d'une fonction sur un 'return'
class ReturnSignal {
    constructor(public value: number) {}
}

export class Interpreter {
    scene: BaseScene;
    program!: Program;
    // Pile de portées : une Map de variables par appel de fonction
    private scopes: Map<string, number>[] = [];

    constructor(scene: BaseScene) {
        this.scene = scene;
    }

    run(program: Program): void {
        this.program = program;
        const entry = program.functions.find(f => f.name === 'entry');
        if (!entry) return;
        this.callFunction(entry, []);
    }

    // ---------- Fonctions ----------
    private callFunction(fn: FunctionDef, args: number[]): number {
        const scope = new Map<string, number>();
        fn.params.forEach((p, i) => scope.set(p.name, args[i] ?? 0));
        this.scopes.push(scope);
        try {
            this.executeBlock(fn.body);
        } catch (e) {
            if (e instanceof ReturnSignal) return e.value;
            throw e;
        } finally {
            this.scopes.pop();
        }
        return 0;
    }

    private get scope(): Map<string, number> {
        return this.scopes[this.scopes.length - 1];
    }

    // ---------- Instructions ----------
    executeBlock(block: Block): void {
        for (const statement of block.statements) {
            this.executeStatement(statement);
        }
    }

    executeStatement(statement: Statement): void {
        if (isVariableDeclaration(statement)) {
            const v = statement.initialValue ? this.evaluate(statement.initialValue) : 0;
            this.scope.set(statement.name, v);
        } else if (isAssignment(statement)) {
            const name = statement.variable.$refText;
            this.scope.set(name, this.evaluate(statement.value));
        } else if (isMovement(statement)) {
            const value = this.evaluate(statement.value);
            switch (statement.direction) {
                case 'Forward':  this.scene.robot.move(value); break;
                case 'Backward': this.scene.robot.move(-value); break;
                case 'Left':     this.scene.robot.side(value); break;
                case 'Right':    this.scene.robot.side(-value); break;
            }
        } else if (isRotation(statement)) {
            const angle = this.evaluate(statement.angle);
            this.scene.robot.turn(statement.direction === 'Clock' ? angle : -angle);
        } else if (isSetSpeed(statement)) {
            this.scene.robot.speed = this.evaluate(statement.value);
        } else if (isLoop(statement)) {
            let guard = 0;
            while (this.evaluate(statement.condition) !== 0) {
                this.executeBlock(statement.body);
                if (++guard > 100000) throw new Error('Boucle infinie suspectée');
            }
        } else if (isIf(statement)) {
            if (this.evaluate(statement.condition) !== 0) {
                this.executeBlock(statement.thenBlock);
            } else if (statement.elseBlock) {
                this.executeBlock(statement.elseBlock);
            }
        } else if (isReturn(statement)) {
            throw new ReturnSignal(statement.value ? this.evaluate(statement.value) : 0);
        } else if (isFunctionCall(statement)) {
            this.evaluate(statement);
        }
    }

    // ---------- Expressions ----------
    evaluate(expr: Expression): number {
        if (isNumberLiteral(expr)) {
            return expr.value;
        }
        if (isBooleanLiteral(expr)) {
            return expr.value ? 1 : 0;
        }
        if (isUnitCast(expr)) {
            const value = this.evaluate(expr.operand);
            switch (expr.unit) {
                case 'mm': return value;
                case 'cm': return value * 10;
                case 'm':  return value * 1000;
            }
        }
        if (isVariableRef(expr)) {
            return this.scope.get(expr.variable.$refText) ?? 0;
        }
        if (isUnaryExpression(expr)) {
            const v = this.evaluate(expr.operand);
            return expr.operator === '!' ? (v === 0 ? 1 : 0) : -v;
        }
        if (isBinaryExpression(expr)) {
            const l = this.evaluate(expr.left);
            const r = this.evaluate(expr.right);
            switch (expr.operator) {
                case '+':  return l + r;
                case '-':  return l - r;
                case '*':  return l * r;
                case '/':  return r === 0 ? 0 : l / r;
                case '<':  return l < r ? 1 : 0;
                case '>':  return l > r ? 1 : 0;
                case '<=': return l <= r ? 1 : 0;
                case '>=': return l >= r ? 1 : 0;
                case '==': return l === r ? 1 : 0;
                case '!=': return l !== r ? 1 : 0;
                case '&&': return (l !== 0 && r !== 0) ? 1 : 0;
                case '||': return (l !== 0 || r !== 0) ? 1 : 0;
            }
        }
        if (isFunctionCall(expr)) {
            const fn = expr.function.ref ?? this.program.functions.find(f => f.name === expr.function.$refText);
            if (!fn) return 0;
            const args = expr.arguments.map(a => this.evaluate(a));
            return this.callFunction(fn, args);
        }
        if (isTimeSensor(expr)) {
            return this.scene.time;
        }
        if (isDistanceSensor(expr)) {
            return this.getDistance();
        }
        return 0;
    }

    // Distance au premier obstacle devant le robot
    private getDistance(): number {
        const ray = this.scene.robot.getRay();
        let min = Infinity;
        for (const e of this.scene.entities) {
            for (const p of e.intersect(ray)) {
                const d = Math.hypot(p.x - this.scene.robot.pos.x, p.y - this.scene.robot.pos.y);
                if (d < min) min = d;
            }
        }
        return min === Infinity ? 0 : min;
    }
}