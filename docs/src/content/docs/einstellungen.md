---
title: Alle Einstellungen und Schalter
description: Vollständige Referenz der Eingaben, Standardwerte, Modelle, Grenzen und Switches.
section: Referenz
order: 70
---

Die Werte auf dieser Seite gelten für eine neue Konfiguration. Kurze Erklärungen der Begriffe stehen im [Glossar](/docs/glossar/). Die App lädt beim Start gespeicherte Einstellungen; deshalb kann dein Formular davon abweichen. Während eines Trainings sind die Einstellungen dieser Sitzung gesperrt.

![Trainingsformular und Budgets der App](/screenshots/settings.png)

*Originale App-Oberfläche mit Beispieldaten. Die Abbildung dokumentiert die Bedienoberfläche und keine echten Messergebnisse.*

## Workflow und Pfade

| Feld | Standard | Wirkung |
| --- | --- | --- |
| **Workflow** | Fine-Tuning | Vorhandenen Skill messen und verbessern, als Vortraining umarbeiten oder mit Create Skill neu erstellen. |
| **Skill-Name** | leer | Nur Create Skill. Kleinbuchstaben und Ziffern mit einzelnen Bindestrichen, etwa `api-tests`. |
| **Neuer Skill-Ordner** | leer | Nur Create Skill. Noch nicht existierender Zielordner; wird beim Übernehmen erstellt. |
| **Projekt** | leer | Codebase, die Create Skill und Vortraining vor dem Entwurf lesen. Bei Fine-Tuning außerdem Grundlage der Trainingskopien. Home- und Stammordner werden abgewiesen. |
| **Skill** | leer | Vorhandenen Skill über Projekt-Dropdown oder **Wählen** laden. Ordner und `SKILL.md` sind zulässig. Ein einzelner Projekt-Skill wird bei leerer Auswahl automatisch gewählt. |
| **Skill beschreiben** | leer | Pflicht bei Create Skill. Beschreibe Einsatzfälle, Ablauf und Begleitdateien. |
| **Ziel des Vortrainings** | leer | Pflicht bei Vortraining. Beschreibe die gewünschten Änderungen am vorhandenen Skill. |

### Anschließend Fine-Tuning

**Standard: an.** Nur bei Vortraining und Create Skill sichtbar. Nach dem Entwurf folgen Vorprüfung, Baseline und Training. Projekt, Auftrag, Prüfung und Zielmodell sind erforderlich.

**Aus:** Es entsteht ausschließlich ein ungemessener Entwurf. Auftrag, Prüfung und Zielmodell werden nicht benötigt. Der Projektordner bleibt erforderlich, weil der Entwurf die Codebase zuerst liest.

## Auftrag und Prüfung

| Feld | Standard | Wirkung |
| --- | --- | --- |
| **Trainingsauftrag** | leer | Hauptaufgabe, die Baseline und Gate in frischen Läufen bewerten. |
| **Aus Cursor-Läufen** | — | Öffnet lokale und Cloud-Läufe des gewählten Projekts. Suche in Aufträgen und Antworten; **Übernehmen** setzt den ausgewählten Prompt als Trainingsauftrag. |
| **Weitere Aufträge** | leer | Eine Variante pro Zeile. Mit Varianten verwendet das Training diese als zyklischen Pool, ohne Varianten den Hauptauftrag. Das Gate verwendet immer den Hauptauftrag. |
| **Prüfung → Testbefehl** | ausgewählt | Du gibst den auszuführenden Test selbst vor. |
| **Testbefehl** | leer | Pflicht im Befehlsmodus. Exit 0 bedeutet Erfolg; die Vorprüfung muss zunächst fehlschlagen. |
| **Prüfung → Agent schreibt das Testskript** | aus | Zielmodell erstellt zuerst `.skill-trainer/checks/run.sh`. Der Trainer stellt diese Prüfdateien vor Bewertungen wieder her. |
| **Szenario** | leer | Nur Fine-Tuning. ID, unter der Auftrag und Prüfung in der [Projekt-Metadatei](/docs/projekt-metadatei/) stehen und das Ergebnis im Trainingsstand vermerkt wird. Kleinbuchstaben und Ziffern, getrennt durch `-` oder `_`. Ohne ID läuft das Training wie bisher und hinterlässt nichts im Projekt. |

Beide Prüfmodi werden unter [Prüfung und Testskripte](/docs/pruefung/) erklärt.

## Ziel und Modelle

| Feld | Standard | Wirkung |
| --- | --- | --- |
| **Zielmodell → Inference-Anbieter** | Cursor | Cursor-SDK, OpenAI (ChatGPT-Abo über den lokalen Codex App Server oder API-Schlüssel), Anthropic Claude über das Claude Agent SDK oder OpenAI-kompatibler API-Endpunkt. Gilt für Training, Baseline, Gate, Schlussmessung und Testskript. Zugang und Modellliste wechseln mit dem Anbieter. Basis-URL und Schlüssel-Variable gehören zur Anbieter-Verbindung, die alle Tabs teilen. |
| **Optimierer → Inference-Anbieter** | Wie Zielmodell | Gilt für Reflexion, Entwürfe und Slow-Update. **Wie Zielmodell** nutzt die Verbindung des Zielmodells und wechselt mit ihr. Ein anderer Anbieter bringt eigene Anmeldung, Modellliste und Verbindungsfelder mit. Ohne Fine-Tuning ist nur der Optimierer sichtbar. |
| **Anmeldung bei OpenAI** | ChatGPT-Abo | Nur bei OpenAI: **ChatGPT-Abo (Codex App Server)** verwendet die Codex-Anmeldung, **API-Schlüssel** die OpenAI-API mit Schlüsselvariable. |
| **Ziel → Allgemein** | ausgewählt | Optimierer soll ein wiederverwendbares Verfahren formulieren. |
| **Ziel → Dieser Auftrag / Dieser Zweck** | aus | Erlaubt konkrete Befehle, Pfade, APIs und Fallstricke für den angegebenen Auftrag beziehungsweise Zweck. |
| **In eigenen Worten** | leer | Zusätzliche Ausrichtung beim Fine-Tuning. Bei Entwurfsworkflows übernimmt die Pflichtbeschreibung diese Rolle. |
| **Zielmodell → Modell** | Composer 2.5 bei Cursor | Führt Training, Baseline und Gate aus. Erstellt bei Agent-Prüfung auch das Testskript. Muss Tool Calling können. Ohne Fine-Tuning ausgeblendet. |
| **Optimierer → Modell** | Composer 2.5 bei Cursor | Erstellt Entwürfe und Vorschläge zur Überarbeitung des Skill-Ordners. |

Jede Rolle verwendet die Modellliste ihres eigenen **Inference-Anbieters**. Beide dürfen dasselbe Modell verwenden. Wann ein starker Optimierer mit einem kleineren Zielmodell sinnvoll ist, erklärt [Für welches Modell trainiere ich?](/docs/fuer-welches-modell/). Bei Cursor stammt die Modellliste aus dem SDK, bei Codex aus `model/list` des lokalen App Servers. Codex hat keine fest eingetragene Composer-Voreinstellung. Anthropic Claude bietet Claude Opus 5.5 (Voreinstellung), Sonnet 5.5, Haiku 5.5 und Fable 5.2 an. OpenAI-kompatible Endpunkte laden ihre Liste über `GET /models`. Bei beiden lassen sich Modell-IDs auch direkt eingeben. Ein Anbieterwechsel setzt die Modell-ID dieser Rolle zurück, beim Zielmodell auch die eines Optimierers mit **Wie Zielmodell**.

Anbieter-Einstellungen sind app-weit. Jeder Anbieter hat eine gespeicherte Verbindung mit Basis-URL und Schlüssel-Variable, und jede Rolle verweist auf eine Verbindung. Eine geänderte Basis-URL oder Schlüssel-Variable gilt deshalb in allen Tabs mit diesem Anbieter. Ein Wechsel zurück zu einem Anbieter übernimmt dessen zuletzt eingetragene Werte statt der Vorgaben. Bereits laufende Trainings behalten die Werte, mit denen sie gestartet wurden. Wie die Einstellungen gespeichert werden, beschreibt [Dateien und Sicherheit](/docs/dateien-und-sicherheit/#gespeicherte-einstellungen).

Die Auswahl **Aus Cursor-Läufen** bleibt eine Cursor-Historie. Sie kann auch einen Trainingsauftrag für andere Anbieter liefern, listet aber keine Codex- oder API-Läufe auf. Einrichtung und Anmeldung beschreibt [Installation](/docs/installation/).

### Anbieter und API-Endpunkt

Cursor ist voreingestellt. Zusätzlich stehen OpenAI, Anthropic Claude, OpenRouter, Ollama, MLX, LM Studio und ein frei konfigurierbarer OpenAI-kompatibler Endpunkt zur Auswahl. OpenAI erscheint einmal; **Anmeldung bei OpenAI** wählt zwischen dem ChatGPT-Abo über den Codex App Server und dem API-Schlüssel. Codex verwendet die lokale CLI-Anmeldung und benötigt hier keine API-Basis-URL. Gespeicherte Einstellungen älterer Versionen mit Codex oder OpenAI landen auf der passenden Wahl. Anthropic Claude braucht ebenfalls keine Basis-URL, nur die Schlüsselvariable. Für die OpenAI-kompatiblen Anbieter enthält **API-Basis-URL** das API-Präfix wie `/v1`, ohne `/chat/completions`. Die Vorgaben sind:

- OpenAI: `https://api.openai.com/v1`
- OpenRouter: `https://openrouter.ai/api/v1`
- Ollama: `http://localhost:11434/v1`
- MLX: `http://localhost:8080/v1`
- LM Studio: `http://localhost:1234/v1`
- OpenAI-kompatibel: `http://localhost:8000/v1`, frei anpassbar

**Umgebungsvariable für API-Schlüssel** enthält den Namen der Variable, deren Wert der App-Prozess beim Start erbt. Für OpenAI ist `OPENAI_API_KEY` voreingestellt, für Anthropic Claude `ANTHROPIC_API_KEY` (ein leeres Feld steht dort ebenfalls dafür), für OpenRouter `OPENROUTER_API_KEY`. Lokale Server ohne Anmeldung lassen dieses Feld leer. Der Name besteht aus Großbuchstaben, Ziffern und Unterstrichen und endet auf `_KEY`, `_API_KEY`, `_TOKEN` oder `_SECRET`; so kann die Einstellung keine fremde Variable wie `PATH` auslesen. Die App speichert nur den Variablennamen, keinen Schlüsselwert. Siehe [Installation](/docs/installation/).

Das Testskript schreibt das Zielmodell über seinen Anbieter. **Mit Modell füllen** nutzt den Anbieter der Rolle, deren Modell der Knopf nennt: beim Fine-Tuning das Zielmodell, sonst den Optimierer. OpenAI-kompatible Anbieter und Anthropic Claude benötigen keine Cursor- oder Codex-Anmeldung. Anthropic Claude läuft nur mit API-Schlüssel und wird pro Token abgerechnet, eine Anmeldung mit Claude-Abo bietet die App nicht an; siehe [Anbieter & Abrechnung](/docs/anbieter-und-abrechnung/#warum-kein-claude-abo). Für Projektanalyse und Training müssen Modell und Endpunkt Tool Calling unterstützen. Diese Anbindung verwendet Chat Completions; Aktivität erscheint nach jeder abgeschlossenen Modellrunde. Cursor und Codex liefern ihre Aktivität als Stream, Anthropic Claude nach jeder Modellantwort.

Bei OpenAI-kompatiblen Endpunkten wiederholt die App Ratenlimits (HTTP 429), Serverfehler (5xx) und Netzwerkfehler bis zu dreimal mit wachsender Wartezeit und beachtet `Retry-After`. Fehler wie HTTP 401, 403 oder 404 und Fehler, die nach den Wiederholungen bestehen bleiben, beenden die Sitzung mit einer Fehlermeldung.

## Umfang des Trainings

| Feld | Standard | Wirkung |
| --- | --- | --- |
| **Schritte** | 2 | Anzahl der regulären Zyklen aus Training, Optimierer und Gate. |
| **Training** | 2 | Trainingsläufe pro Schritt. |
| **Gate** | 3 | Frische Wiederholungen für die Baseline und für jede Seite eines gepaarten Gates (bisherige Fassung und Kandidat) einschließlich Slow-Update und Schlussmessung. Ein Gate kostet damit doppelt so viele Läufe. |
| **Parallel** | 2 | Höchstzahl gleichzeitig ausgeführter Läufe in einem Trainings- oder Bewertungs-Batch. |
| **Lernrate (Text-Edits)** | 3 | Maximale Text-Edits eines Vorschlags. Sinkt über die Fine-Tuning-Schritte bis auf 1; bei einem einzigen Schritt bleibt sie am Startwert. Dateioperationen haben ein eigenes Budget. |

Alle numerischen Eingaben müssen positive ganze Zahlen sein. Die App setzt keine kleinen festen Höchstwerte für Schritte, Training oder Gate. Das Laufbudget prüft jedoch, ob die daraus berechnete Sitzung zulässig ist.

### Gate auf leerem Repository

**Standard: aus.** Baseline und Gate verwenden normalerweise frische Projektkopien.

**An:** Vorprüfung, Baseline und Gates verwenden neue leere Git-Repositories mit dem Skill und gegebenenfalls dem Prüfskript. **Training bleibt in Projektkopien.** Der Test muss im leeren Repo rot sein; im Trainingsprojekt darf er bereits grün sein. Geeignet für Skills, die ein Modul oder Add-on ohne vorhandenen Code erzeugen sollen.

Projektdateien und Projektabhängigkeiten stehen im leeren Gate nicht zur Verfügung. Der Zielagent hat dort Dateiwerkzeuge, aber keine Shell. Siehe [Trainingsablauf](/docs/training/#gate-auf-leerem-repository).

### Slow-Update

**Standard: an.** Nach den regulären Schritten folgt ein weiterer Optimierer-Vorschlag für eine dauerhafte Lernnotiz und gegebenenfalls weitere Änderungen. Er wird nur behalten, wenn er sein gepaartes Gate gewinnt.

**Aus:** Dieser abschließende Vorschlag und sein Gate entfallen. Slow-Update vergrößert die maximale Laufzahl um einen Optimierer-Lauf und zweimal die eingestellten Gate-Wiederholungen.

## Zeitlimits

Öffne den Bereich **Zeitlimits**, um diese Werte zu ändern.

| Feld | Standard | Wirkung |
| --- | --- | --- |
| **Lauf (Minuten)** | 12 | Zeitlimit eines Trainings-, Baseline- oder Gate-Agenten. Kein Zeitlimit der gesamten Sitzung. |
| **Prüfung (Sekunden)** | 180 | Zeitlimit für eine Ausführung des Prüfbefehls, auch bei der Vorprüfung. |

Das Lauf-Zeitlimit gilt nicht als eigene Grenze für Optimierer-Vorschläge oder die vorbereitende Testskripterstellung. **Abbrechen** kann die Sitzung und ihre laufenden Agenten beenden.

## Edit-Budgets

Text-Edits und Dateioperationen werden getrennt begrenzt. Der Optimierer darf auch bei begrenzten Budgets `SKILL.md` vollständig über eine Dateioperation neu schreiben.

| Feld | Standard | Wirkung |
| --- | --- | --- |
| **Zeichen pro Text-Edit** | 1.800 | Maximale Inhaltslänge eines einzelnen Text-Edits. |
| **Neue Zeichen pro Schritt** | 2.500 | Budget der durch Text-Edits hinzugefügten Zeichen. Ersetzungen zählen mit ihrer positiven Längenzunahme, Löschungen fügen nichts hinzu. |
| **Datei-Edits pro Schritt** | 4 | Maximale Anzahl von Dateioperationen: schreiben, ersetzen oder löschen. |
| **Zeichen pro Datei-Edit** | 12.000 | Maximale Inhaltslänge einer einzelnen Dateioperation. |

Beim Slow-Update wird die Lernnotiz auf den kleineren Wert aus „Zeichen pro Text-Edit“ und „Neue Zeichen pro Schritt“ begrenzt, solange die Budgets aktiv sind.

### Optimizer ohne Edit-Budget

**Standard: aus.** Die eingestellten Grenzen und die Lernrate gelten.

**An:** Grenzen für Anzahl und Länge der Text-Edits sowie Dateioperationen werden aufgehoben. Die Lernrate wird ausgesetzt und ausgeblendet. Das erlaubt vollständige Neufassungen und umfangreiche Referenzen oder Skripte. Es hebt das Laufbudget und die Zeitlimits nicht auf.

## Laufbudget

### Ohne Laufbudget

**Standard: aus.** Unter **Maximale Agent-Läufe** ist **48** voreingestellt. Die App berechnet vor dem Start eine Obergrenze aus Baseline, Training, Gates, Schlussmessung, Optimierer, optionalem Entwurf und optionaler Testskripterstellung. Überschreitet diese das Budget, wird der Start abgewiesen.

**An:** Die Grenze für diese geplante Anzahl entfällt. Die Sitzung endet weiterhin nach ihren eingestellten Schritten; Zeitlimits bleiben bestehen. Schaltest du den Schalter wieder aus, setzt die App das Laufbudget auf 48.

Die Schätzung unter dem Formular ist kein Kostenbetrag. Was eine laufende oder beendete Sitzung tatsächlich verbraucht hat, zeigt die Zeile **Verbrauch bisher** darunter, siehe [Verbrauch und Kosten](/docs/ergebnisse/#verbrauch-und-kosten). Mit den Standardwerten im Fine-Tuning und eigenem Testbefehl sind es bis zu **34 Agent-Läufe**: 3 Baseline, 4 Training, 18 für zwei Gates und das Slow-Update-Gate, 6 Schlussmessung und 3 Optimierer. Der Wert 48 ist die erlaubte Obergrenze, nicht die standardmäßig ausgeführte Laufzahl.

Ein Entwurf ergänzt einen Optimierer-Lauf; ein Agent-Testskript einen weiteren Lauf. Gates ohne anwendbare Änderung entfallen, und die Schlussmessung läuft nur, wenn ein Kandidat übernommen wurde. Die tatsächliche Zahl kann deshalb geringer sein.

## Sprache der Oberfläche

Die Sprachwahl steht oben im Fenster: Deutsch, Englisch, Französisch, Italienisch, Spanisch oder Niederländisch. Sie wirkt sofort, auch in der Lauf-Auswahl. Beim ersten Start nimmt die App die erste unterstützte Systemsprache, sonst Englisch. Eine selbst gewählte Sprache bleibt für spätere Starts gespeichert, unabhängig von den Trainingseinstellungen.

Datei-, Pfad-, Prüf- und Optimierer-Meldungen folgen der gewählten Sprache. **Mit Modell füllen** schreibt neue Ziel- und Auftragstexte in dieser Sprache. Vorhandene Aufträge, Skill-Inhalte und Agent-Antworten behalten ihre Originalsprache.

## Aktionsbuttons

- **Start:** Beginnt die Sitzung mit den aktuellen Einstellungen.
- **Abbrechen:** Bricht diese Sitzung ab. Bereits vorbereitete Entwürfe und die beste Fassung bleiben im Sitzungsbericht verfügbar.
- **Projekt:** Öffnet die [Projektansicht](/docs/projekt-metadatei/#projektansicht) mit allen Skills, Szenarien und dem Trainingsstand.
- **+ Training:** Öffnet eine weitere Trainingssitzung und kopiert die Formulareinstellungen des aktiven Tabs.
- **Im Projekt speichern:** Schreibt Auftrag und Prüfung unter der Szenario-ID in `.skill-trainer/project.yaml`.
- **Änderungen übernehmen:** Speichert das geänderte Skill-Ergebnis mit Backup bei vorhandenen Skills.
- **Sitzung öffnen:** Öffnet die gespeicherten Sitzungsunterlagen im Dateimanager.

Die letzten beiden Aktionen und die Bedeutung von „übernommen“ erklärt [Ergebnisse](/docs/ergebnisse/).
