---
title: Dateien, Kopien und Datenfluss
description: Projektkopien, Skill-Backups, Sitzungsdateien und den Datenfluss zu den Modellanbietern verstehen.
section: Referenz
order: 90
---

Skill Trainer arbeitet mit Projektkopien und speichert den verbesserten Skill erst auf deinen Klick. Die folgenden Grenzen beschreiben das Verhalten der App; sie sind keine Zusage einer vollständigen Betriebssystem-Sandbox.

## Projektkopien

Jeder normale Trainings-, Baseline- und Gate-Lauf erhält eine eigene Kopie des Arbeitsbaums mit einem neu angelegten Git-Repository. Die Kopie ist kein Worktree des ursprünglichen Repositorys. Die App erstellt im ursprünglichen Projekt weder Trainings-Commits noch Änderungen am Code. Einzige Ausnahme sind ihre eigenen Dateien unter `.skill-trainer/`, siehe [Dateien der App im Projekt](#dateien-der-app-im-projekt).

Bei einem Git-Projekt wird der aktuelle Commit exportiert und um uncommittete Änderungen einschließlich ungetrackter, von Git erfasster Dateien ergänzt. Es handelt sich nicht nur um einen Clone des letzten Commits. Git-ignorierte Dateien werden dadurch nicht generell übernommen.

`node_modules`, `.venv` und `venv` werden, wenn vorhanden, als eigene Verzeichnisse kopiert: unter macOS als APFS-Clone (`cp -cR`), unter Linux mit Reflink, wo das Dateisystem es kann, sonst als normale Kopie. Sie werden nicht auf die ursprünglichen Abhängigkeiten verlinkt. Andere große generierte Verzeichnisse wie `dist`, `out` oder `coverage` werden beim zusätzlichen Kopieren ausgelassen.

Erfolgreiche und abgebrochene Laufkopien werden samt Laufordner und Agent-Speicher aufgeräumt. Fehlgeschlagene Kopien bleiben zur Untersuchung erhalten, auch wenn der Lauf am Zeitlimit scheiterte; die App bietet dann **Kopie öffnen** an.

Bei eingeschaltetem leeren Gate bleiben Trainingsläufe in Projektkopien. Vorprüfung, Baseline und Gates verwenden neue leere Repositories mit Skill und gegebenenfalls Prüfskript.

## Was zum Skill gehört

Eine Auswahl der `SKILL.md` lädt den zugehörigen Skill-Ordner mit. Die App nimmt Textdateien, Binärdateien und die Ausführbarkeit von Dateien auf. Git-Metadaten, Abhängigkeiten, Python-Caches, `.DS_Store` und symbolische Links werden beim Laden des Bundles ausgelassen.

Für die Läufe wird die aktuelle Fassung einschließlich neuer und gelöschter Dateien bereitgestellt. Liegt der Skill innerhalb des Projekts, wird er an seinem ursprünglichen relativen Ort und unter `.cursor/skills/…` platziert. Bei externen Skills verwendet die App den Cursor-Skill-Pfad in der Kopie. Der Text der `SKILL.md` steht zusätzlich direkt im Agent-Prompt.

Projektbezogene Cursor-Settings sind in normalen Projektläufen aktiv; globale Cursor-Settings werden nicht als Quelle geladen. Im leeren Gate werden auch Projekt-Settings deaktiviert. Codex deaktiviert globale Skills und konfigurierte MCP-Server für die Inference-Läufe, ohne die Nutzerkonfiguration dauerhaft zu ändern. Anthropic Claude lädt weder Benutzer- noch Projekteinstellungen, Hooks, Skills, Plugins oder MCP-Server und arbeitet mit einem leeren, temporären Konfigurationsordner; eine `CLAUDE.md` im Projekt steht bei Projektläufen im Prompt. Der zu bewertende Skill wird direkt mitgegeben.

## Wann wird der ursprüngliche Skill geändert?

Erst **Änderungen übernehmen** schreibt den besten Skill der Sitzung in den gewählten Zielordner. Bei einem vorhandenen Skill legt die App vorher ein vollständiges Backup daneben ab:

```text
mein-skill/
mein-skill.bak-<Zeitstempel>/
```

Der Speichervorgang bereitet den neuen Ordner zunächst vor und ersetzt dann das Ziel. Verwaltete Dateien, die im Ergebnis gelöscht wurden, werden entfernt. Ausführungsrechte gehören zum gespeicherten Ergebnis. Andere im Ziel vorhandene Dateien werden nicht pauschal entfernt; eine neu erzeugte Skill-Datei darf keine fremde vorhandene Datei überschreiben.

Create Skill akzeptiert nur einen noch nicht vorhandenen Zielordner und erstellt diesen beim Übernehmen. Dafür gibt es keinen alten Ordner als Backup.

## Dateien der App im Projekt

Mit einer [Projekt-Metadatei](/docs/projekt-metadatei/) schreibt die App zwei eigene Dateien in den Projektordner, beide unter `.skill-trainer/`:

- `project.yaml` nur, wenn du **Metadatei anlegen** oder **Im Projekt speichern** klickst.
- `state.json` nach einem abgeschlossenen Fine-Tuning eines Szenarios aus der Metadatei: beim Klick auf **Änderungen übernehmen**, oder direkt nach der Sitzung, wenn der Skill unverändert blieb.

Ein Projekt ohne Metadatei bleibt unberührt. Ist `.skill-trainer` oder eine der Dateien ein symbolischer Link, schreibt die App nicht.

## Lokale Sitzungsdaten

Die App legt Sitzungen im Electron-User-Data-Verzeichnis unter `sessions/` ab. **Sitzung öffnen** führt zum genauen Ordner der jeweiligen Sitzung. Dort liegen je nach Workflow unter anderem:

| Datei oder Ordner | Inhalt |
| --- | --- |
| `request.json` | Vollständig aufgelöste Konfiguration der Sitzung mit Versionsnummer: Pfade, Auftrag, Trainingswerte und je Rolle (Zielmodell, Optimierer) Modell und Anbieter-Verbindung mit Basis-URL und Variablenname, nie einem Schlüsselwert. |
| `events.jsonl` | Ereignisse und Aktivitätsupdates. |
| `original.md`, `original-skill/` | Ursprünglicher Skill und sein Bundle. |
| `best.md`, `best-skill/` | Beste Fassung der Sitzung. |
| `draft.md`, `draft-skill/` | Vorbereiteter Entwurf bei Vortraining/Create Skill. |
| `summary.json` | Zusammenfassung mit Scores, Anzahl angenommener/verworfener Vorschläge und dem [Verbrauch](/docs/ergebnisse/#verbrauch-und-kosten): Summen für Zielmodell, Optimierer und Sitzung sowie die Werte jedes Laufs. |
| `checks/` | Vom Agenten vorbereitete Prüfung, falls gewählt. |
| `runs/` | Laufunterlagen und gegebenenfalls erhaltene fehlgeschlagene Kopien. |
| `optimizer/` | Unterlagen der Optimierer-Läufe. |

Das Cursor-SDK speichert außerdem lokale Agent-Unterlagen in `agent-store`-Verzeichnissen im Sitzungsbaum.

## Gespeicherte Einstellungen

Die Einstellungen liegen separat in `settings.json` im User-Data-Verzeichnis. Die Datei trägt eine Versionsnummer (`version`) und hat drei Bereiche:

| Bereich | Inhalt |
| --- | --- |
| `connections` | Benannte Anbieter-Verbindungen für alle Trainings-Tabs: Anbieter, Basis-URL und Name der Schlüssel-Variable. Mehrere Verbindungen desselben Anbieters sind möglich. |
| `defaults` | Trainings-Vorgaben: Schritte, Batch, Gate-Wiederholungen, Parallelität, Lernrate, Slow Update, Budgets, Laufbudget und Zeitlimits. |
| `tab` | Auftrag des zuletzt sichtbaren Tabs: Workflow, Skill, Projektordner, Auftrag, Prüfung, Ziel, je Rolle der Verweis auf eine Verbindung und das Modell sowie unter `overrides` seine Abweichungen von den Vorgaben. |

Verbindungen und Vorgaben pflegst du auf der [Einstellungsseite](/docs/einstellungen/#einstellungsseite), Abweichungen im Bereich [Erweitert](/docs/einstellungen/#erweitert) eines Tabs. `overrides` enthält nur Werte, die sich von `defaults` unterscheiden; ein Wert gleich der Vorgabe wird nicht gespeichert. Dateien ohne `overrides` bleiben gültig, der Tab folgt dann allen Vorgaben. Startet ein Training, speichert die App seine Werte so, dass die Vorgaben bleiben und die Abweichungen des Tabs unter `overrides` stehen.

Die App lädt diese Datei beim nächsten Start; sie stellt damit nicht alle geöffneten Laufansichten wieder her. Fehlt `settings.json`, übernimmt die App das Formular der neuesten Sitzung, die einen Skill, ein Projekt oder einen Auftrag nennt.

Ältere Fassungen von `settings.json` und `request.json` ohne Versionsnummer liest die App weiterhin und überführt sie in die aktuelle Form. Dabei bleiben auch alte Feldnamen und Einheiten lesbar, etwa `auftrag` und Zeitlimits in Millisekunden. Ein früher gespeicherter Anbieter wird zur ersten Verbindung, und beide Rollen verweisen darauf. In keiner dieser Dateien steht ein API-Schlüssel, nur der Name der Umgebungsvariable.

## Was geht an den Inference-Anbieter?

Zielmodell und Optimierer können verschiedene Anbieter nutzen. Jede Rolle schickt ihre Daten nur an ihren eigenen Anbieter. Die Modellaufrufe laufen je nach gewähltem Anbieter über das Cursor-SDK, den lokalen Codex App Server, das Claude Agent SDK an die Anthropic API oder direkt an die eingestellte OpenAI-kompatible API-Basis-URL. Das Zielmodell erhält Auftrag, Prüfbefehl, Skill-Text und Zugriff auf die Dateien der jeweiligen Laufkopie. Inhalte, die es durch Werkzeuge liest, können damit in den Modellkontext gelangen. Der lokale Codex-Unterprozess verwendet den über Codex konfigurierten Modellzugang. Bei OpenAI-kompatiblen Endpunkten bestimmt die Basis-URL, ob die Anfrage einen lokalen Modellserver oder einen entfernten Dienst erreicht. Entfernte Endpunkte brauchen HTTPS; HTTP ist nur für `localhost`, `127.0.0.1` und `::1` erlaubt. Benötigte API-Schlüssel werden aus der eingestellten Umgebungsvariable gelesen; in den Sitzungsdateien stehen nur URL und Variablenname.

Der Optimierer erhält den aktuellen Skill und die vollständigen Texte seiner Text-Begleitdateien. Dazu kommen zusammengefasste Ausgaben, Diffs und Prüfresultate der Trainingsläufe sowie Informationen zu verworfenen Kandidaten. Binäre Begleitdateien werden als Binärdateien aufgeführt und mitkopiert; ihr Inhalt wird nicht als Text an den Optimierer angehängt.

Beim Fine-Tuning erhalten die Optimierer-Agenten keine Dateiwerkzeuge und sollen ausschließlich Änderungsvorschläge liefern. Für Create Skill und Vortraining lesen sie vorher die ausgewählte Codebase, ohne sie zu verändern. Lokale Sitzungsdateien können Projektinformationen und Agent-Ausgaben enthalten.

## Shell und Ausführungsrechte

Normale Projektagenten verwenden die lokalen Werkzeuge ihrer Anbindung. Die OpenAI-kompatible Anbindung stellt eigene Dateiwerkzeuge und ein Werkzeug für Shell-Befehle bereit. Die App setzt ihr Arbeitsverzeichnis auf die Kopie und weist sie an, nur darin zu arbeiten. Codex verwendet dafür seinen Modus `workspace-write`. Anthropic Claude erhält Bash, Lesen, Schreiben, Bearbeiten und Suchen; ein Hook weist Dateipfade außerhalb der Kopie, durch symbolische Links oder nach `.git` ab, und Bash läuft, wo verfügbar, in der Sandbox des Claude Agent SDK, die Schreibzugriffe auf Kopie und Temp-Ordner begrenzt. Unter Windows und unter Linux ohne bubblewrap läuft Bash ohne diese Sandbox. Das ist keine eigene Container- oder VM-Grenze.

Im leeren Gate beschränkt die App die Agent-Dateiwerkzeuge auf das Lauf-Repository und stellt dem Zielagenten keine Shell bereit. Bei Codex werden dafür die nativen Umgebungswerkzeuge deaktiviert und kontrollierte Dateiwerkzeuge bereitgestellt. Anthropic Claude bekommt keine eingebauten Werkzeuge, sondern dieselben kontrollierten Dateiwerkzeuge als lokalen MCP-Server im App-Prozess. Auch Entwürfe erhalten nur lesende Dateiwerkzeuge; Fine-Tuning-Optimierer und Skill-Analyse erhalten keine Dateiwerkzeuge. Der Trainer führt den Prüfbefehl anschließend dennoch lokal aus.

Eigene oder vom Agenten erzeugte Prüfbefehle und Shell-Befehle laufen als dein Benutzer ohne Betriebssystem-Sandbox. Ihre Umgebung enthält keine Zugangsdaten: bekannte Schlüsselvariablen, Namen mit Endungen wie `_KEY`, `_TOKEN`, `_SECRET` oder `_PASSWORD` und die eingestellte Schlüsselvariable des Anbieters werden entfernt. Der Claude-Prozess bekommt nur seinen API-Schlüssel und entfernt Zugangsdaten zusätzlich aus der Umgebung seiner Bash-Befehle. Zeitlimit und Abbruch beenden die ganze Prozessgruppe einschließlich Hintergrundprozessen. Ein absoluter Pfad in einem Skript wird nicht automatisch auf die Projektkopie umgeschrieben. Trainiere nur mit Projekten, denen du vertraust, und prüfe Befehle und neue Skill-Skripte wie anderen lokal ausgeführten Code.

Die kontrollierten Dateiwerkzeuge weisen Pfade mit `..`, symbolische Links und `.git` ab. Git-Aufrufe des Trainers laufen ohne fsmonitor, Hooks und externe Diff-Treiber, damit eine eingeschleuste Git-Konfiguration nichts ausführt.
