---
title: Glossar
description: Begriffe aus Trainingsformular, Verlauf und Bericht kurz erklärt, von Baseline bis Zielmodell.
section: Referenz
order: 110
---

Kurze Erklärungen der Begriffe, die im Trainingsformular, im Verlauf und im Bericht vorkommen. Die Fragezeichen neben den Formularfeldern der App führen direkt hierher. Ausführlich beschreiben [So arbeitet das Training](/docs/training/) und [Alle Einstellungen](/docs/einstellungen/) die Abläufe und Standardwerte.

## Abweichung

Ein Trainingswert, den ein Tab im Bereich **Erweitert** anders setzt als die [Trainings-Vorgaben](#trainings-vorgaben). Er gilt nur für diesen Tab. Ein Wert gleich der Vorgabe ist keine Abweichung; der Tab folgt dann späteren Änderungen der Vorgabe. Details: [Erweitert](/docs/einstellungen/#erweitert).

## Agent-Lauf

Ein einzelner Durchgang des Zielmodells in einer eigenen, frischen Kopie des Projekts. Trainingsläufe, Baseline, beide Seiten eines Gates und die Schlussmessung bestehen aus Agent-Läufen. Nach jedem Lauf führt die App den Prüfbefehl selbst aus. Auch jeder Optimiereraufruf, ein Entwurf und ein vom Agenten geschriebenes Testskript zählen als Lauf im [Laufbudget](#laufbudget).

## Baseline

Der Ausgangsstand vor dem Training: Der unveränderte Skill bearbeitet den [Trainingsauftrag](#trainingsauftrag) in so vielen frischen Läufen, wie unter **Gate** eingestellt. Die Baseline dient der Anzeige im Verlauf. Gate-Entscheidungen vergleichen nicht mit ihr, sondern messen die bisherige Fassung jedes Mal neu; siehe [Gepaartes Gate](#gepaartes-gate).

## Beste Fassung

Die zuletzt übernommene Fassung des Skill-Ordners. Wurde in der Sitzung ein [Kandidat](#kandidat) übernommen, stammen Baseline- und Bestwert im Bericht aus der [Schlussmessung](#schlussmessung).

## Dateioperation

Eine Änderung des Optimierers an einer ganzen Datei im Skill-Ordner: schreiben, ersetzen oder löschen. So kann er `SKILL.md` vollständig neu schreiben oder Referenzen und Skripte anlegen. **Datei-Edits pro Schritt** begrenzt ihre Anzahl, **Zeichen pro Datei-Edit** die Länge einer einzelnen Operation. Die [Lernrate](#lernrate) gilt für sie nicht.

## Edit-Budget

Die Grenzen für einen Optimierer-Vorschlag: Anzahl und Länge der [Text-Edits](#text-edit), die Summe neu hinzugefügter Zeichen pro Schritt sowie Anzahl und Länge der [Dateioperationen](#dateioperation). **Optimizer ohne Edit-Budget** hebt diese Grenzen auf und setzt die Lernrate aus. Laufbudget und Zeitlimits bleiben bestehen.

## Gate

Die Bewertung, ob eine Änderung am Skill bleibt. Der Formularwert **Gate** legt fest, wie viele frische Wiederholungen jede Seite bekommt. Er gilt auch für Baseline, Slow-Update und Schlussmessung. Weil ein Gate immer zwei Seiten misst, kostet es doppelt so viele Läufe. Wie verglichen wird, erklären [Gepaartes Gate](#gepaartes-gate) und [Lexikografischer Vergleich](#lexikografischer-vergleich).

## Gate-Score

Der Prozentwert in Balken und Bericht. Er verdichtet jeden Lauf zu 85 % Erfolg (Prüfbefehl mit Exit 0) und 15 % Effizienz anhand der Werkzeugaufrufe und mittelt über die Wiederholungen. Fehlgeschlagene Läufe erhalten 0 Punkte. Der Gate-Score dient nur der Anzeige; über Übernahme oder Ablehnung entscheidet der [lexikografische Vergleich](#lexikografischer-vergleich). Details: [Wie der angezeigte Score entsteht](/docs/training/#wie-der-angezeigte-score-entsteht).

## Gepaartes Gate

Bisherige Fassung und [Kandidat](#kandidat) bearbeiten beide den Hauptauftrag in neuen Läufen, jede Seite gleich oft. Die Läufe beider Seiten wechseln sich ab, damit sie unter denselben Bedingungen laufen. So wird der Kandidat nie mit einem alten, womöglich zufällig guten Wert verglichen. Zusätzliche Trainingsaufträge werden im Gate nicht bewertet.

## Gleichstand

Der Kandidat ist nach dem [lexikografischen Vergleich](#lexikografischer-vergleich) nicht strikt besser, etwa bei gleich vielen Treffern ohne mindestens 10 % weniger Werkzeugaufrufe. Das gilt auch, wenn beide Seiten alle Läufe bestehen oder keinen. Bei Gleichstand wird der Kandidat verworfen, und die bisherige Fassung bleibt.

## Inference-Anbieter

Der Dienst, über den die Modellaufrufe einer Rolle laufen: Cursor, OpenAI, Anthropic Claude oder ein OpenAI-kompatibler Endpunkt wie OpenRouter oder Ollama. [Zielmodell](#zielmodell) und [Optimierer](#optimierer) wählen je eine [Verbindung](#verbindung) zu einem Anbieter. Standardmäßig nutzt der Optimierer die des Zielmodells; siehe [Für welches Modell trainiere ich?](/docs/fuer-welches-modell/). Ob mit Abo oder pro Token abgerechnet wird, steht unter [Anbieter & Abrechnung](/docs/anbieter-und-abrechnung/).

## Kandidat

Die Fassung des Skill-Ordners nach einem Vorschlag des [Optimierers](#optimierer). Sie wird nur übernommen, wenn sie ihr [gepaartes Gate](#gepaartes-gate) gewinnt.

## Laufbudget

Die Höchstzahl an Agent-Läufen einer Sitzung, voreingestellt sind 48 unter **Maximale Agent-Läufe**. Die App berechnet vor dem Start eine Obergrenze aus Baseline, Training, Gates, Schlussmessung, Optimierer, optionalem Entwurf und optionalem Testskript. Liegt sie über dem Budget, wird der Start abgewiesen. **Ohne Laufbudget** hebt diese Grenze auf. Das Laufbudget ist kein Geld- oder Tokenbudget. Details: [Laufbudget](/docs/einstellungen/#laufbudget).

## Leeres Gate

Kurz für **Gate auf leerem Repository**. Vorprüfung, Baseline, beide Seiten jedes Gates und die Schlussmessung laufen dann in neuen leeren Git-Repositories, die nur den Skill und gegebenenfalls das Prüfskript enthalten. Die Trainingsläufe bleiben in Projektkopien. Gedacht für Skills, die etwas ohne vorhandenen Projektcode erzeugen sollen. Im leeren Gate hat der Zielagent Dateiwerkzeuge, aber keine Shell. Details: [Gate auf leerem Repository](/docs/training/#gate-auf-leerem-repository).

## Lernrate

Die Höchstzahl an [Text-Edits](#text-edit) in einem Optimierer-Vorschlag. Sie sinkt über die Fine-Tuning-Schritte bis auf 1. Bei einem einzigen Schritt bleibt sie am Startwert. Für [Dateioperationen](#dateioperation) gilt ein eigenes Budget.

## Lexikografischer Vergleich

So entscheidet das Gate, in fester Reihenfolge:

1. **Treffer:** Mehr Läufe mit Exit 0 gewinnen immer, egal wie viele Werkzeugaufrufe sie brauchen.
2. **Aufwand:** Nur bei gleich vielen Treffern zählen die Werkzeugaufrufe. Der Kandidat muss über seine erfolgreichen Läufe im Mittel mindestens 10 % weniger brauchen.

Alles andere ist ein [Gleichstand](#gleichstand). Der Name kommt vom Wörterbuch: Wie dort zuerst der erste Buchstabe zählt, zählt hier zuerst die Trefferzahl.

## Optimierer

Das Modell, das den Skill-Ordner überarbeitet. Es erhält den Skill, seine Begleitdateien sowie Treffer, Fehler, Ausgaben und Diffs der Trainingsläufe und schlägt [Text-Edits](#text-edit) und [Dateioperationen](#dateioperation) vor. In den Workflows Vortraining und Create Skill schreibt es auch den Entwurf. Der Optimierer kann einen anderen [Anbieter](#inference-anbieter) als das [Zielmodell](#zielmodell) nutzen, typischerweise ein stärkeres Modell. Beide dürfen auch dasselbe Modell sein.

## Parallel

Wie viele Läufe eines Trainings- oder Bewertungs-Batches höchstens gleichzeitig laufen. Die Gesamtzahl der Läufe ändert sich dadurch nicht.

## Projekt-Metadatei

Die Datei `.skill-trainer/project.yaml` im Repository. Sie legt fest, wo die Skills eines Projekts liegen, unter welcher URI ein MCP-Server sie ausliefert und mit welchen Einstellungen und [Szenarien](#szenario) jeder Skill trainiert wird. Aufbau und Schlüssel beschreibt [Projekt-Metadatei und Trainingsstand](/docs/projekt-metadatei/).

## Prüfung

Das messbare Erfolgskriterium. Nach jedem Agent-Lauf führt die App den Prüfbefehl selbst aus; **Exit 0 bedeutet Erfolg**. Den Befehl gibst du entweder selbst vor (**Testbefehl**), oder das Zielmodell schreibt zuerst ein Testskript (**Agent schreibt das Testskript**). Details: [Prüfung und Testskripte](/docs/pruefung/).

## Schlussmessung

Wurde in der Sitzung ein Kandidat übernommen, laufen Ausgangsskill und beste Fassung am Ende noch einmal gepaart. Baseline und Bestwert im Bericht stammen aus dieser Messung, nicht aus dem Gate, das den Gewinner ausgewählt hat. So zeigt der Bericht keinen Glückswert.

## Schritt

Ein regulärer Zyklus aus [Trainingsläufen](#trainingslauf), [Optimierer](#optimierer)-Vorschlag und [Gate](#gate). **Schritte** legt fest, wie viele davon eine Sitzung hat. Kann der Optimierer keine gültige Änderung anwenden, entfällt das Gate dieses Schritts.

## Slow-Update

Ein zusätzlicher Optimierer-Vorschlag nach den regulären Schritten. Er kann eine dauerhafte Lernnotiz im Skill ergänzen und weitere Änderungen vorschlagen. Auch er muss ein gepaartes Gate gewinnen. Ausgeschaltet entfallen dieser Vorschlag und sein Gate.

## Szenario

Ein [Trainingsauftrag](#trainingsauftrag) mit seiner [Prüfung](#prüfung), gespeichert unter einer ID in der [Projekt-Metadatei](#projekt-metadatei). Die Projektansicht öffnet daraus ein Training mit ausgefülltem Formular. Unter derselben ID vermerkt die App das Ergebnis im [Trainingsstand](#trainingsstand).

## Text-Edit

Eine Änderung des Optimierers an einer Textstelle, etwa eine Ersetzung oder Einfügung in `SKILL.md`. Die [Lernrate](#lernrate) begrenzt ihre Anzahl, **Zeichen pro Text-Edit** die Länge eines einzelnen Edits und **Neue Zeichen pro Schritt** die Summe hinzugefügter Zeichen.

## Tool Calling

Die Fähigkeit eines Modells, Werkzeuge aufzurufen, etwa um Dateien zu lesen, zu ändern oder Befehle auszuführen. Das [Zielmodell](#zielmodell) braucht sie in jedem Lauf, der Optimierer für die Entwürfe von Vortraining und Create Skill. Bei OpenAI-kompatiblen Endpunkten müssen Modell und Server sie unterstützen; siehe [Das Zielmodell muss Tool Calling können](/docs/fuer-welches-modell/#das-zielmodell-muss-tool-calling-können).

## Trainingsauftrag

Die Hauptaufgabe, an der der Skill gemessen wird. Baseline, Gates und Schlussmessung verwenden immer diesen Auftrag. Er sollte konkret sein und von der [Prüfung](#prüfung) erkannt werden.

## Trainingslauf

Ein Agent-Lauf, dessen Ergebnis der Optimierer als Lernmaterial bekommt. **Training** legt fest, wie viele Trainingsläufe pro Schritt starten. Sie entscheiden nicht über Übernahme; das tut allein das Gate.

## Trainingsstand

Die Datei `.skill-trainer/state.json` im Repository. Die App hält darin je [Szenario](#szenario) das letzte Ergebnis fest, mit Prüfsummen von Skill und Szenario. Die Projektansicht zeigt daraus, ob ein Szenario untrainiert, aktuell oder veraltet ist.

## Trainings-Vorgaben

Die Startwerte jedes Trainings-Tabs auf der Einstellungsseite: Schritte, Training, Gate, Parallel, Slow-Update, Zeitlimits, Lernrate, Edit-Budgets und Laufbudget. Ein Tab weicht nur mit einer [Abweichung](#abweichung) davon ab. Details: [Trainings-Vorgaben](/docs/einstellungen/#trainings-vorgaben).

## Treffer

Ein Lauf, nach dem der Prüfbefehl mit Exit 0 endet; im Verlauf als **grün** markiert. Ein Lauf, der das Lauf-Zeitlimit oder ein Modelllimit erreicht, zählt als Fehlschlag.

## Übernommen und verworfen

Ein Kandidat ist **übernommen**, wenn er sein Gate strikt gewonnen hat; er wird dann zur neuen bisherigen Fassung. Andernfalls ist er **verworfen**, und die bisherige Fassung bleibt. „Übernommen“ betrifft nur die Sitzung: In deinen Skill-Ordner schreibt die App erst, wenn du **Änderungen übernehmen** klickst; siehe [Ergebnisse](/docs/ergebnisse/).

## Verbindung

Ein benannter Zugang zu einem [Inference-Anbieter](#inference-anbieter) mit Basis-URL und Name der Schlüsselvariable. Verbindungen legst du auf der Einstellungsseite an, testest und löschst sie dort; alle Tabs teilen sie. Im Trainingsformular wählt jede Rolle eine Verbindung. Details: [Anbieter und Anmeldung](/docs/einstellungen/#anbieter-und-anmeldung).

## Vorprüfung

Vor dem Training führt die App den Prüfbefehl auf einer frischen Ausgangskopie aus. Er muss fehlschlagen. Besteht er bereits, stoppt das Training, weil derselbe Test sonst auch Nichtstun als Erfolg werten könnte.

## Weitere Aufträge

Varianten des Trainingsauftrags, eine pro Zeile. Sind welche vorhanden, verwenden die Trainingsläufe sie reihum als Aufgaben-Pool; ohne Varianten den Hauptauftrag. Das Gate bewertet immer den Hauptauftrag.

## Workflow

Legt fest, was die Sitzung mit dem Skill macht: **Fine-Tuning** misst und verbessert einen vorhandenen Skill, **Vortraining** arbeitet einen vorhandenen Skill nach einer Beschreibung um, **Skill erstellen** (Create Skill) schreibt einen neuen. Vortraining und Skill erstellen erzeugen zunächst einen ungemessenen Entwurf, auf Wunsch gefolgt von Fine-Tuning. Details: [Die drei Workflows](/docs/workflows/).

## Zeitlimits

**Lauf (Minuten)** begrenzt einen einzelnen Trainings-, Baseline- oder Gate-Lauf, nicht die ganze Sitzung. **Prüfung (Sekunden)** begrenzt eine Ausführung des Prüfbefehls. Ein Lauf, der sein Zeitlimit erreicht, zählt als Fehlschlag.

## Ziel

Wie allgemein der Optimierer den Skill formulieren soll. **Allgemein** verlangt ein wiederverwendbares Verfahren. **Dieser Auftrag** beziehungsweise **Dieser Zweck** erlaubt konkrete Befehle, Pfade, APIs und Fallstricke für genau diese Aufgabe. **In eigenen Worten** gibt zusätzliche Ausrichtung.

## Zielmodell

Das Modell, für das der Skill trainiert wird. Es führt Trainingsläufe, Baseline, Gates und Schlussmessung aus und schreibt bei Agent-Prüfung auch das Testskript. Es bleibt während des Trainings gleich; verändert wird nur der Skill-Ordner. Oft ist es ein kleineres Modell als der [Optimierer](#optimierer), etwa lokal über Ollama, und es muss [Tool Calling](#tool-calling) können. Mehr dazu unter [Für welches Modell trainiere ich?](/docs/fuer-welches-modell/).
