# Changelog

Alle nennenswerten Änderungen an Skill Trainer stehen in dieser Datei. Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionsnummern folgen [Semantic Versioning](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

- **Projekt-Metadatei** `.skill-trainer/project.yaml`: legt Skill-Quellen, die `skill://`-URIs eines MCP-Servers (SEP-2640), Projekt-Defaults, Einstellungen je Skill und Szenarien mit Auftrag und Prüfung fest. Das Format steht als JSON-Schema für Editoren bereit.
- **Projektansicht** im neuen Tab **Projekt**: alle Skills eines Projekts mit Szenarien und Trainingsstand; **Trainieren** und **Nachtrainieren** öffnen ein Training mit ausgefülltem Formular. **Metadatei anlegen** und **Im Projekt speichern** schreiben die Metadatei aus der App.
- **Trainingsstand** `.skill-trainer/state.json`: letztes Ergebnis je Szenario. Die Übersicht erkennt daran untrainierte, aktuelle und veraltete Szenarien und nennt, ob Skill, Auftrag, Prüfung oder Ziel geändert wurden.
- Getrennte Anbieter für Zielmodell und Optimierer: Jede Rolle hat im Formular eigenen Anbieter, eigene Modellliste und eigenen Anmeldestatus. Der Optimierer übernimmt standardmäßig den Anbieter des Zielmodells (**Wie Zielmodell**). So kann ein starkes Modell, etwa über Anthropic oder Codex, einen Skill für ein kleineres Zielmodell über OpenRouter, Ollama oder LM Studio optimieren. Die Kopfzeile zeigt beide Anbieter, wenn sie sich unterscheiden, und der Bericht sowie `summary.json` nennen Anbieter und Modell beider Rollen.
- **Einstellungsseite**, erreichbar über das Zahnrad in der Kopfzeile und das App-Menü (`⌘,` beziehungsweise `Strg+,`), mit drei Bereichen:
  - **Anbieter & Anmeldung:** Verbindungen anlegen, umbenennen, bearbeiten, testen (Anmeldestatus und Modellliste) und löschen, Cursor- und Codex-Anmeldung, pro Anbieter ein Hinweis, ob er per Abo oder pro Token abrechnet, und bei Anthropic der Hinweis, warum kein Claude-Abo möglich ist.
  - **Trainings-Vorgaben:** Schritte, Batch, Gate-Wiederholungen, Parallelität, Lernrate, Budgets, Laufbudget und Zeitlimits.
  - **Allgemein:** Sprache der Oberfläche.
- Löschen einer Verbindung, die offene Tabs nutzen: Die Rückfrage nennt die betroffenen Tabs und Rollen und stellt sie auf eine gewählte Ersatz-Verbindung um; bei einem anderen Anbieter wird das Modell zurückgesetzt. Die letzte Verbindung bleibt.
- Bereich **Erweitert** im Trainingsformular für Abweichungen eines Tabs von den Trainings-Vorgaben. Sie stehen in `settings.json` unter `tab.overrides`; ein Wert gleich der Vorgabe ist keine Abweichung. **Auf Vorgaben zurücksetzen** entfernt alle Abweichungen.
- Feldhilfen für Verbindungen, Trainings-Vorgaben und **Erweitert**, in allen sechs Sprachen. Glossar-Einträge **Verbindung**, **Trainings-Vorgaben** und **Abweichung**.
- Doku-Seite **Für welches Modell trainiere ich?** zum Muster „starker Optimierer, schwächeres Zielmodell“, mit Beispiel und dem Hinweis, dass das Zielmodell Tool Calling können muss. Das Glossar erklärt **Tool Calling**.

### Geändert

- Das Trainingsformular ist kürzer: Pro Rolle wählst du nur noch eine Verbindung und das Modell; **Verbindung bearbeiten** öffnet die Einstellungsseite. Basis-URL, Schlüssel-Variable und Anmeldung bei OpenAI stehen nur noch dort. Trainingswerte und **Gate auf leerem Repository** liegen im eingeklappten Bereich **Erweitert**.
- Das Formular des sichtbaren Tabs schreibt seine Trainingswerte nicht mehr in die Vorgaben. `settings.json` bleibt Version 2; Dateien ohne `overrides` laden unverändert, der Tab folgt dann allen Vorgaben.
- Szenarien aus der Projekt-Metadatei übernehmen ihre Trainingswerte als Abweichungen des neuen Tabs.
- Zielmodell und Optimierer nutzen nicht mehr zwingend dieselbe Anbieter-Verbindung. `request.json` und `settings.json` behalten ihr Format; bestehende Einstellungen und Sitzungen laden unverändert.

## [0.1.0] - 2026-11-28

### Hinzugefügt

- Verbrauchsanzeige: Jeder Anbieter meldet die Tokens pro Lauf, Anthropic und OpenRouter auch den Betrag. Der Verlauf zeigt sie pro Lauf, das Sitzungspanel live als Summe, der Bericht getrennt nach Zielmodell und Optimierer. `summary.json` speichert Summen und Läufe. Ohne Angabe des Anbieters erscheinen nur Tokens, bei Abo-Anbietern (Codex, Cursor) nie ein Betrag.
- Anbieter **Anthropic Claude** über das Claude Agent SDK, nur mit API-Schlüssel (`ANTHROPIC_API_KEY`, Variablenname anpassbar). Eine Anmeldung mit Claude-Abo gibt es nicht, weil Anthropic sie Drittanbieter-Apps nicht erlaubt; die App erzwingt die Anmeldung per Schlüssel und bricht andernfalls ab. Im leeren Gate erhält Claude nur die eingeschränkten Dateiwerkzeuge der App.
- Die installierte App übernimmt unter macOS und Linux beim Start die Umgebung der Login-Shell (`PATH` und fehlende Variablen wie API-Schlüssel), auch wenn sie aus Finder, Dock oder einem Desktop-Menü gestartet wird.
- Installer für macOS (dmg und zip, Apple Silicon und Intel), Linux (AppImage) und Windows (NSIS) über electron-builder, dazu `npm run pack` und `npm run dist`.
- Release-Workflow: Ein Tag `vX.Y.Z` baut alle Installer und legt einen Entwurf für ein GitHub Release an. Signatur und Notarisierung laufen, sobald die Zugangsdaten als Repository-Secrets hinterlegt sind.
- CI für Lint, Typecheck, Tests und Build auf Ubuntu und macOS, ESLint mit typescript-eslint und React-Hooks-Regeln, MIT-Lizenz.
- `CONTRIBUTING.md` mit Entwicklungsablauf und Release-Schritten.
- Issue-Vorlagen für Fehler und Wünsche, eine Pull-Request-Vorlage und Repository-Labels für Anbieter, Bereiche und Plattformen.
- Doku-Seite **Anbieter & Abrechnung**: welcher Anbieter mit Abo und welcher pro Token läuft, warum Claude nur mit API-Schlüssel geht und wie die App das erzwingt.
- **Glossar** der Begriffe aus Formular und Bericht in der Dokumentation.
- Fragezeichen mit Tooltip an den erklärungsbedürftigen Formularfeldern; ein Klick öffnet den passenden Glossar-Eintrag.

### Geändert

- Der Hinweis beim Anbieter Anthropic Claude erklärt ausführlicher, warum kein Claude-Abo möglich ist, und verlinkt die Dokumentation.
- Die Einstellungen trennen app-weite Anbieter-Verbindungen, Trainings-Vorgaben und den Auftrag des Tabs. Zielmodell und Optimierer verweisen je auf eine Verbindung und ein Modell; vorerst nutzen beide dieselbe. Basis-URL und Schlüssel-Variable gelten damit in allen Tabs. `settings.json` und `request.json` tragen eine Versionsnummer; ältere Fassungen werden beim Laden migriert, bestehende Sitzungen bleiben lesbar.
- Das README ist jetzt ein kompakter englischer Einstieg mit Badges; die Details stehen in der Dokumentation. Diese beschreibt zusätzlich Oberflächensprachen, Wiederholungen bei OpenAI-kompatiblen Endpunkten und den Bezug zu SkillOpt.
- Die Produktseite nennt alle Anbieter, das gepaarte Gate und die Installer und liest ihre Versionsangabe aus `package.json`.
- OpenAI erscheint in der Anbieterwahl einmal, mit der Wahl zwischen ChatGPT-Abo (Codex App Server) und API-Schlüssel. Gespeicherte Einstellungen laden unverändert.
- Der Packaging-Schritt prüft auch das Claude-Code-Programm des Claude Agent SDK für Zielplattform und Architektur.
- Electron, electron-vite, Vite und Vitest aktualisiert; eine gemeinsame Node.js-Version für App, Dokumentation und CI.
- Das Gate vergleicht gepaart und lexikografisch: Kandidat und frisch neu gemessene bisherige Fassung laufen beide; zuerst zählen erfolgreiche Prüfungen, erst bei Gleichstand weniger Werkzeugaufrufe.
- Training stoppt vor dem Fine-Tuning, wenn schon eine frische Projektkopie die Prüfung besteht.
- Modelllimits lassen nur den betroffenen Lauf scheitern, nicht die ganze Sitzung.
- Neufassungen der `SKILL.md` zählen gegen das Edit-Budget; Edits, die den Skill leeren würden, werden übersprungen.
- Abhängigkeitsordner (`node_modules`, `.venv`, `venv`) werden auch ohne APFS-Clone kopiert: unter Linux per Reflink, sonst als normale Kopie.

### Behoben

- Vom Agenten geänderte oder gelöschte Tests werden vor jeder Bewertung wiederhergestellt; Kopien nach einem Zeitlimit bleiben zur Untersuchung erhalten.
- Verworfene Läufe räumen ihren Laufordner und Agent-Speicher auf.
- Codex behält das Ausführungsrecht von Dateien.
- `zod` ist als Abhängigkeit deklariert, damit das Cursor-SDK auch in der gepackten App lädt.

### Sicherheit

- Prüfbefehle und Agent-Shell laufen ohne Zugangsdaten in der Umgebung und in einer eigenen Prozessgruppe.
- Git-Aufrufe des Trainers ignorieren vom Modell geschriebene fsmonitor-, Hook- und Diff-Konfiguration.
- Ein gemeinsamer, gehärteter Pfadauflöser für alle Dateiwerkzeuge der Modelle; keine Prüfskripte über Symlinks des Agenten.
- Modell-Grep läuft in einem Worker mit Zeitbudget.
- Anbieter-Endpunkte und Namen von Schlüsselvariablen werden geprüft; IPC prüft den Absender und öffnet nur vom Backend gemeldete Ordner.
- Beide App-Fenster sind gehärtet, der Produktions-Build hat eine Content Security Policy.

[Unreleased]: https://github.com/frankhildebrandt/skill-trainer/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/frankhildebrandt/skill-trainer/releases/tag/v0.1.0
