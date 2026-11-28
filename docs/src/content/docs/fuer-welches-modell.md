---
title: Für welches Modell trainiere ich?
description: Zielmodell und Optimierer getrennt wählen. Ein starkes Modell verbessert den Skill, gemessen wird mit dem Modell, auf dem er später läuft.
section: Anwendung
order: 45
---

Ein Skill wird für ein bestimmtes Modell trainiert: für das Modell, das ihn später benutzt. Skill Trainer trennt deshalb zwei Rollen. Das **Zielmodell** bearbeitet die Aufgaben, und an seinen Ergebnissen wird gemessen. Der **Optimierer** liest diese Ergebnisse und schreibt den Skill um. Beide Rollen wählst du im Trainingsformular getrennt, jede mit eigener Verbindung, eigener Modellliste und eigenem Anmeldestatus.

## Zwei Rollen, zwei Anbieter

| Rolle | Was sie tut | Läuft über |
| --- | --- | --- |
| **Zielmodell** | Trainingsläufe, Baseline, beide Seiten jedes Gates, Schlussmessung und bei Agent-Prüfung das Testskript | die Verbindung unter **Zielmodell** |
| **Optimierer** | Reflexion nach jedem Schritt, Entwurf bei Vortraining und Create Skill, Slow-Update | die Verbindung unter **Optimierer** |

**Mit Modell füllen** nimmt das Modell, das der Knopf nennt: beim Fine-Tuning das Zielmodell, bei einem reinen Entwurf den Optimierer. Die Analyse läuft über den Anbieter dieser Rolle.

Standardmäßig steht beim Optimierer **Wie Zielmodell**. Er nutzt dann dieselbe Verbindung und wechselt mit, wenn du die Verbindung des Zielmodells änderst. Sobald du beim Optimierer eine andere Verbindung auswählst, nutzt er deren Anmeldung, Basis-URL und Schlüsselvariable. Mit **Wie Zielmodell** kehrst du zur gemeinsamen Verbindung zurück. Verbindungen legst du auf der [Einstellungsseite](/docs/einstellungen/#anbieter-und-anmeldung) an. Ohne anschließendes Fine-Tuning ist nur der Optimierer sichtbar, weil kein Zielmodell läuft.

Nutzen die Rollen verschiedene Anbieter, zeigt die Kopfzeile beide, jeweils mit Rolle und Anmeldestatus. Der Bericht nennt am Ende Modell und Anbieter beider Rollen, und der [Verbrauch](/docs/ergebnisse/#verbrauch-und-kosten) steht dort getrennt nach Rolle.

## Starker Optimierer, schwächeres Zielmodell

Das ist das typische Muster. Der Skill ist der trainierbare Zustand, das Zielmodell bleibt während der ganzen Sitzung fest. Ein kleines Modell profitiert am meisten von einem genauen Skill, kann aber seine eigenen Fehlschläge schlecht analysieren. Ein starkes Modell kann das gut. Deshalb lässt du das starke Modell optimieren und misst mit dem kleinen.

Über Übernahme entscheidet allein das [gepaarte Gate](/docs/glossar/#gepaartes-gate), und das läuft auf dem Zielmodell. Eine Änderung bleibt also nur, wenn sie dem kleinen Modell tatsächlich hilft. Was das starke Modell selbst könnte, spielt keine Rolle.

### Beispiel: lokales Zielmodell, Claude als Optimierer

Du willst einen Skill für ein Modell mit rund 30 Milliarden Parametern verbessern, das bei dir über Ollama läuft.

1. Lege auf der Einstellungsseite unter **Anbieter & Anmeldung** je eine Verbindung **Ollama** und **Anthropic Claude** an. Bei Ollama ist die Basis-URL `http://localhost:11434/v1` voreingestellt, bei Anthropic Claude die Schlüsselvariable `ANTHROPIC_API_KEY`; siehe [Installation](/docs/installation/). **Testen** zeigt, ob beide erreichbar sind.
2. Wähle im Trainingsformular unter **Zielmodell** die **Verbindung → Ollama** und trage das Modell ein, zum Beispiel `qwen3:32b`.
3. Wähle unter **Optimierer** die **Verbindung → Anthropic Claude** und das Modell **Claude Opus 5.5**.
4. Setze unter **Erweitert** **Parallel** auf 1, wenn dein Rechner nur eine Anfrage gleichzeitig schafft, und erhöhe das Zeitlimit **Lauf (Minuten)**. Lokale Modelle brauchen oft länger. Gilt das für alle deine Trainings, ändere stattdessen die Trainings-Vorgaben.
5. Starte das Training. Die Kopfzeile zeigt jetzt **Zielmodell: Ollama** und **Optimierer: Anthropic Claude**.

Abgerechnet wird pro Rolle. Die vielen Läufe des Zielmodells kosten hier nichts, weil sie lokal laufen. Pro Token bezahlst du nur die wenigen Optimiereraufrufe. Welcher Anbieter wie abrechnet, steht unter [Anbieter & Abrechnung](/docs/anbieter-und-abrechnung/).

Andere Kombinationen funktionieren genauso. Ein Modell über OpenRouter kann Zielmodell sein, während OpenAI mit ChatGPT-Abo über den Codex App Server optimiert. LM Studio oder MLX auf dem eigenen Rechner können das Zielmodell stellen, Cursor den Optimierer.

## Das Zielmodell muss Tool Calling können

Jeder Lauf des Zielmodells ist ein Agent-Lauf. Das Modell liest Dateien, ändert sie und führt Befehle aus, und das alles über Werkzeugaufrufe. Ein Modell ohne Tool Calling kann den Auftrag nicht bearbeiten: Jeder Lauf endet ohne Änderung, die Prüfung schlägt immer fehl, und das Gate kann keine bessere Fassung erkennen.

Bei Cursor, Codex und Anthropic Claude ist das gegeben. Bei OpenAI-kompatiblen Endpunkten wie OpenRouter, Ollama, LM Studio oder MLX müssen Modell **und** Server Tool Calling unterstützen. Die App spricht sie über Chat Completions mit Werkzeugen an. Achte in der Modellbeschreibung auf Angaben wie „tools“ oder „function calling“.

So prüfst du ein neues Zielmodell, bevor du eine lange Sitzung startest: Starte eine kurze Sitzung mit einem Schritt und einem Trainingslauf. Öffne im Verlauf einen Baseline-Lauf. Stehen dort Werkzeugaufrufe, kann das Modell Werkzeuge benutzen. Bleibt der Lauf ohne Werkzeugaufruf, wähle ein anderes Modell.

Auch der Optimierer liest bei Vortraining und Create Skill zuerst die Codebase mit Dateiwerkzeugen. Für diese Workflows braucht also auch er Tool Calling. Beim Fine-Tuning liefert er nur Änderungsvorschläge und braucht keine Werkzeuge.

## Was du beachten solltest

- **Der Skill passt zum Zielmodell.** Er wird für genau dieses Modell gemessen. Wechselst du später das Modell, lohnt sich ein neues Training.
- **Beide Rollen dürfen dasselbe Modell sein.** Das ist sinnvoll, wenn das Zielmodell selbst stark genug für die Analyse ist.
- **Daten gehen an beide Anbieter.** Das Zielmodell sieht Auftrag und Projektkopie, der Optimierer Skill, Ausgaben und Diffs der Läufe. Details stehen unter [Dateien und Sicherheit](/docs/dateien-und-sicherheit/#was-geht-an-den-inference-anbieter).
