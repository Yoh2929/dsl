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
grep -E '^ *rbSetSpeed\(.*f\);' "$SKETCH/$NOM.ino" || true
# Identifiant unique : le robot reconnaît un nouvel envoi et attend RESET.
"$CLI" compile -b "$CARTE" --build-property "compiler.cpp.extra_flags=-DRB_BUILD_ID=$(date +%s)UL" "$SKETCH"
if [ "$VERIF" = 1 ]; then echo "Vérification OK, rien n'a été envoyé."; exit 0; fi

PORT="$(ls /dev/ttyUSB* /dev/ttyACM* 2>/dev/null | head -n 1 || true)"
if [ -z "$PORT" ]; then echo "Robot introuvable : branche-le en USB puis relance."; exit 1; fi
if [ ! -w "$PORT" ]; then
  echo "Autorisation du port $PORT (mot de passe Linux demandé) :"
  sudo setfacl -m "u:$(id -un):rw" "$PORT"
fi

"$CLI" upload -b "$CARTE" -p "$PORT" "$SKETCH"
echo "Envoyé sur $PORT : $NOM. Le robot ne bouge pas : appuie sur RESET (3 s après au moins) pour démarrer."
