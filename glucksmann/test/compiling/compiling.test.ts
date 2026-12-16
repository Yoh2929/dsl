import { beforeAll, describe, expect, test } from 'vitest';
import { EmptyFileSystem } from 'langium';
import { parseHelper } from 'langium/test';
import { createGlucksmannServices } from '../../src/language/glucksmann-module.js';
import type { Program } from '../../src/language/generated/ast.js';
import { compileToArduino } from '../../src/semantics/compiler.js';

let compile: (input: string) => Promise<string>;

beforeAll(() => {
    const parse = parseHelper<Program>(createGlucksmannServices(EmptyFileSystem).Glucksmann);
    compile = async input => {
        const document = await parse(input, { validation: true });
        expect(document.diagnostics?.map(d => d.message)).toEqual([]);
        return compileToArduino(document.parseResult.value, 'test.glucksmann');
    };
});

/** Lignes C++ générées pour le corps d'une fonction, sans indentation. */
function body(code: string, name = 'entry'): string[] {
    const lines = code.split('\n');
    const start = lines.findIndex(l => l.includes(` f_${name}(`) && l.endsWith('{'));
    const end = lines.indexOf('}', start);
    return lines.slice(start + 1, end).map(l => l.trim());
}

const compileEntry = async (statements: string) => body(await compile(`let void entry() { ${statements} }`));

describe('Compilation', () => {

    test('exemple du sujet : carré', async () => {
        const code = await compile(`
            let void entry () {
                setSpeed(150 in mm)
                var number count = 0
                loop count < 5
                {
                    count = count + 1
                    square()
                }
            }
            let void square(){
                Forward 30 in cm
                Clock 90
                Forward 300 in mm
                Clock 90
            }
        `);
        expect(body(code)).toEqual([
            'rbSpeed = 150.0f;',
            'float v_count = 0.0f;',
            'while (v_count < 5.0f) {',
            'v_count = v_count + 1.0f;',
            'f_square();',
            '}',
        ]);
        expect(body(code, 'square')).toEqual([
            'Omni.setCarAdvance(0);', 'rbMove(300.0f);',
            'Omni.setCarRotateRight(0);', 'rbRotate(90.0f);',
            'Omni.setCarAdvance(0);', 'rbMove(300.0f);',
            'Omni.setCarRotateRight(0);', 'rbRotate(90.0f);',
        ]);
    });

    test('exemple du sujet : capteurs', async () => {
        expect(await compileEntry(`
            setSpeed(200 mm)
            var number time = getTimestamp()
            loop time < 60000 {
                var number dist = getDistance() in cm
                Forward dist - 25 in cm
                Clock 90
                time = getTimestamp()
            }
        `)).toEqual([
            'rbSpeed = 200.0f;',
            'float v_time = (float)millis();',
            'while (v_time < 60000.0f) {',
            'float v_dist = rbDistanceMm() / 10.0f;',
            'Omni.setCarAdvance(0);', 'rbMove((v_dist - 25.0f) * 10.0f);',
            'Omni.setCarRotateRight(0);', 'rbRotate(90.0f);',
            'v_time = (float)millis();',
            '}',
        ]);
    });

    test.each([
        // Un nombre reçoit une unité : résultat en mm
        ['Forward 2 in m', 'Omni.setCarAdvance(0);', 'rbMove(2000.0f);'],
        ['Backward 1.5 in cm', 'Omni.setCarBackoff(0);', 'rbMove(15.0f);'],
        ['var number x = 30 in cm', 'float v_x = 300.0f;'],
        // Une longueur est convertie dans l'unité demandée
        ['var number x = getDistance()', 'float v_x = rbDistanceMm();'],
        ['var number x = getDistance() in mm', 'float v_x = rbDistanceMm();'],
        ['var number x = getDistance() - (5 in cm) in cm', 'float v_x = (rbDistanceMm() - 50.0f) / 10.0f;'],
        // Une commande attend des mm : la conversion n'a pas d'effet
        ['Forward getDistance() in cm', 'Omni.setCarAdvance(0);', 'rbMove(rbDistanceMm());'],
        ['Forward (getDistance() in cm) - 25 in cm', 'Omni.setCarAdvance(0);', 'rbMove(((rbDistanceMm() / 10.0f) - 25.0f) * 10.0f);'],
    ])('unités : %s', async (source, ...expected) => {
        expect(await compileEntry(source)).toEqual(expected);
    });

    test('if / else, return, paramètres et opérateurs', async () => {
        const code = await compile(`
            let number pick(number a, boolean b) {
                if b && !(a >= 2) { return -a } else { return a / 2 }
            }
            let void entry() { pick(pick(1, true), false) }
        `);
        expect(code).toContain('float f_pick(float v_a, bool v_b) {');
        expect(body(code, 'pick')).toEqual([
            'if (v_b && (!(v_a >= 2.0f))) {',
            'return -v_a;',
            '} else {',
            'return v_a / 2.0f;',
            '}',
            'return 0.0f; // aucun return atteint',
        ]);
        expect(body(code)).toEqual(['f_pick(f_pick(1.0f, true), false);']);
    });

    test.each([
        ['Left 1', 'Omni.setCarLeft(0);', 'rbMove(1.0f);'],
        ['Right 1', 'Omni.setCarRight(0);', 'rbMove(1.0f);'],
        ['CounterClock 45', 'Omni.setCarRotateLeft(0);', 'rbRotate(45.0f);'],
    ])("appelle la fonction d'Omni4WD : %s", async (source, ...expected) => {
        expect(await compileEntry(source)).toEqual(expected);
    });

    test('une fonction utilisée comme distance est appelée avant de choisir la direction', async () => {
        const code = await compile('let number f() { Left 10 return 50 } let void entry() { Forward f() }');
        expect(body(code)).toEqual(['rbValue = f_f();', 'Omni.setCarAdvance(0);', 'rbMove(rbValue);']);
    });

    test('réglages du robot', async () => {
        const code = await compile('let void entry() { }');
        expect(code.match(/MotorWheel wheel[1-4]\(.*, 13, 183\);/g)).toHaveLength(4);
        expect(code).toContain('Omni4WD Omni(&wheel1, &wheel2, &wheel3, &wheel4, 214);');
    });

    test("le code du capteur n'est généré que s'il est utilisé", async () => {
        expect(await compile('let void entry() { }')).not.toContain('rbDistanceMm');
        expect(await compile('let void entry() { Forward getDistance() }')).toContain('float rbDistanceMm() {');
    });

    test.each([
        ['var number x = 2 * (3 + 4)', 'float v_x = 2.0f * (3.0f + 4.0f);'],
        ['var number x = 10 - (5 - 2)', 'float v_x = 10.0f - (5.0f - 2.0f);'],
        ['var number x = 1 - -(-2)', 'float v_x = 1.0f - (-(-2.0f));'],
    ])("les parenthèses gardent l'ordre des calculs : %s", async (source, expected) => {
        expect(await compileEntry(source)).toEqual([expected]);
    });

    test('les moteurs sont coupés après chaque mouvement', async () => {
        const code = await compile('let void entry() { }');
        expect(code.match(/wheel[1-4]\.runPWM\(0, DIR_ADVANCE\);/g)).toHaveLength(4);
        expect(code).toContain('  rbStop();\n}');
    });
});
