import type {
    AbstractVariable,
    Assignment,
    BinaryExpression,
    Block,
    BooleanLiteral,
    DistanceSensor,
    Expression,
    FunctionCall,
    FunctionDef,
    GlucksmannVisitor,
    If,
    Literal,
    Loop,
    Movement,
    NumberLiteral,
    Program,
    Return,
    RobotCommand,
    Rotation,
    SetSpeed,
    Statement,
    TimeSensor,
    UnaryExpression,
    UnitCast,
    VariableDeclaration,
    VariableFunDeclaration,
    VariableRef,
} from './glucksmann-visitor.js';
import type { Program as AstProgram } from '../language/generated/ast.js';
import {
    isBinaryExpression,
    isDistanceSensor,
    isNumberLiteral,
    isReturn,
    isUnaryExpression,
    isUnitCast,
    isVariableDeclaration,
} from './glucksmann-visitor.js';
import { AstUtils } from 'langium';

/**
 * Compile un programme en sketch Arduino et renvoie le code source généré.
 * Le document doit avoir été construit par Langium : c'est à ce moment que
 * l'accept-weaver ajoute la méthode accept() aux noeuds de l'AST.
 */
export function compileToArduino(model: AstProgram, sourceName: string): string {
    return new ArduinoCompiler(sourceName).compile(model as unknown as Program);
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
/*  Unités                                                             */
/* ------------------------------------------------------------------ */

/**
 * Vrai si l'expression vaut déjà une longueur en mm (mesure du capteur ou
 * "30 in cm"), et non un simple nombre auquel "in" donnerait une unité.
 */
function isLengthInMm(e: Expression): boolean {
    if (isDistanceSensor(e)) return true;
    if (isUnitCast(e)) return !isConversion(e);
    if (isUnaryExpression(e)) return isLengthInMm(e.operand);
    if (isBinaryExpression(e)) {
        const left = isLengthInMm(e.left);
        const right = isLengthInMm(e.right);
        // longueur / longueur est un rapport sans unité
        return e.operator === '/' ? left && !right : left || right;
    }
    return false;
}

/**
 * "x in cm" a deux sens :
 *  - x est un nombre (30 in cm) : on lui donne une unité, le résultat est en mm ;
 *  - x est une longueur (getDistance() in cm) : on la convertit en nombre de cm.
 */
function isConversion(cast: UnitCast): boolean {
    return isLengthInMm(cast.operand);
}

/* ------------------------------------------------------------------ */
/*  Compilateur                                                        */
/* ------------------------------------------------------------------ */

/**
 * Visiteur qui traduit l'AST en code Arduino.
 * Les instructions écrivent dans le CodeWriter, les expressions renvoient
 * le texte C++ correspondant.
 */
export class ArduinoCompiler implements GlucksmannVisitor {
    private readonly w = new CodeWriter();

    /** Nom C++ unique (par fonction) de chaque variable / paramètre. */
    private varNames = new Map<AbstractVariable, string>();
    private usedNames = new Set<string>();

    constructor(private readonly sourceName: string) {}

    compile(program: Program): string {
        program.accept(this);
        return this.w.toString();
    }

    /* --------------------- programme et fonctions ------------------- */

    visitProgram(node: Program): void {
        const entry = node.functions.find(f => f.name === 'entry');
        if (!entry) {
            throw new Error("Le programme doit contenir une fonction 'entry'.");
        }

        this.emitHeader();
        this.emitConfiguration();
        this.emitHardware();
        this.emitRuntime();
        this.emitPrototypes(node);
        for (const fn of node.functions) fn.accept(this);
        this.emitSetupAndLoop(entry);
    }

    visitFunctionDef(node: FunctionDef): void {
        this.declareFunctionVariables(node);

        const params = node.params.map(p => p.accept(this)).join(', ');
        this.w.line(`// let ${node.returnType} ${node.name}(...)`);
        this.w.open(`${this.cType(node.returnType)} ${this.fnName(node)}(${params})`);
        node.body.accept(this);

        // Valeur de repli si la dernière instruction n'est pas un return.
        const last = node.body.statements[node.body.statements.length - 1];
        if (node.returnType !== 'void' && !(last && isReturn(last))) {
            this.w.line(`return ${node.returnType === 'boolean' ? 'false' : '0.0f'}; // aucun return atteint`);
        }
        this.w.close();
        this.w.line();
    }

    visitVariableFunDeclaration(node: VariableFunDeclaration): string {
        return `${this.cType(node.type)} ${this.varName(node)}`;
    }

    visitBlock(node: Block): void {
        for (const stmt of node.statements) stmt.accept(this);
    }

    /* ------------------------- instructions ------------------------- */

    visitVariableDeclaration(node: VariableDeclaration): void {
        const init = node.initialValue
            ? node.initialValue.accept(this)
            : (node.type === 'boolean' ? 'false' : '0.0f');
        this.w.line(`${this.cType(node.type)} ${this.varName(node)} = ${init};`);
    }

    visitAssignment(node: Assignment): void {
        this.w.line(`${this.varName(node.variable.ref)} = ${node.value.accept(this)};`);
    }

    visitLoop(node: Loop): void {
        this.w.open(`while (${node.condition.accept(this)})`);
        node.body.accept(this);
        this.w.close();
    }

    visitIf(node: If): void {
        this.w.open(`if (${node.condition.accept(this)})`);
        node.thenBlock.accept(this);
        if (node.elseBlock) {
            this.w.reopen('else');
            node.elseBlock.accept(this);
        }
        this.w.close();
    }

    visitReturn(node: Return): void {
        this.w.line(node.value ? `return ${node.value.accept(this)};` : 'return;');
    }

    visitMovement(node: Movement): void {
        this.w.line(`rbMove(${MOVE_DIRECTION_MACRO[node.direction]}, ${this.lengthInMm(node.value)});`);
    }

    visitRotation(node: Rotation): void {
        this.w.line(`rbRotate(${ROTATION_DIRECTION_MACRO[node.direction]}, ${node.angle.accept(this)});`);
    }

    visitSetSpeed(node: SetSpeed): void {
        this.w.line(`rbSetSpeed(${this.lengthInMm(node.value)});`);
    }

    /* ---------------------------- expressions ----------------------- */

    visitNumberLiteral(node: NumberLiteral): string {
        return this.number(Number(node.value));
    }

    visitBooleanLiteral(node: BooleanLiteral): string {
        return node.value ? 'true' : 'false';
    }

    visitVariableRef(node: VariableRef): string {
        return this.varName(node.variable.ref);
    }

    visitUnaryExpression(node: UnaryExpression): string {
        return `(${node.operator}${node.operand.accept(this)})`;
    }

    visitBinaryExpression(node: BinaryExpression): string {
        return `(${node.left.accept(this)} ${node.operator} ${node.right.accept(this)})`;
    }

    visitUnitCast(node: UnitCast): string {
        const factor = UNIT_TO_MM[node.unit];
        if (isNumberLiteral(node.operand)) {
            return this.number(Number(node.operand.value) * factor);
        }
        const operand: string = node.operand.accept(this);
        if (factor === 1) return operand;
        return `(${operand} ${isConversion(node) ? '/' : '*'} ${this.number(factor)})`;
    }

    visitTimeSensor(_node: TimeSensor): string {
        return 'rbTimestampMs()';
    }

    visitDistanceSensor(_node: DistanceSensor): string {
        return 'rbDistanceMm()';
    }

    /** Un appel est à la fois une instruction et une expression. */
    visitFunctionCall(node: FunctionCall): string {
        const fn = node.function.ref;
        if (!fn) throw new Error(`Fonction non résolue : '${node.function.$refText}'`);
        const call = `${this.fnName(fn)}(${node.arguments.map(a => a.accept(this)).join(', ')})`;
        if (isStatementCall(node)) this.w.line(`${call};`);
        return call;
    }

    /* ------- concepts abstraits : jamais instanciés par le parser ---- */

    visitAbstractVariable(node: AbstractVariable): never { return this.unsupported(node); }
    visitExpression(node: Expression): never { return this.unsupported(node); }
    visitLiteral(node: Literal): never { return this.unsupported(node); }
    visitStatement(node: Statement): never { return this.unsupported(node); }
    visitRobotCommand(node: RobotCommand): never { return this.unsupported(node); }

    private unsupported(node: { $type: string }): never {
        throw new Error(`Concept non supporté par le compilateur : ${node.$type}`);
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
 *   - "getDistance() in cm" convertit la mesure : c'est un nombre de cm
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
            ['RB_PID_KC', '0.31f', 'PID : gain proportionnel (valeur de l\'exemple fourni ; plus haut, le robot avance par à-coups à basse vitesse)'],
            ['RB_PID_TAUI', '0.01f', 'PID : temps intégral'],
            ['RB_PID_TAUD', '0.0f', 'PID : temps dérivé'],
            ['RB_PID_INTERVAL_MS', '10', 'PID : période d\'échantillonnage (ms)'],
            ['RB_WHEEL_RATIO', '13', 'rapport de réduction vu par MotorWheel.cpp : 80 / 6 (voir Matériel)'],
            ['RB_WHEEL_CIR_MM', '183', 'circonférence associée (mm) : 188 * 13 / (80 / 6)'],
            ['RB_WHEELSPAN_MM', '214', '(voie + empattement) / 2 : (230 + 198) / 2, mesuré à la règle (mm)'],
            ['RB_DEFAULT_SPEED_MMPS', '100', 'vitesse avant le premier setSpeed (mm/s)'],
            ['RB_MAX_SPEED_MMPS', '300', 'vitesse maximale d\'une roue (mm/s) ; limite de MotorWheel : 8000 tr/min / 80 * 188 mm = 313'],
            ['RB_RAMP_MS', '300', 'rampe d\'accélération/décélération (ms) ; 0 = désactivée, sinon >= 100'],
            ['RB_MOVE_CALIBRATION', '1.0f', 'facteur de correction des durées de déplacement'],
            ['RB_ROTATE_CALIBRATION', '1.0f', 'facteur de correction des durées de rotation'],
            ['RB_TRIG_PIN', '13', 'capteur ultrason HC-SR04 : broche TRIG'],
            ['RB_ECHO_PIN', '6', 'capteur ultrason HC-SR04 : broche ECHO'],
            ['RB_ECHO_TIMEOUT_US', '15000UL', 'timeout de pulseIn (µs)'],
            ['RB_DIST_MAX_MM', '2500.0f', 'distance renvoyée si aucun écho (mm)'],
            ['RB_WAIT_RESET', '1', '1 = après un envoi, attend un appui sur RESET avant de démarrer'],
            ['RB_BUILD_ID', 'rbHash(__DATE__ __TIME__)', 'identifiant de cet envoi (fourni par robot.sh)'],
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
//
// _NAMIKI_MOTOR n'est pas vu par MotorWheel.cpp, qu'Arduino compile à part :
// il y compte 12 impulsions par tour moteur au lieu de 2, et mesure donc une
// vitesse 6 fois trop faible. On compense avec un rapport de réduction divisé
// par 6, sans modifier la bibliothèque.
// ---------------------------------------------------------------
irqISR(irq1, isr1);
MotorWheel wheel1(3, 2, 4, 5, &irq1, RB_WHEEL_RATIO, RB_WHEEL_CIR_MM);     // UL

irqISR(irq2, isr2);
MotorWheel wheel2(11, 12, 14, 15, &irq2, RB_WHEEL_RATIO, RB_WHEEL_CIR_MM); // LL

irqISR(irq3, isr3);
MotorWheel wheel3(9, 8, 16, 17, &irq3, RB_WHEEL_RATIO, RB_WHEEL_CIR_MM);   // LR

irqISR(irq4, isr4);
MotorWheel wheel4(10, 7, 18, 19, &irq4, RB_WHEEL_RATIO, RB_WHEEL_CIR_MM);  // UR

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
static bool rbReady = true;

unsigned long rbHash(const char *s) {
  unsigned long h = 5381UL;
  while (*s) h = h * 33UL + (unsigned char)*s++;
  return h;
}

// La carte redémarre toujours après un envoi. Pour que le robot ne parte pas tout
// seul, le premier démarrage d'un nouveau programme note seulement son identifiant
// en EEPROM ; les suivants (RESET ou mise sous tension) exécutent entry().
// Les 2 s d'attente absorbent un éventuel double redémarrage en fin d'envoi.
bool rbCheckReady() {
  unsigned long id = RB_BUILD_ID, seen = 0;
  EEPROM.get(0, seen);
  if (seen == id) return true;
  delay(2000);
  EEPROM.put(0, id);
  return false;
}

// Arrête une roue : moteur coupé et mesure de vitesse remise à zéro.
void rbHaltWheel(MotorWheel &wheel) {
  wheel.runPWM(0, wheel.getDesiredDir());
  wheel.isr->speedPPS = 0;
}

// Arrêt complet. MotorWheel garde en mémoire la dernière vitesse mesurée quand
// une roue s'arrête : si le PID continuait de tourner, il corrigerait une vitesse
// qui n'existe plus et le robot tremblerait sur place. On coupe donc les moteurs,
// et le PID ne tourne que pendant les mouvements (rbDrive).
void rbHalt() {
  Omni.setCarStop();
  rbHaltWheel(wheel1);
  rbHaltWheel(wheel2);
  rbHaltWheel(wheel3);
  rbHaltWheel(wheel4);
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

// Vitesse demandée, bornée à maxSpeed (0 si elle est nulle ou négative).
int rbSpeedInt(float maxSpeed) {
  float s = rbSpeedMMPS;
  if (!(s > 0.0f)) return 0;
  if (s > maxSpeed) s = maxSpeed;
  return (int)(s + 0.5f);
}

void rbSetSpeed(float mmps) {
  rbSpeedMMPS = mmps;
}

// Exécute la commande à la vitesse sp pendant durationMs, avec rampe optionnelle
// (la rampe montante + descendante conserve la distance parcourue).
void rbDrive(int dir, int sp, float durationMs) {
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
  rbHalt();
}

// Déplacement de distMm millimètres ; une distance négative inverse le sens.
void rbMove(int dir, float distMm) {
  int sp = rbSpeedInt(RB_MAX_SPEED_MMPS);
  if (sp < 1) return;
  if (distMm < 0.0f) { distMm = -distMm; dir = RB_OPPOSITE(dir); }
  rbDrive(dir, sp, distMm / (float)sp * 1000.0f * RB_MOVE_CALIBRATION);
}

// Rotation de deg degrés ; un angle négatif inverse le sens.
// setCarRotateXxx(v) impose omega = v / r, avec r = (wheelspan / 2) * sqrt(2)
// (division entière, comme dans Omni4WD.cpp). Les roues tournent alors à
// v * sqrt(2) : on borne v pour qu'elles ne dépassent pas leur maximum.
void rbRotate(int dir, float deg) {
  int sp = rbSpeedInt(RB_MAX_SPEED_MMPS / 1.41421356f);
  if (sp < 1) return;
  if (deg < 0.0f) { deg = -deg; dir = RB_OPPOSITE(dir); }
  float r = (float)(Omni.getWheelspan() / 2) * 1.41421356f;
  float rad = deg * 0.01745329252f;
  rbDrive(dir, sp, rad * r / (float)sp * 1000.0f * RB_ROTATE_CALIBRATION);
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

    private emitPrototypes(program: Program): void {
        this.w.line('// ---------------------------------------------------------------');
        this.w.line('// Prototypes des fonctions du programme');
        this.w.line('// ---------------------------------------------------------------');
        for (const fn of program.functions) {
            const params = fn.params.map(p => this.cType(p.type)).join(', ');
            this.w.line(`${this.cType(fn.returnType)} ${this.fnName(fn)}(${params});`);
        }
        this.w.line();
    }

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
#if RB_WAIT_RESET
  rbReady = rbCheckReady();
#endif
  rbStartMs = millis();
}

void loop() {
  if (!rbReady) return; // programme tout juste envoyé : attend RESET
#if RB_REPEAT_ENTRY
  ${call};
#else
  static bool rbDone = false;
  if (!rbDone) {
    rbDone = true;
    ${call};
  }
#endif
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

    /** Longueur attendue par une commande du robot : toujours en mm, même pour "getDistance() in cm". */
    private lengthInMm(e: Expression): string {
        return isUnitCast(e) && isConversion(e) ? this.lengthInMm(e.operand) : e.accept(this);
    }

    /** Pré-calcule un nom C++ unique pour chaque paramètre/variable de la fonction. */
    private declareFunctionVariables(fn: FunctionDef): void {
        this.varNames = new Map();
        this.usedNames = new Set();
        for (const p of fn.params) this.declareVar(p);
        for (const node of AstUtils.streamAllContents(fn.body)) {
            if (isVariableDeclaration(node)) this.declareVar(node);
        }
    }

    private declareVar(v: AbstractVariable): void {
        const base = `v_${this.sanitize(v.name)}`;
        let name = base;
        for (let i = 2; this.usedNames.has(name); i++) name = `${base}_${i}`;
        this.usedNames.add(name);
        this.varNames.set(v, name);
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

/** Vrai si l'appel est utilisé comme instruction (sa valeur éventuelle est ignorée). */
function isStatementCall(node: FunctionCall): boolean {
    return node.$containerProperty === 'statements';
}
