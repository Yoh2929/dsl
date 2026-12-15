import { beforeAll, describe, expect, test } from 'vitest';
import { EmptyFileSystem } from 'langium';
import { parseHelper } from 'langium/test';
import { createGlucksmannServices } from '../../src/language/glucksmann-module.js';
import { isBinaryExpression, isLoop, isMovement, isUnitCast, type Program } from '../../src/language/generated/ast.js';

let parse: ReturnType<typeof parseHelper<Program>>;

beforeAll(() => {
    parse = parseHelper<Program>(createGlucksmannServices(EmptyFileSystem).Glucksmann);
});

describe('Parsing', () => {

    test('programme avec une boucle et un appel de fonction', async () => {
        const document = await parse(`
            let void entry () {
                setSpeed(150 in mm) // distance par seconde
                var number count = 0
                loop count < 5 {
                    count = count + 1
                    square()
                }
            }
            let void square() {
                Forward 30 in cm
                Clock 90
            }
        `);

        expect(document.parseResult.parserErrors).toHaveLength(0);
        const [entry, square] = document.parseResult.value.functions;
        expect(entry.body.statements.map(s => s.$type)).toEqual(['SetSpeed', 'VariableDeclaration', 'Loop']);
        expect(isLoop(entry.body.statements[2])).toBe(true);
        expect(square.body.statements.map(s => s.$type)).toEqual(['Movement', 'Rotation']);
    });

    test("l'unité s'applique à toute l'expression", async () => {
        const document = await parse('let void entry() { Forward 40 - 25 in cm }');
        const movement = document.parseResult.value.functions[0].body.statements[0];

        expect(isMovement(movement) && isUnitCast(movement.value) && isBinaryExpression(movement.value.operand)).toBe(true);
    });

    test('erreur de syntaxe', async () => {
        const document = await parse('let void entry() { Forward }');
        expect(document.parseResult.parserErrors.length).toBeGreaterThan(0);
    });
});
