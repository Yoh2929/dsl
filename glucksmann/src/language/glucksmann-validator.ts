import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type { FunctionDef, GlucksmannAstType, Program, VariableFunDeclaration, Expression } from './generated/ast.js';
import type { GlucksmannServices } from './glucksmann-module.js';
import { isBooleanLiteral, isNumberLiteral, isReturn, isVariableRef } from './generated/ast.js';


/**
 * Register custom validation checks.
 */
export function registerValidationChecks(services: GlucksmannServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.GlucksmannValidator;
    const checks: ValidationChecks<GlucksmannAstType> = {
        FunctionDef: [validator.checkFunctionName, validator.checkFunctionReturn, validator.checkFunctionNameCapital, validator.checkReturnType],
        Program: validator.checkEntry,
        VariableFunDeclaration: validator.checkFunctionParamType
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
        }
    }

    // Les paramètres de fonction du programme doivent être des valuetype (number, boolean)
    checkFunctionParamType(param: VariableFunDeclaration, accept: ValidationAcceptor): void {
        const simpleTypes = ['number', 'boolean'];
        if (!simpleTypes.includes(param.type)) {
            accept('error', `Mauvais type de paramètre de fonction: ${param.type}`, { node: param });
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
            const hasReturnStatement = func.body.statements.some(statement => statement.$type === 'Return');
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
        return undefined;
    }

    // Les return doivent correspondre au type de retour de la fonction
    checkReturnType(func: FunctionDef, accept: ValidationAcceptor): void {
        for (const statement of func.body.statements) {
            if (!isReturn(statement)) continue;

            if (!statement.value) {
                accept('error', `La fonction '${func.name}' doit retourner une valeur de type '${func.returnType}'.`, { node: statement });
                continue;
            }
            const type = this.typeOf(statement.value);
            if (type && type !== func.returnType) {
                accept('error', `La fonction '${func.name}' retourne '${func.returnType}' mais la valeur est de type '${type}'.`, { node: statement });
            }
        }
    }
    
}
