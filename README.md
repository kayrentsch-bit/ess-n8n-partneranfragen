# ESS Partneranfragen – automatische Vorqualifizierung mit n8n

Ein n8n-Workflow, der Bewerbungen neuer Vertriebspartner der **ESS MODERN AG** entgegennimmt, mit KI-Unterstützung bewertet, im Google Sheet ablegt und je nach Ergebnis die passende Antwort auslöst.

Abschlussprojekt (Pilotprojekt) im Kurs bei Smart Future Campus · Kay Rentsch

---

## Projektziel

Die ESS MODERN AG baut ab Januar 2027 ein Netz selbstständiger Vertriebspartner auf, die Beratungstermine vereinbaren und bei ESS einreichen. Geplant sind zwei bis drei neue Partner pro Monat, bis Ende 2027 sollen 20 bis 30 Partner aktiv telefonieren.

**Das Problem:** Für jeden aktiven Partner kommen deutlich mehr Anfragen rein, als am Ende passen. Bisher landet jede Anfrage einzeln im Postfach, wird von Hand gelesen, in eine Liste übertragen und individuell beantwortet. Das kostet Zeit, Antworten verzögern sich, und gute Bewerber springen ab. Dazu kommt, dass die Grundvoraussetzung (selbstständige Tätigkeit) oft erst im Gespräch auffällt.

**Die Lösung:** Ein Bewerbungsformular, hinter dem ein n8n-Workflow die Vorarbeit übernimmt:

- jede Bewerbung wird einheitlich erfasst und gegen Dubletten geprüft
- eine KI bewertet die fachlichen Angaben nach festen Kriterien
- klare Regeln ordnen in **A** (einladen), **B** (nachfragen) oder **C** (absagen) ein
- A-Bewerber bekommen sofort eine Einladung, und ich werde per Telegram informiert
- Absagen werden **nicht** automatisch verschickt, sondern als Entwurf vorbereitet

**Ziel in Zahlen:** Erste Reaktion an jeden Bewerber in unter fünf Minuten statt ein bis drei Tagen, Bearbeitungszeit pro Anfrage von rund 15 auf etwa 2 Minuten (nur noch Prüfen statt Abtippen).

---

## Verwendete Tools

| Tool | Wofür |
|---|---|
| **n8n** | Workflow-Automatisierung |
| **n8n Form Trigger** | Bewerbungsformular (öffentlicher Link) |
| **OpenAI API** (gpt-4o-mini) | Bewertung der fachlichen Angaben, liefert JSON |
| **Google Sheets** | Bewerberliste, Dublettenprüfung, Auswertung |
| **Gmail** | Einladung, Rückfragen, Absage-Entwurf |
| **Telegram** | Sofortmeldung an mich bei A-Bewerbern und Dubletten |

---

## Workflow

```mermaid
flowchart LR
    F[Bewerbungs-<br/>formular] --> D[Daten<br/>aufbereiten]
    D --> S{Schon im<br/>Sheet?}
    S -- ja --> T1[Telegram:<br/>Hinweis Dublette]
    S -- nein --> K[KI-Bewertung<br/>OpenAI]
    K --> R[Einstufung A/B/C<br/>feste Regeln]
    R --> G[(Google Sheet<br/>Bewerbungen)]
    G --> V{Kategorie}
    V -- A --> MA[Gmail:<br/>Einladung] --> T2[Telegram<br/>an Kay]
    V -- B --> MB[Gmail:<br/>Rückfragen]
    V -- C --> MC[Gmail:<br/>Absage als Entwurf]
```

### Die Schritte im Einzelnen

1. **Bewerbungsformular** (Form Trigger) – 14 Felder: Kontaktdaten, Region, Selbstständigkeit, Erfahrung, Hintergrund, Zielgruppe, realistische Termine pro Monat, Datenschutz-Einwilligung.
2. **Daten aufbereiten** (Set) – Leerzeichen entfernen, E-Mail in Kleinbuchstaben, Zahlen umwandeln, Vorname für die Anrede, eindeutige ID (`P-JJJJMMTT-HHMMSS`) und Eingangszeit.
3. **Dublettenprüfung** (Google Sheets) – sucht die E-Mail-Adresse im Sheet.
4. **Schon beworben?** (IF) – Treffer: Telegram-Hinweis, keine automatische Mail. Kein Treffer: weiter zur Bewertung.
5. **KI-Bewertung** (HTTP Request an OpenAI) – bewertet nach sechs Kriterien mit 0 bis 100 Punkten und liefert Begründung, Stärken, Risiken und Rückfragen als JSON. Prompt siehe [`prompts/bewertungs-prompt.md`](prompts/bewertungs-prompt.md).
6. **Einstufung A/B/C** (Code) – liest die KI-Antwort und entscheidet nach festen Regeln:

   | Bedingung | Kategorie |
   |---|---|
   | Score ab 70 | A |
   | Score 45–69 | B |
   | Score unter 45 | C |
   | nicht selbstständig und nicht geplant | immer C |
   | Selbstständigkeit erst in Planung | höchstens B |
   | KI-Antwort fehlerhaft | B + Hinweis „manuell prüfen“ |

7. **In Google Sheet speichern** – alle Angaben plus Score, Kategorie, Begründung und Status.
8. **Nach Kategorie verteilen** (Switch) – drei Ausgänge:
   - **A:** Einladung zum Kennenlerngespräch mit Terminlink, danach Telegram an mich
   - **B:** persönliche Rückfragen (aus der KI-Bewertung) per Mail
   - **C:** Absage wird als Gmail-**Entwurf** angelegt – ich lese gegen und schicke selbst ab

---

## Repository-Inhalt

```
├── README.md
├── workflow/
│   └── workflow.json              ← Export aus n8n, direkt importierbar
├── prompts/
│   └── bewertungs-prompt.md       ← Bewertungskriterien und Prompt
├── daten/
│   ├── google-sheet-vorlage.csv   ← Spaltenköpfe für das Sheet „Bewerbungen“
│   └── beispiel-bewerbungen.csv   ← 6 Testfälle mit erwartetem Ergebnis
├── erweiterung-read-files-from-disk/  ← Zusatzaufgabe: Bewerberlisten aus Ordner einlesen
└── screenshots/
```

## Erweiterung: Read Files from Disk

Bewerberlisten als CSV (z. B. von Messen) werden aus einem lokalen Ordner eingelesen, bewertet und als sortierte Liste zurückgeschrieben. Details: [`erweiterung-read-files-from-disk/`](erweiterung-read-files-from-disk/README.md)

## Einrichtung

1. In Google Sheets eine Tabelle anlegen, das Blatt **Bewerbungen** nennen und die Kopfzeile aus `daten/google-sheet-vorlage.csv` einfügen.
2. In n8n: *Workflows → Import from File →* `workflow/workflow.json`.
3. Zugangsdaten verbinden: Google Sheets, Gmail, OpenAI, Telegram.
4. Platzhalter ersetzen:
   - `HIER_GOOGLE_SHEET_ID_EINTRAGEN` in den beiden Google-Sheets-Nodes
   - `HIER_TELEGRAM_CHAT_ID_EINTRAGEN` in den beiden Telegram-Nodes
   - `[Terminlink]` in der Einladungsmail (z. B. Calendly oder Microsoft Bookings)
5. Workflow aktivieren und den Formular-Link (Production URL) auf der Website oder in Anzeigen verwenden.

## Tests

Die Datei `daten/beispiel-bewerbungen.csv` enthält sechs erfundene Bewerbungen, die nacheinander über das Formular eingegeben werden:

| # | Fall | Erwartet |
|---|---|---|
| 1 | erfahrener, selbstständiger B2B-Telefonverkäufer | A |
| 2 | Quereinsteigerin, Selbstständigkeit in Planung | B |
| 3 | selbstständig, aber wenig Terminierungserfahrung | B |
| 4 | Studentin, sucht Nebenjob, nicht selbstständig | C |
| 5 | Fall 1 noch einmal | Dublette, keine Mail |
| 6 | verspricht 150 Termine im Monat | A oder B + Prüfhinweis |

---

## Screenshots

> Screenshots in den Ordner `screenshots/` legen oder direkt hier hineinziehen.

![Workflow in n8n](screenshots/workflow-gesamt.png)
![Bewerbungsformular](screenshots/formular.png)
![Google Sheet mit Bewertungen](screenshots/google-sheet.png)
![Einladungsmail](screenshots/mail-einladung.png)
![Telegram-Benachrichtigung](screenshots/telegram.png)

---

## Herausforderungen

**Die KI soll bewerten, aber nicht entscheiden.** Vergibt die KI direkt A, B oder C, schwankt das Ergebnis bei gleichen Angaben und lässt sich schwer begründen. Deshalb liefert sie nur Punkte nach festen Kriterien, die Einstufung macht ein Code-Node mit klaren Regeln. Damit ist jede Entscheidung nachvollziehbar.

**Harte Ausschlusskriterien.** ESS arbeitet ausschließlich mit Selbstständigen und stellt niemanden fest ein. Diese Regel darf nicht von einer guten KI-Bewertung überstimmt werden, deshalb steht sie fest im Code.

**Unzuverlässige KI-Antworten.** Wenn die API ausfällt oder kein gültiges JSON zurückkommt, darf der Workflow nicht abbrechen und der Bewerber nicht verloren gehen. Der HTTP-Node versucht es ein zweites Mal und läuft bei Fehlern weiter, der Code-Node fängt kaputte Antworten ab und stuft dann auf B mit Prüfhinweis.

**Datenschutz.** Name, E-Mail-Adresse und Telefonnummer gehen nicht an OpenAI, nur die fachlichen Angaben. Das Formular holt eine Einwilligung ein. Absagen werden nicht vollautomatisch verschickt, damit keine Entscheidung ohne Menschen fällt (Art. 22 DSGVO).

**Dubletten.** Manche Interessenten schicken das Formular zweimal ab. Ohne Prüfung hätten sie zwei Mails bekommen und stünden doppelt im Sheet.

**Ausdrücke in n8n.** Daten aus früheren Nodes sind nach dem Google-Sheets-Lookup nicht mehr in `$json`. Ich greife deshalb gezielt mit `$('Daten aufbereiten').item.json` darauf zu.

## Lernerfahrungen

- Einen Geschäftsprozess erst sauber aufschreiben, dann automatisieren. Die meisten Fragen kamen beim Festlegen der Kriterien, nicht beim Bauen.
- KI funktioniert am besten mit engem Rahmen: feste Kriterien, festes Antwortformat (JSON), niedrige Temperature.
- Fehlerfälle gehören von Anfang an in den Workflow, nicht erst nach dem ersten Absturz.
- Testdaten mit erwartetem Ergebnis sparen viel Zeit, weil man nach jeder Änderung sofort sieht, ob noch alles stimmt.
- Automatisierung heißt nicht, den Menschen zu ersetzen: Bei Absagen bleibt die letzte Entscheidung bei mir.

## Ausblick

- Antworten der B-Bewerber automatisch dem Datensatz zuordnen (Gmail-Trigger)
- nach dem Kennenlerngespräch Vertragsunterlagen automatisch versenden
- wöchentliche Auswertung: Anzahl Bewerbungen, Verteilung A/B/C, Herkunft
