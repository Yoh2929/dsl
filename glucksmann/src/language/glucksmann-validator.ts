import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type { GlucksmannAstType, Program } from './generated/ast.js';
import type { GlucksmannServices } from './glucksmann-module.js';

/**
 * Register custom validation checks.
 */
export function registerValidationChecks(services: GlucksmannServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.GlucksmannValidator;
    const checks: ValidationChecks<GlucksmannAstType> = {
        Program: validator.checkEntry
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

}
