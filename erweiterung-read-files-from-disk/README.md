# Aufgabe: Read Files from Disk

**Erweiterung zum Projekt „ESS Partneranfragen – automatische Vorqualifizierung“**
Kay Rentsch · Smart Future Campus

## Aufgabenstellung

Einen kleinen Workflow entwickeln oder einen bestehenden erweitern, der mit dem Node **Read Files from Disk** Dateien aus einem freigegebenen Ordner einliest.

## Idee und Nutzen

Im Hauptprojekt kommen Partnerbewerbungen einzeln über ein Online-Formular. In der Praxis gibt es aber auch Bewerberlisten als Datei, zum Beispiel von einer Messe, aus einer Excel-Liste oder als Export eines Partners. Bisher müsste man diese Zeile für Zeile von Hand prüfen.

Diese Erweiterung löst das: Ich lege die CSV-Dateien in einen Ordner, starte den Workflow, und er erstellt mir eine bewertete, nach Punkten sortierte Liste ohne Dubletten. Die Liste wird wieder in den Ordner geschrieben und kann direkt in Excel geöffnet werden.

## Workflow

```mermaid
flowchart LR
    T[Manuell<br/>starten] --> R[Read Files<br/>from Disk<br/>/files/bewerbungen/*.csv]
    R --> X[CSV<br/>auslesen]
    X --> C[Bewerten,<br/>Dubletten entfernen,<br/>sortieren]
    C --> K[In CSV<br/>umwandeln]
    K --> W[Write File<br/>to Disk<br/>/files/ergebnis/]
```

| # | Node | Was passiert |
|---|---|---|
| 1 | **Manuell starten** | Workflow per Klick ausführen |
| 2 | **Read Files from Disk** | liest mit dem Platzhalter `/files/bewerbungen/*.csv` alle CSV-Dateien im Ordner ein, egal wie viele es sind |
| 3 | **Extract from File (CSV)** | macht aus jeder Dateizeile einen Datensatz, die Kopfzeile liefert die Feldnamen |
| 4 | **Code** | vergibt Punkte (Selbstständigkeit, Terminierungserfahrung, Vertriebsjahre, Kapazität, Vollständigkeit), ordnet A/B/C zu, entfernt doppelte E-Mail-Adressen und sortiert nach Punkten |
| 5 | **Convert to File (CSV)** | baut aus den Datensätzen wieder eine CSV-Datei |
| 6 | **Write File to Disk** | speichert sie als `/files/ergebnis/bewertung_JJJJ-MM-TT_HHMM.csv` |

Die Bewertung läuft hier bewusst ohne KI über feste Regeln. So braucht der Workflow keine Zugangsdaten und kann von jedem sofort getestet werden.

## Einrichtung

Grundlage ist die Kursanleitung „Dateien von der Festplatte lesen und schreiben“:

1. Bisherigen n8n-Container stoppen.
2. Neuen Container mit eingebundenem Ordner starten (Windows-Pfad an den eigenen Rechner anpassen):

   ```
   docker run -d --name n8n_files -p 5678:5678 ^
     -e GENERIC_TIMEZONE="Europe/Berlin" -e TZ="Europe/Berlin" ^
     -e N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS=true -e N8N_RUNNERS_ENABLED=true ^
     -e N8N_RESTRICT_FILE_ACCESS_TO="/files" ^
     -v n8n_data:/home/node/.n8n ^
     -v "C:\Users\<NAME>\Downloads\n8n_files:/files" ^
     docker.n8n.io/n8nio/n8n
   ```

3. Im Host-Ordner `n8n_files` zwei Unterordner anlegen: `bewerbungen` und `ergebnis`.
4. Die Beispieldatei aus `beispielordner/bewerbungen/` in den Ordner `bewerbungen` kopieren.
5. `workflow-read-files-from-disk.json` in n8n importieren und auf **Execute Workflow** klicken.

Wichtig: Im Node steht immer der Container-Pfad (`/files/...`), nie der Windows-Pfad (`C:\...`).

## Testergebnis

Eingabe: `bewerbungen_messe_2026-11.csv` mit 6 Bewerbungen, davon eine doppelt.
Ausgabe: `bewertung_2026-11-30_1615.csv` mit 5 Bewerbungen, sortiert:

| Name | Region | Score | Kategorie | Hinweis |
|---|---|---|---|---|
| Markus Feldmann | 50667 Köln | 90 | A | |
| Kevin Brandt | 44135 Dortmund | 70 | A | Terminzahl unrealistisch hoch |
| Tobias Wendt | 80331 München | 67 | B | |
| Sabine Kranz | 53111 Bonn | 57 | B | |
| Lena Hoffmann | 10115 Berlin | 15 | C | nicht selbstständig |

Die Dublette (Markus Feldmann, zweimal in der Datei) wurde erkannt und nur einmal übernommen.

## Screenshots

![Workflow](../screenshots/read-files-workflow.png)
![Ausgabe des Read-Files-Nodes](../screenshots/read-files-output.png)
![Ergebnisdatei im Ordner](../screenshots/read-files-ergebnis.png)

## Herausforderungen und Lernerfahrungen

- **Pfade:** n8n läuft im Docker-Container und kennt den Windows-Pfad nicht. Erst über das Volume (`-v ...:/files`) und die Freigabe mit `N8N_RESTRICT_FILE_ACCESS_TO` wird der Ordner erreichbar.
- **Platzhalter `*`:** Mit `/files/bewerbungen/*.csv` liest der Workflow neue Dateien automatisch mit ein, ohne dass ich etwas ändern muss.
- **Binärdaten und JSON:** Read Files from Disk liefert die Datei als Binärdaten. Erst der Extract-from-File-Node macht daraus Datensätze, mit denen man rechnen kann. Für das Speichern geht es umgekehrt (Convert to File).
- **Umlaute in Excel:** Öffnet Excel die CSV mit falschen Umlauten, hilft der Import über *Daten → Aus Text/CSV* mit Zeichensatz UTF-8.
- **Leere Zeilen:** Werden im Code-Node übersprungen, damit keine leeren Datensätze in der Ergebnisliste stehen.

## Dateien

```
erweiterung-read-files-from-disk/
├── README.md                                ← diese Abgabe
├── workflow-read-files-from-disk.json       ← n8n-Workflow zum Importieren
└── beispielordner/
    ├── bewerbungen/bewerbungen_messe_2026-11.csv   ← Eingabe
    └── ergebnis/bewertung_2026-11-30_1615.csv      ← erwartete Ausgabe
```
