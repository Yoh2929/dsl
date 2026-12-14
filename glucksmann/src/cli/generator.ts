import type {
    AbstractVariable,
    Block,
    Expression,
    FunctionDef,
    Program,
    Statement,
} from '../language/generated/ast.js';
import {
    isAssignment,
    isBinaryExpression,
    isBooleanLiteral,
    isDistanceSensor,
    isFunctionCall,
    isIf,
    isLoop,
    isMovement,
    isNumberLiteral,
    isReturn,
    isRotation,
    isSetSpeed,
    isTimeSensor,
    isUnaryExpression,
    isUnitCast,
    isVariableDeclaration,
    isVariableRef,
} from '../language/generated/ast.js';
import { AstUtils } from 'langium';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { extractDestinationAndName } from './cli-util.js';

/* ------------------------------------------------------------------ */
/*  Point d'entrée                                                     */
/* ------------------------------------------------------------------ */

/**
 * Génère un sketch Arduino : <destination>/<nom>/<nom>.ino
 * (l'IDE Arduino exige que le dossier porte le même nom que le .ino).
 */
export function generateArduino(model: Program, filePath: string, destination: string | undefined): string {
    const data = extractDestinationAndName(filePath, destination);
    const sketchName = data.name.replace(/[^A-Za-z0-9_]/g, '_') || 'sketch';
    const sketchDir = path.join(data.destination, sketchName);
    const generatedFilePath = path.join(sketchDir, `${sketchName}.ino`);

    const code = new ArduinoGenerator(model, path.basename(filePath)).generate();

    fs.mkdirSync(sketchDir, { recursive: true });
    fs.writeFileSync(generatedFilePath, code, 'utf-8');
    return generatedFilePath;
}

/* ------------------------------------------------------------------ */
/*  Petit utilitaire d'écriture indentée                               */
/* ------------------------------------------------------------------ */

class CodeWriter {
    private readonly lines: string[] = [];
    private level = 0;

    line(text = ''): void {
        this.lines.push(text === '' ? '' : '  '.repeat(this.level) + text);
    }

    /** "header {" puis indentation. */
    open(header: string): void {
        this.line(`${header} {`);
        this.level++;
    }

    /** Dédente puis "}" (+ suffixe éventuel, ex. " else {"). */
    close(suffix = ''): void {
        this.level--;
        this.line(`}${suffix}`);
    }

    /** "} else {" : ferme le bloc courant et en ouvre un autre au même niveau. */
    reopen(middle: string): void {
        this.level--;
        this.line(`} ${middle} {`);
        this.level++;
    }

    raw(text: string): void {
        for (const l of text.split('\n')) this.lines.push(l);
    }

    toString(): string {
        return this.lines.join('\n') + '\n';
    }
}

/* ------------------------------------------------------------------ */
/*  Constantes de traduction                                           */
/* ------------------------------------------------------------------ */

/** Toutes les longueurs sont converties en millimètres (unité interne). */
const UNIT_TO_MM: Record<string, number> = { mm: 1, cm: 10, m: 1000 };

const MOVE_DIRECTION_MACRO: Record<string, string> = {
    Forward: 'RB_FORWARD',
    Backward: 'RB_BACKWARD',
    Left: 'RB_LEFT',
    Right: 'RB_RIGHT',
};

const ROTATION_DIRECTION_MACRO: Record<string, string> = {
    Clock: 'RB_CLOCKWISE',
    CounterClock: 'RB_COUNTERCLOCKWISE',
};

/* ------------------------------------------------------------------ */
/*  Générateur                                                         */
/* ------------------------------------------------------------------ */

class ArduinoGenerator {
    private readonly w = new CodeWriter();

    /** Nom C++ unique (par fonction) de chaque variable / paramètre. */
    private varNames = new Map<AbstractVariable, string>();
    private usedNames = new Set<string>();

    constructor(private readonly model: Program, private readonly sourceName: string) {}

    generate(): string {
        const entry = this.model.functions.find(f => f.name === 'entry');
        if (!entry) {
            throw new Error("Le programme doit contenir une fonction 'entry'.");
        }

        this.emitHeader();
        this.emitConfiguration();
        this.emitHardware();
        this.emitRuntime();
        this.emitPrototypes();
        for (const fn of this.model.functions) this.emitFunction(fn);
        this.emitSetupAndLoop(entry);
        return this.w.toString();
    }

    /* ---------------------------- en-tête --------------------------- */

    private emitHeader(): void {
        this.w.raw(`/*
 * Sketch Arduino généré automatiquement à partir de : ${this.sourceName}
 * NE PAS ÉDITER À LA MAIN : modifiez le programme source puis régénérez.
 *
 * Conventions :
 *   - number  -> float, boolean -> bool
 *   - toutes les longueurs sont en millimètres ("30 in cm" vaut 300.0)
 *   - sans unité, une distance ou une vitesse est exprimée en mm (mm/s)
 *   - les angles sont en degrés
 *   - Movement/Rotation sont bloquants : durée = distance / vitesse
 */
#include <PinChangeInt.h>
#include <PinChangeIntConfig.h>
#include <EEPROM.h>
#define _NAMIKI_MOTOR   // for Namiki 22CL-103501PG80:1
#include <fuzzy_table.h>
#include <PID_Beta6.h>
#include <MotorWheel.h>
#include <Omni4WD.h>
`);
    }

    /* -------------------------- configuration ----------------------- */

    private emitConfiguration(): void {
        const defs: Array<[string, string, string]> = [
            ['RB_PID_KC', '0.31f', 'PID : gain proportionnel'],
            ['RB_PID_TAUI', '0.01f', 'PID : temps intégral'],
            ['RB_PID_TAUD', '0.0f', 'PID : temps dérivé'],
            ['RB_PID_INTERVAL_MS', '10', 'PID : période d\'échantillonnage (ms)'],
            ['RB_WHEELSPAN_MM', '200', 'écartement des roues (estimation à confirmer en mm)'],
            ['RB_DEFAULT_SPEED_MMPS', '100', 'vitesse avant le premier setSpeed (mm/s)'],
            ['RB_MAX_SPEED_MMPS', '500', 'vitesse maximale autorisée (mm/s)'],
            ['RB_RAMP_MS', '300', 'rampe d\'accélération/décélération (ms) ; 0 = désactivée, sinon >= 100'],
            ['RB_MOVE_CALIBRATION', '1.0f', 'facteur de correction des durées de déplacement'],
            ['RB_ROTATE_CALIBRATION', '1.0f', 'facteur de correction des durées de rotation'],
            ['RB_TRIG_PIN', '13', 'capteur ultrason HC-SR04 : broche TRIG'],
            ['RB_ECHO_PIN', '6', 'capteur ultrason HC-SR04 : broche ECHO'],
            ['RB_ECHO_TIMEOUT_US', '15000UL', 'timeout de pulseIn (µs)'],
            ['RB_DIST_MAX_MM', '2500.0f', 'distance renvoyée si aucun écho (mm)'],
            ['RB_REPEAT_ENTRY', '0', '1 = relance entry() en boucle, 0 = une seule exécution'],
        ];
        this.w.line('// ---------------------------------------------------------------');
        this.w.line('// Configuration (redéfinissable avant ce bloc ou via -D)');
        this.w.line('// ---------------------------------------------------------------');
        for (const [name, value, comment] of defs) {
            this.w.line(`#ifndef ${name}`);
            this.w.line(`#define ${name} ${value}   // ${comment}`);
            this.w.line('#endif');
        }
        this.w.line();
    }

    /* ----------------------------- matériel ------------------------- */

    private emitHardware(): void {
        this.w.raw(`// ---------------------------------------------------------------
// Matériel : 4 roues + Omni4WD (câblage identique à RB0021_Omni4WD_PID)
// ---------------------------------------------------------------
irqISR(irq1, isr1);
MotorWheel wheel1(3, 2, 4, 5, &irq1);     // UL

irqISR(irq2, isr2);
MotorWheel wheel2(11, 12, 14, 15, &irq2); // LL

irqISR(irq3, isr3);
MotorWheel wheel3(9, 8, 16, 17, &irq3);   // LR

irqISR(irq4, isr4);
MotorWheel wheel4(10, 7, 18, 19, &irq4);  // UR

Omni4WD Omni(&wheel1, &wheel2, &wheel3, &wheel4, RB_WHEELSPAN_MM);
`);
    }

    /* ------------------------ runtime (fixe) ------------------------ */

    private emitRuntime(): void {
        this.w.raw(`// ---------------------------------------------------------------
// Runtime du langage
// (pas de type personnalisé dans les signatures : le préprocesseur
//  Arduino génère ses propres prototypes avant les définitions)
// ---------------------------------------------------------------
#define RB_FORWARD          0
#define RB_BACKWARD         1
#define RB_LEFT             2
#define RB_RIGHT            3
#define RB_CLOCKWISE        4
#define RB_COUNTERCLOCKWISE 5
#define RB_OPPOSITE(d)      ((d) ^ 1)

static float rbSpeedMMPS = RB_DEFAULT_SPEED_MMPS;
static unsigned long rbStartMs = 0;

// Régulation PID (rapide si l'intervalle n'est pas écoulé).
void rbTick() {
  Omni.PIDRegulate();
}

// Attente non bloquante pour le PID. Omni.delayMS() prend un unsigned int
// (16 bits sur AVR) : on découpe donc les longues attentes.
void rbWait(unsigned long ms) {
  unsigned long end = millis() + ms;
  for (;;) {
    long left = (long)(end - millis());
    if (left <= 0) break;
    Omni.delayMS(left > 500L ? 500U : (unsigned int)left);
  }
}

int rbCommand(int dir, int speed) {
  switch (dir) {
    case RB_FORWARD:          return Omni.setCarAdvance(speed);
    case RB_BACKWARD:         return Omni.setCarBackoff(speed);
    case RB_LEFT:             return Omni.setCarLeft(speed);
    case RB_RIGHT:            return Omni.setCarRight(speed);
    case RB_CLOCKWISE:        return Omni.setCarRotateRight(speed);
    case RB_COUNTERCLOCKWISE: return Omni.setCarRotateLeft(speed);
  }
  return 0;
}

int rbSpeedInt() {
  float s = rbSpeedMMPS;
  if (!(s > 0.0f)) return 0;
  if (s > RB_MAX_SPEED_MMPS) s = RB_MAX_SPEED_MMPS;
  return (int)(s + 0.5f);
}

void rbSetSpeed(float mmps) {
  rbSpeedMMPS = mmps;
}

// Exécute la commande pendant durationMs, avec rampe optionnelle
// (la rampe montante + descendante conserve la distance parcourue).
void rbDrive(int dir, float durationMs) {
  int sp = rbSpeedInt();
  if (sp < 1 || !(durationMs > 0.0f)) return;
  unsigned long total = (unsigned long)(durationMs + 0.5f);
  unsigned long ramp = RB_RAMP_MS;

  rbCommand(dir, 0);                        // fixe le mode (STAT_xxx)
  if (ramp >= 100UL && total > ramp) {
    Omni.setCarSpeedMMPS(sp, (unsigned int)ramp);
    rbWait(total - ramp);
    Omni.setCarSlow2Stop((unsigned int)ramp);
  } else {
    rbCommand(dir, sp);
    rbWait(total);
  }
  Omni.setCarStop();
  rbTick();
}

// Déplacement de distMm millimètres ; une distance négative inverse le sens.
void rbMove(int dir, float distMm) {
  int sp = rbSpeedInt();
  if (sp < 1) return;
  if (distMm < 0.0f) { distMm = -distMm; dir = RB_OPPOSITE(dir); }
  rbDrive(dir, distMm / (float)sp * 1000.0f * RB_MOVE_CALIBRATION);
}

// Rotation de deg degrés ; un angle négatif inverse le sens.
// Vitesse tangentielle des roues : v = omega * r, avec r = empattement / sqrt(2).
void rbRotate(int dir, float deg) {
  int sp = rbSpeedInt();
  if (sp < 1) return;
  if (deg < 0.0f) { deg = -deg; dir = RB_OPPOSITE(dir); }
  float r = (float)Omni.getWheelspan() / 1.41421356f;
  float rad = deg * 0.01745329252f;
  rbDrive(dir, rad * r / (float)sp * 1000.0f * RB_ROTATE_CALIBRATION);
}

// Millisecondes écoulées depuis le démarrage du programme.
float rbTimestampMs() {
  return (float)(millis() - rbStartMs);
}

// Distance en mm (HC-SR04). RB_DIST_MAX_MM si aucun écho.
float rbDistanceMm() {
  digitalWrite(RB_TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(RB_TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(RB_TRIG_PIN, LOW);
  unsigned long us = pulseIn(RB_ECHO_PIN, HIGH, RB_ECHO_TIMEOUT_US);
  if (us == 0UL) return RB_DIST_MAX_MM;
  float mm = (float)us * 0.1715f;   // 343 m/s, aller-retour
  return mm > RB_DIST_MAX_MM ? RB_DIST_MAX_MM : mm;
}
`);
    }

    /* -------------------------- fonctions --------------------------- */

    private emitPrototypes(): void {
        this.w.line('// ---------------------------------------------------------------');
        this.w.line('// Prototypes des fonctions du programme');
        this.w.line('// ---------------------------------------------------------------');
        for (const fn of this.model.functions) {
            const params = fn.params.map(p => this.cType(p.type)).join(', ');
            this.w.line(`${this.cType(fn.returnType)} ${this.fnName(fn)}(${params});`);
        }
        this.w.line();
    }

    private emitFunction(fn: FunctionDef): void {
        this.declareFunctionVariables(fn);

        const params = fn.params
            .map(p => `${this.cType(p.type)} ${this.varName(p)}`)
            .join(', ');
        this.w.line(`// let ${fn.returnType} ${fn.name}(...)`);
        this.w.open(`${this.cType(fn.returnType)} ${this.fnName(fn)}(${params})`);
        this.emitStatements(fn.body);

        // Valeur de repli si le dernier statement n'est pas un return.
        const last = fn.body.statements[fn.body.statements.length - 1];
        if (fn.returnType !== 'void' && !(last && isReturn(last))) {
            this.w.line(`return ${fn.returnType === 'boolean' ? 'false' : '0.0f'}; // aucun return atteint`);
        }
        this.w.close();
        this.w.line();
    }

    /** Pré-calcule un nom C++ unique pour chaque paramètre/variable de la fonction. */
    private declareFunctionVariables(fn: FunctionDef): void {
        this.varNames = new Map();
        this.usedNames = new Set();
        for (const p of fn.params) this.declareVar(p);
        for (const decl of AstUtils.streamAllContents(fn.body).filter(isVariableDeclaration)) {
            this.declareVar(decl);
        }
    }

    private declareVar(v: AbstractVariable): void {
        const base = `v_${this.sanitize(v.name)}`;
        let name = base;
        for (let i = 2; this.usedNames.has(name); i++) name = `${base}_${i}`;
        this.usedNames.add(name);
        this.varNames.set(v, name);
    }

    /* ------------------------- instructions ------------------------- */

    private emitStatements(block: Block): void {
        for (const stmt of block.statements) this.emitStatement(stmt);
    }

    private emitStatement(stmt: Statement): void {
        const w = this.w;

        if (isVariableDeclaration(stmt)) {
            const init = stmt.initialValue
                ? this.expr(stmt.initialValue)
                : (stmt.type === 'boolean' ? 'false' : '0.0f');
            w.line(`${this.cType(stmt.type)} ${this.varName(stmt)} = ${init};`);
        } else if (isAssignment(stmt)) {
            w.line(`${this.varName(stmt.variable.ref)} = ${this.expr(stmt.value)};`);
        } else if (isLoop(stmt)) {
            w.open(`while (${this.expr(stmt.condition)})`);
            w.line('rbTick();'); // le PID continue de réguler dans les boucles
            this.emitStatements(stmt.body);
            w.close();
        } else if (isIf(stmt)) {
            w.open(`if (${this.expr(stmt.condition)})`);
            this.emitStatements(stmt.thenBlock);
            if (stmt.elseBlock) {
                w.reopen('else');
                this.emitStatements(stmt.elseBlock);
            }
            w.close();
        } else if (isReturn(stmt)) {
            w.line(stmt.value ? `return ${this.expr(stmt.value)};` : 'return;');
        } else if (isMovement(stmt)) {
            w.line(`rbMove(${MOVE_DIRECTION_MACRO[stmt.direction]}, ${this.expr(stmt.value)});`);
        } else if (isRotation(stmt)) {
            // Les angles sont en degrés : une éventuelle unité de longueur n'a pas de sens ici.
            let angle: Expression = stmt.angle;
            while (isUnitCast(angle)) angle = angle.operand;
            w.line(`rbRotate(${ROTATION_DIRECTION_MACRO[stmt.direction]}, ${this.expr(angle)});`);
        } else if (isSetSpeed(stmt)) {
            w.line(`rbSetSpeed(${this.expr(stmt.value)});`);
        } else if (isFunctionCall(stmt)) {
            w.line(`${this.expr(stmt)};`);
        } else {
            throw new Error(`Instruction non supportée : ${(stmt as { $type: string }).$type}`);
        }
    }

    /* ---------------------------- expressions ----------------------- */

    private expr(e: Expression): string {
        if (isNumberLiteral(e)) {
            return this.number(Number(e.value));
        }
        if (isBooleanLiteral(e)) {
            return e.value ? 'true' : 'false';
        }
        if (isVariableRef(e)) {
            return this.varName(e.variable.ref);
        }
        if (isUnaryExpression(e)) {
            return `(${e.operator}${this.expr(e.operand)})`;
        }
        if (isBinaryExpression(e)) {
            return `(${this.expr(e.left)} ${e.operator} ${this.expr(e.right)})`;
        }
        if (isUnitCast(e)) {
            // "x in cm" : conversion vers l'unité interne (mm)
            const factor = UNIT_TO_MM[e.unit];
            if (isNumberLiteral(e.operand)) {
                return this.number(Number(e.operand.value) * factor);
            }
            const inner = this.expr(e.operand);
            return factor === 1 ? inner : `(${inner} * ${this.number(factor)})`;
        }
        if (isTimeSensor(e)) {
            return 'rbTimestampMs()';
        }
        if (isDistanceSensor(e)) {
            return 'rbDistanceMm()';
        }
        if (isFunctionCall(e)) {
            const fn = e.function.ref;
            if (!fn) throw new Error(`Fonction non résolue : '${e.function.$refText}'`);
            return `${this.fnName(fn)}(${e.arguments.map(a => this.expr(a)).join(', ')})`;
        }
        throw new Error(`Expression non supportée : ${(e as { $type: string }).$type}`);
    }

    /* ----------------------------- entry ---------------------------- */

    private emitSetupAndLoop(entry: FunctionDef): void {
        const call = `${this.fnName(entry)}()`;

        this.w.raw(`// ---------------------------------------------------------------
// Arduino
// ---------------------------------------------------------------
void setup() {
  TCCR1B = (TCCR1B & 0xf8) | 0x01; // Pin9,Pin10 PWM 31250Hz
  TCCR2B = (TCCR2B & 0xf8) | 0x01; // Pin3,Pin11 PWM 31250Hz
  // (ne pas toucher à TCCR0B : cela casserait millis())

  pinMode(RB_TRIG_PIN, OUTPUT);
  pinMode(RB_ECHO_PIN, INPUT);

  Omni.PIDEnable(RB_PID_KC, RB_PID_TAUI, RB_PID_TAUD, RB_PID_INTERVAL_MS);
  rbStartMs = millis();
}

void loop() {
#if RB_REPEAT_ENTRY
  ${call};
  Omni.setCarStop();
#else
  static bool rbDone = false;
  if (!rbDone) {
    rbDone = true;
    ${call};
    Omni.setCarStop();
  }
#endif
  Omni.delayMS(50); // maintient la régulation PID (roues à l'arrêt)
}`);
    }

    /* ---------------------------- utilitaires ----------------------- */

    private cType(t: string): string {
        switch (t) {
            case 'number': return 'float';
            case 'boolean': return 'bool';
            case 'void': return 'void';
            default: throw new Error(`Type inconnu : ${t}`);
        }
    }

    private number(v: number): string {
        if (!Number.isFinite(v)) throw new Error(`Littéral numérique invalide : ${v}`);
        v = Number(v.toPrecision(12)); // évite 7.000000000000001 après conversion d'unité
        const s = Number.isInteger(v) ? v.toFixed(1) : String(v);
        return `${s}f`;
    }

    /** Préfixes f_/v_ : évitent toute collision avec les mots-clés C++ et les macros Arduino (PI, HIGH, min, max...). */
    private fnName(fn: FunctionDef): string {
        return `f_${this.sanitize(fn.name)}`;
    }

    private varName(v: AbstractVariable | undefined): string {
        if (!v) throw new Error('Référence de variable non résolue.');
        return this.varNames.get(v) ?? `v_${this.sanitize(v.name)}`;
    }

    private sanitize(name: string): string {
        return name.replace(/[^A-Za-z0-9_]/g, c => `_x${c.charCodeAt(0).toString(16)}_`);
    }
}
