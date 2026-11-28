---
title: Projekt-Metadatei und Trainingsstand
description: Skills eines Projekts festlegen, Szenarien speichern und gezielt nachtrainieren.
section: Anwendung
order: 65
---

Eine Metadatei im Repository legt fest, wo die Skills eines Projekts liegen, unter welcher Adresse ein MCP-Server sie ausliefert und wie jeder Skill trainiert wird. Die **Projektansicht** zeigt daraus alle Skills mit ihren Szenarien und dem Trainingsstand. Von dort öffnest du ein Training mit fertig ausgefülltem Formular.

![Projektansicht mit Skills, Szenarien und Trainingsstand](/screenshots/project.png)

*Originale App-Oberfläche mit Beispieldaten. Die dargestellten Werte sind keine echten Messergebnisse.*

Zwei Dateien gehören dazu, beide im Ordner `.skill-trainer/` des Projekts:

| Datei | Inhalt | Wer schreibt sie? |
| --- | --- | --- |
| `project.yaml` | Skill-Quellen, Einstellungen und Szenarien | Du, von Hand oder über die App |
| `state.json` | Letztes Ergebnis je Szenario | Nur die App |

Checke beide Dateien ein. Dann sehen alle im Team denselben Stand, und ein Pull Request zeigt, welche Skills neu trainiert wurden. Ohne Metadatei arbeitet die App wie bisher und durchsucht das ganze Projekt nach `SKILL.md`.

## Projektansicht

Öffne oben links den Tab **Projekt** und wähle den Projektordner. Jeder Skill erscheint mit seinem Ordner, seiner MCP-URI und seinen Szenarien.

- **Trainieren** und **Nachtrainieren** öffnen einen neuen Trainings-Tab. Auftrag, Prüfung und alle in der Metadatei festgelegten Einstellungen sind ausgefüllt. Gestartet wird erst, wenn du auf **Start** klickst.
- **Einrichten** erscheint bei Skills ohne Szenario. Der Tab öffnet sich mit dem gewählten Skill; Auftrag und Prüfung trägst du ein und speicherst sie als Szenario.
- **Metadatei anlegen** erscheint, solange das Projekt keine Metadatei hat.
- **Aktualisieren** liest Metadatei, Skills und Trainingsstand neu ein. Die Ansicht lädt auch neu, sobald du zu ihr zurückkehrst.

## Aufbau der Metadatei

```yaml
# yaml-language-server: $schema=https://frankhildebrandt.github.io/skill-trainer/schema/project.schema.json
version: 1

sources:
  - path: skills
    mcp:
      uriPrefix: skill://acme

defaults:
  target: { provider: anthropic, model: claude-opus-5-5 }
  optimizer: { model: claude-opus-5-5 }
  training: { steps: 2, batch: 2, gateRepeats: 3, concurrency: 2 }

skills:
  skills/billing/refunds:
    brief: Erstattungen korrekt buchen und absichern.
    target: { model: claude-sonnet-5-5 }
    scenarios:
      - id: teilerstattung
        task: |
          Implementiere Teilerstattungen im Billing-Modul.
          Das Hauptbuch muss ausgeglichen bleiben.
        extraTasks:
          - Erstattung in Fremdwährung
        verify: { command: npm test -- refunds }
      - id: eigenstaendig
        task: Baue das Refund-Modul ohne vorhandenen Code.
        verify: { mode: agent }
        gateOnEmptyRepo: true
```

Die erste Zeile ist optional. Editoren mit YAML-Sprachserver bieten damit Vervollständigung und Prüfung an. Unbekannte Schlüssel weist die App ab und nennt die betroffene Stelle.

### Skill-Quellen

`sources` nennt die Ordner, in denen Skills liegen. Jeder Ordner darunter, der eine `SKILL.md` enthält, ist ein Skill. Pfade stehen relativ zum Projektordner, mit Schrägstrichen und ohne `./` oder `../`.

- Ohne `sources` durchsucht die App das ganze Projekt. Versteckte Ordner berücksichtigt sie dabei nur für `.cursor`, `.agents` und `.codex`; andere, etwa `.claude/skills`, nennst du als Quelle.
- Ein Skill, der unter `skills` steht, gehört immer zum Projekt, auch wenn er außerhalb der Quellen liegt.
- Enthält ein Skill-Ordner weitere Ordner mit `SKILL.md`, zählen diese als Dateien des umgebenden Skills.

### MCP-URIs

Die [Skills-Erweiterung von MCP](https://modelcontextprotocol.io/extensions/skills/overview) (SEP-2640) adressiert einen Skill als `skill://<Skill-Pfad>/SKILL.md`. `mcp.uriPrefix` einer Quelle legt den Anfang fest; die App hängt den Ordner des Skills unterhalb der Quelle an:

| Skill-Ordner | Quelle | URI |
| --- | --- | --- |
| `skills/billing/refunds` | `skills` mit `skill://acme` | `skill://acme/billing/refunds/SKILL.md` |
| `skills/review` | `skills` mit `skill://acme` | `skill://acme/review/SKILL.md` |

Passen mehrere Quellen, gilt die innerste. Bildet dein Server die Adresse anders, trägst du sie beim Skill unter `uri` ein.

Der Standard verlangt, dass das letzte Segment des Skill-Pfads dem `name` im Frontmatter entspricht. Die Projektansicht warnt, wenn beides auseinanderläuft. Ohne URI vergleicht sie den Namen mit dem Ordnernamen, wie es die Agent-Skills-Spezifikation vorsieht.

Die App trainiert die Dateien im Repository. Mit dem laufenden MCP-Server verbindet sie sich nicht.

### Einstellungen

`defaults` gilt für alle Skills. Ein Skill überschreibt einzelne Werte, Gruppe für Gruppe und Feld für Feld. Was die Metadatei offen lässt, übernimmt ein neues Training aus dem zuletzt aktiven Trainings-Tab.

| Schlüssel | Formularfeld |
| --- | --- |
| `scope` | **Ziel**: `general` (Allgemein) oder `specific` (Dieser Auftrag) |
| `target.provider` | **Inference-Anbieter**: `cursor`, `codex`, `openai`, `anthropic`, `openrouter`, `ollama`, `mlx`, `lmstudio` oder `compatible` |
| `target.model` | **Zielmodell** |
| `optimizer.model` | **Optimierer** |
| `training.steps`, `batch`, `gateRepeats`, `concurrency` | **Schritte**, **Training**, **Gate**, **Parallel** |
| `training.learningRate`, `slowUpdate` | **Lernrate**, **Slow-Update** |
| `training.runBudget` | **Maximale Agent-Läufe**; `null` entspricht **Ohne Laufbudget** |
| `timeouts.attemptMin`, `verifySec` | **Lauf (Minuten)**, **Prüfung (Sekunden)** |
| `budget.unlimited`, `maxEditChars`, `maxAddedChars`, `maxFileEdits`, `maxFileChars` | [Edit-Budgets](/docs/einstellungen/#edit-budgets) |

Einen Endpunkt mit eigener Adresse schreibst du ausführlich:

```yaml
target:
  provider: { kind: compatible, baseUrl: "https://llm.example/v1", apiKeyEnv: LLM_KEY }
  model: mein-modell
```

`apiKeyEnv` nennt nur die Umgebungsvariable. Schlüssel gehören nicht in die Metadatei.

Legt die Metadatei einen Anbieter fest, verwendet das Training die erste passende Verbindung der App: gleicher Anbieter und, falls angegeben, gleiche Adresse und Schlüsselvariable. Gibt es keine, legt die App eine Verbindung mit den Voreinstellungen des Anbieters an. Zielmodell und Optimierer laufen dann beide über diese Verbindung.

Nur beim Skill gibt es außerdem `brief` (**Ziel → In eigenen Worten**), `uri` und `scenarios`.

### Szenarien

Ein Szenario ist ein Auftrag mit seiner Prüfung. Pro Training läuft genau ein Szenario.

| Schlüssel | Bedeutung |
| --- | --- |
| `id` | Kleinbuchstaben und Ziffern, getrennt durch `-` oder `_`. Unter dieser ID steht das Ergebnis im Trainingsstand. |
| `task` | Hauptauftrag. Ihn misst das Gate. |
| `extraTasks` | Varianten, die nur die Trainingsläufe verwenden. |
| `verify.command` | Testbefehl; Exit 0 bedeutet Erfolg. |
| `verify.mode: agent` | Das Zielmodell schreibt das Testskript vor dem Training. Es entsteht in jeder Sitzung neu. |
| `gateOnEmptyRepo` | Baseline und Gate laufen im [leeren Repository](/docs/einstellungen/#gate-auf-leerem-repository). |

## Aus der App schreiben

**Metadatei anlegen** in der Projektansicht erstellt `project.yaml`. Die Ordner der gefundenen Skills werden Quellen; Anbieter, Zielmodell, Optimierer, Schritte, Training, Gate und Parallel des aktiven Trainings-Tabs werden die `defaults`. Liegt ein Skill direkt im Projektordner, bleiben die Quellen offen.

**Im Projekt speichern** im Trainingsformular schreibt Auftrag, weitere Aufträge, Prüfung und „Gate auf leerem Repository“ als Szenario des gewählten Skills. Die ID trägst du im Feld **Szenario** ein. Ein Szenario mit derselben ID wird ersetzt; alles andere in der Datei bleibt erhalten, auch Kommentare. Fehlt die Metadatei, legt die App sie an. Der Skill muss in einem Unterordner des Projekts liegen.

## Trainingsstand

Nach einem Training hält die App das Ergebnis in `.skill-trainer/state.json` fest: Zeitpunkt, Anbieter und Zielmodell, Treffer von Baseline und bester Fassung sowie zwei Prüfsummen. Die eine deckt alle Dateien des Skill-Ordners ab, die andere Auftrag, weitere Aufträge und Prüfung des Szenarios. Daraus leitet die Projektansicht den Status ab:

| Status | Bedeutung |
| --- | --- |
| **untrainiert** | Für dieses Szenario gibt es noch kein Ergebnis. |
| **aktuell** | Skill, Szenario und festgelegtes Ziel stimmen mit dem Ergebnis überein. |
| **veraltet · Skill geändert** | Eine Datei des Skills wurde seit dem Training geändert, ergänzt oder gelöscht. |
| **veraltet · Auftrag oder Prüfung geändert** | Das Szenario in der Metadatei weicht von dem ab, womit trainiert wurde. |
| **veraltet · Ziel geändert** | Die Metadatei legt einen anderen Anbieter oder ein anderes Zielmodell fest. Lässt sie das Ziel offen, entfällt dieser Vergleich. |
| **fehlt** | Die Metadatei nennt einen Ordner ohne `SKILL.md`. |

Die App schreibt den Stand in zwei Fällen:

1. Beim Klick auf **Änderungen übernehmen**, sobald die bessere Fassung im Skill-Ordner liegt.
2. Direkt nach der Sitzung, wenn das Fine-Tuning keine bessere Fassung gefunden hat. Der Skill bleibt dann unverändert, und der Stand vermerkt die Messung.

Festgehalten wird nur ein vollständig abgeschlossenes Fine-Tuning, dessen Szenario-ID in der Metadatei bei diesem Skill steht. Abgebrochene oder fehlgeschlagene Sitzungen und ungemessene Entwürfe ändern den Stand nicht. Trainierst du mit einem Auftrag, der von der Metadatei abweicht, erscheint das Szenario danach als veraltet, weil die Messung nicht zum gespeicherten Szenario gehört.

## Sicherheit

Ein Testbefehl aus der Metadatei läuft mit deinen Rechten, genau wie ein von Hand eingetragener. Die App startet kein Training selbst: Das Formular zeigt Auftrag und Befehl, bevor du auf **Start** klickst. Trainiere nur mit Projekten, denen du vertraust. Mehr dazu unter [Dateien und Sicherheit](/docs/dateien-und-sicherheit/).
