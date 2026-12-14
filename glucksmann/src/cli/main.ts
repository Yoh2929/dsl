import type { Program } from '../language/generated/ast.js';
import chalk from 'chalk';
import { Command } from 'commander';
import { GlucksmannLanguageMetaData } from '../language/generated/module.js';
import { createGlucksmannServices } from '../language/glucksmann-module.js';
import { extractAstNode } from './cli-util.js';
import { generateArduino } from './generator.js';
import { NodeFileSystem } from 'langium/node';
import * as url from 'node:url';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

const packagePath = path.resolve(__dirname, '..', '..', 'package.json');
const packageContent = await fs.readFile(packagePath, 'utf-8');

export const generateAction = async (fileName: string, opts: GenerateOptions): Promise<void> => {
    const services = createGlucksmannServices(NodeFileSystem).Glucksmann;
    const model = await extractAstNode<Program>(fileName, services);
    const generatedFilePath = generateArduino(model, fileName, opts.destination);
    console.log(chalk.green(`Arduino sketch generated successfully: ${generatedFilePath}`));
};

export type GenerateOptions = {
    destination?: string;
}

export default function(): void {
    const program = new Command();

    program.version(JSON.parse(packageContent).version);

    const fileExtensions = GlucksmannLanguageMetaData.fileExtensions.join(', ');
    program
        .command('compile')
        .alias('generate')
        .argument('<file>', `source file (possible file extensions: ${fileExtensions})`)
        .option('-d, --destination <dir>', 'destination directory of generating')
        .description('compiles a source program to an Arduino sketch (<name>/<name>.ino)')
        .action(generateAction);

    program.parse(process.argv);
}
