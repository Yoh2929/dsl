import type { Program } from '../language/generated/ast.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { compileToArduino } from '../semantics/compiler.js';
import { extractDestinationAndName } from './cli-util.js';

/**
 * Compile le programme et écrit le sketch Arduino : <destination>/<nom>/<nom>.ino
 * (l'IDE Arduino exige que le dossier porte le même nom que le .ino).
 */
export function generateArduino(model: Program, filePath: string, destination: string | undefined): string {
    const data = extractDestinationAndName(filePath, destination);
    const sketchName = data.name.replace(/[^A-Za-z0-9_]/g, '_') || 'sketch';
    const sketchDir = path.join(data.destination, sketchName);
    const generatedFilePath = path.join(sketchDir, `${sketchName}.ino`);

    const code = compileToArduino(model, path.basename(filePath));

    fs.mkdirSync(sketchDir, { recursive: true });
    fs.writeFileSync(generatedFilePath, code, 'utf-8');
    return generatedFilePath;
}
