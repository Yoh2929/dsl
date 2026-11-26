# TP sur les langages dédiés (DSL)

Ces séances de travaux pratiques sont à réaliser en binômes.

## Objectifs généraux du TP

Au cours de ces séances de TP, vous créerez votre propre version de RoboML, un langage permettant de définir le comportement d'un petit robot. Construire le DSL inclura la modélisation du domaine (*c'est-à-dire* les concepts et leurs relations) ainsi que l'implémentation des outils associés : *par exemple*, l'éditeur de texte et ses services, un interpréteur (via un simulateur web) et un compilateur (vers du code Arduino qui s'exécutera sur le robot lui-même).

Vous trouverez ci-dessous un exemple de programme que nous nous attendons à pouvoir écrire dans votre langage.

```
let void entry () {
    setSpeed(150 in mm) // distance par seconde (ici 150 mm/s)
    var number count = 0
    loop count < 5
    {	
        count = count + 1
        square()
    }
}

let void square(){
    Forward 30 in cm
    Clock 90
    Forward 300 in mm
    Clock 90
    Forward 30 in cm
    Clock 90
    Forward 300 in mm
    Clock 90
}

```

Le programme ci-dessus, une fois exécuté, doit régler la vitesse du robot puis effectuer 5 fois (boucle) un mouvement en forme de carré (fonction `square`).

Le robot utilisé pour ce TP dispose de quatre roues avec des moteurs indépendants, ainsi que d'un capteur à ultrasons permettant de mesurer la distance à un obstacle situé devant lui. Nous attendons que votre langage suive principalement le paradigme impératif, avec de l'arithmétique de base et des commandes pour le robot.

## Évaluation

Ces TP sont divisés en trois parties correspondant aux trois principaux aspects de l'implémentation des DSL : la syntaxe abstraite, la syntaxe concrète et la sémantique.

Les séances de TP de ce cours consisteront à réaliser ces aspects. Après chaque étape majeure, vous devrez présenter votre travail à votre enseignant de TP lors d'une courte démonstration, qui servira à vous noter. Vous ne pourrez passer à l'étape suivante qu'une fois la partie courante validée par l'enseignant.

Afin de vous encourager à terminer complètement au moins l'une des deux sémantiques possibles, tout en explorant à la fois la compilation et l'interprétation, vous devrez choisir une sémantique majeure et une sémantique mineure.
La sémantique majeure servira à évaluer votre projet.
La sémantique mineure n'est pas obligatoire mais peut vous apporter des points bonus.
Le barème d'évaluation est le suivant :

* Syntaxe abstraite : 5
* Syntaxe concrète : 5
* Sémantique : 10

## Partie 1 - Modélisation du domaine : définition du métamodèle du langage avec Ecore

La première étape pour définir un langage consiste à modéliser les concepts et leurs relations dans le domaine visé par votre langage.
Cela aboutit à la création du métamodèle du langage, qui définit sa syntaxe abstraite.
Pour cette partie, vous pouvez choisir l'outil de votre choix : le framework Ecore, un éditeur UML en ligne, ou même simplement un crayon et une feuille de papier !

Si vous choisissez Ecore, vous trouverez ci-dessous quelques instructions pour vous aider sur l'aspect technique.

Voici une courte liste de concepts obligatoires que nous souhaitons :

* Déplacement (avant, arrière, côtés)
* Rotation
* Vitesse
* Capteurs (temps, distance à un obstacle devant le robot)
* Unités (*par exemple*, cm, mm)
* Expressions arithmétiques et booléennes de base
* Structures de contrôle (boucle, conditions)
* Fonctions et variables

**N.B. :** Pour les unités, vous pouvez les implémenter soit comme une « fonction de cast » (*conversion*), soit comme un type concret dans le langage.

> Pour les unités, vous pouvez les implémenter soit comme une « fonction de cast », soit comme un type concret dans le langage.
> En tant que cast -> `var number length = 10 in cm`.
> En tant que type -> `var cm length = 10`.

### Modélisation avec Ecore

Dans votre environnement Eclipse RCP incluant EMF, Xtext et Xtend (par exemple, [Eclipse DSL](https://www.eclipse.org/downloads/packages/release/2024-12/r/eclipse-ide-java-and-dsl-developers) avec l'ajout des [Ecore tools](https://projects.eclipse.org/projects/modeling.emft.ecoretools) que vous pouvez installer via *Help* -> *Eclipse Marketplace...* -> rechercher `ecoretools`), créez un *Ecore Modeling Project*. Vous pourrez ensuite commencer à modéliser votre domaine sous forme d'un métamodèle orienté objet, qui doit représenter les différents concepts de votre langage et leurs relations.

Vous pouvez valider votre métamodèle en faisant un clic droit sur votre modèle ecore puis en cliquant sur *Validate*.

Une fois cette étape terminée, vous pouvez générer l'implémentation Java de votre modèle de domaine en ouvrant le fichier `genmodel` associé, en faisant un clic droit sur l'élément racine, puis *Generate all*. Ce n'est pas obligatoire pour poursuivre le TP.

Vous pouvez évaluer l'expressivité de votre métamodèle (*c'est-à-dire* vérifier s'il capture bien votre domaine, ce qui signifie ici qu'il permet de modéliser l'exemple proposé) en ouvrant le métamodèle Ecore, en faisant un clic droit sur le concept de l'élément racine de votre modèle attendu, et en choisissant *Create dynamic instance*. Vous pourrez ensuite créer un modèle dans un éditeur arborescent et vérifier que votre métamodèle prend bien en charge la structure de modèle attendue.

## Partie 2 - Modélisation textuelle : définition de la grammaire Langium et de l'éditeur pour votre langage

Après avoir déterminé le domaine, il est temps de passer à l'éditeur de texte proprement dit pour votre langage. Dans ce TP, nous construirons cet éditeur à l'aide de l'atelier [Langium](https://langium.org/) basé sur TypeScript afin de créer une extension Visual Studio Code prenant en charge l'édition de votre langage.

Si ce n'est pas déjà fait, vous devrez installer un [environnement Node](https://nodejs.org/en/download) ainsi que [Visual Studio Code](https://code.visualstudio.com/docs/setup/setup-overview), puis exécuter la commande `npm i -g yo@5.1.0 generator-langium@3.3.0` pour installer le générateur de projet Langium. Ensuite, exécutez `yo langium` pour créer le projet. Cela proposera de créer plusieurs éléments ; vous **devez** répondre oui à chacun d'entre eux, choisir un nom de langage, un nom d'extension et une extension de fichier (*par exemple* `.rob`).
Vous pouvez également installer l'extension Langium depuis le marketplace VSCode afin de bénéficier de la coloration syntaxique et de la validation dans votre grammaire.

> [!IMPORTANT]
> Nous utilisons une version particulière de `yo` et de `generator-langium` dans ces TP en raison des changements rapides de version de Langium.
> **Assurez-vous d'utiliser ces versions**.

Selon l'outil de modélisation choisi à la Partie 1, l'étape suivante peut varier légèrement. Si vous avez choisi une autre méthode qu'Ecore, passez la section suivante.

> [!NOTE]
> Il existe une certaine flexibilité sur la syntaxe concrète du langage, mais faites en sorte qu'elle reste concise et utilisable par des personnes non expertes en programmation. Demandez à votre enseignant pendant les TP si vous envisagez de modifier la syntaxe.

### Modélisation avec Ecore

Si vous avez décidé de modéliser votre domaine à l'aide d'Ecore et d'Eclipse dans la partie précédente, vous savez peut-être qu'il est possible de générer un projet Xtext à partir d'un projet Ecore (en créant un nouveau *Xtext Project From Existing Ecore Models*). Après la création, vous devez convertir le métamodèle en projet Xtext (clic droit sur le métamodèle -> *Configure* -> *Convert to Xtext Project*). Heureusement, il est possible de convertir une grammaire Xtext en grammaire Langium grâce à [ce projet](https://github.com/TypeFox/xtext2langium). Vous pouvez donc écrire votre grammaire avec Xtext plutôt que Langium si vous le souhaitez.

Pour convertir une grammaire, allez dans le menu d'Eclipse *Help* -> *Install new software* -> dans le champ « site », collez l'URL `[https://typefox.github.io/xtext2langium/download/updates/v0.4.0/](https://typefox.github.io/xtext2langium/download/updates/v0.4.0/)` et installez le paquet. Ensuite, ouvrez le fichier `META-INF/MANIFEST.MF` de votre projet Xtext, allez dans l'onglet *Dependencies* et ajoutez Xtext2langium comme dépendance. N'oubliez pas d'enregistrer votre fichier manifest. Puis, allez dans le fichier MWE2 (nommé quelque chose comme `GenerateMyDsl.mwe2`) de votre projet et remplacez le champ `fragment` par :

```
fragment = io.typefox.xtext2langium.Xtext2LangiumFragment {
        outputPath = './langium'
    }

```

Faites un clic droit sur le fichier MWE2 et exécutez-le. Un dossier `langium` devrait apparaître dans votre projet, contenant les fichiers de grammaire `.langium` correspondants que vous pourrez placer dans le dossier `src/language/` de votre projet Langium. Assurez-vous que les noms de grammaire correspondent entre vos projets, sinon vous devrez résoudre manuellement les conflits.

### Autres types de modélisation

Puisque vous avez précédemment modélisé votre domaine, il faut traduire ce travail de modélisation en un métamodèle compréhensible par Langium. Cela peut se faire en insérant dans la grammaire des interfaces proches de TypeScript, dont la spécification complète est disponible [ici](https://langium.org/docs/reference/semantic-model/#declared-types). À titre d'exemple, voici le modèle utilisé pour un langage de machine à états finis (*Finite State Machine*) :

```ts
interface StateMachine {
    name: string
    states: State[]
    transitions: Transition[]
    initialState: State
}

interface State {
    name: string
    output: string
}

interface Transition {
    name: string
    input: string
    start: @State
    target: @State
}

```

Vous pouvez ensuite écrire les règles grammaticales textuelles qui renverront les types que vous avez définis.

### Extension VSCode avec Langium

Une fois que vous disposez d'une [grammaire Langium](https://langium.org/docs/grammar-language/) valide, vous pouvez lancer les commandes `npm run langium:generate` et `npm run build` pour compiler le projet.

Vous pouvez tester votre éditeur au fil de vos modifications soit en lançant la commande `code --extensionDevelopmentPath=$PWD`, soit en démarrant une session de débogage dans VSCode ; dans les deux cas, une instance de VSCode s'ouvrira avec votre extension chargée. Vous pouvez créer des exemples et des fichiers de test pour votre langage dans cette instance. Un objectif pour cette partie peut être que votre langage analyse (*parse*) les exemples donnés dans ce document, comme celui-ci :

```
let void entry () {
    setSpeed(200 mm) // distance par seconde (ici 200 mm/s)
    var number time = getTimestamp()
    loop time < 60000
    {
        var number dist = getDistance() in cm
        Forward dist - 25 in cm
        Clock 90
        time = getTimestamp()
    }
}

```

> [!NOTE]
> Si vous avez apporté des modifications à la syntaxe, l'AST équivalent avec votre syntaxe fait office de test.

### Comment vérifier ma grammaire ?

Lorsque la grammaire grossit, il peut être difficile de vérifier si elle est valide.
Même en testant votre langage, vous ne pouvez pas garantir que l'AST est construit comme vous le souhaitez.
Pour aider les concepteurs de langages dans cette tâche, Langium fournit deux outils différents.

Le premier est directement accessible depuis l'extension Langium de VSCode, en tapant `>railroad` dans la palette de commandes (CTRL + SHIFT + P) et en cliquant sur « Langium: Show Railroad Syntax Diagram ».
Cela ouvrira un nouvel onglet affichant votre grammaire sous forme graphique.
Cela permet de vérifier votre grammaire à un niveau plus global.

Le second est accessible depuis le site web de Langium, sur la page [`Playground`](https://langium.org/playground/).
Vous pouvez y coller votre grammaire (sans oublier de coller également vos types et terminaux, et de retirer vos imports) ainsi qu'un programme conforme à la grammaire.
En cliquant sur l'icône « Tree », vous pouvez ouvrir un panneau affichant l'arbre de syntaxe abstraite de votre programme, au format JSON.
Attention toutefois : le playground présente parfois des problèmes de rafraîchissement, de sorte que l'éditeur de texte du programme peut ne plus être synchronisé avec celui de la grammaire.

### Validation

Tout ce qui concerne votre langage ne peut pas être spécifié dans la grammaire.
Langium vous permet d'écrire des règles de validation personnalisées dans le fichier `src/language/<votre-langage>-validator.ts`.
Une règle de validation est une fonction rattachée à un concept de votre AST : Langium l'exécute sur chaque nœud correspondant du programme, et elle peut signaler des erreurs ou des avertissements qui s'affichent directement dans l'éditeur.
Vous pouvez découvrir comment les écrire et les enregistrer dans la [documentation Langium](https://langium.org/docs/learn/workflow/create_validations/).

Nous attendons que vous écriviez **2 ou 3 règles de validation** pertinentes pour votre langage.
Il n'est pas nécessaire d'écrire un vérificateur de types complet ici. Des validations simples peuvent être un avertissement lorsqu'un nom de variable ou de fonction ne respecte pas une convention de nommage (*camelCase* / *snake_case*) ou une erreur lorsqu'une fonction est appelée avec un mauvais nombre d'arguments.

## Partie 3 - Modélisation exécutable

Dans les étapes précédentes, vous avez d'abord identifié les concepts clés de votre langage et implémenté une syntaxe textuelle pour définir des instances de ces concepts.
À ce stade, vos programmes devraient être analysables (*parsables*), ce qui signifie que Langium est en mesure de vous fournir un [arbre de syntaxe abstraite](https://fr.wikipedia.org/wiki/Arbre_de_syntaxe_abstraite) (*Abstract Syntax Tree*, AST) représentant vos programmes.
L'étape suivante consiste à exécuter ces instances de modèles : cela peut se faire soit par interprétation, soit par compilation. Vous devrez implémenter cela dans un fichier `compiler.ts` et un fichier `interpreter.ts` (regardez du côté de `generator.ts` dans le dossier `cli`), à placer dans un nouveau dossier `src/semantics/`.

Pour exécuter le programme, vous utiliserez le patron de conception [Visiteur](https://fr.wikipedia.org/wiki/Visiteur_(patron_de_conception)) (*visitor design pattern*) afin d'implémenter un compilateur ciblant le langage Arduino (permettant l'exécution sur un vrai robot) et un interpréteur exécutant directement le programme.
Le patron visiteur permet de séparer la définition du langage en deux parties : la syntaxe (syntaxe abstraite définie par le métamodèle et syntaxe concrète définie par la grammaire) et la sémantique (interpréteur et compilateur), facilitant l'extension ou l'évolution de la sémantique du langage.
Chaque méthode implémentée dans un visiteur représente la sémantique d'un concept, en s'appuyant souvent sur la sémantique de ses enfants dans l'AST.

Langium ne fournit pas de patron visiteur par défaut.
Pour éviter de créer ce patron manuellement, vous pouvez utiliser une bibliothèque externe : [langium-visitor](https://www.npmjs.com/package/langium-visitor).
Pour l'utiliser, vous devrez l'installer dans votre projet avec `npm i -D langium-visitor`.
Vous pourrez ensuite ajouter une nouvelle commande de script dans votre fichier `package.json` pour générer le visiteur : `"langium:visitor": "langium-visitor"`.
La bibliothèque utilisera la grammaire JSON compilée par Langium à partir de vos fichiers `.langium` pour générer automatiquement les interfaces du visiteur.
Vous trouverez davantage d'informations sur l'intégration du visiteur dans votre projet Langium sur le [dépôt GitHub](https://github.com/theogiraudet/langium-visitor).

### Interprétation :

Dans ce TP, votre interpréteur s'exécutera sur un simulateur web pour le robot écrit en JavaScript.
Vous trouverez dans le dossier `interpreter` de ce dépôt le code du simulateur fourni pour cette partie du TP.
Les fichiers TypeScript du dossier `src/web/simulator` représentent les éléments de la simulation utilisés par votre interpréteur.
Vous y trouverez notamment la classe *Robot* qui sera manipulée par votre interpréteur.
De plus, vous trouverez les classes de scène représentant l'environnement dans lequel évolue le robot.
La scène **EXIGE** que vous ajoutiez des objets d'horodatage (*timestamp*) enregistrant les étapes de la simulation afin de la rejouer sur la page web.
Les fichiers TypeScript du dossier `src/web/lib` servent à afficher la simulation sur la page web et ne doivent être utilisés que côté client.
Ce code TypeScript s'attend à recevoir l'état final de la scène simulée.
Le dossier `static` doit être fusionné avec le dossier `static` de Langium et les fichiers `index.html` doivent remplacer l'existant.
Enfin, nous utilisons P5 pour afficher la simulation dans le navigateur, vous devez donc l'installer :

```bash
npm i p5@1.11.3
npm i -D @types/p5@1.7.6

```

Pour comprendre comment créer la communication entre le serveur LSP et le client, nous vous proposons de créer d'abord une action LSP `parseAndValidate`.
L'idée générale de l'action `parseAndValidate` est disponible [ici](https://web.archive.org/web/20230323045804/https://langium.org/tutorials/customizing_cli/), tandis que le code requis pour définir une nouvelle action LSP utilisable sur le web est détaillé [ici](https://web.archive.org/web/20230323041439/https://langium.org/tutorials/generation_in_the_web/).
Cependant, la documentation pour la partie web est actuellement obsolète pour la dernière version de Langium.
À la place, vous pouvez ajouter ce code dans le fichier `src/setupClassic.ts` :

```ts
function getDocumentUri(wrapper: MonacoEditorLanguageClientWrapper): string {
    return wrapper.getModel()!.uri.toString();
}

// À la fin de `executeClassic`
const client = wrapper.getLanguageClient();
if (!client) {
    throw new Error('Unable to obtain language client!');
}

setup(client, getDocumentUri(wrapper)); // fonction setup du fichier setup.ts

```

Vous trouverez un exemple de communication entre le client et le serveur du point de vue du client dans le fichier `setup.ts` (lignes 101 et 105).

Côté serveur, nous devons modifier la fonction `src/language/main-browser.ts` en ajoutant ce code à la fin du fichier :

```ts
function getModelFromUri(uri: string): <VotreConceptRacineDepuisLeVisiteur> | undefined {
    const document = shared.workspace.LangiumDocuments.getDocument(URI.parse(uri));
    if(document && document.diagnostics === undefined || document?.diagnostics?.filter((i) => i.severity === 1).length === 0) {
        return document.parseResult.value as <VotreConceptRacineDepuisLeVisiteur>;
    }
    return undefined;
}

connection.onNotification("custom/hello", (uri: string) => connection.sendNotification("custom/hello", "World"));

```

Ici, nous écoutons une notification avec la méthode `custom/hello`. Lorsqu'elle est reçue, nous envoyons `"World"` au client sur la même méthode.
Le client affichera `Hello World!` dans la console.
Pour votre propre code, vous pouvez remplacer `"World"` par un appel à votre visiteur.
La méthode `getModelFromUri` permet, à partir de l'URI d'un document, de récupérer votre concept racine ou `undefined` si le programme n'est pas valide.
Même si elle n'est pas utilisée dans cet exemple, vous pouvez l'utiliser pour votre propre code.

Enfin, vous pouvez exécuter `npm run serve` pour lancer votre architecture serveur/client, puis vous rendre sur l'URL affichée pour tester votre application.

### Compilation :

Puisque l'objectif de ce TP est de pouvoir programmer un petit robot à quatre roues à l'aide de votre langage, vous devrez pouvoir compiler votre code vers quelque chose que le robot peut comprendre — dans ce cas, le robot utilise une carte Arduino, programmable à l'aide d'un [sous-ensemble de C](https://www.arduino.cc/reference/en/). Vous devrez écrire un compilateur qui génère du code Arduino à partir du modèle défini.

Pour tester votre compilateur, vous aurez besoin de l'[IDE Arduino](https://www.arduino.cc/en/software). Dans un premier temps, vous n'aurez pas besoin du robot et vérifierez simplement que le code généré est valide (action *Verify* dans l'IDE Arduino).
Lorsque votre générateur produit des programmes Arduino valides, demandez le robot à votre enseignant pour vérifier le comportement (correct ou non).

Dans la même logique qu'un interpréteur, un compilateur peut également être implémenté à l'aide du patron visiteur — mais au lieu de simuler directement le comportement, vous générerez le code Arduino représentant ce comportement.

Comme précédemment, vous pouvez placer votre visiteur dans le dossier `semantics`. Vous pourrez ensuite utiliser votre compilateur en ajoutant une nouvelle commande à l'interface en ligne de commande (*CLI*) fournie par Langium, qui sera le point d'entrée à partir duquel vous appellerez le reste de vos fonctions. L'enregistrement de nouvelles commandes se fait dans `src/cli/main.ts` ; une fois cela fait, vous devriez pouvoir appeler `./bin/cli.js compile <source>` (ou `node ./bin/cli.js compile <source>`) dans votre terminal pour générer le code Arduino correspondant au programme source passé en argument.

Pour comprendre comment appeler la sémantique depuis la ligne de commande, nous vous proposons de créer d'abord une action `parseAndValidate`.
La description de l'action `parseAndValidate` est disponible [ici](https://langium.org/docs/learn/minilogo/customizing_cli/) ([archive](https://web.archive.org/web/20240916195444/https://langium.org/docs/learn/minilogo/customizing_cli/)).
Ensuite, vous pourrez appeler votre visiteur dans une action `generate`.

Vous trouverez dans le dossier `Compiler` un exemple de code pour contrôler le robot.
La structure globale de ce programme ne nécessitera pas beaucoup de modifications.
Si vous voulez des détails sur les actions possibles, allez voir la définition de la fonction `demoAction` utilisée dans l'exemple : elle utilise la plupart des mouvements possibles.

> Vous pouvez la trouver dans la bibliothèque `MotorWheel`, dans le fichier `Omni4WD.cpp`.

> [!WARNING]
> Ce robot nécessite des bibliothèques non classiques, vous devrez les ajouter.
> Copiez les dossiers situés dans `compiler/Arduino Example/lib/` vers le dossier `libraries` de votre IDE Arduino.

## Problèmes connus

### Pas de configuration d'exécution lors de la tentative de génération de la grammaire Langium depuis Xtext

**Avez-vous installé le plugin Eclipse ?**

**Avez-vous ajouté le plugin à votre projet Xtext ?**

**Avez-vous modifié le fichier `.mwe2` ?**

Si la réponse est oui à toutes ces questions, alors vous devez désinstaller le MWE2 SDK et le réinstaller.
Pour cela :

* Allez dans *Help* → *About Eclipse IDE*
* Cliquez sur *Installation Details*
* Recherchez *MWE2 Language SDK* et désinstallez-le
* Confirmez les différentes étapes jusqu'au redémarrage d'Eclipse
* Allez dans *Help* → *Install New Software…*
* Dans *Work with*, choisissez `2024-12 - [https://download.eclipse.org/releases/2024-12](https://download.eclipse.org/releases/2024-12)`
* Recherchez *MWE SDK* et installez-le
* Confirmez les différentes étapes jusqu'au redémarrage d'Eclipse
Ensuite, cela devrait fonctionner.

### Certaines règles de grammaire ne sont pas générées dans ma grammaire Xtext

Lors de la création du projet Xtext, au moment de choisir votre métamodèle, veillez à sélectionner correctement votre concept racine dans la liste déroulante.

### Les commentaires de la grammaire Langium générée ne fonctionnent pas

Le plugin Xtext vers Langium semble mal générer les règles de commentaires.
Pour corriger cela, supprimez celles générées par le plugin dans votre fichier de terminaux Langium (`SL_COMMENT` et `ML_COMMENT`) et remplacez-les par ce qui suit :

```
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;

```

### Dans Langium, mes références croisées ne fonctionnent pas même si la grammaire semble correcte

Cela peut être lié à la façon dont Langium résout les références croisées (l'étape de *linking*).
Par défaut, un élément nommé (instance d'un concept possédant un attribut `name`) est visible par tous les éléments qui sont des enfants (transitifs) de son conteneur.
S'il y a un élément intermédiaire entre `A` et les éléments depuis lesquels vous voulez que `A` soit accessible, fusionnez alors le concept de `A` et son conteneur.

### Le visiteur `langium-visitor` est introuvable

Cette erreur ne se produit que sur les ordinateurs Windows.
Pour résoudre le problème, installez `langium-visitor` globalement :

```bash
npm i -g langium-visitor

```