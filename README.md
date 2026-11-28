<img src="assets/icon.svg" width="64" height="64" alt="">

# Skill Trainer

Die [Produktseite mit Dokumentation](https://frankhildebrandt.github.io/skill-trainer/) wird mit Astro gebaut. Der Quellcode liegt unter [`docs/`](docs/README.md). Mit Node.js ab 22.23.4 lokal starten:

```bash
npm ci --prefix docs
npm run docs:dev
```

Die Startseite stellt die App mit Screenshots vor. Unter `/skill-trainer/docs/` folgen Einstieg, Workflows, Prüfung, Ergebnisse und eine vollständige Referenz aller Einstellungen und Schalter. `npm run docs:check` prüft die Astro-Dateien; `npm run docs:build` baut die statische Website und prüft ihre internen Links. GitHub Actions prüft Website-Änderungen in Pull Requests und veröffentlicht sie nach einem Push auf `main` automatisch auf GitHub Pages.

Trainiert eine `SKILL.md` gegen einen Projektordner und einen Auftrag. Als Inference-Anbieter stehen Cursor über das Cursor-SDK, OpenAI (ChatGPT-Abo über den lokalen Codex App Server oder API-Schlüssel), Anthropic Claude über das Claude Agent SDK mit API-Schlüssel sowie OpenRouter und OpenAI-kompatible Endpunkte zur Auswahl. Die Electron-App verwendet den konfigurierten Modellzugang des gewählten Anbieters.

Das Fine-Tuning folgt [SkillOpt](https://microsoft.github.io/SkillOpt/) von Microsoft Research: der Skill-Ordner ist der trainierbare Zustand, das Modell bleibt fest. Der Optimierer kann die gesamte `SKILL.md` umschreiben, Frontmatter ändern und Referenzen oder Skripte anlegen, ändern und löschen. Eine Fine-Tuning-Fassung wird nur behalten, wenn sie im gepaarten Gate gegen die frisch neu gemessene bisherige Fassung auf dem Hauptauftrag strikt besser abschneidet. Gleichstand zählt als Ablehnung.

## Anbieter und lokale Modelle

Im Formular gilt der **Inference-Anbieter** pro Trainings-Tab für Zielmodell, Optimierer, Entwürfe, „Mit Modell füllen“ und die Erstellung des Testskripts. Cursor bleibt die Voreinstellung. Die Kopfzeile zeigt den Anbieter des aktiven Tabs; die Browser-Anmeldung gehört zu Cursor beziehungsweise Codex. OpenAI-kompatible Endpunkte verwenden ihre eigene Schlüsselkonfiguration.

- **OpenAI:** ein Eintrag, darunter die Wahl **Anmeldung bei OpenAI**:
  - **ChatGPT-Abo (Codex App Server):** lokaler `codex app-server` mit vorhandener Codex-Anmeldung; Einrichtung unten unter **Start**.
  - **API-Schlüssel:** `https://api.openai.com/v1`, Schlüssel aus `OPENAI_API_KEY`.
- **Anthropic Claude:** Claude Agent SDK, nur mit API-Schlüssel aus `ANTHROPIC_API_KEY` (Variablenname anpassbar); Details unten.
- **OpenRouter:** `https://openrouter.ai/api/v1`, Schlüssel aus `OPENROUTER_API_KEY`.
- **Ollama:** `http://localhost:11434/v1` (Server mit `ollama serve` starten).
- **MLX:** `http://localhost:8080/v1` (zum Beispiel `mlx_lm.server --model <Modell-ID>`).
- **LM Studio:** `http://localhost:1234/v1` (Modell laden und lokalen Server starten).
- **OpenAI-kompatibel:** frei wählbare API-Basis-URL, einschließlich eigener Proxy-Pfade.

Für OpenAI-kompatible Endpunkte sind Basis-URL und Name der Schlüssel-Umgebungsvariable anpassbar. Die URL enthält das API-Präfix wie `/v1`, ohne `/chat/completions`. Setze benötigte Schlüssel vor dem App-Start in der Umgebung des App-Prozesses. Bei lokalen Servern ohne Anmeldung bleibt das Variablenfeld leer. Gespeichert werden nur URL und Variablenname, keine Schlüsselwerte.

Bei Cursor stammt die Modellliste aus dem SDK, bei Codex aus `model/list` des App Servers. OpenAI-kompatible Endpunkte laden sie über `GET /models`; dort kannst du Modell-IDs auch direkt eingeben, falls ein Endpunkt keine Modellliste anbietet. Ein Anbieterwechsel setzt die bisherigen Modell-IDs zurück; wähle Zielmodell und Optimierer aus der neuen Liste oder trage die passende ID ein.

### Anthropic Claude

Anthropic Claude läuft über das [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) und ausschließlich mit einem API-Schlüssel aus der [Claude Console](https://platform.claude.com). Eine Anmeldung mit einem Claude-Abo wie Pro oder Max gibt es nicht, weil Anthropic Drittanbieter-Apps nicht erlaubt, die claude.ai-Anmeldung oder Abo-Kontingente anzubieten. Die Nutzung wird pro Token über die API abgerechnet: Trainingsläufe, Gate, Optimierer, Testskripte und „Mit Modell füllen“ kosten jeweils Geld. Zur Auswahl stehen Claude Opus 5.5 (Voreinstellung), Sonnet 5.5, Haiku 5.5 und Fable 5.2; andere Modell-IDs lassen sich direkt eintragen.

Die App erzwingt die Anmeldung per Schlüssel: Der Claude-Prozess bekommt eine eigene Umgebung, in der der Schlüssel die einzige Zugangsangabe ist, und einen leeren Konfigurationsordner, sodass keine gespeicherte Anmeldung greifen kann. Meldet die Sitzung eine andere Anmeldequelle als `ANTHROPIC_API_KEY`, bricht der Lauf mit einer Fehlermeldung ab. Einstellungen, Hooks, Skills, Plugins und MCP-Server aus `~/.claude` oder dem Projekt lädt die App nicht und speichert keine Claude-Sitzungen; eine vorhandene `CLAUDE.md` stellt sie bei Projektläufen dem Auftrag voran. Web-Werkzeuge sind abgeschaltet. Trainingsläufe haben Bash und die Werkzeuge zum Lesen, Schreiben, Bearbeiten und Suchen; die Dateiwerkzeuge bleiben in der Laufkopie. Bash läuft, wo das SDK eine Sandbox hat (macOS, Linux mit bubblewrap), in dieser Sandbox und schreibt nur in die Kopie und den Temp-Ordner; die Umgebung von Bash enthält keine Zugangsdaten. Im leeren Gate gibt es weder Shell noch eingebaute Werkzeuge, nur die eingeschränkten Dateiwerkzeuge der App. Entwürfe dürfen das Projekt nur lesen; Optimierung und Formularanalyse laufen ohne Werkzeuge. Erreicht ein Lauf 100 Modellrunden, zählt nur dieser Lauf als fehlgeschlagen; ein abgelehnter Schlüssel, ein unbekanntes Modell oder ein Ausführungsfehler beendet die Sitzung.

### OpenAI-kompatible Endpunkte

Die OpenAI-kompatible Anbindung verwendet [Chat Completions mit Function Calling](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create). Trainingsläufe haben Werkzeuge zum Lesen, Auflisten, Schreiben und Löschen von Dateien und in Projektkopien zum Ausführen von Shell-Befehlen. Im leeren Gate entfällt die Shell. Entwürfe dürfen das Projekt nur lesen; Optimierung und Formularanalyse erhalten ohne Projektanalyse keine Werkzeuge. Das gewählte Modell und der Server müssen Tool Calling unterstützen, damit der Agent die Codebase lesen und bearbeiten kann. Das gilt auch für [Ollama](https://docs.ollama.com/api/openai-compatibility), [MLX-LM](https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/server.py) und [LM Studio](https://lmstudio.ai/docs/developer/openai-compat). Antworten werden nach jeder abgeschlossenen Modellrunde angezeigt. Ratenlimits (HTTP 429), Serverfehler (5xx) und Netzwerkfehler wiederholt die App bis zu dreimal mit wachsender Wartezeit und beachtet `Retry-After`. Erreicht ein Agent-Lauf ein Modelllimit, also 100 Modellrunden, eine abgeschnittene oder leere Antwort oder ein volles Kontextfenster, zählt nur dieser Lauf als fehlgeschlagen; der Grund steht im Lauf. Anmelde- und Konfigurationsfehler wie HTTP 401, 403 oder 404 sowie Anbieterfehler, die nach den Wiederholungen bestehen bleiben, beenden die Sitzung mit einer Fehlermeldung.

## Workflows und Budgets

- **Fine-Tuning:** Einen vorhandenen Skill anhand von Trainingsläufen verbessern und jede Änderung durch das Gate prüfen.
- **Vortraining:** Einen vorhandenen Skill nach einer Beschreibung neu aufbauen oder erweitern, einschließlich seiner Referenzen und Skripte. Optional startet anschließend das Fine-Tuning mit dem Entwurf als Baseline.
- **Create Skill:** Name, Beschreibung und einen neuen Zielordner angeben. Der Optimierer erstellt eine `SKILL.md` mit Frontmatter und die benötigten Begleitdateien. Auch hier kann direkt Fine-Tuning folgen.

Ohne „Anschließend Fine-Tuning“ brauchen Vortraining und Create Skill keinen Trainingsauftrag oder Prüfbefehl. Der Projektordner bleibt erforderlich: der Entwurf liest diese Codebase, bevor er den Skill schreibt, und ändert sie dabei nicht. Der Bericht kennzeichnet das Ergebnis als ungemessenen Entwurf. Vortraining und Erstellung übernehmen den Entwurf ohne Leistungsgate; erst das anschließende Fine-Tuning misst seine Qualität. Ein fertiger Entwurf bleibt auch erhalten, wenn die spätere Vorprüfung fehlschlägt oder das Training abgebrochen wird.

Unter **Budgets** lassen sich Zeichen pro Text-Edit, insgesamt hinzugefügte Zeichen, Anzahl der Dateioperationen und Zeichen pro Dateioperation einstellen. Die Lernrate bestimmt die Zahl der Text-Edits und fällt beim Fine-Tuning über die Schritte. „Optimizer ohne Edit-Budget“ hebt alle diese Grenzen einschließlich der Lernrate auf. Das gilt auch für vollständige Neufassungen der `SKILL.md`, neue Referenzen und ausführbare Skripte. Ohne diesen Schalter zählt eine Neufassung der `SKILL.md` per Dateioperation im Fine-Tuning als ein Text-Edit gegen die Lernrate, und ihr Zuwachs zählt gegen die insgesamt hinzugefügten Zeichen; über dem Budget wird sie wie andere Edits übersprungen. Entwürfe aus Vortraining und Create Skill sind davon ausgenommen. Der Optimierer erhält die vollständigen Texte der Begleitdateien.

Das **Laufbudget** begrenzt die geplante Gesamtzahl aus Trainings-, Baseline-, Gate-, Schlussmessungs-, Optimierer- und Testskript-Läufen. Jedes Gate und die Schlussmessung zählen doppelt, weil beide Fassungen die eingestellten Wiederholungen laufen. Es ist standardmäßig 48, kann erhöht oder mit „Ohne Laufbudget“ aufgehoben werden. Schritte, Batch-Größe und Gate-Wiederholungen haben keine festen kleinen Obergrenzen mehr. Ein Lauf ohne Budget endet weiterhin nach den eingestellten Schritten; die Zeitlimits gelten weiter. Die Schätzung berücksichtigt auch den Entwurfsschritt vor dem Fine-Tuning.

Alle Änderungen bleiben zunächst in der Sitzung. **Änderungen übernehmen** erstellt einen neuen Skill-Ordner oder sichert bei vorhandenen Skills den vollständigen alten Ordner als Backup. Gelöschte Begleitdateien werden dabei entfernt und Ausführungsrechte von Skripten erhalten. Bereits vorhandene Zielordner werden bei Create Skill abgewiesen.

## Schleife

1. Vorprüfung. Der Prüfbefehl muss auf einer frischen Kopie noch fehlschlagen. Besteht er schon, stoppt das Training, denn dann kann das Gate einen besseren Skill nicht vom Nichtstun unterscheiden. Wenn der Agent das Testskript schreibt, liegt es unter `.skill-trainer/checks/run.sh`. Nur dieser Ordner wird übernommen und vor jeder Bewertung wiederhergestellt. Außerdem stellt die App vor jeder Bewertung Testdateien des Projekts wieder her, die der Agent geändert oder gelöscht hat (`*.test.*`, `*.spec.*`, `*_test.*`, `test/`, `tests/`, `__tests__/`, `spec/`). Der Lauf vermerkt sie, damit der Optimierer die Manipulation sieht. Neu angelegte Tests bleiben.
2. Baseline. Der aktuelle Skill läuft mehrfach auf dem Hauptauftrag.
3. Training. Weitere Läufe, parallel, jeder in einer eigenen Kopie des Arbeitsbaums. Die Kopie bekommt ein neues Git und ist kein Worktree des Projekts. Der Originalordner wird nur gelesen. Uncommittete Dateien werden mitgenommen. `node_modules`, `.venv` und `venv` werden kopiert, nicht verlinkt: unter macOS als APFS-Clone, unter Linux per Reflink, wo möglich, sonst als normale Kopie.
4. Reflexion. Fehlschläge und Treffer gehen getrennt an einen zweiten Agenten des gewählten Anbieters. Der schlägt Änderungen am gesamten Skill-Ordner vor. Die eingestellten Budgets gelten, sofern sie nicht aufgehoben wurden.
5. Gate, gepaart. Bisherige Fassung und Kandidat laufen beide frisch auf dem Hauptauftrag, jede so oft wie unter „Gate“ eingestellt, abwechselnd innerhalb der Parallelität. Die bisherige Fassung wird also in jedem Gate neu gemessen statt mit ihrem alten Wert verglichen. Übernommen wird der Kandidat nur, wenn er strikt besser ist.
6. Verworfene Edits bleiben als Negativbeispiel für den nächsten Vorschlag. Ein Slow-Update am Ende darf eine dauerhafte Notiz ergänzen, wieder nur nach gepaartem Gate. Auch dieser Bereich darf vom Optimierer überarbeitet werden.
7. Schlussmessung. Wurde ein Kandidat übernommen, laufen Ausgangsskill und beste Fassung am Ende noch einmal gepaart. Daraus stammen Baseline und Bestwert im Bericht, nicht aus dem Gate-Lauf, mit dem der Gewinner ausgewählt wurde.

Das Gate vergleicht lexikografisch. Zuerst zählt die Zahl der Läufe mit „Prüfbefehl Exit 0“: Ein Fehlschlag schlägt nie einen Treffer. Nur bei gleich vielen Treffern entscheidet der Aufwand. Dann muss der Kandidat über seine erfolgreichen Läufe im Mittel mindestens 10 % weniger Werkzeugaufrufe brauchen. Alles andere ist Gleichstand und wird verworfen. Der angezeigte Gate-Score (85 % Exit 0, 15 % weniger Werkzeugaufrufe) dient nur der Anzeige; Entscheidungen trifft er nicht.

Zusätzliche Aufträge (eine Zeile pro Variante) werden nur zum Lernen benutzt. Das Gate sieht immer den Hauptauftrag.

Mit „Gate auf leerem Repository“ laufen Baseline, Gates und Schlussmessung, also beide Seiten jedes Vergleichs, in einem neuen leeren Git-Repo, das nur den Skill und gegebenenfalls das Prüfskript enthält. Das Training bleibt in Projektkopien. Damit lässt sich ein Modul- oder Add-on-Skill darauf prüfen, ob er ohne den vorhandenen Code auskommt. Der Prüfbefehl muss auf dem leeren Repo rot sein. Im Projekt darf er schon grün sein. Verworfene Gate-Läufe gehen als Negativbeispiel in den nächsten Optimierer-Schritt.

Die Kopien ändern deinen Ordner nicht: kein Worktree, kein Commit und keine Änderung am Arbeitsbaum des Projekts. Fehlgeschlagene Kopien bleiben liegen, damit du sie öffnen kannst, auch nach einem Zeitlimit. Erfolgreiche und abgebrochene Läufe räumen ihren Ordner einschließlich des Agent-Speichers auf. In den Skill-Ordner schreibt die App erst, wenn du auf „Änderungen übernehmen“ klickst, und legt vorher ein Backup daneben.

Ein Skill darf ein Ordner sein: `SKILL.md` plus Skripte, Referenzen und weitere Dateien. Die Auswahl nimmt den Ordner oder die `SKILL.md`; mitkommt der ganze Ordner außer Git-Metadaten, Abhängigkeiten und Caches. Jeder Lauf bekommt die aktuelle Fassung einschließlich neu angelegter und gelöschter Dateien. Text-Edits und Dateioperationen haben getrennt einstellbare Budgets.

Während der Läufe bekommt der Agent den Skill-Text direkt in den Prompt und den Skill-Ordner in der Kopie (`.cursor/skills/…`, plus der ursprüngliche Pfad, wenn der Skill im Projekt liegt). Cursor lädt in normalen Projektläufen Projekt-Settings und keine globalen Settings. Codex deaktiviert globale Skills und konfigurierte MCP-Server für die Inference-Läufe. Im leeren Gate sind bei allen Anbietern ausschließlich auf die Laufkopie beschränkte Dateiwerkzeuge verfügbar.

## Sicherheit

Prüfbefehle und Shell-Befehle der Agenten laufen als dein Benutzer, ohne Sandbox des Betriebssystems. Ausnahme sind Bash-Befehle von Anthropic Claude, die, wo verfügbar, in der Sandbox des Claude Agent SDK laufen. Sie sehen dieselben Dateien wie du. Trainiere deshalb nur mit Projekten, Skills und Prüfskripten, denen du vertraust.

- **Keine Schlüssel in Kindprozessen:** Prüfbefehle, das Shell-Werkzeug und die Git-Aufrufe des Trainers bekommen eine Umgebung ohne Zugangsdaten. Entfernt werden bekannte Variablen wie `OPENAI_API_KEY`, `CURSOR_API_KEY` oder `GITHUB_TOKEN`, alles, was auf `_KEY`, `_TOKEN`, `_SECRET`, `_PASSWORD` und Ähnliches endet, sowie die eingestellte Schlüsselvariable des Anbieters. Der Claude-Prozess erhält nur seinen eigenen Schlüssel und entfernt ihn aus der Umgebung seiner Bash-Befehle.
- **Dateiwerkzeuge bleiben in der Laufkopie:** Pfade mit `..`, symbolische Links und `.git` werden abgewiesen. So kann ein Agent im leeren Gate keine Git-Konfiguration einschleusen, die der Trainer beim Diff ausführen würde. Git läuft zusätzlich ohne fsmonitor, Hooks und externe Diff-Treiber.
- **Prozesse werden vollständig beendet:** Zeitlimit und Abbruch beenden die ganze Prozessgruppe eines Prüfbefehls, auch Hintergrundprozesse wie Dev-Server.
- **Endpunkte:** Entfernte OpenAI-kompatible Endpunkte brauchen HTTPS; HTTP ist nur für `localhost`, `127.0.0.1` und `::1` erlaubt.

## Sprachen

Die Oberfläche unterstützt Deutsch, Englisch, Französisch, Italienisch, Spanisch und Niederländisch. Die Sprachwahl steht oben im Fenster und wirkt sofort, auch in der Lauf-Auswahl. Beim ersten Start wird die erste unterstützte Systemsprache verwendet, andernfalls Englisch. Eine manuell gewählte Sprache bleibt für spätere Starts gespeichert, unabhängig von den Trainingseinstellungen.

Übersetzungen liegen unter `src/shared/i18n/`. Neue Texte bekommen dort einen Schlüssel mit Übersetzungen für alle sechs Sprachen. Datei-, Pfad-, Prüf- und Optimierer-Meldungen verwenden ebenfalls die gewählte Sprache. „Mit Modell füllen“ erstellt neue Ziel- und Auftragstexte in dieser Sprache. Vorhandene Aufträge, Skill-Inhalte und Agent-Antworten behalten ihre Originalsprache.

## Start

### Installation aus GitHub Releases

Fertige Installer liegen unter [Releases](https://github.com/frankhildebrandt/skill-trainer/releases): `.dmg` und `.zip` für macOS (Apple Silicon und Intel), `.AppImage` für Linux x64 und `-setup.exe` für Windows x64. Getestet ist bisher nur macOS; Linux und Windows werden gebaut, aber nicht getestet. Die Builds sind nicht signiert:

- **macOS:** Beim ersten Start unter **Systemeinstellungen → Datenschutz & Sicherheit** auf **Dennoch öffnen** klicken (ältere Versionen: Rechtsklick auf die App → **Öffnen**) oder `xattr -dr com.apple.quarantine "/Applications/Skill Trainer.app"` ausführen.
- **Linux:** `chmod +x skill-trainer-*.AppImage`, dann starten.
- **Windows:** SmartScreen warnt; **Weitere Informationen → Trotzdem ausführen**.

Updates gibt es nicht automatisch. Neue Versionen lädst du von der Release-Seite und installierst sie über die alte. Aus Finder, Dock oder einem Desktop-Menü gestartet, erbt die App nicht die Umgebung deines Terminals. Unter macOS und Linux liest sie deshalb beim Start einmal die Umgebung deiner Login-Shell (`$SHELL -ilc`, höchstens 5 Sekunden): `PATH`-Einträge wie der Ordner von `npm` kommen vorne hinzu, fehlende Variablen wie `OPENAI_API_KEY` oder `ANTHROPIC_API_KEY` werden ergänzt, bereits gesetzte bleiben unverändert. Schlägt das fehl, startet die App mit ihrer bisherigen Umgebung. Unter Windows entfällt dieser Schritt; dort startest du die App bei Bedarf aus einem Terminal. Details und Einschränkungen unter Windows stehen in der [Installationsanleitung](https://frankhildebrandt.github.io/skill-trainer/docs/installation/).

### Aus dem Quellcode

Node.js 22.23.4 oder neuer. `.nvmrc` nennt die Version, mit der die CI baut.

```bash
npm install
npm test
npm run dev
```

`npm run pack` baut eine unsignierte, entpackte App unter `release/`. `npm run dist` erzeugt den Installer für das aktuelle System; `dist:mac`, `dist:linux` und `dist:win` wählen die Plattform, gebaut wird aber nur für die Architektur des Rechners. Entwicklungsablauf, Prüfungen vor einem Pull Request und Release-Schritte stehen in [`CONTRIBUTING.md`](CONTRIBUTING.md).

Electron lädt sein Binary beim ersten Start herunter. Wenn das Fenster nicht aufgeht, weil der Electron-Download blockiert wurde: `node node_modules/electron/install.js` und danach `npm run dev` noch einmal.

Wähle im Trainingsformular den **Inference-Anbieter**. Die Auswahl gilt für die gesamte Sitzung: Zielmodell, Optimierer, Entwürfe, „Mit Modell füllen“ und die Erstellung des Testskripts. Modellliste und Zugang gehören zum ausgewählten Anbieter. Cursor bleibt die Voreinstellung für neue und ältere gespeicherte Konfigurationen.

Für **Cursor** im Fenster „Anmelden“. Das SDK öffnet den Browser und speichert einen User-Key unter `~/.cursor/sdk/auth.json`. Alternativ reicht `CURSOR_API_KEY` in der Umgebung. Die Läufe werden wie andere Cursor-Nutzung abgerechnet.

Für **Codex App Server** muss die [Codex CLI](https://learn.chatgpt.com/docs/cli) ab Version **0.166.0** im `PATH` der App verfügbar und angemeldet sein:

```bash
npm install -g @openai/codex
codex login
codex login status
```

Die App startet `codex app-server --listen stdio://` lokal und verwendet dessen Anmeldung und Modellkatalog. Beantwortet der App Server eine Anfrage eines Agent-Laufs nicht rechtzeitig, zählt nur dieser Lauf als fehlgeschlagen. Es ist keine separat gestartete Serverinstanz nötig. Die Modellnutzung erfolgt über dein Codex-Konto beziehungsweise dessen Authentifizierung; ein Cursor-Zugang ist dafür nicht erforderlich. Details zur Anmeldung stehen in der [offiziellen OpenAI-Dokumentation](https://learn.chatgpt.com/docs/auth).

Dann einen Projektordner wählen. Jede `SKILL.md` in diesem Projekt steht als Skill zur Auswahl; gibt es nur eine, ist sie schon ausgewählt. Ein Skill außerhalb des Projekts lässt sich weiter von Hand wählen. Danach Auftrag und Prüfung setzen. **Aus Cursor-Läufen** übernimmt weiterhin ausschließlich Aufträge aus der Cursor-Historie, auch wenn ein anderer Inference-Anbieter gewählt ist. Die Prüfung ist wählbar. Entweder gibst du den Testbefehl selbst an, zum Beispiel `npm test` oder `cargo test --quiet`. Oder der Agent schreibt vorher ein Testskript nach `.skill-trainer/checks/run.sh`; der Trainer bewertet danach jeden Lauf damit und stellt das Skript vor der Bewertung wieder her. Der Befehl muss den Auftrag wirklich prüfen, und er muss vor dem Training noch rot sein.

Sitzungen liegen unter dem Electron-User-Data-Ordner in `sessions/`.
