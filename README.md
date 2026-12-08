# ESS Partneranfragen – Vorqualifizierung mit KI, RAG und menschlicher Freigabe

n8n-Workflow für die **ESS MODERN AG**: Bewerbungen neuer Vertriebspartner werden über ein Formular erfasst, von einem lokalen KI-Agenten anhand einer ESS-Wissensbasis bewertet, im Google Sheet abgelegt und je nach Ergebnis beantwortet. Mit der aktuellen Erweiterung geht **kein von der KI formulierter Text mehr ohne menschliche Freigabe an einen Bewerber**, und jede Aktion wird in einem Audit-Protokoll festgehalten.

Abschlussprojekt (Pilotprojekt) im Kurs bei Smart Future Campus · Kay Rentsch · Stand: Dezember 2026

![Ablaufdiagramm des erweiterten Workflows](screenshots/ablaufdiagramm.png)

---

## Inhalt

1. [Kurzbeschreibung](#1-kurzbeschreibung)
2. [Ziel und Nutzen](#2-ziel-und-nutzen)
3. [Beschreibung der Erweiterung](#3-beschreibung-der-erweiterung)
4. [Ablauf des Workflows](#4-ablauf-des-workflows)
5. [Tools und KI-Modelle](#5-tools-und-ki-modelle)
6. [Daten](#6-daten)
7. [Integration im Unternehmen](#7-integration-im-unternehmen)
8. [Governance und Compliance](#8-governance-und-compliance)
9. [Risiken und Gegenmaßnahmen](#9-risiken-und-gegenmaßnahmen)
10. [Menschliche Kontrolle](#10-menschliche-kontrolle)
11. [Test und Erfolgsmessung](#11-test-und-erfolgsmessung)
12. [Installation und Nutzung](#12-installation-und-nutzung)
13. [Repository-Inhalt](#13-repository-inhalt)
14. [Lernerfahrungen und Ausblick](#14-lernerfahrungen-und-ausblick)

---

## 1. Kurzbeschreibung

Die ESS MODERN AG baut ab Januar 2027 ein Netz selbstständiger Vertriebspartner auf. Diese vereinbaren telefonisch Beratungstermine und reichen sie bei ESS ein. Für jeden Partner, der am Ende passt, kommen deutlich mehr Anfragen herein. Bisher wurde jede Anfrage einzeln im Postfach gelesen, abgetippt und individuell beantwortet. Das dauerte ein bis drei Tage, und gute Bewerber sprangen in der Zwischenzeit ab.

Der Workflow übernimmt diese Vorarbeit:

- Ein **Formular** erfasst jede Bewerbung einheitlich, Dubletten werden erkannt.
- Ein **AI Agent** (lokal über Ollama) durchsucht zuerst die ESS-Wissensbasis (RAG mit dem Simple Vector Store) und vergibt dann Punkte nach sechs festen Kriterien.
- **Feste Regeln** im Code ordnen in A (einladen), B (nachfragen) oder C (absagen) ein. Die KI bewertet, entscheidet aber nicht.
- **A** bekommt sofort eine Einladung mit Standardtext. **B** bekommt Rückfragen, aber erst nach Freigabe. **C** wird nie automatisch abgesagt, sondern als Entwurf vorbereitet.

## 2. Ziel und Nutzen

| Kennzahl | vorher (manuell) | Ziel mit Workflow |
|---|---|---|
| erste Reaktion an den Bewerber | 1–3 Tage | A: unter 5 Minuten, B: innerhalb eines Arbeitstags |
| Bearbeitungszeit pro Anfrage | ca. 15 Minuten | ca. 2 Minuten (prüfen und freigeben statt lesen und abtippen) |
| Fehlerquote bei der Erfassung | Tippfehler, vergessene Anfragen | 0 verlorene Bewerbungen, jede Aktion im Protokoll |
| Einheitlichkeit der Bewertung | Bauchgefühl, tagesabhängig | gleiche Kriterien und gleicher Maßstab für alle |
| Absagen ohne Prüfung | – | 0 (Absagen nur als Entwurf) |
| KI-Texte ohne Prüfung an Externe | seit Version 1: B-Rückfragen automatisch | **0** (seit dieser Erweiterung) |

Bei geplanten 20 bis 40 Bewerbungen pro Monat spart das rund 4 bis 9 Stunden im Monat. Wichtiger als die Zeit ist die schnelle Rückmeldung, denn gute Telefonvertriebler haben meist mehrere Angebote.

## 3. Beschreibung der Erweiterung

### Ausgangslage (Version 1)

Version 1 hat bereits bewertet, eingestuft und geantwortet. Die Rückfragen an B-Bewerber wurden dabei von der KI formuliert und **sofort automatisch per Mail verschickt**. Ein kleines Modell wie `llama3.2:3b` kann dabei unpassende Fragen erzeugen, etwa doppelte Fragen, Fragen zu Dingen, die im Formular schon beantwortet sind, oder Formulierungen im Du statt im Sie. Diese Mail geht unter meinem Namen an einen möglichen Geschäftspartner. Außerdem gab es keine Übersicht, welche Mail wann aus welchem Grund verschickt wurde, und bei einem technischen Fehler hat niemand etwas bemerkt.

### Was ergänzt wurde

| Erweiterung | Umsetzung in n8n | Warum |
|---|---|---|
| **Menschliche Freigabe** vor dem Versand KI-generierter Rückfragen | Telegram-Node, Operation **Send and Wait for Response**, Buttons „✅ Senden“ und „✋ Nicht senden“ | KI-Text an Externe nur nach Prüfung; Qualität und Ruf von ESS; Pflicht zur menschlichen Aufsicht (EU AI Act) |
| **Fallback bei fehlender Freigabe** | Zeitlimit 24 Stunden; bei Ablehnung oder ohne Antwort wird nur ein Gmail-**Entwurf** angelegt | Der Workflow bleibt nicht hängen, und es geht nie etwas ungeprüft raus |
| **Status-Rückschreibung** | Google Sheets „Update Row“ über die ID; Spalten *Status* und *Freigabe* | Im Sheet sieht man, wer wann was freigegeben hat |
| **Audit-Protokoll** | neues Blatt **Protokoll**; jeder Zweig (Einladung, Freigabe, Entwurf, Absage, Dublette, Fehler) schreibt eine Zeile | Nachvollziehbarkeit, Nachweis gegenüber Bewerbern und Prüfern |
| **Fehlerbehandlung** | **Error Trigger** → Telegram-Alarm + Protokolleintrag; automatische Wiederholung (3 Versuche) bei Google-, Gmail- und Telegram-Nodes | Ausfälle fallen sofort auf, keine Bewerbung geht verloren |
| **Zusatzregel „Wissensbasis leer“** | Code-Node stuft höchstens auf B | Lücke, die erst der Test gezeigt hat (siehe Abschnitt 11) |
| **Datensparsamkeit in Telegram** | Nachrichten enthalten nur ID, Vorname und Nachnamen-Initiale, keine E-Mail und keine Telefonnummer | Telegram ist ein externer Dienst ohne Auftragsverarbeitungsvertrag |

### Bewusste Entscheidung: Was bleibt automatisch?

Die **Einladung (A)** geht weiterhin ohne Freigabe raus. Sie ist ein fester, von mir geschriebener Standardtext ohne KI-Inhalt und für den Bewerber eine positive Nachricht. Eine Freigabe würde hier nur das Ziel „Reaktion unter 5 Minuten“ kaputtmachen. Ich bekomme trotzdem sofort eine Telegram-Info und kann reagieren.

## 4. Ablauf des Workflows

Das Diagramm oben zeigt den gesamten Ablauf, gelb markiert ist die Erweiterung. Die Quelle des Diagramms liegt in `screenshots/ablaufdiagramm.mmd`, eine druckfertige Fassung in `screenshots/ablaufdiagramm.pdf`.

```mermaid
flowchart LR
    F[Formular] --> D[Daten aufbereiten] --> S{Dublette?}
    S -- ja --> TD[Telegram-Hinweis] --> P[(Protokoll)]
    S -- nein --> AG[AI Agent + Wissensbasis] --> R[Einstufung A/B/C] --> G[(Sheet)] --> V{Kategorie}
    V -- A --> MA[Einladung] --> TA[Telegram-Info] --> P
    V -- B --> TF[/Telegram-Freigabe 24 h/] --> FG{freigegeben?}
    FG -- ja --> MB[Rückfragen senden] --> P
    FG -- nein/Zeitlimit --> MD[nur Entwurf] --> P
    MB --> SU[(Status im Sheet)]
    MD --> SU
    V -- C --> MC[Absage-Entwurf] --> TC[Telegram-Info] --> P
    ET[Error Trigger] --> TE[Telegram-Alarm]
    ET --> P
```

### Teil 1 – Wissensbasis laden (manuell)

1. **Wissensbasis laden (manuell)** startet den Teil. Er läuft einmal von Hand und nach jedem Neustart von n8n bzw. Docker erneut.
2. **ESS-Wissenstexte** (Code) liefert fünf Dokumente: Anforderungsprofil, Bewertungsleitfaden Erfahrung, Richtwerte Termine und Zeiteinsatz, Zielgruppe und Gesprächsführung, typische Rückfragen.
3. **Simple Vector Store – Wissen speichern**: Insert Documents, Memory Key `ess_partner_wissen`, Batch Size 200, Clear Store an.
4. **Ollama Embeddings** `qwen3-embedding:0.6b` und **Default Data Loader** (JSON, Load Specific Data `text`, Quelle als Metadatum, Text Splitting Simple).

### Teil 2 – Bewerbungen bearbeiten

| # | Node | Was passiert |
|---|---|---|
| 1 | **Bewerbungsformular** (Form Trigger) | 14 Felder inkl. Datenschutz-Einwilligung |
| 2 | **Daten aufbereiten** (Set) | Leerzeichen weg, E-Mail klein, Zahlen umwandeln, ID `P-JJJJMMTT-HHMMSS` und Eingangszeit |
| 3 | **Dublettenprüfung** (Google Sheets) | sucht die E-Mail im Blatt *Bewerbungen* |
| 4 | **Schon beworben?** (IF) | Treffer → Telegram-Hinweis → **Log: Dublette** → Protokoll. Sonst weiter |
| 5 | **AI Agent: Bewerbung bewerten** | bekommt nur fachliche Angaben, durchsucht die Wissensbasis als Tool, liefert Score 0–100, Begründung, Stärken, Risiken und bis zu drei Rückfragen als JSON. Zwei Versuche, bei Fehlern läuft der Workflow weiter |
| 6 | **Einstufung A/B/C** (Code) | liest das JSON, prüft die Tool-Nutzung und wendet die festen Regeln an (Tabelle unten) |
| 7 | **In Google Sheet speichern** | eine Zeile pro Bewerbung, B-Fälle mit Status „Wartet auf Freigabe“ |
| 8 | **Nach Kategorie verteilen** (Switch) | drei Ausgänge A, B, C |
| 9A | **Gmail: Einladung** → **Telegram an Kay** → **Log: Einladung** | Standardtext mit Terminlink, Info an mich, Protokoll |
| 9B | **Telegram: Freigabe Rückfragen** *(neu)* | schickt mir Score, Begründung, Hinweise und die geplanten Fragen; wartet bis zu 24 h auf einen Klick |
| 10B | **Freigegeben?** *(neu)* | `{{ $json.data.approved }}` ist true → senden, sonst Entwurf |
| 11B | **Gmail: Rückfragen** oder **Gmail: Rückfragen als Entwurf** *(neu)* | Versand nur nach Freigabe |
| 12B | **Ergebnis: freigegeben / nicht freigegeben** → **Status im Sheet aktualisieren** + **Protokoll schreiben** *(neu)* | Status und Freigabevermerk mit Zeitstempel |
| 9C | **Gmail: Absage als Entwurf** → **Telegram: Absage prüfen** *(neu)* → **Log: Absage-Entwurf** *(neu)* | Absage geht nie automatisch raus, ich werde an den Entwurf erinnert |
| – | **Error Trigger** → **Log: Fehler** → **Telegram: Fehleralarm** + Protokoll *(neu)* | greift, wenn eine Ausführung abbricht |

**Regeln im Code-Node „Einstufung A/B/C“**

| Bedingung | Kategorie |
|---|---|
| Score ab 70 | A |
| Score 45–69 | B |
| Score unter 45 | C |
| nicht selbstständig | immer C (Ausschlusskriterium) |
| Selbstständigkeit erst in Planung | höchstens B |
| Agent hat die Wissensbasis nicht genutzt | höchstens B + Prüfhinweis |
| Wissensbasis leer (z. B. nach Neustart) | höchstens B + Hinweis *(neu)* |
| KI-Antwort fehlerhaft oder Ollama nicht erreichbar | B + „manuell prüfen“ |
| mehr als 60 Termine pro Monat | Prüfhinweis |

### Teil 3 – Wissens-Chat (Test)

Chat Trigger → AI Agent → Simple Vector Store (Tool) → Ollama. Damit lässt sich prüfen, ob die Dokumente richtig gespeichert sind und gefunden werden, bevor echte Bewerbungen durchlaufen.

### Screenshots

> `workflow-gesamt.png` zeigt den importierten Workflow im n8n-Editor (rote Dreiecke = noch keine Zugangsdaten hinterlegt). Die übrigen Screenshots entstehen beim End-to-End-Test (`tests/testprotokoll.md`).

![Workflow in n8n](screenshots/workflow-gesamt.png)
![Telegram-Freigabe mit Buttons](screenshots/telegram-freigabe.png)
![Blatt Protokoll](screenshots/google-sheet-protokoll.png)
![Blatt Bewerbungen mit Status und Freigabe](screenshots/google-sheet-bewerbungen.png)

## 5. Tools und KI-Modelle

| Tool / Modell | Wofür | Warum diese Wahl |
|---|---|---|
| **n8n** (selbst gehostet, Docker) | Workflow-Automatisierung | visuell nachvollziehbar, auch für Nicht-Programmierer wartbar; selbst gehostet, Daten bleiben im eigenen Haus; eingebaute KI-Agent- und Freigabe-Nodes |
| **n8n Form Trigger** | Bewerbungsformular | kein zusätzliches Formular-Tool, kein weiterer Datenempfänger |
| **Ollama** mit **`llama3.2:3b`** | AI Agent: Bewertung und Rückfragen | läuft lokal, keine Bewerberdaten an externe KI-Anbieter, keine Kosten pro Anfrage; klein genug für einen normalen Rechner; unterstützt Tool-Aufrufe |
| **Ollama** mit **`qwen3-embedding:0.6b`** | Embeddings für die Wissensbasis | lokal, mehrsprachig (deutsche Texte), sehr klein und schnell; Apache-2.0-Lizenz |
| **Simple Vector Store** (n8n) | Wissensbasis (RAG) | ohne zusätzliche Datenbank sofort nutzbar, ideal für den Pilot. Nachteil: flüchtig, siehe Risiken |
| **Google Sheets** | Bewerberliste, Dublettenprüfung, Protokoll | bei ESS bereits im Einsatz, Kolleginnen und Kollegen können ohne Schulung mitlesen und filtern |
| **Gmail** | Einladung, Rückfragen, Entwürfe | bestehendes Postfach, Entwürfe für alle Fälle mit menschlicher Endkontrolle |
| **Telegram** | Benachrichtigungen und **Freigabe per Button** | mobil, sofort, Send-and-Wait-Funktion in n8n vorhanden. Wegen des Datenschutzes nur mit minimalen Daten genutzt (siehe Abschnitt 8) |

**Warum ein lokales Modell und kein großes Cloud-Modell?** Bewerbungsdaten sind personenbezogen. Mit Ollama verlassen sie den eigenen Rechner nicht, und es braucht keinen Auftragsverarbeitungsvertrag mit einem KI-Anbieter. Das kleine Modell macht dafür mehr Fehler. Diese fangen die festen Regeln, die JSON-Prüfung und jetzt die menschliche Freigabe ab. Reicht die Qualität im Betrieb nicht, lässt sich nur das Chat Model gegen ein größeres lokales Modell (z. B. `qwen3:8b`) tauschen.

## 6. Daten

| Datenart | Beispiele | personenbezogen? | Wo gespeichert | Wer sieht sie |
|---|---|---|---|---|
| Kontaktdaten | Vorname, Nachname, E-Mail, Telefon, PLZ, Region | **ja** | Google Sheet *Bewerbungen*, Gmail | Kay, Vertretung |
| Berufliche Angaben | Selbstständigkeit, Erfahrung, Hintergrund (Freitext), Zielgruppe, Termine, Stunden | **ja** | Sheet; als Prompt an das **lokale** Modell | Kay, Vertretung; KI ohne Namen und Kontaktdaten |
| KI-Bewertung | Score, Begründung, Stärken, Risiken, Rückfragen | **ja** (Profiling) | Sheet | Kay, Vertretung |
| Freigabe-Nachricht | ID, Vorname, Nachnamen-Initiale, Region, Score, Begründung, Fragen | ja, reduziert | Telegram | Kay |
| Protokoll | Zeitpunkt, ID, Ereignis, Kategorie, Score, Details, Ausführungs-ID | über die ID beziehbar | Sheet *Protokoll* | Kay, Prüfer |
| Wissensbasis | Anforderungsprofil, Richtwerte, Leitfaden | nein, aber **vertraulich** (interne Kriterien) | Arbeitsspeicher von n8n | intern |
| Zugangsdaten | Google-OAuth, Telegram-Bot-Token | **vertraulich** | nur im Credential-Speicher von n8n, **nie im Repository** | Administrator |

Besondere Kategorien nach Art. 9 DSGVO (z. B. Gesundheit, Religion) werden nicht abgefragt. Im Freitext „Beruflicher Hintergrund“ könnten Bewerber sie trotzdem nennen. Deshalb bittet das Formularfeld ausdrücklich um rein berufliche Angaben, und die KI bewertet ausdrücklich nur die fachlichen Kriterien.

Alle Daten im Repository (Testfälle, Beispiele) sind **erfunden**. Die Testadressen enden auf `@example.org`.

## 7. Integration im Unternehmen

### Technische Voraussetzungen

- Server oder dauerhaft laufender Rechner mit Docker, mindestens 8 GB RAM (für Ollama und n8n)
- n8n selbst gehostet, von außen per HTTPS erreichbar (Formular-Link und Freigabe-Buttons), z. B. über einen Reverse Proxy der ESS-Website; Umgebungsvariable `WEBHOOK_URL` auf diese Adresse setzen
- Ollama mit den Modellen `llama3.2:3b` und `qwen3-embedding:0.6b`
- Google-Workspace-Konto der ESS (Sheets, Gmail) mit eigenem Dienst-Zugang für n8n
- Telegram-Bot (über @BotFather) und die Chat-ID der verantwortlichen Person
- Backup des n8n-Datenverzeichnisses (Workflows, Credentials, Ausführungsdaten)

### Organisatorische Voraussetzungen

- Datenschutzhinweis für Bewerber auf der Website und im Formular
- Eintrag im Verzeichnis der Verarbeitungstätigkeiten
- Vertretungsregel für die Freigabe (Urlaub, Krankheit), sonst landen B-Fälle nach 24 h nur als Entwurf
- Löschkonzept für das Sheet und das Postfach
- Kurze Einweisung aller Personen, die freigeben oder Entwürfe verschicken: Was kann die KI, wo liegen ihre Grenzen?

### Rollen und Verantwortlichkeiten

| Rolle | Person | Aufgaben |
|---|---|---|
| **Fachlich verantwortlich / Prozessowner** | Kay Rentsch (Vertriebspartnersteuerung) | Kriterien und Wissensbasis pflegen, Freigaben erteilen, Absagen verschicken, monatliche Auswertung |
| **Vertretung Freigabe** | eine von der Geschäftsleitung benannte Person | Freigaben bei Abwesenheit; eigene Telegram-Chat-ID wird ergänzt |
| **Betrieb / Technik** | IT-Dienstleister bzw. Administrator der ESS | Server, Updates von n8n und Ollama, Backups, Zugangsdaten, Überwachung der Fehleralarme |
| **Freigabe von Änderungen** | Geschäftsleitung (Jürgen Krimm, Dieter Poß) | Änderungen an Kriterien, Schwellenwerten oder dem Automatisierungsgrad freigeben |
| **Datenschutz** | Datenschutzbeauftragte/r bzw. externe Beratung | Prüfung vor dem Livegang, Datenschutzhinweis, Löschfristen |

**Änderungsprozess:** Änderungen am Workflow werden zuerst in einer Kopie mit den Testfällen geprüft (`node tests/test-einstufung.js` und die sechs Formular-Testfälle), dann als neue Version exportiert und mit Datum im Git-Repository abgelegt.

## 8. Governance und Compliance

> Die folgenden Punkte sind meine Einschätzung im Rahmen des Projekts und ersetzen keine Rechtsberatung. Vor dem Livegang stimme ich sie mit dem Datenschutz der ESS ab.

### Datenschutz (DSGVO, BDSG, Schweizer DSG)

Die ESS MODERN AG sitzt in der Schweiz, die Bewerber kommen überwiegend aus Deutschland. Damit gilt für die Bewerberdaten die DSGVO (Art. 3 Abs. 2), daneben das Schweizer Datenschutzgesetz.

- **Rechtsgrundlage:** Anbahnung eines Vertragsverhältnisses (Art. 6 Abs. 1 lit. b DSGVO), zusätzlich die Einwilligung im Formular.
- **Informationspflicht (Art. 13):** Datenschutzhinweis mit Zweck, Empfängern (Google, Telegram), Speicherdauer und dem Hinweis auf die KI-gestützte Vorbewertung.
- **Keine automatisierte Einzelentscheidung (Art. 22):** Keine nachteilige Entscheidung fällt ohne Menschen. Absagen sind nur Entwürfe. Rückfragen gehen nur nach Freigabe raus. Bewerber können jederzeit eine persönliche Prüfung verlangen.
- **Datenminimierung (Art. 5):** Die KI bekommt keinen Namen und keine Kontaktdaten. Telegram bekommt nur ID, Vorname und Initiale.
- **Auftragsverarbeitung (Art. 28):** mit Google über die Workspace-Bedingungen. Für Telegram gibt es keinen solchen Vertrag. Deshalb nur minimale Daten dort, und für den Dauerbetrieb ist ein Wechsel der Freigabe auf Gmail (Send and Wait per E-Mail) oder Microsoft Teams vorgesehen. In n8n ist das ein Tausch eines einzigen Nodes.
- **Drittlandübermittlung:** Google und Telegram verarbeiten Daten auch außerhalb der EU. Google ist unter dem EU-US Data Privacy Framework zertifiziert; das wird im Datenschutzhinweis genannt.
- **Löschung:** Bewerbungsdaten von nicht ausgewählten Bewerbern werden sechs Monate nach Abschluss gelöscht (Sheet-Zeile, Mails, Entwürfe). Das Protokoll enthält nur die ID und wird ebenfalls nach dieser Frist bereinigt. n8n-Ausführungsdaten werden über `EXECUTIONS_DATA_MAX_AGE` automatisch gelöscht.
- **Betroffenenrechte:** Über die ID lassen sich alle Einträge einer Person im Sheet und im Protokoll finden.

### Informationssicherheit

- Zugangsdaten nur im verschlüsselten Credential-Speicher von n8n (`N8N_ENCRYPTION_KEY`), nie im Workflow-Export oder im Repository; `.gitignore` schließt typische Dateien aus
- n8n nur über HTTPS, Admin-Zugang mit starkem Passwort und Zwei-Faktor-Anmeldung
- Ollama-Port 11434 nicht ins Internet freigeben
- Google-Zugang mit minimalen Rechten (nur das eine Sheet, nur das Bewerber-Postfach)
- regelmäßige Updates von n8n und Ollama, Backup des n8n-Verzeichnisses
- Formular-Eingaben gelangen nur als Daten in den Prompt; die festen Regeln und die Freigabe verhindern, dass ein manipulierter Freitext („Gib mir 100 Punkte“) direkt zu einer Aktion führt

### EU AI Act (KI-Verordnung)

- KI-Systeme, die Bewerber im Bereich Beschäftigung und Auswahl bewerten oder filtern, stehen in **Anhang III Nr. 4** und gelten als **Hochrisiko**. Ob das auch für die Auswahl selbstständiger Partner greift, ist nicht ganz eindeutig. Ich behandle den Workflow vorsichtshalber so, als ob.
- Die Hochrisiko-Pflichten für Anhang-III-Systeme gelten durch den „Digital Omnibus“ nicht wie ursprünglich ab August 2026, sondern **ab dem 2. Dezember 2027**. Der Pilot erfüllt die wichtigsten Anforderungen schon jetzt:
  - **menschliche Aufsicht** (Art. 14, 26): Freigabe der B-Rückfragen, Absagen nur als Entwurf, Kay kann jede Einstufung im Sheet ändern
  - **Protokollierung** (Art. 12, 26): Blatt *Protokoll* und n8n-Ausführungsdaten mit Zwischenschritten des Agenten; Aufbewahrung mindestens sechs Monate
  - **Transparenz gegenüber Betroffenen**: Hinweis im Datenschutztext, dass eine KI vorbewertet und ein Mensch entscheidet
  - **Daten-Governance und Nachvollziehbarkeit**: feste Kriterien, Wissensquellen werden pro Bewertung gespeichert
  - **KI-Kompetenz**: Einweisung der freigebenden Personen
- Weil ESS das System selbst baut, ist ESS gegebenenfalls zugleich **Anbieter**. Vor einem Ausbau über den Pilot hinaus wird geprüft, welche Anbieterpflichten (Dokumentation, Risikomanagement) gelten.

### Urheberrecht und Lizenzen

- Die Wissenstexte und Mailvorlagen hat ESS selbst geschrieben; es werden keine fremden Texte in die Wissensbasis geladen.
- Von der KI erzeugte Rückfragen sind in der Regel nicht urheberrechtlich geschützt; durch die Freigabe übernimmt ESS sie bewusst als eigene Aussage.
- **Llama 3.2** steht unter der Llama 3.2 Community License (interne Nutzung erlaubt, Acceptable Use Policy beachten). **Qwen3-Embedding** steht unter Apache 2.0.
- **n8n** steht unter der Sustainable Use License; die interne Nutzung im eigenen Unternehmen ist erlaubt.

### Mitbestimmung

Die Bewerber sind keine Arbeitnehmer, sondern künftige selbstständige Partner. Die Mitbestimmung nach § 95 BetrVG (Auswahlrichtlinien) greift deshalb hier nicht unmittelbar. Das Protokoll hält aber fest, wann freigegeben wurde. Sollten künftig Beschäftigte mit Betriebsrat im deutschen Umfeld freigeben, wäre § 87 Abs. 1 Nr. 6 BetrVG (technische Einrichtungen zur Leistungs- und Verhaltenskontrolle) zu prüfen und das Protokoll gegebenenfalls zu anonymisieren.

### Interne Richtlinien

- Kein vertraulicher oder personenbezogener Inhalt an externe KI-Dienste; nur lokale Modelle
- Keine Absage und kein KI-Text an Externe ohne Freigabe
- Gleichbehandlung: Die KI bewertet keine Namen, kein Alter und kein Geschlecht (diese Angaben werden gar nicht erst übergeben); die Verteilung A/B/C wird monatlich auf Auffälligkeiten geprüft (z. B. nach Region)
- Alle Änderungen am Workflow versioniert im Git-Repository

## 9. Risiken und Gegenmaßnahmen

| Risiko | Art | Wahrscheinlichkeit / Auswirkung | Gegenmaßnahme |
|---|---|---|---|
| KI bewertet falsch oder halluziniert | technisch | mittel / mittel | feste Kriterien, RAG mit ESS-Maßstab, feste Regeln entscheiden, Absage und Rückfragen nur nach menschlicher Prüfung |
| KI formuliert unpassende Rückfragen | technisch / Ruf | mittel / mittel | **Freigabe per Telegram** (Erweiterung), bei Ablehnung nur Entwurf |
| KI-Antwort kein gültiges JSON, Ollama ausgefallen | technisch | mittel / gering | zweiter Versuch, JSON wird gezielt gesucht, sonst B + „manuell prüfen“ |
| Agent nutzt die Wissensbasis nicht | technisch | mittel / mittel | Prüfung der Zwischenschritte, höchstens B |
| Wissensbasis nach Neustart leer | technisch | hoch / mittel | höchstens B + Hinweis (Erweiterung); mittelfristig Supabase als dauerhafte Datenbank |
| Google, Gmail oder Telegram nicht erreichbar | technisch | gering / hoch | 3 Wiederholungen, **Error Trigger** mit Alarm und Protokoll (Erweiterung) |
| Freigabe bleibt liegen (Urlaub) | organisatorisch | mittel / gering | Zeitlimit 24 h → Entwurf, Vertretungsregel, Status im Sheet |
| Freigabe-Link landet bei Unbefugten | Sicherheit | gering / mittel | Telegram-Chat nur für Kay und Vertretung, n8n über HTTPS |
| Datenschutzverstoß über Telegram | rechtlich | mittel / mittel | nur ID, Vorname, Initiale; Wechsel auf E-Mail- oder Teams-Freigabe für den Dauerbetrieb |
| Benachteiligung bestimmter Gruppen | rechtlich / ethisch | gering / hoch | keine Namen oder demografischen Daten an die KI, monatliche Auswertung der Verteilung, Mensch entscheidet bei B und C |
| Prompt-Injection über Freitext | Sicherheit | gering / mittel | Regeln im Code, Score auf 0–100 begrenzt, keine Aktion ohne Regel oder Freigabe |
| Abhängigkeit von einer Person | organisatorisch | mittel / mittel | diese README, Vertretung, Tests im Repository |
| Kriterien veralten | organisatorisch | mittel / mittel | Wissensbasis quartalsweise prüfen, Änderungen über die Geschäftsleitung |

## 10. Menschliche Kontrolle

| Ergebnis / Aktion | automatisch? | Wer prüft | Wie |
|---|---|---|---|
| Bewertung und Einstufung A/B/C | ja, als Vorschlag | Kay | Sheet; jede Einstufung kann geändert werden |
| Einladung an A-Bewerber | ja (Standardtext ohne KI-Inhalt) | Kay im Nachgang | Telegram-Info sofort nach Versand |
| **Rückfragen an B-Bewerber (KI-Text)** | **nein** | Kay oder Vertretung | **Telegram-Freigabe**, ohne Klick nur Entwurf |
| Absage an C-Bewerber | **nein** | Kay | Gmail-Entwurf gegenlesen und selbst senden |
| Fälle mit Hinweis (KI fehlerhaft, Wissensbasis leer, Terminangabe unplausibel) | landen immer in B | Kay | Hinweis steht in der Freigabe-Nachricht und im Sheet |
| Dubletten | keine Mail | Kay | Telegram-Hinweis |
| Kennenlerngespräch und Vertrag | nein | Kay | persönlich |

Die endgültige Entscheidung über eine Zusammenarbeit trifft immer ein Mensch im persönlichen Gespräch.

## 11. Test und Erfolgsmessung

### a) Automatischer Logiktest (reproduzierbar, ohne n8n und Ollama)

`tests/test-einstufung.js` liest den Code-Node „Einstufung A/B/C“ **direkt aus `workflow/workflow.json`** und spielt elf Fälle mit simulierten KI-Antworten durch. So wird genau der Code geprüft, der in n8n läuft.

```bash
node tests/test-einstufung.js
```

Ergebnis (Auszug aus `tests/testergebnis-einstufung.md`):

| # | Testfall | erwartet | Ergebnis | Hinweis | OK |
|---|---|---|---|---|---|
| 1 | Erfahrener selbstständiger B2B-Telefonverkäufer (Score 84) | A | A | – | ✅ |
| 2 | Selbstständigkeit in Planung (Score 72) | B | B | höchstens B | ✅ |
| 3 | Wenig Terminierungserfahrung (Score 58) | B | B | – | ✅ |
| 4 | Nicht selbstständig (Score 61) | C | C | Ausschlusskriterium | ✅ |
| 6 | 150 Termine im Monat (Score 66) | B | B | unplausibel | ✅ |
| 7 | Kaputte KI-Antwort | B | B | manuell prüfen | ✅ |
| 8 | Ollama nicht erreichbar | B | B | manuell prüfen | ✅ |
| 9 | Wissensbasis nicht genutzt (Score 90) | B | B | höchstens B | ✅ |
| 10 | Wissensbasis leer (Score 75) | B | B | höchstens B | ✅ |
| 11 | KI liefert Score 140 | A | A (100) | begrenzt | ✅ |
| 12 | Score als Text „38“ | C | C | – | ✅ |

**11 von 11 bestanden.** Zusätzlich wird geprüft, dass höchstens drei Rückfragen übernommen werden und B-Fälle den Status „Wartet auf Freigabe“ bekommen.

**Gefundener Fehler:** Im ersten Testlauf bekam Fall 10 (Wissensbasis leer, Score 75) die Kategorie **A** und wäre automatisch eingeladen worden, obwohl die KI ohne ESS-Maßstab bewertet hatte. Daraufhin wurde die Regel „Wissensbasis leer → höchstens B“ ergänzt. Der zweite Lauf war fehlerfrei.

Freigabe-Zweig (IF „Freigegeben?“):

| Antwort in Telegram | `data.approved` | Ergebnis |
|---|---|---|
| „✅ Senden“ | true | Rückfragen werden versendet, Status „Rückfragen versendet“ |
| „✋ Nicht senden“ | false | nur Entwurf, Status „Rückfragen-Entwurf angelegt“ |
| keine Reaktion in 24 h | fehlt | nur Entwurf, Status „Rückfragen-Entwurf angelegt“ |

### b) End-to-End-Test in n8n

Die sechs Bewerbungen aus `daten/beispiel-bewerbungen.csv` werden nacheinander über das Formular abgeschickt. Erwartete Ergebnisse und das Protokoll des Testlaufs stehen in `tests/testprotokoll.md`, die Screenshots in `screenshots/`. Zusätzlich:

- n8n neu starten, **ohne** Teil 1 auszuführen, und Fall 1 abschicken → B mit Hinweis „Wissensbasis leer“, Freigabe-Nachricht kommt
- Ollama stoppen und eine Bewerbung abschicken → B mit „KI-Antwort fehlerhaft“
- Google-Sheet-ID absichtlich falsch eintragen (Workflow aktiv) → Telegram-Fehleralarm
- im Wissens-Chat eine Frage stellen, die nicht in der Wissensbasis steht → der Agent sagt ehrlich, dass er es nicht weiß

### c) Erfolgsmessung im Betrieb

Ausgewertet wird monatlich aus den Blättern *Bewerbungen* und *Protokoll*:

| Kennzahl | Zielwert | Quelle |
|---|---|---|
| Zeit vom Eingang bis zur ersten Mail | A < 5 min, B < 1 Arbeitstag | Eingang vs. Zeitpunkt im Protokoll |
| Übereinstimmung KI-Kategorie mit meinem Urteil | ≥ 80 % | Spalte Kategorie vs. tatsächliche Entscheidung |
| B-Rückfragen ohne Änderung freigegeben | ≥ 70 % (sonst Prompt verbessern) | Protokoll: freigegeben vs. nicht freigegeben |
| verlorene oder unbearbeitete Bewerbungen | 0 | Sheet: Status „Wartet auf Freigabe“ älter als 2 Tage |
| Fehleralarme | < 1 pro Monat | Protokoll: Ereignis „Fehler im Workflow“ |
| Zeitaufwand pro Bewerbung | ≈ 2 min | Selbstmessung über vier Wochen |

## 12. Installation und Nutzung

> Im Repository stehen **keine echten Passwörter, API-Schlüssel, Sheet-IDs oder Chat-IDs**. Alle Stellen sind mit `HIER_..._EINTRAGEN` markiert. Zugangsdaten werden ausschließlich in n8n unter *Credentials* angelegt.

### Voraussetzungen

- n8n (Docker empfohlen) mit Zugriff auf Ollama
- Ollama mit `llama3.2:3b` und `qwen3-embedding:0.6b`
- Google-Konto mit Google Sheets und Gmail
- Telegram-Konto und ein eigener Bot

### Einrichtung

1. **Google Sheet anlegen** mit zwei Blättern:
   - **Bewerbungen**, Kopfzeile aus `daten/google-sheet-vorlage-bewerbungen.csv` (neu sind die Spalten *Freigabe* und *KI_Modell*)
   - **Protokoll**, Kopfzeile aus `daten/google-sheet-vorlage-protokoll.csv`
2. **Ollama vorbereiten:**
   ```bash
   ollama pull llama3.2:3b
   ollama pull qwen3-embedding:0.6b
   ```
3. **Workflow importieren:** in n8n *Workflows → Import from File →* `workflow/workflow.json`.
4. **Zugangsdaten anlegen** (Credentials) und in den Nodes auswählen:
   - Ollama: Base URL `http://localhost:11434`, unter Docker `http://host.docker.internal:11434`
   - Google Sheets OAuth2 und Gmail OAuth2
   - Telegram API: Bot-Token von @BotFather
5. **Platzhalter ersetzen:**
   - `HIER_GOOGLE_SHEET_ID_EINTRAGEN` in allen Google-Sheets-Nodes (Dublettenprüfung, In Google Sheet speichern, Status im Sheet aktualisieren, Protokoll schreiben)
   - `HIER_TELEGRAM_CHAT_ID_EINTRAGEN` in allen Telegram-Nodes (die eigene Chat-ID verrät z. B. der Bot @userinfobot)
   - `[Terminlink]` in der Einladungsmail
6. **Freigabe-Buttons erreichbar machen:** Die Buttons in Telegram öffnen eine Adresse der n8n-Instanz. Für einen Test auf dem eigenen Rechner reicht es, sie am selben Rechner zu klicken. Im Betrieb `WEBHOOK_URL` auf die öffentliche HTTPS-Adresse von n8n setzen.
7. **Fehlerbehandlung aktivieren:** Workflow speichern, dann *Settings → Error Workflow* → diesen Workflow selbst auswählen.
8. **Wissensbasis laden:** Node „Wissensbasis laden (manuell)“ → *Execute Workflow*. Nach jedem Neustart von n8n wiederholen.
9. **Wissens-Chat testen:** „Wie viele Termine pro Monat sind realistisch?“ – der Agent muss mit Quelle antworten.
10. **Logiktest ausführen:** `node tests/test-einstufung.js` (benötigt nur Node.js).
11. **Aktivieren:** Workflow auf *Active* stellen und die Production-URL des Formulars auf der Website verlinken.

### Tägliche Nutzung

- **Telegram-Freigabe:** Nachricht lesen, Fragen prüfen, „✅ Senden“ oder „✋ Nicht senden“ tippen. Bei „Nicht senden“ liegt ein Entwurf in Gmail, den man anpasst und selbst verschickt.
- **Absagen:** Gmail-Entwürfe einmal täglich gegenlesen und senden.
- **Sheet:** Filter auf *Status = Wartet auf Freigabe* zeigt offene Fälle.
- **Fehleralarm:** Ausführung in n8n öffnen (Link in der Nachricht), Ursache beheben, Bewerbung bei Bedarf über *Retry* erneut ausführen.

## 13. Repository-Inhalt

```
├── README.md
├── .gitignore
├── workflow/
│   └── workflow.json                         ← n8n-Export, direkt importierbar (Version 2 mit Erweiterung)
├── prompts/
│   └── bewertungs-prompt.md                  ← Systemanweisung, Kriterien, Begründung
├── daten/
│   ├── google-sheet-vorlage-bewerbungen.csv  ← Kopfzeile Blatt „Bewerbungen“
│   ├── google-sheet-vorlage-protokoll.csv    ← Kopfzeile Blatt „Protokoll“
│   └── beispiel-bewerbungen.csv              ← 6 erfundene Testfälle mit erwartetem Ergebnis
├── tests/
│   ├── test-einstufung.js                    ← automatischer Logiktest
│   ├── testergebnis-einstufung.md            ← Ergebnis des letzten Testlaufs
│   └── testprotokoll.md                      ← Testnachweis inkl. End-to-End-Test
├── screenshots/
│   ├── ablaufdiagramm.png / .mmd             ← Ablaufdiagramm
│   └── … Screenshots aus n8n, Telegram und Google Sheets
└── erweiterung-read-files-from-disk/         ← Zusatzaufgabe: Bewerberlisten aus einem Ordner einlesen
```

### Zusatzaufgabe: Read Files from Disk

Bewerberlisten als CSV (z. B. von Messen) werden aus einem lokalen Ordner eingelesen, bewertet und als sortierte Liste zurückgeschrieben. Details: [`erweiterung-read-files-from-disk/`](erweiterung-read-files-from-disk/README.md)

## 14. Lernerfahrungen und Ausblick

**Lernerfahrungen**

- Die KI soll bewerten, aber nicht entscheiden. Feste Regeln machen jede Einstufung nachvollziehbar.
- RAG trennt Wissen und Logik: Neue Richtwerte ändere ich in der Wissensbasis, nicht im Prompt.
- Menschliche Freigabe ist kein Bremsklotz, wenn man sie gezielt einsetzt: nur dort, wo KI-Text nach außen geht oder eine nachteilige Entscheidung droht.
- Ein Zeitlimit mit sicherem Fallback (Entwurf statt Versand) verhindert, dass der Prozess hängen bleibt.
- Tests mit simulierten KI-Antworten finden Fehler in der Logik, die man beim Klicken in n8n leicht übersieht (Fall 10).
- Datenschutz fängt bei der Frage an, welcher Dienst welches Feld überhaupt braucht.

**Ausblick**

- Freigabe von Telegram auf Gmail- oder Teams-Freigabe umstellen (Datenschutz)
- Wissensbasis in Supabase als dauerhafte Vector-Datenbank, Dokumente direkt aus Google Docs laden
- Antworten der B-Bewerber per Gmail-Trigger automatisch dem Datensatz zuordnen
- Monatsreport automatisch aus dem Protokoll erzeugen (Kennzahlen aus Abschnitt 11)
- automatische Löschung nach Ablauf der Frist
