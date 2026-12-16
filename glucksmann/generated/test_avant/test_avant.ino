/*
 * Sketch Arduino généré automatiquement à partir de : test_avant.glucksmann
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

// ---------------------------------------------------------------
// Configuration (redéfinissable avant ce bloc ou via -D)
// ---------------------------------------------------------------
#ifndef RB_PID_KC
#define RB_PID_KC 0.31f   // PID : gain proportionnel (valeur de l'exemple fourni ; plus haut, le robot avance par à-coups à basse vitesse)
#endif
#ifndef RB_PID_TAUI
#define RB_PID_TAUI 0.01f   // PID : temps intégral
#endif
#ifndef RB_PID_TAUD
#define RB_PID_TAUD 0.0f   // PID : temps dérivé
#endif
#ifndef RB_PID_INTERVAL_MS
#define RB_PID_INTERVAL_MS 10   // PID : période d'échantillonnage (ms)
#endif
#ifndef RB_WHEEL_RATIO
#define RB_WHEEL_RATIO 13   // rapport de réduction vu par MotorWheel.cpp : 80 / 6 (voir Matériel)
#endif
#ifndef RB_WHEEL_CIR_MM
#define RB_WHEEL_CIR_MM 183   // circonférence associée (mm) : 188 * 13 / (80 / 6)
#endif
#ifndef RB_WHEELSPAN_MM
#define RB_WHEELSPAN_MM 214   // (voie + empattement) / 2 : (230 + 198) / 2, mesuré à la règle (mm)
#endif
#ifndef RB_DEFAULT_SPEED_MMPS
#define RB_DEFAULT_SPEED_MMPS 100   // vitesse avant le premier setSpeed (mm/s)
#endif
#ifndef RB_MAX_SPEED_MMPS
#define RB_MAX_SPEED_MMPS 300   // vitesse maximale d'une roue (mm/s) ; limite de MotorWheel : 8000 tr/min / 80 * 188 mm = 313
#endif
#ifndef RB_RAMP_MS
#define RB_RAMP_MS 300   // rampe d'accélération/décélération (ms) ; 0 = désactivée, sinon >= 100
#endif
#ifndef RB_MOVE_CALIBRATION
#define RB_MOVE_CALIBRATION 1.0f   // facteur de correction des durées de déplacement
#endif
#ifndef RB_ROTATE_CALIBRATION
#define RB_ROTATE_CALIBRATION 1.0f   // facteur de correction des durées de rotation
#endif
#ifndef RB_TRIG_PIN
#define RB_TRIG_PIN 13   // capteur ultrason HC-SR04 : broche TRIG
#endif
#ifndef RB_ECHO_PIN
#define RB_ECHO_PIN 6   // capteur ultrason HC-SR04 : broche ECHO
#endif
#ifndef RB_ECHO_TIMEOUT_US
#define RB_ECHO_TIMEOUT_US 15000UL   // timeout de pulseIn (µs)
#endif
#ifndef RB_DIST_MAX_MM
#define RB_DIST_MAX_MM 2500.0f   // distance renvoyée si aucun écho (mm)
#endif
#ifndef RB_WAIT_RESET
#define RB_WAIT_RESET 1   // 1 = après un envoi, attend un appui sur RESET avant de démarrer
#endif
#ifndef RB_BUILD_ID
#define RB_BUILD_ID rbHash(__DATE__ __TIME__)   // identifiant de cet envoi (fourni par robot.sh)
#endif
#ifndef RB_REPEAT_ENTRY
#define RB_REPEAT_ENTRY 0   // 1 = relance entry() en boucle, 0 = une seule exécution
#endif

// ---------------------------------------------------------------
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

// ---------------------------------------------------------------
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

// ---------------------------------------------------------------
// Prototypes des fonctions du programme
// ---------------------------------------------------------------
void f_pause(float);
void f_entry();

// let void pause(...)
void f_pause(float v_ms) {
  float v_debut = rbTimestampMs();
  while (((rbTimestampMs() - v_debut) < v_ms)) {
  }
}

// let void entry(...)
void f_entry() {
  rbSetSpeed(100.0f);
  f_pause(3000.0f);
  rbMove(RB_FORWARD, 500.0f);
  f_pause(3000.0f);
  rbMove(RB_BACKWARD, 500.0f);
}

// ---------------------------------------------------------------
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
  f_entry();
#else
  static bool rbDone = false;
  if (!rbDone) {
    rbDone = true;
    f_entry();
  }
#endif
}
