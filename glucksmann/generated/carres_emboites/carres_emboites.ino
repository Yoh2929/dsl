// Généré à partir de carres_emboites.glucksmann : ne pas modifier à la main.
// Longueurs en mm, vitesses en mm/s, angles en degrés.
#include <PinChangeInt.h>
#include <PinChangeIntConfig.h>
#include <EEPROM.h>
#define _NAMIKI_MOTOR
#include <fuzzy_table.h>
#include <PID_Beta6.h>
#include <MotorWheel.h>
#include <Omni4WD.h>

// MotorWheel.cpp ne voit pas _NAMIKI_MOTOR et mesure une vitesse 6 fois trop faible :
// on compense avec un rapport de 80 / 6 = 13 et une circonférence de 183 mm.
irqISR(irq1, isr1);
MotorWheel wheel1(3, 2, 4, 5, &irq1, 13, 183);
irqISR(irq2, isr2);
MotorWheel wheel2(11, 12, 14, 15, &irq2, 13, 183);
irqISR(irq3, isr3);
MotorWheel wheel3(9, 8, 16, 17, &irq3, 13, 183);
irqISR(irq4, isr4);
MotorWheel wheel4(10, 7, 18, 19, &irq4, 13, 183);
Omni4WD Omni(&wheel1, &wheel2, &wheel3, &wheel4, 214);

#define RAMP 300        // accélération et freinage (ms)
float rbSpeed = 100;    // modifiée par setSpeed
float rbValue;          // distance ou angle calculé par une fonction du programme

// Roule de mm dans la direction choisie juste avant (setCarAdvance, setCarLeft...).
// Distance négative : vitesse négative.
void rbMove(float mm, int maxSpeed = 300) {
  int speed = min(min(rbSpeed, maxSpeed), fabs(mm) * 1000 / RAMP);
  if (speed <= 0) return;
  unsigned long ms = fabs(mm) * 1000 / speed - RAMP;

  Omni.setCarSpeedMMPS(mm > 0 ? speed : -speed, RAMP);
  for (; ms > 60000; ms -= 60000) Omni.delayMS(60000);
  Omni.delayMS(ms);
  if (mm > 0) Omni.setCarSlow2Stop(RAMP);
  else Omni.delayMS(RAMP / 2);

  // Coupe les moteurs, sinon le PID les fait trembler à l'arrêt.
  wheel1.runPWM(0, DIR_ADVANCE); irq1.speedPPS = 0;
  wheel2.runPWM(0, DIR_ADVANCE); irq2.speedPPS = 0;
  wheel3.runPWM(0, DIR_ADVANCE); irq3.speedPPS = 0;
  wheel4.runPWM(0, DIR_ADVANCE); irq4.speedPPS = 0;
}

// Tourner de 1 degré = parcourir PI / 180 * 214 / 2 * racine(2) = 2,64 mm.
void rbRotate(float deg) {
  rbMove(deg * 2.641, 212);
}

void f_carre(float v_cote) {
  float v_i = 0.0f;
  while ((v_i < 4.0f)) {
    Omni.setCarAdvance(0);
    rbMove((v_cote * 10.0f));
    Omni.setCarRotateRight(0);
    rbRotate(90.0f);
    v_i = (v_i + 1.0f);
  }
}

void f_entry() {
  float v_taille = 80.0f;
  rbSpeed = 300.0f;
  while ((v_taille > 0.0f)) {
    f_carre(v_taille);
    Omni.setCarAdvance(0);
    rbMove(100.0f);
    Omni.setCarRight(0);
    rbMove(100.0f);
    v_taille = (v_taille - 20.0f);
  }
}

void setup() {
  TCCR1B = TCCR1B & 0xf8 | 0x01; // Pin9,Pin10 PWM 31250Hz
  TCCR2B = TCCR2B & 0xf8 | 0x01; // Pin3,Pin11 PWM 31250Hz
  Omni.PIDEnable(0.31, 0.01, 0, 10);
#ifdef RB_BUILD_ID  // robot.sh : après un envoi, attend un appui sur RESET
  unsigned long lastId;
  EEPROM.get(0, lastId);
  if (lastId != RB_BUILD_ID) { delay(2000); EEPROM.put(0, RB_BUILD_ID); return; }
#endif
  f_entry();
}

void loop() {}
