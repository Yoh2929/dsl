import { AstUtils, type ValidationAcceptor, type ValidationChecks } from 'langium';
import type { FunctionDef, GlucksmannAstType, Program, Expression, Movement, VariableDeclaration, Loop, If, Rotation } from './generated/ast.js';
import type { GlucksmannServices } from './glucksmann-module.js';
import { isBooleanLiteral, isNumberLiteral, isReturn, isVariableRef, isBinaryExpression, isUnitCast, isTimeSensor, isDistanceSensor, isFunctionCall, isUnaryExpression } from './generated/ast.js';


/**
 * Register custom validation checks.
 */
export function registerValidationChecks(services: GlucksmannServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.GlucksmannValidator;
    const checks: ValidationChecks<GlucksmannAstType> = {
        FunctionDef: [validator.checkFunctionName, validator.checkFunctionReturn, validator.checkFunctionNameCapital, validator.checkReturnType],
        Program: validator.checkEntry,
        Movement: validator.checkMovement,
        VariableDeclaration: validator.checkVariableDeclaration,
        Loop: validator.checkConditionLoop,
        Rotation: validator.checkRotation,
        If: validator.checkConditionif
    };
    registry.register(checks, validator);
}

/**
 * Implementation of custom validations.
 */
export class GlucksmannValidator {

    // Le programme doit contenir une fonction "entry"
    checkEntry(program: Program, accept: ValidationAcceptor): void {
        const entry = program.functions.find(f => f.name === 'entry');
        if (!entry) {
            accept('error', "Le programme doit contenir une fonction 'entry'.", { node: program });
            return;
        }
        if (entry.returnType !== 'void') {
            accept('error', "La fonction 'entry' doit être de type 'void'.", { node: entry });
        }
        if (entry.params.length > 0) {
            accept('error', "La fonction 'entry' ne peut pas avoir de paramètres.", { node: entry });
        }
    }

    // Le programme ne doit pas contenir de fonctions avec le même nom
    checkFunctionName(func: FunctionDef, accept: ValidationAcceptor): void {
        const functionsWithSameName = func.$container.functions.filter(f => f.name === func.name);
        if (functionsWithSameName.length > 1) {
            accept('error', `La fonction '${func.name}' est déjà définie.`, { node: func });
        }
    }

    // Si une fonction a un type de retour, elle doit avoir une instruction return
    checkFunctionReturn(func: FunctionDef, accept: ValidationAcceptor): void {
        if (func.returnType !== 'void') {
            const hasReturnStatement = [...AstUtils.streamAllContents(func.body)].some(node => node.$type === 'Return');
            if (!hasReturnStatement) {
                accept('error', `La fonction '${func.name}' doit avoir un return avec une valeur de type '${func.returnType}'.`, { node: func });
            }
        }
    }

    // Les noms de fonctions doivent commencer par une lettre minuscule
    checkFunctionNameCapital(func: FunctionDef, accept: ValidationAcceptor): void {
        const firstChar = func.name.charAt(0);
        if (firstChar !== firstChar.toLowerCase()) {
            accept('error', `Le nom de la fonction '${func.name}' doit commencer par une lettre minuscule.`, { node: func });
        }
    }

    // Type d'une expression ou undefined si on ne sait pas le calculer
    private typeOf(expr: Expression): string | undefined {
        if (isNumberLiteral(expr)) return 'number';
        if (isBooleanLiteral(expr)) return 'boolean';
        if (isVariableRef(expr)) return expr.variable.ref?.type;
        if (isBinaryExpression(expr)) {
            const left = this.typeOf(expr.left);
            const right = this.typeOf(expr.right);
            const op = expr.operator;
            if (['&&', '||'].includes(op)) {
                if (left === 'boolean' && right === 'boolean') {
                    return 'boolean';
                } else {
                    return undefined;
                }
            } else if (['<', '>', '<=', '>='].includes(op)) {
                if (left === 'number' && right === 'number') {
                    return 'boolean';
                } else {
                    return undefined;
                }
            } else if (['+', '-', '*', '/'].includes(op)) {
                if (left === 'number' && right === 'number') {
                    return 'number';
                } else {
                    return undefined;
                }
            } else if (['==', '!='].includes(op)) {
                if (left === right) {
                    return 'boolean';
                } else {
                    return undefined;
                }
            }
        }

        if (isUnaryExpression(expr)) {
            const operand = this.typeOf(expr.operand);
            if (expr.operator === '!') return operand === 'boolean' ? 'boolean' : undefined;
            if (expr.operator === '-') return operand === 'number' ? 'number' : undefined;
            return undefined;
        }

        if (isTimeSensor(expr) || isDistanceSensor(expr)) return 'number';
        if (isFunctionCall(expr)) return expr.function.ref?.returnType;
        if (isUnitCast(expr)) {
            if (this.typeOf(expr.operand) === 'number') {
                return 'number';
            } else {
                return undefined;
            }
        }
        return undefined;
    }

    // Les return doivent correspondre au type de retour de la fonction
    checkReturnType(func: FunctionDef, accept: ValidationAcceptor): void {
        for (const statement of AstUtils.streamAllContents(func.body).filter(isReturn)) {

            if (!statement.value) {
                if (func.returnType !== 'void') {
                    accept('error', `La fonction '${func.name}' doit retourner une valeur de type '${func.returnType}'.`, { node: statement });
                }
                continue;
            }
            
            const type = this.typeOf(statement.value);
            if (type === undefined) {
                accept('error', `L'expression retournée est mal typée.`, { node: statement.value });
                continue;
            }
            if (type !== func.returnType) {
                accept('error', `La fonction '${func.name}' retourne '${func.returnType}' mais la valeur est de type '${type}'.`, { node: statement });
            }
        }
    }

    // Un déplacement doit avoir une valeur number
    checkMovement(movement: Movement, accept: ValidationAcceptor): void {
        let value = movement.value;
        if (isUnitCast(value)) {
            value = value.operand;
        }
        const type = this.typeOf(value);
        if (type !== 'number') {
            accept('error', `Un déplacement doit avoir une valeur de type 'number' et non de : '${type ?? 'invalide'}'.`, { node: movement.value });
        }
    }

    // La valeur d'une variable doit avoir le même type que la variable
    checkVariableDeclaration(decl: VariableDeclaration, accept: ValidationAcceptor): void {
        if (!decl.initialValue) return;

        const type = this.typeOf(decl.initialValue);
        if (type === undefined) {
            accept('error', `La valeur '${decl.name}' est mal typée.`, { node: decl.initialValue });
        } else if (type !== decl.type) {
            accept('error', `La variable '${decl.name}' est mal typée.`, { node: decl.initialValue });
        }
    }

    // La condition d'un loop doit être un boolean
    checkConditionLoop(stmt: Loop, accept: ValidationAcceptor): void {
        const type = this.typeOf(stmt.condition);
        if (type === undefined) {
            accept('error', `La condition est mal typée.`, { node: stmt.condition });
        } else if (type !== 'boolean') {
            accept('error', `La condition doit être de type 'boolean' et non de type '${type}'.`, { node: stmt.condition });
        }
    }
    // La condition d'un if doit être un boolean
    checkConditionif(stmt: If, accept: ValidationAcceptor): void {
        const type = this.typeOf(stmt.condition);
        if (type === undefined) {
            accept('error', `La condition est mal typée.`, { node: stmt.condition });
        } else if (type !== 'boolean') {
            accept('error', `La condition doit être de type 'boolean' et non de type '${type}'.`, { node: stmt.condition });
        }
    }

    // Une rotation doit avoir un angle de type number : Clock 90
    checkRotation(rotation: Rotation, accept: ValidationAcceptor): void {
        if (isUnitCast(rotation.angle)) {
            accept('error', 'Une rotation doit être exprimée en degrés, sans unité de longueur.', { node: rotation.angle });
            return;
        }
        const type = this.typeOf(rotation.angle);
        if (type !== 'number') {
            accept('error', `Une rotation doit avoir un angle de type 'number' et non de type '${type ?? 'invalide'}'.`, { node: rotation.angle });
        }
    }
    
}
