import { MonacoLanguageClient } from 'monaco-languageclient';
import { Scene } from './simulator/scene.js';
import { Wall } from './lib/wall.js';
import { Robot } from './lib/robot.js';
import p5 from "./lib/sketch.js";
import * as monaco from 'monaco-editor';

// TODO : call it in setupClassic.ts
/**
 * Function to setup the simulator and the different notifications exchanged between the client and the server.
 * @param client the Monaco client, used to send and listen notifications.
 * @param uri the URI of the document, useful for the server to know which document is currently being edited.
 */
export function setup(client: MonacoLanguageClient, uri: string) {
    const win = window as any;

    // Modals for TypeChecking
    var errorModal = document.getElementById("errorModal")! as HTMLElement;
    var validModal = document.getElementById("validModal")! as HTMLElement;
    var closeError = document.querySelector("#errorModal .close")! as HTMLElement;
    var closeValid = document.querySelector("#validModal .close")! as HTMLElement;
    closeError.onclick = function() {
        errorModal.style.display = "none";
    }
    closeValid.onclick = function() {
        validModal.style.display = "none";
    }
    window.onclick = function(event) {
        if (event.target == validModal) {
            validModal.style.display = "none";
        }
        if (event.target == errorModal) {
            errorModal.style.display = "none";
        }
    } 


    const hello = (async (person: string) => {
        console.log(`Hello ${person}!`)
    });

    const typecheck = (async (/* input: string */) => {
        console.info('typechecking current code...');

        const errors = monaco.editor
            .getModelMarkers({ resource: monaco.Uri.parse(uri) })
            .filter(m => m.severity === monaco.MarkerSeverity.Error);

        if (errors.length > 0) {
            console.error(errors.map(m => `Ligne ${m.startLineNumber} : ${m.message}`));
            errorModal.style.display = "block";
        } else {
            validModal.style.display = "block";
        }
    });

    const onExecuteResult = (async (scene: Scene | { error: string }) => {
        if ((scene as any).error) {
            console.error((scene as any).error);
            const msg = errorModal.querySelector("p, .modal-body");
            if (msg) msg.textContent = (scene as any).error;
            errorModal.style.display = "block";
            return;
        }
        setupSimulator(scene as Scene);
    });

    function setupSimulator(scene: Scene) {
        const wideSide = Math.max(scene.size.x, scene.size.y);
        let factor = 1000 / wideSide;

        win.scene = scene;
        win.entities = [];

        scene.entities.forEach((entity: any) => {
            if (entity.type === "Wall" || entity.type === "Block") {
                win.entities.push(new Wall(
                    entity.pos.x * factor,
                    entity.pos.y * factor,
                    entity.size.x * factor,
                    entity.size.y * factor,
                    p5
                ));
            }
        });

        win.p5robot = new Robot(
            factor,
            scene.robot.pos.x,
            scene.robot.pos.y,
            scene.robot.size.x * factor,
            scene.robot.size.y * factor,
            scene.robot.rad,
            p5
        );
    }



    // Listen to custom notifications coming from the server, here to call the "test" function
    client.onNotification('custom/hello', hello);

    client.onNotification('custom/executeResult', onExecuteResult);


    // Listen to the button click to notify the server to hello the code
    // win.hello is called in the index.html file, line 13
    win.hello = () => client.sendNotification('custom/hello', uri);
    win.execute = () => client.sendNotification('custom/execute', uri);
    // to adapt
    win.typecheck = () => typecheck();

    let currentScene = "base";
    win.changeScene = (name: string) => { currentScene = name; };
    win.execute = () => client.sendNotification('custom/execute', { uri, scene: currentScene });
}