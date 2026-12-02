Testlauf: 2026-12-02T12:20:12.177Z

| # | Testfall | erwartet | Ergebnis | Score | Hinweise | Status im Sheet | OK |
|---|---|---|---|---|---|---|---|
| 1 | Erfahrener selbstständiger B2B-Telefonverkäufer | A | A | 84 | – | Einladung versendet | ✅ |
| 2 | Quereinsteigerin, Selbstständigkeit in Planung (KI-Score 72) | B | B | 72 | Selbstständigkeit in Planung – höchstens B | Wartet auf Freigabe | ✅ |
| 3 | Selbstständig, wenig Terminierungserfahrung | B | B | 58 | – | Wartet auf Freigabe | ✅ |
| 4 | Studentin, nicht selbstständig (KI-Score 61) | C | C | 61 | nicht selbstständig (Ausschlusskriterium) | Absage-Entwurf angelegt | ✅ |
| 6 | Verspricht 150 Termine im Monat | B | B | 66 | Terminangabe unplausibel hoch – prüfen | Wartet auf Freigabe | ✅ |
| 7 | Kaputte KI-Antwort (kein JSON) | B | B | – | KI-Antwort fehlerhaft – manuell prüfen | Wartet auf Freigabe | ✅ |
| 8 | Ollama nicht erreichbar (Agent liefert Fehler) | B | B | – | KI-Antwort fehlerhaft – manuell prüfen | Wartet auf Freigabe | ✅ |
| 9 | Agent hat Wissensbasis nicht genutzt (Score 90) | B | B | 90 | Agent hat die Wissensbasis nicht genutzt – höchstens B, manuell prüfen | Wartet auf Freigabe | ✅ |
| 10 | Wissensbasis leer (n8n-Neustart) | B | B | 75 | Wissensbasis leer – höchstens B, bitte Teil 1 (Dokumente speichern) ausführen | Wartet auf Freigabe | ✅ |
| 11 | Score außerhalb 0–100 (KI liefert 140) | A | A | 100 | – | Einladung versendet | ✅ |
| 12 | Score als Text ("38") | C | C | 38 | – | Absage-Entwurf angelegt | ✅ |

**11 von 11 Fällen bestanden.**

| Freigabe-Antwort | IF „Freigegeben?“ | Weg |
|---|---|---|
| Kay klickt „✅ Senden“ | true | Telegram-Freigabe → Rückfragen versendet |
| Kay klickt „✋ Nicht senden“ | false | Telegram-Freigabe → nur Entwurf (abgelehnt/Zeitlimit) |
| keine Reaktion in 24 h (Zeitlimit) | false | Telegram-Freigabe → nur Entwurf (abgelehnt/Zeitlimit) |
