import { beforeAll, describe, expect, test } from 'vitest';
import { EmptyFileSystem } from 'langium';
import { parseHelper } from 'langium/test';
import { createGlucksmannServices } from '../../src/language/glucksmann-module.js';
import { isAssignment, isFunctionCall, type Program } from '../../src/language/generated/ast.js';

let parse: ReturnType<typeof parseHelper<Program>>;

beforeAll(() => {
    parse = parseHelper<Program>(createGlucksmannServices(EmptyFileSystem).Glucksmann);
});

describe('Linking', () => {

    test('appel de fonction et affectation', async () => {
        const document = await parse(`
            let void entry() {
                var number x = 0
                x = 1
                go(x)
            }
            let void go(number d) { Forward d }
        `);
        const [entry, go] = document.parseResult.value.functions;
        const [decl, assignment, call] = entry.body.statements;

        expect(document.references.filter(r => r.error)).toHaveLength(0);
        expect(isAssignment(assignment) && assignment.variable.ref === decl).toBe(true);
        expect(isFunctionCall(call) && call.function.ref === go).toBe(true);
    });

    test('référence inconnue', async () => {
        const document = await parse('let void entry() { inconnue() }');
        expect(document.references.filter(r => r.error)).toHaveLength(1);
    });
});
