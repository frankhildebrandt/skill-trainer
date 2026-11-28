---
title: So arbeitet das Training
description: Vorprüfung, Baseline, Optimierung, gepaartes Gate und Schlussmessung nachvollziehen.
section: Anwendung
order: 50
---

Fine-Tuning verändert den Skill-Ordner. Das gewählte Zielmodell bleibt während des Trainings gleich. Die App vergleicht aufeinanderfolgende Skill-Fassungen durch neue Läufe und einen extern ausgeführten Test.

Das Verfahren folgt [SkillOpt](https://microsoft.github.io/SkillOpt/) von Microsoft Research: Der Skill-Ordner ist der trainierbare Zustand, das Modell bleibt fest. Ob eine Änderung bleibt, entscheidet das gepaarte [Gate](#5-gate).

## 1. Vorprüfung

Die App führt den Prüfbefehl auf einer frischen Ausgangskopie aus, bevor das Zielmodell den Auftrag bearbeitet. Der Test muss fehlschlagen. Besteht er bereits, stoppt das Training: Dann könnte derselbe Test auch Nichtstun als Erfolg werten.

Wenn du **Agent schreibt das Testskript** gewählt hast, erstellt das Zielmodell die Prüfung vor dieser Vorprüfung. Bei Vortraining/Create Skill wird zuerst der Entwurf vorbereitet.

Vor jeder Bewertung eines Laufs stellt die App Testdateien des Projekts wieder her, die der Agent geändert oder gelöscht hat. Erkannt werden `*.test.*`, `*.spec.*`, `*_test.*` sowie Dateien unter `test/`, `tests/`, `__tests__/` und `spec/`. Der Lauf vermerkt die wiederhergestellten Dateien, und der Optimierer sieht sie in der Zusammenfassung. Neu angelegte Tests bleiben erhalten.

## 2. Baseline

Der aktuelle Skill bearbeitet den Hauptauftrag in mehreren frischen Läufen. **Gate** legt die Anzahl dieser Wiederholungen fest. Die Baseline zeigt den Ausgangsstand im Verlauf; Gate-Entscheidungen vergleichen nicht mit ihr, sondern messen die bisherige Fassung jedes Mal neu.

## 3. Trainingsläufe

Pro Schritt startet die App so viele Trainingsläufe wie unter **Training** angegeben. **Parallel** begrenzt, wie viele davon gleichzeitig laufen. Jeder Lauf erhält eine eigene Kopie des Projekts und die aktuelle Fassung des ganzen Skill-Ordners.

Sind **Weitere Aufträge** vorhanden, verwendet das Training diese Varianten zyklisch als Aufgaben-Pool. Ohne Varianten verwendet es den Hauptauftrag. Baseline und Gate bleiben immer beim Hauptauftrag.

## 4. Optimierer

Der Optimierer erhält den Skill, die Texte seiner Begleitdateien sowie Treffer, Fehler, Ausgaben und Diffs aus den Trainingsläufen. Verworfene Vorschläge und ausgewählte fehlgeschlagene Gate-Läufe dienen als zusätzliche Gegenbeispiele.

Er schlägt Text-Edits und Dateioperationen vor. Damit kann er auch `SKILL.md` vollständig neu schreiben, Frontmatter ändern oder Referenzen und Skripte ergänzen, ändern oder löschen. Die App wendet nur gültige Änderungen innerhalb der eingestellten Budgets an.

Die **Lernrate** begrenzt Text-Edits und sinkt über die Schritte bis auf 1. Dateioperationen haben separate Grenzen. Wenn keine Änderung angewendet werden kann, wird das Gate dieses Schritts übersprungen.

## 5. Gate

Das Gate ist **gepaart**: Bisherige Fassung und Kandidat bearbeiten beide den Hauptauftrag in neuen Läufen, jede so oft wie unter **Gate** eingestellt. Die Läufe beider Seiten wechseln sich innerhalb von **Parallel** ab, damit sie unter denselben Bedingungen laufen. Die bisherige Fassung wird also nicht mit einem alten, womöglich zufällig guten Wert verglichen.

Der Kandidat wird nur übernommen, wenn er **strikt besser** ist (siehe [Wie verglichen wird](#wie-verglichen-wird)). Bei Gleichstand oder Verschlechterung bleibt die bisherige Fassung erhalten.

Zusätzliche Trainingsaufträge werden im Gate nicht bewertet. Brichst du die Sitzung während eines Gates ab, gilt der Kandidat nicht als verworfen; das unterbrochene Gate wird gar nicht gewertet.

## 6. Slow-Update

Mit eingeschaltetem **Slow-Update** folgt nach den regulären Schritten ein weiterer Optimierer-Vorschlag. Er kann eine dauerhafte Lernnotiz im Skill ergänzen sowie weitere Änderungen vorschlagen. Auch dieser Kandidat muss ein gepaartes Gate gewinnen. Eine Notiz wird nicht allein deshalb behalten, weil sie plausibel klingt.

## 7. Schlussmessung

Wurde in der Sitzung ein Kandidat übernommen, laufen Ausgangsskill und beste Fassung am Ende noch einmal gepaart. Baseline und Bestwert im Bericht stammen aus dieser Messung. So zeigt der Bericht keinen Glückswert aus genau dem Gate-Lauf, mit dem der Gewinner ausgewählt wurde. Die Schlussmessung kann deshalb auch ergeben, dass sich die beste Fassung nicht messbar abhebt.

## Wie verglichen wird

Das Gate vergleicht beide Seiten **lexikografisch**:

1. **Treffer:** Mehr Läufe mit **Prüfbefehl Exit 0** gewinnen immer, egal wie viele Werkzeugaufrufe sie brauchen. Ein Fehlschlag schlägt nie einen Treffer.
2. **Aufwand:** Nur bei gleich vielen Treffern zählen die Werkzeugaufrufe. Der Kandidat muss über seine erfolgreichen Läufe im Mittel mindestens **10 % weniger** Werkzeugaufrufe brauchen.

Alles andere ist Gleichstand und wird verworfen, auch wenn beide Seiten alle Läufe bestehen oder keinen. Log und Schrittkarte nennen für beide Seiten Treffer und mittlere Werkzeugaufrufe.

Ein Lauf, der das Lauf-Zeitlimit oder ein Modelllimit erreicht, etwa 100 Modellrunden, eine abgeschnittene Antwort oder ein volles Kontextfenster, zählt als fehlgeschlagener Lauf. Die Sitzung läuft weiter.

## Wie der angezeigte Score entsteht

Für Balken und Prozentwerte verdichtet die App jeden Lauf zu einem Gate-Score: 85 % Gewicht für **Prüfbefehl mit Exit 0** und 15 % für Effizienz anhand der Werkzeugaufrufe. Fehlgeschlagene Läufe erhalten 0 Punkte. Bei erfolgreichen Läufen gilt:

```text
Effizienz = 1 / (1 + Werkzeugaufrufe / 8)
Gate-Score = 0,85 × Erfolg + 0,15 × Effizienz
```

Der angezeigte Gate-Score ist der Mittelwert der Wiederholungen. Er dient nur der Anzeige; über Übernahme oder Ablehnung entscheidet der lexikografische Vergleich. Er ist keine reine Erfolgsquote: Auch bei lauter erfolgreichen Läufen kann er unter 100 % liegen. Der Bericht nennt deshalb zusätzlich die Zahl grüner Läufe.

## Gate auf leerem Repository

Mit diesem Schalter laufen **Vorprüfung, Baseline, beide Seiten jedes Gates und die Schlussmessung** in neuen leeren Git-Repositories. Enthalten sind dort der Skill und gegebenenfalls das erzeugte Prüfskript. **Die Trainingsläufe laufen weiterhin in Projektkopien.**

Das hilft etwa bei einem Skill, der ein Modul oder Add-on ohne vorhandenen Projektcode erzeugen soll. Der Test muss im leeren Repo fehlschlagen und dort ausführbar sein. Projektdateien, Projekt-Settings und Abhängigkeiten aus dem Trainingsprojekt stehen dem Gate nicht zur Verfügung.

Die Zielagenten im leeren Repo erhalten auf dieses Repo beschränkte Dateiwerkzeuge und keine Shell. Der Trainer selbst führt anschließend den Prüfbefehl aus. Ein Skill für dieses Gate muss daher die nötigen Informationen und Dateien mitbringen; er kann keine Installation per Agent-Shell voraussetzen.

Wie du das Resultat bewertest und speicherst, erklärt [Ergebnisse](/docs/ergebnisse/).
