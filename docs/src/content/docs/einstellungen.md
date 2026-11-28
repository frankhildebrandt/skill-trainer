---
title: Alle Einstellungen und Schalter
description: Vollständige Referenz der Eingaben, Standardwerte, Modelle, Grenzen und Switches.
section: Referenz
order: 70
---

Einstellungen stehen an zwei Orten. Die **Einstellungsseite** enthält alles, was alle Trainings-Tabs teilen: Anbieter-Verbindungen, Trainings-Vorgaben und die Sprache. Das **Trainingsformular** eines Tabs enthält den Auftrag, je Rolle die Verbindung und das Modell sowie im Bereich **Erweitert** Abweichungen von den Vorgaben. Kurze Erklärungen der Begriffe stehen im [Glossar](/docs/glossar/).

Die Werte auf dieser Seite gelten für eine neue Konfiguration. Die App lädt beim Start gespeicherte Einstellungen; deshalb können deine Werte abweichen. Während eines Trainings sind die Felder dieses Tabs gesperrt. Laufende Trainings behalten die Werte, mit denen sie gestartet wurden.

## Einstellungsseite

Du öffnest die Einstellungsseite über das Zahnrad oben rechts im Fenster oder über das App-Menü: unter macOS **Skill Trainer → Einstellungen…** (`⌘,`), unter Windows und Linux **Datei → Einstellungen…** (`Strg+,`). Die Seite deckt die Trainings-Tabs ab, bis du **Zurück zum Training** oder einen Tab anklickst. Jede Änderung gilt sofort und wird gespeichert.

![Einstellungsseite mit zwei Anbieter-Verbindungen](/screenshots/settings.png)

*Originale App-Oberfläche mit Beispieldaten. Die Abbildungen auf dieser Seite dokumentieren die Bedienoberfläche und keine echten Messergebnisse.*

### Anbieter und Anmeldung

Eine **Verbindung** ist ein benannter Zugang zu einem Inference-Anbieter: Anbieter, API-Basis-URL und Name der Schlüssel-Variable. Alle Tabs teilen die Verbindungen; im Trainingsformular wählt jede Rolle eine davon. Mehrere Verbindungen desselben Anbieters sind möglich, etwa zwei Ollama-Server oder zwei OpenAI-kompatible Endpunkte.

| Element | Wirkung |
| --- | --- |
| **Anbieter der neuen Verbindung** und **Verbindung hinzufügen** | Legt eine Verbindung mit den Vorgaben des Anbieters an. Gibt es den Namen schon, hängt die App eine Nummer an, etwa „Ollama 2“. |
| **Name** | Frei wählbar. Im Trainingsformular erscheint der Name, bei eigenen Namen gefolgt vom Anbieter. |
| **Abrechnungshinweis** | Sagt pro Anbieter, ob er per Abo oder pro Token abrechnet, lokal kostenlos läuft oder vom Endpunkt abhängt. **Mehr erfahren** führt zu [Abo oder pro Token?](/docs/anbieter-und-abrechnung/#abo-oder-pro-token) |
| **Hinweis bei Anthropic Claude** | Erklärt, warum kein Claude-Abo möglich ist, mit Link auf [Warum kein Claude-Abo?](/docs/anbieter-und-abrechnung/#warum-kein-claude-abo) |
| **Anmeldung bei OpenAI** | Nur bei OpenAI: **ChatGPT-Abo (Codex App Server)** verwendet die Codex-Anmeldung, **API-Schlüssel** die OpenAI-API mit Schlüssel-Variable. Ein Wechsel setzt Basis-URL und Schlüssel-Variable auf die Vorgaben und die Modelle der Rollen mit dieser Verbindung zurück. |
| **API-Basis-URL** und **Umgebungsvariable für API-Schlüssel** | Nur bei Anbietern mit API-Schlüssel, siehe [Anbieter und API-Endpunkt](#anbieter-und-api-endpunkt). |
| **Anmelden** | Nur bei Cursor und beim ChatGPT-Abo über Codex. Zeigt den Anmeldestatus und startet die Browser-Anmeldung. Während ein Training läuft, ist die Anmeldung gesperrt. |
| **Testen** | Liest den Anmelde- oder Schlüsselstatus und lädt die Modellliste. Das Ergebnis nennt die Zahl der verfügbaren Modelle oder den Grund, warum die Liste fehlt. |
| **Löschen** | Fragt nach. Nutzen offene Tabs die Verbindung noch, nennt die Rückfrage diese Tabs mit ihren Rollen. Du wählst eine Ersatz-Verbindung; **Löschen und umstellen** setzt diese Rollen auf sie. Hat die Ersatz-Verbindung einen anderen Anbieter, setzt die App das Modell der Rolle zurück. Die letzte Verbindung lässt sich nicht löschen. |

Eine geänderte Basis-URL oder Schlüssel-Variable gilt sofort in allen Tabs, deren Rollen diese Verbindung nutzen. Wie die Verbindungen gespeichert werden, beschreibt [Dateien und Sicherheit](/docs/dateien-und-sicherheit/#gespeicherte-einstellungen).

#### Anbieter und API-Endpunkt

Cursor ist voreingestellt. Zusätzlich stehen OpenAI, Anthropic Claude, OpenRouter, Ollama, MLX, LM Studio und ein frei konfigurierbarer OpenAI-kompatibler Endpunkt zur Auswahl. OpenAI erscheint einmal; **Anmeldung bei OpenAI** wählt zwischen dem ChatGPT-Abo über den Codex App Server und dem API-Schlüssel. Codex verwendet die lokale CLI-Anmeldung und benötigt hier keine API-Basis-URL. Gespeicherte Einstellungen älterer Versionen mit Codex oder OpenAI landen auf der passenden Wahl. Anthropic Claude braucht ebenfalls keine Basis-URL, nur die Schlüssel-Variable. Für die OpenAI-kompatiblen Anbieter enthält **API-Basis-URL** das API-Präfix wie `/v1`, ohne `/chat/completions`. Die Vorgaben sind:

- OpenAI: `https://api.openai.com/v1`
- OpenRouter: `https://openrouter.ai/api/v1`
- Ollama: `http://localhost:11434/v1`
- MLX: `http://localhost:8080/v1`
- LM Studio: `http://localhost:1234/v1`
- OpenAI-kompatibel: `http://localhost:8000/v1`, frei anpassbar

**Umgebungsvariable für API-Schlüssel** enthält den Namen der Variable, deren Wert der App-Prozess beim Start erbt. Für OpenAI ist `OPENAI_API_KEY` voreingestellt, für Anthropic Claude `ANTHROPIC_API_KEY` (ein leeres Feld steht dort ebenfalls dafür), für OpenRouter `OPENROUTER_API_KEY`. Lokale Server ohne Anmeldung lassen dieses Feld leer. Der Name besteht aus Großbuchstaben, Ziffern und Unterstrichen und endet auf `_KEY`, `_API_KEY`, `_TOKEN` oder `_SECRET`; so kann die Einstellung keine fremde Variable wie `PATH` auslesen. Die App speichert nur den Variablennamen, keinen Schlüsselwert. Siehe [Installation](/docs/installation/).

OpenAI-kompatible Anbieter und Anthropic Claude benötigen keine Cursor- oder Codex-Anmeldung. Anthropic Claude läuft nur mit API-Schlüssel und wird pro Token abgerechnet, eine Anmeldung mit Claude-Abo bietet die App nicht an; siehe [Anbieter & Abrechnung](/docs/anbieter-und-abrechnung/#warum-kein-claude-abo). Für Projektanalyse und Training müssen Modell und Endpunkt Tool Calling unterstützen. Diese Anbindung verwendet Chat Completions; Aktivität erscheint nach jeder abgeschlossenen Modellrunde. Cursor und Codex liefern ihre Aktivität als Stream, Anthropic Claude nach jeder Modellantwort.

Bei OpenAI-kompatiblen Endpunkten wiederholt die App Ratenlimits (HTTP 429), Serverfehler (5xx) und Netzwerkfehler bis zu dreimal mit wachsender Wartezeit und beachtet `Retry-After`. Fehler wie HTTP 401, 403 oder 404 und Fehler, die nach den Wiederholungen bestehen bleiben, beenden die Sitzung mit einer Fehlermeldung.

### Trainings-Vorgaben

Die Trainings-Vorgaben sind die Startwerte jedes Trainings-Tabs: [Umfang des Trainings](#umfang-des-trainings), [Slow-Update](#slow-update), [Zeitlimits](#zeitlimits), Lernrate, [Edit-Budgets](#edit-budgets) und [Laufbudget](#laufbudget). Ein Tab weicht nur ab, wenn du in seinem Bereich [Erweitert](#erweitert) einen anderen Wert setzt. Änderst du hier eine Vorgabe, übernehmen sie alle Tabs, die an dieser Stelle nicht abweichen.

![Trainings-Vorgaben auf der Einstellungsseite](/screenshots/defaults.png)

### Allgemein

Hier steht die [Sprache der Oberfläche](#sprache-der-oberfläche). Dieselbe Auswahl gibt es oben im Fenster.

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
| **Zielmodell → Verbindung** | Cursor | Eine Verbindung von der [Einstellungsseite](#anbieter-und-anmeldung). Gilt für Training, Baseline, Gate, Schlussmessung und Testskript. Zugang und Modellliste kommen von der Verbindung. **Verbindung bearbeiten** öffnet die Einstellungsseite bei dieser Verbindung. |
| **Optimierer → Verbindung** | Wie Zielmodell | Gilt für Reflexion, Entwürfe und Slow-Update. **Wie Zielmodell** nutzt die Verbindung des Zielmodells und wechselt mit ihr. Eine andere Verbindung bringt eigene Anmeldung und Modellliste mit. Ohne Fine-Tuning ist nur der Optimierer sichtbar, und die Liste zeigt alle Verbindungen. |
| **Ziel → Allgemein** | ausgewählt | Optimierer soll ein wiederverwendbares Verfahren formulieren. |
| **Ziel → Dieser Auftrag / Dieser Zweck** | aus | Erlaubt konkrete Befehle, Pfade, APIs und Fallstricke für den angegebenen Auftrag beziehungsweise Zweck. |
| **In eigenen Worten** | leer | Zusätzliche Ausrichtung beim Fine-Tuning. Bei Entwurfsworkflows übernimmt die Pflichtbeschreibung diese Rolle. |
| **Zielmodell → Modell** | Composer 2.5 bei Cursor | Führt Training, Baseline und Gate aus. Erstellt bei Agent-Prüfung auch das Testskript. Muss Tool Calling können. Ohne Fine-Tuning ausgeblendet. |
| **Optimierer → Modell** | Composer 2.5 bei Cursor | Erstellt Entwürfe und Vorschläge zur Überarbeitung des Skill-Ordners. |

Jede Rolle verwendet die Modellliste ihrer eigenen Verbindung. Beide dürfen dasselbe Modell verwenden. Wann ein starker Optimierer mit einem kleineren Zielmodell sinnvoll ist, erklärt [Für welches Modell trainiere ich?](/docs/fuer-welches-modell/). Bei Cursor stammt die Modellliste aus dem SDK, bei Codex aus `model/list` des lokalen App Servers. Codex hat keine fest eingetragene Composer-Voreinstellung. Anthropic Claude bietet Claude Opus 5.5 (Voreinstellung), Sonnet 5.5, Haiku 5.5 und Fable 5.2 an. OpenAI-kompatible Endpunkte laden ihre Liste über `GET /models`. Bei beiden lassen sich Modell-IDs auch direkt eingeben. Wechselt eine Rolle zu einer Verbindung mit anderem Anbieter, setzt die App ihre Modell-ID zurück, beim Zielmodell auch die eines Optimierers mit **Wie Zielmodell**. Bei gleichem Anbieter bleibt das Modell.

Das Testskript schreibt das Zielmodell über seine Verbindung. **Mit Modell füllen** nutzt die Verbindung der Rolle, deren Modell der Knopf nennt: beim Fine-Tuning das Zielmodell, sonst den Optimierer.

Die Auswahl **Aus Cursor-Läufen** bleibt eine Cursor-Historie. Sie kann auch einen Trainingsauftrag für andere Anbieter liefern, listet aber keine Codex- oder API-Läufe auf. Einrichtung und Anmeldung beschreibt [Installation](/docs/installation/).

## Erweitert

Der einklappbare Bereich **Erweitert** am Ende des Formulars enthält die Werte, die ein Tab selten ändert: [Gate auf leerem Repository](#gate-auf-leerem-repository) sowie die [Trainings-Vorgaben](#trainings-vorgaben) dieses Tabs. Die Felder zeigen die Werte, mit denen der Tab trainiert.

Ein Wert, den du hier änderst, ist eine **Abweichung** und gilt nur für diesen Tab. Der Titel zeigt, wie viele Abweichungen es gibt, etwa **Erweitert · 1 Abweichung**. Ein Wert, der gleich der Vorgabe ist, zählt nicht als Abweichung; der Tab folgt dann späteren Änderungen der Vorgabe. **Auf Vorgaben zurücksetzen** entfernt alle Abweichungen des Tabs. Ohne Abweichung gelten die Vorgaben der Einstellungsseite.

![Trainingsformular mit geöffnetem Bereich Erweitert](/screenshots/advanced.png)

Ein Szenario aus der [Projekt-Metadatei](/docs/projekt-metadatei/) übernimmt seine Trainingswerte ebenfalls als Abweichungen, soweit sie sich von den Vorgaben unterscheiden.

## Umfang des Trainings

Diese Werte sowie Slow-Update, Zeitlimits, Edit-Budgets und Laufbudget stehen als [Trainings-Vorgaben](#trainings-vorgaben) auf der Einstellungsseite und je Tab im Bereich [Erweitert](#erweitert).

| Feld | Standard | Wirkung |
| --- | --- | --- |
| **Schritte** | 2 | Anzahl der regulären Zyklen aus Training, Optimierer und Gate. |
| **Training** | 2 | Trainingsläufe pro Schritt. |
| **Gate** | 3 | Frische Wiederholungen für die Baseline und für jede Seite eines gepaarten Gates (bisherige Fassung und Kandidat) einschließlich Slow-Update und Schlussmessung. Ein Gate kostet damit doppelt so viele Läufe. |
| **Parallel** | 2 | Höchstzahl gleichzeitig ausgeführter Läufe in einem Trainings- oder Bewertungs-Batch. |
| **Lernrate (Text-Edits)** | 3 | Maximale Text-Edits eines Vorschlags. Sinkt über die Fine-Tuning-Schritte bis auf 1; bei einem einzigen Schritt bleibt sie am Startwert. Dateioperationen haben ein eigenes Budget. |

Alle numerischen Eingaben müssen positive ganze Zahlen sein. Die App setzt keine kleinen festen Höchstwerte für Schritte, Training oder Gate. Das Laufbudget prüft jedoch, ob die daraus berechnete Sitzung zulässig ist.

### Gate auf leerem Repository

**Standard: aus.** Der Schalter steht im Bereich **Erweitert** des Tabs. Baseline und Gate verwenden normalerweise frische Projektkopien.

**An:** Vorprüfung, Baseline und Gates verwenden neue leere Git-Repositories mit dem Skill und gegebenenfalls dem Prüfskript. **Training bleibt in Projektkopien.** Der Test muss im leeren Repo rot sein; im Trainingsprojekt darf er bereits grün sein. Geeignet für Skills, die ein Modul oder Add-on ohne vorhandenen Code erzeugen sollen.

Projektdateien und Projektabhängigkeiten stehen im leeren Gate nicht zur Verfügung. Der Zielagent hat dort Dateiwerkzeuge, aber keine Shell. Siehe [Trainingsablauf](/docs/training/#gate-auf-leerem-repository).

### Slow-Update

**Standard: an.** Nach den regulären Schritten folgt ein weiterer Optimierer-Vorschlag für eine dauerhafte Lernnotiz und gegebenenfalls weitere Änderungen. Er wird nur behalten, wenn er sein gepaartes Gate gewinnt.

**Aus:** Dieser abschließende Vorschlag und sein Gate entfallen. Slow-Update vergrößert die maximale Laufzahl um einen Optimierer-Lauf und zweimal die eingestellten Gate-Wiederholungen.

## Zeitlimits

Die Zeitlimits stehen unter **Trainings-Vorgaben** und im Bereich **Erweitert** eines Tabs.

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

Die Sprachwahl steht oben im Fenster und auf der Einstellungsseite unter **Allgemein**: Deutsch, Englisch, Französisch, Italienisch, Spanisch oder Niederländisch. Sie wirkt sofort, auch in der Lauf-Auswahl und im App-Menü. Beim ersten Start nimmt die App die erste unterstützte Systemsprache, sonst Englisch. Eine selbst gewählte Sprache bleibt für spätere Starts gespeichert, unabhängig von den Trainingseinstellungen.

Datei-, Pfad-, Prüf- und Optimierer-Meldungen folgen der gewählten Sprache. **Mit Modell füllen** schreibt neue Ziel- und Auftragstexte in dieser Sprache. Vorhandene Aufträge, Skill-Inhalte und Agent-Antworten behalten ihre Originalsprache.

## Aktionsbuttons

- **Start:** Beginnt die Sitzung mit den aktuellen Einstellungen.
- **Abbrechen:** Bricht diese Sitzung ab. Bereits vorbereitete Entwürfe und die beste Fassung bleiben im Sitzungsbericht verfügbar.
- **Projekt:** Öffnet die [Projektansicht](/docs/projekt-metadatei/#projektansicht) mit allen Skills, Szenarien und dem Trainingsstand.
- **+ Training:** Öffnet eine weitere Trainingssitzung und kopiert die Formulareinstellungen des aktiven Tabs, auch seine Abweichungen unter **Erweitert**.
- **Zahnrad (Einstellungen):** Öffnet die [Einstellungsseite](#einstellungsseite), ebenso `⌘,` beziehungsweise `Strg+,`.
- **Im Projekt speichern:** Schreibt Auftrag und Prüfung unter der Szenario-ID in `.skill-trainer/project.yaml`.
- **Änderungen übernehmen:** Speichert das geänderte Skill-Ergebnis mit Backup bei vorhandenen Skills.
- **Sitzung öffnen:** Öffnet die gespeicherten Sitzungsunterlagen im Dateimanager.

Die letzten beiden Aktionen und die Bedeutung von „übernommen“ erklärt [Ergebnisse](/docs/ergebnisse/).
