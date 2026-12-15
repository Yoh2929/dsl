import { EmptyFileSystem, URI } from 'langium';
import { startLanguageServer } from 'langium/lsp';
import { BrowserMessageReader, BrowserMessageWriter, createConnection } from 'vscode-languageserver/browser.js';
import { createGlucksmannServices } from './glucksmann-module.js';
import { Program } from './generated/ast.js';
import { Scene } from '../web/simulator/scene.js';
import { Interpreter } from './interpreter.js';

declare const self: DedicatedWorkerGlobalScope;

const messageReader = new BrowserMessageReader(self);
const messageWriter = new BrowserMessageWriter(self);

const connection = createConnection(messageReader, messageWriter);

const { shared } = createGlucksmannServices({ connection, ...EmptyFileSystem });

startLanguageServer(shared);

function getModelFromUri(uri: string): Program | undefined {
    const document = shared.workspace.LangiumDocuments.getDocument(URI.parse(uri));
    if(document && document.diagnostics === undefined || document?.diagnostics?.filter((i) => i.severity === 1).length === 0) {
        return document.parseResult.value as Program;
    }
    return undefined;
}

connection.onNotification("custom/hello", (uri: string) => {
    connection.sendNotification("custom/hello", "World");
});

connection.onNotification("custom/execute", (uri: string) => {
    const model = getModelFromUri(uri);
    if (!model) {
        connection.sendNotification('custom/executeResult', { error: 'Programme invalide' });
        return;
    }
    try {
        const scene = new Scene();
        new Interpreter(scene).run(model);
        connection.sendNotification('custom/executeResult', {
            size: { x: scene.size.x, y: scene.size.y },
            entities: scene.entities.map((e: any) => ({
                type: e.type,
                pos: { x: e.pos.x, y: e.pos.y },
                size: { x: e.size.x, y: e.size.y }
            })),
            robot: {
                pos: { x: scene.robot.pos.x, y: scene.robot.pos.y },
                size: { x: scene.robot.size.x, y: scene.robot.size.y },
                rad: scene.robot.rad
            },
            time: scene.time,
            timestamps: scene.timestamps.map(t => ({
                time: t.time,
                pos: { x: t.pos.x, y: t.pos.y },
                rad: t.rad
            }))
        });
    } catch (e) {
        connection.sendNotification('custom/executeResult', { error: String(e) });
    }
});