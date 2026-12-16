import { beforeAll, describe, expect, test } from 'vitest';
import { EmptyFileSystem } from 'langium';
import { parseHelper } from 'langium/test';
import { createGlucksmannServices } from '../../src/language/glucksmann-module.js';
import type { Program } from '../../src/language/generated/ast.js';

let messages: (input: string) => Promise<string[]>;

beforeAll(() => {
    const parse = parseHelper<Program>(createGlucksmannServices(EmptyFileSystem).Glucksmann);
    messages = async input => {
        const document = await parse(input, { validation: true });
        return (document.diagnostics ?? []).map(d => d.message);
    };
});

/** Place les instructions dans une fonction entry. */
const entry = (body: string) => `let void entry() { ${body} }`;

describe('Validation', () => {

    test('programme valide', async () => {
        expect(await messages(`
            let number double(number n) { return n * 2 }
            let boolean near(number limit) { return getDistance() < limit }
            let void entry() {
                var number x = 0.5
                var boolean stop = false
                setSpeed(150 in mm)
                loop !stop {
                    x = double(x)
                    if near(20 in cm) { stop = true } else { Forward x in cm }
                }
            }
        `)).toEqual([]);
    });

    test.each([
        ['entry manquante', 'let void go() { }', "Le programme doit contenir une fonction 'entry'."],
        ['mauvais type de retour', `let boolean f() { return 1 } ${entry('')}`, "La fonction 'f' retourne 'boolean' mais la valeur est de type 'number'."],
        ['nombre d\'arguments', `let void go(number d) { Forward d } ${entry('go()')}`, "La fonction 'go' attend 1 argument(s) mais en reçoit 0."],
        ['type d\'argument', `let void go(number d) { Forward d } ${entry('go(true)')}`, "Le paramètre 'd' est de type 'number' mais l'argument est de type 'boolean'."],
        ['type d\'affectation', entry('var number x = 0 x = true'), "La variable 'x' est de type 'number' mais la valeur est de type 'boolean'."],
        ['affectation avant déclaration', entry('x = 1 var number x = 0'), "La variable 'x' est utilisée avant sa déclaration."],
        ['variable dans sa propre déclaration', entry('var number x = x + 1'), "La variable 'x' est utilisée avant sa déclaration."],
        ['variable en double', entry('var number x = 0 var number x = 1'), "La variable 'x' est déjà définie dans ce bloc."],
        ['paramètre en double', `let void go(number d, number d) { } ${entry('')}`, "Le paramètre 'd' est déjà défini."],
        ['variable du même nom qu\'un paramètre', `let void go(number d) { var number d = 1 } ${entry('')}`, "La variable 'd' a le même nom qu'un paramètre."],
        ['vitesse booléenne', entry('setSpeed(true)'), "Une vitesse doit être de type 'number' et non de type 'boolean'."],
        ['rotation avec une unité', entry('Clock 90 in cm'), 'Une rotation doit être exprimée en degrés, sans unité de longueur.'],
    ])('%s', async (_name, program, expected) => {
        expect(await messages(program)).toContain(expected);
    });

    test('deux blocs différents peuvent réutiliser un nom', async () => {
        expect(await messages(entry('if true { var number x = 1 } else { var number x = 2 }'))).toEqual([]);
    });
});
