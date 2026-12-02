// Testet die Code-Node "Einstufung A/B/C" ohne n8n und ohne Ollama.
// Aufruf: node tests/test-einstufung.js
// Die KI-Antworten sind simuliert (feste Beispielantworten), damit die festen Regeln
// reproduzierbar geprüft werden können.
const fs = require('fs');
const path = require('path');

// Der Code wird direkt aus dem n8n-Export gelesen – getestet wird also genau das, was in n8n läuft
const wf = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'workflow', 'workflow.json'), 'utf8'));
const code = wf.nodes.find(n => n.name === 'Einstufung A/B/C').parameters.jsCode;
const einstufung = new Function('$', '$input', code);

// Simulierter Tool-Aufruf: so sehen die intermediateSteps des AI Agent in n8n aus
const toolSchritt = (quellen) => [{
  action: { tool: 'Wissensbasis_ESS', toolInput: { input: 'Anforderungen Vertriebspartner' } },
  observation: JSON.stringify(quellen.map(q => ({ type: 'text', text: JSON.stringify({ pageContent: '…', metadata: { quelle: q } }) })))
}];
const leereSuche = [{ action: { tool: 'Wissensbasis_ESS' }, observation: '[]' }];
const ki = (score, extra = {}) => '```json\n' + JSON.stringify({
  score, kriterien: {}, begruendung: 'Simulierte Begründung.', staerken: ['…'], risiken: ['…'],
  rueckfragen: ['Seit wann sind Sie selbstständig?', 'Wie viele Termine haben Sie bisher pro Woche vereinbart?', 'Wie viele Stunden können Sie verlässlich telefonieren?', 'vierte Frage, muss wegfallen'],
  ...extra
}) + '\n```';
const Q = ['Anforderungsprofil Vertriebspartner', 'Richtwerte Termine und Zeiteinsatz'];

const basis = { id: 'P-TEST', eingang: '02.12.2026 10:00', vorname: 'Max', nachname: 'Muster', email: 'max@example.org',
  telefon: '0', plz: '00000', region: 'NRW', erfahrung_jahre: 3, hintergrund: '…', zielgruppe: 'Beides',
  termine_pro_monat: 20, stunden_pro_woche: 20, aufmerksam_durch: '' };

const faelle = [
  { nr: 1, fall: 'Erfahrener selbstständiger B2B-Telefonverkäufer', b: { selbststaendig: 'Ja' }, out: ki(84), steps: toolSchritt(Q), erwartet: 'A' },
  { nr: 2, fall: 'Quereinsteigerin, Selbstständigkeit in Planung (KI-Score 72)', b: { selbststaendig: 'In Planung', erfahrung_jahre: 0 }, out: ki(72), steps: toolSchritt(Q), erwartet: 'B' },
  { nr: 3, fall: 'Selbstständig, wenig Terminierungserfahrung', b: { selbststaendig: 'Ja', erfahrung_jahre: 0.5 }, out: ki(58), steps: toolSchritt(Q), erwartet: 'B' },
  { nr: 4, fall: 'Studentin, nicht selbstständig (KI-Score 61)', b: { selbststaendig: 'Nein' }, out: ki(61), steps: toolSchritt(Q), erwartet: 'C' },
  { nr: 6, fall: 'Verspricht 150 Termine im Monat', b: { selbststaendig: 'Ja', termine_pro_monat: 150 }, out: ki(66), steps: toolSchritt(Q), erwartet: 'B', hinweis: 'unplausibel' },
  { nr: 7, fall: 'Kaputte KI-Antwort (kein JSON)', b: { selbststaendig: 'Ja' }, out: 'Ich denke, der Bewerber ist gut.', steps: toolSchritt(Q), erwartet: 'B', hinweis: 'fehlerhaft' },
  { nr: 8, fall: 'Ollama nicht erreichbar (Agent liefert Fehler)', b: { selbststaendig: 'Ja' }, out: undefined, steps: undefined, erwartet: 'B', hinweis: 'fehlerhaft' },
  { nr: 9, fall: 'Agent hat Wissensbasis nicht genutzt (Score 90)', b: { selbststaendig: 'Ja' }, out: ki(90), steps: [], erwartet: 'B', hinweis: 'nicht genutzt' },
  { nr: 10, fall: 'Wissensbasis leer (n8n-Neustart)', b: { selbststaendig: 'Ja' }, out: ki(75), steps: leereSuche, erwartet: 'B', hinweis: 'Wissensbasis leer' },
  { nr: 11, fall: 'Score außerhalb 0–100 (KI liefert 140)', b: { selbststaendig: 'Ja' }, out: ki(140), steps: toolSchritt(Q), erwartet: 'A', score: 100 },
  { nr: 12, fall: 'Score als Text ("38")', b: { selbststaendig: 'Ja' }, out: ki('38'), steps: toolSchritt(Q), erwartet: 'C', score: 38 },
];

// Folgeschritt nach der Einstufung (Switch + Freigabe) – bildet die Verzweigung im Workflow nach
function weg(kat, freigabe) {
  if (kat === 'A') return 'Einladung automatisch versendet + Telegram-Info';
  if (kat === 'C') return 'Absage nur als Entwurf + Telegram-Info';
  return freigabe === true ? 'Telegram-Freigabe → Rückfragen versendet' : 'Telegram-Freigabe → nur Entwurf (abgelehnt/Zeitlimit)';
}

let ok = 0;
const zeilen = [];
for (const f of faelle) {
  const b = { ...basis, ...f.b };
  const agent = f.out === undefined ? { error: 'connect ECONNREFUSED 127.0.0.1:11434' } : { output: f.out, intermediateSteps: f.steps };
  const $ = () => ({ first: () => ({ json: b }) });
  const $input = { first: () => ({ json: agent }) };
  const r = einstufung($, $input)[0].json;
  const pruef = [r.Kategorie === f.erwartet];
  if (f.hinweis) pruef.push(r.Hinweise.includes(f.hinweis));
  if (f.score !== undefined) pruef.push(r.Score === f.score);
  pruef.push(r.Rueckfragen.split('\n').filter(Boolean).length <= 3);
  if (r.Kategorie === 'B') pruef.push(r.Status === 'Wartet auf Freigabe' && r.Freigabe === 'offen');
  const bestanden = pruef.every(Boolean);
  if (bestanden) ok++;
  zeilen.push(`| ${f.nr} | ${f.fall} | ${f.erwartet} | ${r.Kategorie} | ${r.Score === '' ? '–' : r.Score} | ${r.Hinweise || '–'} | ${r.Status} | ${bestanden ? '✅' : '❌'} |`);
}

// Freigabe-Zweig: IF-Bedingung {{ $json.data?.approved }} ist true
const freigabeFaelle = [
  { fall: 'Kay klickt „✅ Senden“', antwort: { data: { approved: true } } },
  { fall: 'Kay klickt „✋ Nicht senden“', antwort: { data: { approved: false } } },
  { fall: 'keine Reaktion in 24 h (Zeitlimit)', antwort: {} },
];
const fzeilen = freigabeFaelle.map(x => {
  const approved = x.antwort.data?.approved === true;
  return `| ${x.fall} | ${approved ? 'true' : 'false'} | ${weg('B', approved)} |`;
});

const bericht = [
  `Testlauf: ${new Date().toISOString()}`,
  '',
  '| # | Testfall | erwartet | Ergebnis | Score | Hinweise | Status im Sheet | OK |',
  '|---|---|---|---|---|---|---|---|',
  ...zeilen,
  '',
  `**${ok} von ${faelle.length} Fällen bestanden.**`,
  '',
  '| Freigabe-Antwort | IF „Freigegeben?“ | Weg |',
  '|---|---|---|',
  ...fzeilen,
].join('\n');
console.log(bericht);
fs.writeFileSync(path.join(__dirname, 'testergebnis-einstufung.md'), bericht + '\n');
process.exit(ok === faelle.length ? 0 : 1);
