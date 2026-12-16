// Généré à partir de carres_emboites.glucksmann : ne pas modifier à la main.
// Longueurs en mm, vitesses en mm/s, angles en degrés.
#include <PinChangeInt.h>
#include <PinChangeIntConfig.h>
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

#define RAMP 300        // durée d'accélération et de freinage (ms)
float rbSpeed = 100;    // vitesse (mm/s), modifiée par setSpeed

// Coupe les moteurs, sinon le PID les fait trembler à l'arrêt.
void rbStop() {
  wheel1.runPWM(0, DIR_ADVANCE);
  wheel2.runPWM(0, DIR_ADVANCE);
  wheel3.runPWM(0, DIR_ADVANCE);
  wheel4.runPWM(0, DIR_ADVANCE);
  irq1.speedPPS = irq2.speedPPS = irq3.speedPPS = irq4.speedPPS = 0;
}

// Parcourt une distance (mm) dans la direction choisie juste avant.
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

// Tourner de 1 degré = parcourir PI / 180 * 214 / 2 * racine(2) = 2,64 mm.
void rbRotate(float deg) {
  rbMove(deg * 2.641, 212);
}

void f_carre(float v_cote) {
  float v_i = 0.0f;
  while (v_i < 4.0f) {
    Omni.setCarAdvance(0);
    rbMove(v_cote * 10.0f);
    Omni.setCarRotateRight(0);
    rbRotate(90.0f);
    v_i = v_i + 1.0f;
  }
}

void f_entry() {
  float v_taille = 80.0f;
  rbSpeed = 300.0f;
  while (v_taille > 0.0f) {
    f_carre(v_taille);
    Omni.setCarAdvance(0);
    rbMove(100.0f);
    Omni.setCarRight(0);
    rbMove(100.0f);
    v_taille = v_taille - 20.0f;
  }
}

void setup() {
  TCCR1B = TCCR1B & 0xf8 | 0x01; // Pin9,Pin10 PWM 31250Hz
  TCCR2B = TCCR2B & 0xf8 | 0x01; // Pin3,Pin11 PWM 31250Hz
  Omni.PIDEnable(0.31, 0.01, 0, 10);
  f_entry();
}

void loop() {}
