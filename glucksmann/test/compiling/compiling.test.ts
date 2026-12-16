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
            'rbSetSpeed(150.0f);',
            'float v_count = 0.0f;',
            'while ((v_count < 5.0f)) {',
            'v_count = (v_count + 1.0f);',
            'f_square();',
            '}',
        ]);
        expect(body(code, 'square')).toEqual([
            'rbMove(RB_FORWARD, 300.0f);',
            'rbRotate(RB_CLOCKWISE, 90.0f);',
            'rbMove(RB_FORWARD, 300.0f);',
            'rbRotate(RB_CLOCKWISE, 90.0f);',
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
            'rbSetSpeed(200.0f);',
            'float v_time = rbTimestampMs();',
            'while ((v_time < 60000.0f)) {',
            'float v_dist = (rbDistanceMm() / 10.0f);',
            'rbMove(RB_FORWARD, ((v_dist - 25.0f) * 10.0f));',
            'rbRotate(RB_CLOCKWISE, 90.0f);',
            'v_time = rbTimestampMs();',
            '}',
        ]);
    });

    test.each([
        // Un nombre reçoit une unité : résultat en mm
        ['Forward 2 in m', 'rbMove(RB_FORWARD, 2000.0f);'],
        ['Backward 1.5 in cm', 'rbMove(RB_BACKWARD, 15.0f);'],
        ['var number x = 30 in cm', 'float v_x = 300.0f;'],
        // Une longueur est convertie dans l'unité demandée
        ['var number x = getDistance()', 'float v_x = rbDistanceMm();'],
        ['var number x = getDistance() in mm', 'float v_x = rbDistanceMm();'],
        ['var number x = getDistance() - (5 in cm) in cm', 'float v_x = ((rbDistanceMm() - 50.0f) / 10.0f);'],
        // Une commande attend des mm : la conversion n'a pas d'effet
        ['Forward getDistance() in cm', 'rbMove(RB_FORWARD, rbDistanceMm());'],
        ['Forward (getDistance() in cm) - 25 in cm', 'rbMove(RB_FORWARD, (((rbDistanceMm() / 10.0f) - 25.0f) * 10.0f));'],
    ])('unités : %s', async (source, expected) => {
        expect(await compileEntry(source)).toEqual([expected]);
    });

    test('if / else, return, paramètres et opérateurs', async () => {
        const code = await compile(`
            let number pick(number a, boolean b) {
                if b && !(a >= 2) { return -a } else { return a / 2 }
            }
            let void entry() { pick(pick(1, true), false) }
        `);
        expect(code).toContain('float f_pick(float, bool);');
        expect(body(code, 'pick')).toEqual([
            'if ((v_b && (!(v_a >= 2.0f)))) {',
            'return (-v_a);',
            '} else {',
            'return (v_a / 2.0f);',
            '}',
            'return 0.0f; // aucun return atteint',
        ]);
        expect(body(code)).toEqual(['f_pick(f_pick(1.0f, true), false);']);
    });

    test('géométrie et vitesse maximale du robot', async () => {
        const code = await compile('let void entry() { }');
        expect(code).toContain('#define RB_WHEELSPAN_MM 214 ');
        expect(code).toContain('#define RB_MAX_SPEED_MMPS 300 ');
    });

    test("à l'arrêt, les moteurs sont coupés et le PID ne tourne plus", async () => {
        const code = await compile('let void entry() { Forward 10 in cm }');
        expect(code).not.toContain('PIDRegulate');
        expect(code.slice(code.indexOf('void rbDrive('), code.indexOf('void rbMove('))).toContain('rbHalt();');
        expect(code.slice(code.indexOf('void loop()'))).not.toContain('delayMS');
    });

    test("après un envoi, le robot attend RESET avant d'exécuter entry", async () => {
        const code = await compile('let void entry() { }');
        expect(code).toContain('#define RB_WAIT_RESET 1 ');
        const loop = code.slice(code.indexOf('void loop()'));
        expect(loop.indexOf('if (!rbReady) return;')).toBeGreaterThan(0);
        expect(loop.indexOf('if (!rbReady) return;')).toBeLessThan(loop.indexOf('f_entry();'));
    });

    test('compensation des réglages moteur absents de MotorWheel.cpp', async () => {
        const code = await compile('let void entry() { }');
        expect(code).toContain('#define RB_WHEEL_RATIO 13 ');
        expect(code).toContain('#define RB_WHEEL_CIR_MM 183 ');
        expect(code).toContain('#define RB_PID_KC 0.31f ');
        expect(code.match(/, RB_WHEEL_RATIO, RB_WHEEL_CIR_MM\);/g)).toHaveLength(4);
    });
});
