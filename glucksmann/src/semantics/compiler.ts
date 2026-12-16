import type * as AST from './glucksmann-visitor.js';
import type { Program as AstProgram } from '../language/generated/ast.js';
import {
    isBinaryExpression,
    isDistanceSensor,
    isFunctionCall,
    isNumberLiteral,
    isReturn,
    isUnaryExpression,
    isUnitCast,
} from './glucksmann-visitor.js';
import { AstUtils } from 'langium';

/**
 * Compile un programme en sketch Arduino et renvoie le code source généré.
 * Le document doit avoir été construit par Langium : c'est à ce moment que
 * l'accept-weaver ajoute la méthode accept() aux noeuds de l'AST.
 */
export function compileToArduino(model: AstProgram, sourceName: string): string {
    return new ArduinoCompiler(sourceName).compile(model as unknown as AST.Program);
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

    /** Dédente puis "}". */
    close(): void {
        this.level--;
        this.line('}');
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

const C_TYPES: Record<string, string> = { number: 'float', boolean: 'bool', void: 'void' };

/* ------------------------------------------------------------------ */
/*  Unités                                                             */
/* ------------------------------------------------------------------ */

/**
 * Vrai si l'expression vaut déjà une longueur en mm (mesure du capteur ou
 * "30 in cm"), et non un simple nombre auquel "in" donnerait une unité.
 */
function isLengthInMm(e: AST.Expression): boolean {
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
function isConversion(cast: AST.UnitCast): boolean {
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
export class ArduinoCompiler implements AST.GlucksmannVisitor {
    private readonly w = new CodeWriter();

    constructor(private readonly sourceName: string) {}

    compile(program: AST.Program): string {
        program.accept(this);
        return this.w.toString();
    }

    /* --------------------- programme et fonctions ------------------- */

    visitProgram(node: AST.Program): void {
        const entry = node.functions.find(f => f.name === 'entry');
        if (!entry) {
            throw new Error("Le programme doit contenir une fonction 'entry'.");
        }

        const usesSensor = AstUtils.streamAllContents(node).some(isDistanceSensor);
        this.emitRobot();
        this.emitMovements();
        // Sert à evaluateFirst : seule une fonction 'number' peut donner une distance ou un angle.
        if (node.functions.some(f => f.returnType === 'number')) this.w.raw('float rbValue;   // distance ou angle renvoyé par une fonction\n');
        if (usesSensor) this.emitSensor();
        for (const fn of node.functions) fn.accept(this);
        this.emitSetup(entry, usesSensor);
    }

    visitFunctionDef(node: AST.FunctionDef): void {
        const params = node.params.map(p => p.accept(this)).join(', ');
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

    visitVariableFunDeclaration(node: AST.VariableFunDeclaration): string {
        return `${this.cType(node.type)} ${this.varName(node)}`;
    }

    visitBlock(node: AST.Block): void {
        for (const stmt of node.statements) stmt.accept(this);
    }

    /* ------------------------- instructions ------------------------- */

    visitVariableDeclaration(node: AST.VariableDeclaration): void {
        const init = node.initialValue
            ? node.initialValue.accept(this)
            : (node.type === 'boolean' ? 'false' : '0.0f');
        this.w.line(`${this.cType(node.type)} ${this.varName(node)} = ${init};`);
    }

    visitAssignment(node: AST.Assignment): void {
        this.w.line(`${this.varName(node.variable.ref)} = ${node.value.accept(this)};`);
    }

    visitLoop(node: AST.Loop): void {
        this.w.open(`while (${node.condition.accept(this)})`);
        node.body.accept(this);
        this.w.close();
    }

    visitIf(node: AST.If): void {
        this.w.open(`if (${node.condition.accept(this)})`);
        node.thenBlock.accept(this);
        if (node.elseBlock) {
            this.w.reopen('else');
            node.elseBlock.accept(this);
        }
        this.w.close();
    }

    visitReturn(node: AST.Return): void {
        this.w.line(node.value ? `return ${node.value.accept(this)};` : 'return;');
    }

    visitMovement(node: AST.Movement): void {
        const mm = this.evaluateFirst(node.value, this.lengthInMm(node.value));
        switch (node.direction) {
            case 'Forward': this.w.line('Omni.setCarAdvance(0);'); break;
            case 'Backward': this.w.line('Omni.setCarBackoff(0);'); break;
            case 'Left': this.w.line('Omni.setCarLeft(0);'); break;
            case 'Right': this.w.line('Omni.setCarRight(0);'); break;
        }
        this.w.line(`rbMove(${mm});`);
    }

    visitRotation(node: AST.Rotation): void {
        const deg = this.evaluateFirst(node.angle, node.angle.accept(this));
        switch (node.direction) {
            case 'Clock': this.w.line('Omni.setCarRotateRight(0);'); break;
            case 'CounterClock': this.w.line('Omni.setCarRotateLeft(0);'); break;
        }
        this.w.line(`rbRotate(${deg});`);
    }

    visitSetSpeed(node: AST.SetSpeed): void {
        this.w.line(`rbSpeed = ${this.lengthInMm(node.value)};`);
    }

    /* ---------------------------- expressions ----------------------- */

    visitNumberLiteral(node: AST.NumberLiteral): string {
        return this.number(Number(node.value));
    }

    visitBooleanLiteral(node: AST.BooleanLiteral): string {
        return node.value ? 'true' : 'false';
    }

    visitVariableRef(node: AST.VariableRef): string {
        return this.varName(node.variable.ref);
    }

    visitUnaryExpression(node: AST.UnaryExpression): string {
        return `${node.operator}${this.operand(node.operand)}`;
    }

    visitBinaryExpression(node: AST.BinaryExpression): string {
        return `${this.operand(node.left)} ${node.operator} ${this.operand(node.right)}`;
    }

    visitUnitCast(node: AST.UnitCast): string {
        const factor = UNIT_TO_MM[node.unit];
        if (isNumberLiteral(node.operand)) {
            return this.number(Number(node.operand.value) * factor);
        }
        if (factor === 1) return node.operand.accept(this);
        return `${this.operand(node.operand)} ${isConversion(node) ? '/' : '*'} ${this.number(factor)}`;
    }

    visitTimeSensor(_node: AST.TimeSensor): string {
        return '(float)millis()';
    }

    visitDistanceSensor(_node: AST.DistanceSensor): string {
        return 'rbDistanceMm()';
    }

    /** Un appel est à la fois une instruction et une expression. */
    visitFunctionCall(node: AST.FunctionCall): string {
        const fn = node.function.ref;
        if (!fn) throw new Error(`Fonction non résolue : '${node.function.$refText}'`);
        const call = `${this.fnName(fn)}(${node.arguments.map(a => a.accept(this)).join(', ')})`;
        if (node.$containerProperty === 'statements') this.w.line(`${call};`);
        return call;
    }

    /* ------- concepts abstraits : jamais instanciés par le parser ---- */

    visitAbstractVariable(node: AST.AbstractVariable): never { return this.unsupported(node); }
    visitExpression(node: AST.Expression): never { return this.unsupported(node); }
    visitLiteral(node: AST.Literal): never { return this.unsupported(node); }
    visitStatement(node: AST.Statement): never { return this.unsupported(node); }
    visitRobotCommand(node: AST.RobotCommand): never { return this.unsupported(node); }

    private unsupported(node: { $type: string }): never {
        throw new Error(`Concept non supporté par le compilateur : ${node.$type}`);
    }

    /* ------------------- partie fixe du sketch ---------------------- */

    /** Includes, roues et Omni4WD : repris de l'exemple RB0021_Omni4WD_PID. */
    private emitRobot(): void {
        this.w.raw(`// Généré à partir de ${this.sourceName} : ne pas modifier à la main.
#include <PinChangeInt.h>
#include <PinChangeIntConfig.h>
#define _NAMIKI_MOTOR
#include <fuzzy_table.h>
#include <PID_Beta6.h>
#include <MotorWheel.h>
#include <Omni4WD.h>

irqISR(irq1, isr1);
MotorWheel wheel1(3, 2, 4, 5, &irq1, 13, 183);
irqISR(irq2, isr2);
MotorWheel wheel2(11, 12, 14, 15, &irq2, 13, 183);
irqISR(irq3, isr3);
MotorWheel wheel3(9, 8, 16, 17, &irq3, 13, 183);
irqISR(irq4, isr4);
MotorWheel wheel4(10, 7, 18, 19, &irq4, 13, 183);
Omni4WD Omni(&wheel1, &wheel2, &wheel3, &wheel4, 214);
`);
    }

    /** Même suite d'appels que Omni4WD::demoActions, avec une durée calculée. */
    private emitMovements(): void {
        this.w.raw(`#define RAMP 300        // Vitesse max, accel et décélération en ms
float rbSpeed = 100;    // Vitesse de base

// Stop du robot
void rbStop() {
  wheel1.runPWM(0, DIR_ADVANCE);
  wheel2.runPWM(0, DIR_ADVANCE);
  wheel3.runPWM(0, DIR_ADVANCE);
  wheel4.runPWM(0, DIR_ADVANCE);
  irq1.speedPPS = irq2.speedPPS = irq3.speedPPS = irq4.speedPPS = 0;
}

void rbMove(float mm, int maxSpeed = 300) {
  float distance = fabs(mm);
  int speed = min(rbSpeed, maxSpeed);
  speed = min(speed, distance * 1000 / RAMP);   // trajet court : moins vite
  if (speed <= 0) return;
  unsigned long duration = distance * 1000 / speed - RAMP;

  Omni.setCarSpeedMMPS(mm > 0 ? speed : -speed, RAMP);
  while (duration > 60000) {   // delayMS est limité à 65 s
    Omni.delayMS(60000);
    duration -= 60000;
  }
  Omni.delayMS(duration);
  if (mm > 0) Omni.setCarSlow2Stop(RAMP);
  else Omni.delayMS(RAMP / 2);   // setCarSlow2Stop ne gère pas une vitesse négative
  rbStop();
}

void rbRotate(float deg) {
  rbMove(deg * 2.641, 212);
}
`);
    }

    private emitSensor(): void {
        this.w.raw(`
float rbDistanceMm() {
  digitalWrite(13, HIGH);
  delayMicroseconds(10);
  digitalWrite(13, LOW);
  unsigned long us = pulseIn(6, HIGH, 15000);
  return us == 0 ? 2500 : us * 0.1715;
}
`);
    }

    private emitSetup(entry: AST.FunctionDef, usesSensor: boolean): void {
        this.w.raw(`void setup() {
  TCCR1B = TCCR1B & 0xf8 | 0x01; // Pin9,Pin10 PWM 31250Hz
  TCCR2B = TCCR2B & 0xf8 | 0x01; // Pin3,Pin11 PWM 31250Hz
  Omni.PIDEnable(0.31, 0.01, 0, 10);${usesSensor ? '\n  pinMode(13, OUTPUT);\n  pinMode(6, INPUT);' : ''}
  ${this.fnName(entry)}();
}

void loop() {}`);
    }

    /* ---------------------------- utilitaires ----------------------- */

    private cType(t: string): string {
        return C_TYPES[t];
    }

    /** Toujours un décimal : en C++, 5 / 2 vaudrait 2. */
    private number(v: number): string {
        return `${Number.isInteger(v) ? v.toFixed(1) : v}f`;
    }

    /** Opérande d'un calcul : entre parenthèses si c'est lui-même un calcul, pour garder l'ordre de l'arbre. */
    private operand(e: AST.Expression): string {
        const code: string = e.accept(this);
        return code.includes(' ') || code.startsWith('-') ? `(${code})` : code;
    }

    /** Une fonction appelée dans la valeur peut bouger le robot : on l'exécute avant de choisir la direction. */
    private evaluateFirst(e: AST.Expression, code: string): string {
        if (!AstUtils.streamAst(e).some(isFunctionCall)) return code;
        this.w.line(`rbValue = ${code};`);
        return 'rbValue';
    }

    /** Longueur attendue par une commande du robot : toujours en mm, même pour "getDistance() in cm". */
    private lengthInMm(e: AST.Expression): string {
        return isUnitCast(e) && isConversion(e) ? this.lengthInMm(e.operand) : e.accept(this);
    }

    /** Préfixes f_ et v_ : évitent les mots réservés de C++ et d'Arduino (int, HIGH, min...). */
    private fnName(fn: AST.FunctionDef): string {
        return `f_${fn.name}`;
    }

    private varName(v: AST.AbstractVariable | undefined): string {
        return `v_${v!.name}`;
    }
}
