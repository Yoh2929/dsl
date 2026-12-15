import type { Program, Block, Statement, Expression } from './generated/ast.js';
import { isMovement, isUnitCast, isNumberLiteral } from './generated/ast.js';
import { BaseScene } from '../web/simulator/scene.js';

export class Interpreter {
    scene: BaseScene;

    constructor(scene: BaseScene) {
        this.scene = scene;
    }

    // Point d'entrée : exécute la focntion entry
    run(program: Program): void {
        const entry = program.functions.find(f => f.name === 'entry');
        if (!entry) return;
        this.executeBlock(entry.body);
    }

    // Exécution des instructions
    executeBlock(block: Block): void {
        for (const statement of block.statements) {
            this.executeStatement(statement);
        }
    }

    // Exécution d'une instruction
    executeStatement(statement: Statement): void {
        if (isMovement(statement)) {
            const value = this.evaluate(statement.value);
            switch (statement.direction) {
                case 'Forward':
                    this.scene.robot.move(value);
                    break;
                case 'Backward':
                    this.scene.robot.move(-value);
                    break;
            }
        }
    }

    // Calcule la valeur d'une expression
    evaluate(expr: Expression): number {
        if (isNumberLiteral(expr)) {
            return expr.value;
        }

        if (isUnitCast(expr)) {
            const value = this.evaluate(expr.operand);
            switch (expr.unit) {
                case 'mm':
                    return value;
                case 'cm':
                    return value * 10;
                case 'm':
                    return value * 1000;
            }
        }

        return 0;
    }
}