---
title: Installation und Anmeldung
description: Skill Trainer aus GitHub Releases installieren oder aus dem Repository starten und Cursor, OpenAI (ChatGPT-Abo oder API-Schlüssel), Anthropic Claude oder OpenAI-kompatible Endpunkte verbinden.
section: Start
order: 20
---

Skill Trainer läuft als Electron-Desktop-App. Du installierst sie entweder aus einem [GitHub Release](https://github.com/frankhildebrandt/skill-trainer/releases) oder startest sie aus dem Repository. Als Inference-Anbieter wählst du Cursor, OpenAI mit ChatGPT-Abo (Codex App Server) oder API-Schlüssel, Anthropic Claude mit API-Schlüssel oder einen OpenAI-kompatiblen API-Endpunkt. Anmeldung beziehungsweise API-Schlüssel und verfügbare Modelle richten sich nach dem gewählten Anbieter.

Für Projektkopien braucht die App in jedem Fall **Git** und `tar` im `PATH`. Vorhandene `node_modules`-, `.venv`- und `venv`-Ordner kopiert sie unter macOS als APFS-Clone (`cp -cR`), unter Linux mit Reflink, wo das Dateisystem es kann (`cp -a --reflink=auto`). Klappt das nicht oder gibt es diesen Weg nicht, kopiert sie die Dateien normal. Die Kopie ist immer eigenständig und nie ein Link auf dein Original.

## Plattformen

| System | Installer | Status |
| --- | --- | --- |
| macOS (Apple Silicon und Intel) | `.dmg`, `.zip` | gebaut und getestet |
| Linux x64 | `.AppImage` | gebaut, nicht getestet |
| Windows x64 | `-setup.exe` (NSIS) | gebaut, nicht getestet |

Unter Windows gelten derzeit diese Einschränkungen:

- Ein vom Agenten geschriebenes Testskript `.skill-trainer/checks/run.sh` läuft mit `sh`. Dafür muss eine POSIX-Shell wie die aus Git for Windows im `PATH` liegen.
- Prüfbefehle laufen in der Windows-Standardshell. Zeitlimit und Abbruch beenden den gestarteten Befehl, aber nicht sicher alle seine Hintergrundprozesse.
- Die App sucht Codex als `codex.exe`. Bei einer npm-Installation setzt du `CODEX_APP_SERVER_BIN` auf den vollständigen Pfad zur ausführbaren Datei.
- Bash-Befehle von Anthropic Claude laufen ohne Sandbox, weil das Claude Agent SDK unter Windows keine hat.
- Die Umgebung der Login-Shell wird nicht geladen; siehe [Umgebung der installierten App](#umgebung-der-installierten-app).

## Installation aus GitHub Releases

Lade auf der [Release-Seite](https://github.com/frankhildebrandt/skill-trainer/releases) die Datei für dein System herunter. Die Builds sind derzeit nicht signiert. Dein Betriebssystem warnt deshalb beim ersten Start. Updates gibt es nicht automatisch: Lade für eine neue Version den neuen Installer von der Release-Seite und installiere ihn über die alte Version. Einstellungen und Sitzungen bleiben dabei erhalten.

### macOS

Nimm `skill-trainer-<Version>-mac-arm64.dmg` für Apple Silicon oder `…-mac-x64.dmg` für Intel-Macs. Öffne das Image und ziehe **Skill Trainer** in den Ordner **Programme**.

Beim ersten Start meldet macOS, dass der Entwickler nicht verifiziert werden kann. Öffne dann **Systemeinstellungen → Datenschutz & Sicherheit** und klicke bei Skill Trainer auf **Dennoch öffnen**. Unter älteren macOS-Versionen reicht ein Rechtsklick auf die App und **Öffnen**. Alternativ entfernst du im Terminal die Quarantäne-Markierung:

```bash
xattr -dr com.apple.quarantine "/Applications/Skill Trainer.app"
```

### Linux

Mache die AppImage-Datei ausführbar und starte sie:

```bash
chmod +x skill-trainer-<Version>-linux-x86_64.AppImage
./skill-trainer-<Version>-linux-x86_64.AppImage
```

Manche Distributionen brauchen für AppImages zusätzlich FUSE 2, zum Beispiel das Paket `libfuse2`.

### Windows

Starte `skill-trainer-<Version>-win-x64-setup.exe`. Microsoft Defender SmartScreen warnt vor unbekannten Apps. Klicke auf **Weitere Informationen** und dann auf **Trotzdem ausführen**.

### Umgebung der installierten App

Aus Finder, Dock, Startmenü oder Desktop-Starter gestartet, erbt die App nicht die Umgebung deines Terminals. Das betrifft vor allem den `PATH` und API-Schlüssel wie `OPENAI_API_KEY` oder `ANTHROPIC_API_KEY`. Unter macOS und Linux startet die App deshalb beim Start einmal deine Login-Shell (`$SHELL -ilc`) und übernimmt deren Umgebung: Die `PATH`-Einträge der Shell kommen vor die bisherigen, fehlende Variablen werden ergänzt, bereits gesetzte Variablen überschreibt sie nicht. So finden Prüfbefehle wie `npm test` das in `~/.zshrc` oder `~/.profile` eingerichtete `npm`, und Anbieter sehen dort exportierte Schlüssel. Antwortet die Shell nicht innerhalb von 5 Sekunden oder schlägt sie fehl, startet die App mit ihrer bisherigen Umgebung und schreibt eine Zeile ins Log.

Unter Windows oder wenn Variablen nur in einer bestimmten Terminalsitzung gesetzt sind, starte die App aus einem Terminal, in dem `PATH` und Schlüssel gesetzt sind, unter macOS zum Beispiel so:

```bash
"/Applications/Skill Trainer.app/Contents/MacOS/Skill Trainer"
```

Codex findet die App auch in `~/.local/bin`, `/opt/homebrew/bin` und `/usr/local/bin` oder über `CODEX_APP_SERVER_BIN`.

## Aus dem Quellcode starten

Zum Start aus dem Repository benötigst du **Node.js ab Version 22.23.4**, npm und Git. Führe im Hauptverzeichnis aus:

```bash
npm install
npm test
npm run dev
```

`npm run dev` baut und öffnet die App im Entwicklungsmodus. `npm run build` erstellt den App-Build, `npm run pack` daraus eine unsignierte, entpackte App unter `release/`, und `npm run dist` erzeugt den Installer für das aktuelle System. Mehr zu Builds und Releases steht in [`CONTRIBUTING.md`](https://github.com/frankhildebrandt/skill-trainer/blob/main/CONTRIBUTING.md).

Falls Electron nicht heruntergeladen wurde und das Fenster deshalb nicht startet:

```bash
node node_modules/electron/install.js
npm run dev
```

## Mit Cursor verbinden

Cursor ist als Verbindung voreingestellt. Klicke im App-Fenster oben oder auf der [Einstellungsseite](/docs/einstellungen/#anbieter-und-anmeldung) bei der Verbindung **Cursor** auf **Anmelden**. Das Cursor-SDK öffnet den Browser für die Anmeldung. Danach zeigt die App deinen Anmeldestatus und lädt die verfügbaren Modelle. Die vom SDK gespeicherten Anmeldedaten liegen unter `~/.cursor/sdk/auth.json`.

Alternativ kannst du `CURSOR_API_KEY` in der Umgebung setzen, aus der du die App startest. Die Statusanzeige zeigt dann **API-Key**. Trage den Schlüssel weder in den Trainingsauftrag noch in einen Skill ein.

Die Modellaufrufe werden über deine Cursor-Nutzung abgerechnet.

## Mit Codex App Server verbinden

Installiere die [Codex CLI](https://learn.chatgpt.com/docs/cli) ab Version **0.166.0** und melde dich an:

```bash
npm install -g @openai/codex
codex login
codex login status
```

`codex` muss für den Prozess verfügbar sein, der Skill Trainer startet. Die App sucht im `PATH` und in üblichen Installationsverzeichnissen; mit `CODEX_APP_SERVER_BIN` kannst du den vollständigen Pfad zur ausführbaren Datei vorgeben. Lege dann auf der [Einstellungsseite](/docs/einstellungen/#anbieter-und-anmeldung) eine Verbindung **OpenAI** an, wähle bei ihr **Anmeldung bei OpenAI → ChatGPT-Abo (Codex App Server)** und im Trainingsformular diese Verbindung. Die App übernimmt die vorhandene Codex-Anmeldung und lädt den Modellkatalog des App Servers. Du kannst dich auch über **Anmelden** in der App verbinden; **Testen** prüft Anmeldung und Modellliste. Die [offizielle OpenAI-Dokumentation zur Authentifizierung](https://learn.chatgpt.com/docs/auth) erklärt die verfügbaren Anmeldearten.

Skill Trainer startet den App Server selbst als lokalen Unterprozess und kommuniziert über `stdio`. Du musst keinen Server und keinen Port einrichten. Die gewählte Codex-Anmeldung bestimmt den Modellzugang und die Abrechnung.

Die Verbindungswahl gilt pro Trainings-Tab und Rolle für Training, Optimierer, Entwürfe, Skill-Analyse und Testskripterstellung. Die Kopfzeile zeigt den Anbieter des aktiven Tabs und bei Cursor oder Codex dessen Anmeldestatus. Bei einem Wechsel wählst du Modelle aus der Liste der neuen Verbindung. Ältere gespeicherte Einstellungen verwenden weiterhin Cursor.

Edit- und Laufbudgets sind Grenzen der App; sie sind kein Geld- oder Tokenbudget.

## Mit Anthropic Claude verbinden

Erstelle in der [Claude Console](https://platform.claude.com) einen API-Schlüssel und setze ihn als `ANTHROPIC_API_KEY`, etwa in `~/.zshrc`, damit ihn auch die aus dem Dock gestartete App findet (siehe [Umgebung der installierten App](#umgebung-der-installierten-app)). Lege dann auf der Einstellungsseite eine Verbindung **Anthropic Claude** an und wähle sie im Trainingsformular. Den Variablennamen kannst du bei der Verbindung ändern, zum Beispiel auf `WORK_ANTHROPIC_KEY`; ein leeres Feld steht für `ANTHROPIC_API_KEY`. Die App bringt das Claude Agent SDK samt Claude-Code-Programm mit; eine eigene Installation von Claude Code ist nicht nötig.

Eine Anmeldung über **Anmelden** gibt es hier nicht. Anthropic erlaubt Drittanbieter-Apps nicht, die claude.ai-Anmeldung oder Kontingente eines Claude-Abos wie Pro oder Max anzubieten. Skill Trainer verwendet deshalb nur den API-Schlüssel, auch wenn du auf demselben Rechner in Claude Code angemeldet bist, und bricht einen Lauf ab, falls die Sitzung eine andere Anmeldung meldet. Die API rechnet pro Token ab; jeder Trainingslauf, jeder Gate-Lauf und jeder Optimiereraufruf verursacht Kosten über deinen Console-Account. Hintergrund und technische Umsetzung: [Warum kein Claude-Abo?](/docs/anbieter-und-abrechnung/#warum-kein-claude-abo)

## OpenAI, OpenRouter oder lokale Server verwenden

Lege auf der Einstellungsseite eine Verbindung zum Anbieter an, für die OpenAI-API **OpenAI** mit **Anmeldung bei OpenAI → API-Schlüssel**, und wähle sie im Trainingsformular. OpenAI und OpenRouter verwenden standardmäßig die Umgebungsvariablen `OPENAI_API_KEY` beziehungsweise `OPENROUTER_API_KEY`. Setze den Schlüssel in der Umgebung, aus der du `npm run dev` oder die [installierte App](#umgebung-der-installierten-app) startest. In der Verbindung steht nur der Variablenname; Schlüsselwerte werden nicht in Einstellungen oder Sitzungsdateien gespeichert.

Bei Ollama, MLX und LM Studio starte zuerst den jeweiligen lokalen Server und lade ein Modell mit Tool-Calling-Unterstützung. Die App setzt passende lokale API-Basis-URLs ein, die du anpassen kannst. Bei einem Server ohne Anmeldung bleibt das Feld für die Schlüsselvariable leer. Trage in Zielmodell und Optimierer die Modell-ID des Servers ein oder wähle aus dessen Modellliste.

Für diese API-Endpunkte ist keine Browser-Anmeldung über die Kopfzeile nötig. Sie verwenden die eingestellte Schlüsselvariable oder bei lokalen Servern einen Zugang ohne Schlüssel. Alle URL-Vorgaben und Optionen stehen unter [Einstellungen](/docs/einstellungen/#anbieter-und-api-endpunkt).

## Projekt vorbereiten

Für Fine-Tuning brauchst du einen konkreten Projektordner und einen Test, der die noch offene Aufgabe erkennt. Installiere die Abhängigkeiten des Projekts und prüfe, ob der gewünschte Testbefehl dort ausführbar ist. Der Ausgangstest muss fehlschlagen, weil die Aufgabe noch nicht erfüllt ist.

Für Vortraining oder Create Skill ohne anschließendes Fine-Tuning reichen ein Skill beziehungsweise ein neuer Zielordner, eine Beschreibung und der Projektordner. Der Entwurf liest diese Codebase, bevor er den Skill schreibt. Ein Prüfbefehl wird dann nicht benötigt.

Weiter mit [Dein erster Lauf](/docs/erster-lauf/) oder der [Workflow-Auswahl](/docs/workflows/).
