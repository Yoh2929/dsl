#!/usr/bin/env bash
# Génère le .ino, le compile et l'envoie au robot, sans passer par l'IDE Arduino.
#   ./robot.sh                                   -> examples/square_test.glucksmann
#   ./robot.sh examples/test_avant.glucksmann    -> un autre programme
#   ./robot.sh --verif [fichier]                 -> génère et compile, sans envoyer
set -euo pipefail
cd "$(dirname "$0")"

CARTE="arduino:avr:diecimila:cpu=atmega328"
CLI="$(command -v arduino-cli || echo "$HOME/.local/bin/arduino-cli")"

VERIF=0
if [ "${1:-}" = "--verif" ]; then VERIF=1; shift; fi
SOURCE="${1:-examples/square_test.glucksmann}"
NOM="$(basename "$SOURCE" .glucksmann | tr -d '.-')"
SKETCH="generated/$NOM"

node ./bin/cli.js compile "$SOURCE" -d generated
grep -E '^ +rbSpeed = .*f;' "$SKETCH/$NOM.ino" || true

# On envoie une copie du .ino où setup() attend RESET après un nouvel envoi,
# reconnu grâce à un identifiant gardé en EEPROM.
ENVOI="$HOME/.cache/glucksmann/$NOM"
mkdir -p "$ENVOI"
{
  echo '#include <EEPROM.h>'
  sed '/^void setup()/,$ s/^  f_entry();/  unsigned long id = '"$(date +%s)"'UL, lastId;\n  EEPROM.get(0, lastId);\n  if (lastId != id) { delay(2000); EEPROM.put(0, id); return; }\n  f_entry();/' "$SKETCH/$NOM.ino"
} > "$ENVOI/$NOM.ino"
grep -q 'EEPROM.put' "$ENVOI/$NOM.ino" || { echo "Attente de RESET non ajoutée, envoi annulé."; exit 1; }

"$CLI" compile -b "$CARTE" "$ENVOI"
if [ "$VERIF" = 1 ]; then echo "Vérification OK, rien n'a été envoyé."; exit 0; fi

PORT="$(ls /dev/ttyUSB* /dev/ttyACM* 2>/dev/null | head -n 1 || true)"
if [ -z "$PORT" ]; then echo "Robot introuvable : branche-le en USB puis relance."; exit 1; fi
if [ ! -w "$PORT" ]; then
  echo "Autorisation du port $PORT (mot de passe Linux demandé) :"
  sudo setfacl -m "u:$(id -un):rw" "$PORT"
fi

"$CLI" upload -b "$CARTE" -p "$PORT" "$ENVOI"
echo "Envoyé sur $PORT : $NOM. Le robot ne bouge pas : appuie sur RESET (3 s après au moins) pour démarrer."
