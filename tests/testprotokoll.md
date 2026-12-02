# Testnachweis – Erweiterung „Menschliche Freigabe, Protokoll, Fehlerbehandlung“

Stand: 02.12.2026 · Workflow-Version 2 (`workflow/workflow.json`)

## 1. Import- und Strukturprüfung in n8n ✅

| Prüfung | Ergebnis |
|---|---|
| JSON gültig, keine doppelten Node-Namen oder IDs, alle Verbindungen zeigen auf vorhandene Nodes | bestanden |
| Import per `n8n import:workflow` in eine frische n8n-Instanz (Version 2.50.6) | „Successfully imported 1 workflow.“ |
| Workflow im Editor geöffnet | alle 40 Nodes und 5 Notizen werden angezeigt (siehe `screenshots/workflow-gesamt.png`) |
| Warnsymbole im Editor | nur an den 18 Nodes, die Zugangsdaten brauchen (Ollama, Google Sheets, Gmail, Telegram). Das ist in einer frischen Instanz ohne Credentials so erwartet. Logik-Nodes (Set, IF, Switch, Code, Error Trigger) zeigen keine Warnung |
| Parameter der Send-and-Wait-Freigabe gegen den n8n-Quellcode geprüft | `approvalOptions` (`double`, eigene Button-Texte), `limitWaitTime` (24 h) und Rückgabe `data.approved` stimmen. Nach Ablauf des Zeitlimits gibt der Node die Eingangsdaten ohne `data.approved` weiter, der IF-Node leitet dann in den Entwurfs-Zweig |

## 2. Automatischer Logiktest der Einstufung ✅

`node tests/test-einstufung.js` – liest den Code direkt aus dem Workflow-Export, simuliert die KI-Antworten.

- **1. Lauf:** 10 von 11 bestanden. Fall 10 (Wissensbasis leer, Score 75) ergab **A** und hätte eine automatische Einladung ausgelöst.
- **Korrektur:** Regel „Wissensbasis leer → höchstens B“ im Code-Node ergänzt.
- **2. Lauf:** **11 von 11 bestanden**. Ausführliche Tabelle: `tests/testergebnis-einstufung.md`.

## 3. End-to-End-Test in der eigenen n8n-Instanz (mit Ollama, Google, Telegram)

> Diese Tabelle fülle ich beim Testlauf in meiner n8n-Installation aus, die Screenshots lege ich in `screenshots/`.

| # | Testfall (aus `daten/beispiel-bewerbungen.csv`) | erwartet | Ist: Kategorie / Score | Telegram | Mail / Entwurf | Protokoll-Eintrag | OK |
|---|---|---|---|---|---|---|---|
| 1 | erfahrener B2B-Telefonverkäufer | A, Einladung sofort | | Info „Neuer A-Bewerber“ | Einladung versendet | „Einladung versendet“ | |
| 2 | Selbstständigkeit in Planung | B, Freigabe → **Senden** klicken | | Freigabe-Nachricht mit Buttons | Rückfragen versendet | „Rückfragen versendet“, Sheet: Freigabe mit Zeitstempel | |
| 3 | wenig Terminierungserfahrung | B, Freigabe → **Nicht senden** klicken | | Freigabe-Nachricht | nur Entwurf | „Rückfragen nicht freigegeben“ | |
| 4 | Studentin, nicht selbstständig | C | | „Absage-Entwurf liegt in Gmail“ | nur Entwurf | „Absage-Entwurf angelegt“ | |
| 5 | Fall 1 erneut | Dublette | | „Doppelte Bewerbung“ | keine | „Dublette erkannt“ | |
| 6 | 150 Termine pro Monat | A oder B + Prüfhinweis | | ggf. Freigabe mit ⚠️-Hinweis | je nach Kategorie | | |
| 7 | Fall 3 erneut mit neuer E-Mail, **keine** Reaktion auf die Freigabe (Zeitlimit für den Test auf 2 Minuten stellen) | nur Entwurf nach Ablauf | | Freigabe-Nachricht | Entwurf | „Rückfragen nicht freigegeben“ | |
| 8 | Google-Sheet-ID im Node „Protokoll schreiben“ absichtlich falsch, Workflow aktiv | Fehleralarm | | „🚨 Fehler im Bewerber-Workflow“ | – | – (Sheet nicht erreichbar) | |
| 9 | n8n neu starten ohne Teil 1, Fall 1 mit neuer E-Mail | B + „Wissensbasis leer“ | | Freigabe mit Hinweis | – | | |

## 4. Abnahmekriterien

Der Workflow gilt als zuverlässig, wenn

- alle Logiktests grün sind,
- im End-to-End-Test kein KI-Text und keine Absage ohne Klick versendet wurde,
- jede Aktion genau eine Zeile im Blatt *Protokoll* erzeugt hat,
- ein provozierter Fehler innerhalb einer Minute als Telegram-Alarm ankommt.
