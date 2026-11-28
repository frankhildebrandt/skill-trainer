---
title: Anbieter & Abrechnung
description: Welcher Inference-Anbieter mit Abo und welcher pro Token läuft, warum Claude nur mit API-Schlüssel geht und wie die App das erzwingt.
section: Referenz
order: 75
---

Auf der [Einstellungsseite](/docs/einstellungen/#anbieter-und-anmeldung) legst du Verbindungen zu Inference-Anbietern an. Im Trainingsformular wählst du für **Zielmodell** und **Optimierer** je eine davon. Das Zielmodell führt Trainingsläufe, Gates, Schlussmessung und Testskripterstellung aus, der Optimierer Reflexion, Entwürfe und Slow-Update. Standardmäßig nutzt der Optimierer die Verbindung des Zielmodells; warum sich getrennte Anbieter oft lohnen, erklärt [Für welches Modell trainiere ich?](/docs/fuer-welches-modell/). Wie du dafür bezahlst, hängt vom Anbieter und von der Anmeldung ab. Einrichtung und Anmeldung beschreibt [Installation](/docs/installation/), alle Verbindungsfelder stehen unter [Einstellungen](/docs/einstellungen/#anbieter-und-api-endpunkt). Die Einstellungsseite zeigt bei jeder Verbindung einen kurzen Hinweis zur Abrechnung nach der folgenden Tabelle.

## Abo oder pro Token?

| Anbieter | Anmeldung | Abrechnung |
| --- | --- | --- |
| **Cursor** | Browser-Anmeldung über **Anmelden** oder `CURSOR_API_KEY` | Über deine Cursor-Nutzung |
| **OpenAI · ChatGPT-Abo (Codex App Server)** | Anmeldung der lokal installierten Codex CLI, per `codex login` oder **Anmelden** | Die Codex-Anmeldung bestimmt Zugang und Abrechnung; mit ChatGPT-Konto über dein ChatGPT-Abo |
| **OpenAI · API-Schlüssel** | `OPENAI_API_KEY` | Pro Token über dein OpenAI-API-Konto |
| **Anthropic Claude** | Nur `ANTHROPIC_API_KEY` aus der [Claude Console](https://platform.claude.com) | Pro Token über deinen Console-Account; kein Claude-Abo |
| **OpenRouter** | `OPENROUTER_API_KEY` | Pro Token nach den Preisen von OpenRouter |
| **Ollama, MLX, LM Studio** | Lokaler Server, meist ohne Schlüssel | Keine Anbieterkosten; die Modelle laufen auf deinem Rechner |
| **OpenAI-kompatibel** | Frei wählbare Schlüsselvariable oder keine | Je nach Endpunkt |

Bei allen Anbietern mit Abrechnung pro Token verursacht jeder Lauf Kosten: jeder Trainingslauf, jede Seite eines Gates, die Schlussmessung und jeder Optimiereraufruf. Abgerechnet wird pro Rolle beim jeweiligen Anbieter. Ein lokales Zielmodell mit einem Optimierer, der pro Token abrechnet, kostet also nur die Optimiereraufrufe. Wie viele Läufe eine Sitzung höchstens braucht, zeigt die Schätzung unter dem Formular; siehe [Laufbudget](/docs/einstellungen/#laufbudget). Edit- und Laufbudgets sind Grenzen der App, kein Geld- oder Tokenbudget. Was eine Sitzung tatsächlich verbraucht hat, zeigt die App nach jedem Lauf als Tokens und, wo der Anbieter einen meldet, als Betrag; siehe [Verbrauch und Kosten](/docs/ergebnisse/#verbrauch-und-kosten).

## Warum kein Claude-Abo?

Kurz: Anthropic erlaubt es nicht. In der [Übersicht zum Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) heißt es im Abschnitt „Get started“:

> „Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK. Use the API key authentication methods described in the Quickstart instead.“

Sinngemäß: Ohne vorherige Genehmigung erlaubt Anthropic Drittanbietern nicht, in ihren Produkten die claude.ai-Anmeldung oder die Kontingente eines Claude-Abos wie Pro oder Max anzubieten. Das gilt ausdrücklich auch für Agents, die auf dem Claude Agent SDK aufbauen. Stattdessen sollen sie die Anmeldung per API-Schlüssel verwenden.

Skill Trainer ist ein solches Produkt: Der Anbieter Anthropic Claude läuft über das Claude Agent SDK. Die App bietet deshalb keine Anmeldung mit einem Claude-Abo an und verwendet nur einen API-Schlüssel aus der Claude Console, der pro Token abgerechnet wird. Das gilt auch dann, wenn du auf demselben Rechner in Claude Code mit deinem Abo angemeldet bist.

### So erzwingt die App den API-Schlüssel

Die App verlässt sich nicht darauf, dass zufällig keine andere Anmeldung vorhanden ist. Jeder Claude-Lauf ist doppelt abgesichert.

**Eigene Umgebung** (`src/trainer/claude-env.ts`): Das SDK startet sein Claude-Code-Programm nicht mit der Umgebung der App, sondern mit einer eigens zusammengestellten:

- Alle Variablen, die mit `ANTHROPIC_` oder `CLAUDE` beginnen, werden entfernt, ebenso alle anderen Zugangsdaten. Damit kann keine geerbte Variable eine claude.ai-Anmeldung, ein Bearer-Token, ein Gateway oder einen Cloud-Anbieter auswählen.
- `ANTHROPIC_API_KEY` erhält den Wert der in der Verbindung eingestellten Schlüsselvariable und ist die einzige Zugangsangabe.
- `CLAUDE_CONFIG_DIR` zeigt auf einen neuen, leeren Ordner, der nur für diesen Lauf angelegt und danach gelöscht wird. Eine gespeicherte Anmeldung aus deiner eigenen Claude-Code-Konfiguration ist dort nicht vorhanden.
- `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` sorgt dafür, dass Bash-Befehle und Hooks des Agenten ohne Zugangsdaten laufen. `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` schaltet nicht nötigen Netzverkehr ab.

Außerdem lädt die Sitzung keine Benutzer-, Projekt- oder lokalen Einstellungen (`settingSources: []`), also auch keine dort hinterlegten Schlüssel-Helfer.

**Kontrolle der Anmeldequelle** (`src/trainer/claude-auth.ts`): Zu Beginn jeder Sitzung meldet das SDK, woher der Schlüssel stammt (`apiKeySource`). Die App akzeptiert nur `ANTHROPIC_API_KEY`. Meldet die Sitzung etwas anderes, etwa eine claude.ai-Anmeldung, einen gespeicherten Console-Schlüssel oder einen Helfer, bricht die App den Lauf ab, bevor das Modell arbeitet. Dasselbe gilt, wenn Modellausgaben vor dieser Meldung eintreffen. Im Log steht dann: „Anthropic Claude läuft nur mit einem API-Schlüssel.“

Fehlt die Schlüsselvariable oder ist sie leer, startet gar kein Lauf.

### Warum es bei OpenAI über den Codex App Server geht

Bei **OpenAI → ChatGPT-Abo (Codex App Server)** baut Skill Trainer keine eigene ChatGPT-Anmeldung. Die App startet die von dir installierte [Codex CLI](https://learn.chatgpt.com/docs/cli) als lokalen Unterprozess `codex app-server` und spricht über `stdio` mit ihr. Der [Codex App Server](https://developers.openai.com/codex/app-server) ist die Schnittstelle, über die Codex Clients wie seine VS-Code-Erweiterung betreibt.

Anmeldung und Zugangsdaten bleiben bei Codex: Die App fragt nur den Anmeldestatus ab und lässt bei **Anmelden** Codex den eigenen Anmeldeablauf starten. Ein ChatGPT-Passwort oder -Token sieht Skill Trainer nicht. Zugang und Abrechnung richten sich nach der Anmeldung deiner Codex CLI.

Für das Claude Agent SDK gibt es diesen Weg nicht, weil Anthropic die Abo-Anmeldung in Produkten Dritter wie oben zitiert ausschließt.

### Warum kein Umweg über die lokale `claude`-CLI?

Naheliegend wäre, statt des SDK einfach die bei dir installierte und mit dem Abo angemeldete `claude`-CLI zu starten. Das macht Skill Trainer bewusst nicht:

- **Die Vorgabe hängt nicht am Programm.** Anthropic untersagt, die claude.ai-Anmeldung oder Abo-Kontingente in einem Drittanbieter-Produkt anzubieten. Ob das Produkt dafür das SDK oder deine lokale CLI aufruft, ändert daran nichts; die Trainingsläufe würden in beiden Fällen dein Abo-Kontingent verbrauchen.
- **Die App nutzt dein Claude Code gar nicht.** Das Claude Agent SDK bringt sein eigenes Claude-Code-Programm mit. Skill Trainer verwendet ausschließlich dieses, mit eigener Umgebung und leerem Konfigurationsordner. Eine eigene Installation von Claude Code ist nicht nötig und wird nicht angesprochen.
- **Die Kontrolle würde greifen.** Selbst wenn eine Abo-Anmeldung in die Sitzung geriete, meldete das SDK eine andere `apiKeySource`, und die App bräche den Lauf ab.

Wenn du dein Claude-Abo für eigene Arbeit nutzen willst, verwende dafür Claude Code direkt. Für Skill Trainer brauchst du einen API-Schlüssel aus der Claude Console.
