// Each grammar unit has a production cue and one answer that stays hidden until requested.
const grammarText = `
Weil & verb position|weil + Verb am Ende|Der Zug steht. Ein Baum liegt auf den Gleisen.|Der Zug steht, weil ein Baum auf den Gleisen liegt.|Place the finite verb last in a standard subordinate clause.|Das konjugierte Verb steht im Nebensatz am Ende.
Articles in motion|Akkusativ und Dativ|der Brief · die Freundin · das Paket. Erst zeigst du etwas, dann gibst du es ihr.|Ich zeige der Freundin den Brief und gebe ihr das Paket.|The recipient takes the dative. The object takes the accusative.|Die Person steht im Dativ, die Sache im Akkusativ.
Place or destination|Wechselpräpositionen|das Regal · die Schüssel · stellen und stehen|Ich stelle die Schüssel ins Regal. Jetzt steht sie im Regal.|For two-way prepositions use accusative for the destination and dative for location.|Bei Wechselpräpositionen steht das Ziel im Akkusativ und der Ort im Dativ.
Indirect questions|Indirekte Fragen|Wann fährt der Bus? Ich weiß es nicht. Fährt er überhaupt?|Ich weiß nicht, wann der Bus fährt und ob er überhaupt fährt.|Use the question word or ob, then finish with the verb.|Fragewort oder ob, dann das Verb ans Ende.
Perfect tense|Perfekt|aufstehen · losfahren · den Schlüssel vergessen|Ich bin früh aufgestanden und losgefahren, aber ich habe den Schlüssel vergessen.|Retell yesterday. Notice the change from sein to haben.|Erzähle von gestern. Achte auf den Wechsel zwischen sein und haben.
Separable verbs|Trennbare Verben|anrufen · heute · später · weil|Ich rufe später an, weil ich jetzt keine Zeit habe.|Compare a main clause, a subordinate clause and the perfect tense.|Vergleiche Hauptsatz, Nebensatz und Perfekt.
Verbs with prepositions|Verben mit Präpositionen|warten auf · sich freuen auf · worauf?|Worauf wartest du? Ich warte darauf, dass die Sonne aufgeht.|For things, alternate between worauf and darauf. For people use auf wen.|Bei Sachen wechseln worauf und darauf. Bei Personen heißt es auf wen.
Adjective endings|Adjektivendungen|ein alt__ Turm · von ein__ hoch__ Mauer · durch ein eng__ Tor|Ein alter Turm ist von einer hohen Mauer umgeben. Wir gehen durch ein enges Tor.|Let the article or the adjective carry the gender and case information.|Artikel oder Adjektiv zeigen Genus und Kasus an.
Relative clauses|Relativsätze|der Nachbar · Ich habe ihm geholfen. · Er zieht morgen um.|Der Nachbar, dem ich geholfen habe, zieht morgen um.|Choose the case from the pronoun's role inside its clause.|Die Funktion im Relativsatz bestimmt den Kasus des Pronomens.
Contrast|Obwohl und trotzdem|Es regnet. Wir gehen spazieren. Zwei Varianten.|Obwohl es regnet, gehen wir spazieren. Es regnet, trotzdem gehen wir spazieren.|Obwohl introduces a subordinate clause. Trotzdem can open a main clause.|Obwohl leitet einen Nebensatz ein. Trotzdem kann einen Hauptsatz eröffnen.
Infinitives|Infinitiv mit zu|versuchen · die Wohnung aufräumen · vor dem Besuch|Ich versuche, die Wohnung vor dem Besuch aufzuräumen.|Put zu between a separable prefix and the verb stem.|Setze zu zwischen trennbares Präfix und Verbstamm.
Advice and possibility|Konjunktiv II|dein Freund · zu wenig Zeit · an deiner Stelle|An deiner Stelle würde ich heute zu Hause bleiben.|Soften advice with würde, könnte or sollte.|Formuliere Ratschläge vorsichtig mit würde, könnte oder sollte.
Earlier and later|Plusquamperfekt|erst kochen · dann anrufen · nachdem|Nachdem ich gekocht hatte, rief ich dich an.|Use the past perfect to mark the earlier event.|Markiere das frühere Ereignis mit dem Plusquamperfekt.
Passive voice|Vorgangspassiv|Brot · früher · in einem Ofen backen|Das Brot wurde früher in einem Ofen gebacken.|Describe a process with werden and the past participle.|Beschreibe einen Vorgang mit werden und dem Partizip II.
Purpose|Damit oder um … zu|Ich spreche langsamer. Alle können mich verstehen.|Ich spreche langsamer, damit mich alle verstehen können.|Use damit for different subjects. Try um … zu when the subjects match.|Bei verschiedenen Subjekten passt damit, bei gleichem Subjekt oft um … zu.
Past alternatives|Irreale Vergangenheit|Ich hatte keine Zeit. Ich bin nicht mitgekommen.|Wenn ich Zeit gehabt hätte, wäre ich mitgekommen.|Imagine changing the past using hätte or wäre and a participle.|Verändere die Vergangenheit mit hätte oder wäre und einem Partizip.
Balanced argument|Zwar … aber|günstig · unzuverlässig · Bus|Der Bus ist zwar günstig, aber er kommt oft zu spät.|Concede a point before raising an objection.|Räume einen Vorteil ein und formuliere dann einen Einwand.
Comparative relationships|Je … desto|viel üben · leicht fallen|Je mehr ich übe, desto leichter fällt es mir.|End the je clause with a verb. Put the finite verb after the comparative in the desto clause.|Im je-Satz steht das Verb am Ende. Im desto-Satz folgt es auf den Komparativ.
Reported speech|Indirekte Rede|Die Sprecherin sagt über den Bericht „Er ist noch nicht fertig.“|Die Sprecherin sagt, der Bericht sei noch nicht fertig.|Use Konjunktiv I for a formal report. Contrast conversational dass.|Vergleiche den Konjunktiv I im Bericht mit einem dass-Satz im Gespräch.
Concession and nuance|Einerseits … andererseits|Homeoffice · Ruhe · Austausch fehlt|Einerseits habe ich zu Hause Ruhe, andererseits fehlt mir der Austausch.|Give two valid perspectives before reaching a conclusion.|Verbinde beide Sichtweisen und ziehe ein Fazit.
Perfect with modals|Ersatzinfinitiv|gestern · länger arbeiten müssen|Ich habe gestern länger arbeiten müssen.|Keep both infinitives at the end of the main clause.|Lass beide Infinitive am Ende des Hauptsatzes stehen.
Passive with modals|Passiv mit Modalverben|die Brücke · bald · reparieren müssen|Die Brücke muss bald repariert werden.|Combine a modal verb with a participle and werden.|Verbinde Modalverb, Partizip und werden.
Fixed noun phrases|Nomen-Verb-Verbindungen|eine Entscheidung · treffen · zur Verfügung · stehen|Bevor wir eine Entscheidung treffen, müssen wir wissen, wie viel Geld uns zur Verfügung steht.|Practice a whole construction in different tenses.|Verwende die ganze Verbindung in verschiedenen Zeiten.
Formal style|Nominalisierung|weil die Preise steigen · wegen|Wegen der steigenden Preise fahren wir seltener weg.|Turn clauses into noun phrases and back again.|Wandle Nebensätze in Nominalgruppen um und zurück.
`
export const grammar = grammarText
  .trim()
  .split('\n')
  .map((line) => {
    const [name, title, cue, answer, en, de] = line.split('|')
    return { name, title, cue, answer, en, de }
  })
const mediaText = `
u8M5d4XyNYQ|Our Weekend · Super Easy German|Was haben die beiden am Wochenende gemacht? Was hättest du anders gemacht?
rCFdfhIiCx4|Warum Städte im Mittelalter boomten · Terra X|Warum ziehen Menschen in eine Stadt? Vergleiche damals und heute.
BPVFfbX2Ew0|Friendships in Germany · Easy German|Wie lernt man jemanden kennen? Widersprich einer Aussage.
seVIIvCFeTc|Kochen wie im Mittelalter|Wie geht man vor? Erkläre zwei Schritte und eine Schwierigkeit.
n931Fge_qyc|Programmieren im Home Office · BR|Welche Aufgaben würdest du gern übernehmen? Warum?
EG3|Alles in Ordnung · Easy German Podcast|Unordnung im Zimmer oder auf dem Computer? Begründe deine Wahl.
NL1YrsKBK6U|Die Abenteuer von Thor|Erzähle die Handlung aus der Sicht einer anderen Figur.
R4tlAm2XPiw|Ein Tag im Leben · Easy German|Beschreibe zwei Unterschiede zu deinem Alltag.
ADMptwxukc0|Neuronale Netze verstehen · Future Skills|Erkläre eine Idee für jemanden ohne Vorkenntnisse.
ghNmlExV5hI|Calisthenics trifft Kraftsport|Vergleiche beide Trainingsarten aus deiner Sicht.
EG1|Los geht’s · Easy German Podcast|Wie beginnt man ein gemeinsames Projekt? Erkläre deine eigene Idee.
sF5kIWCq3D8|Die komplexe Ebene · Mathewelten, ARTE|Erkläre das Bild, das dir beim Zuhören in den Sinn kommt.
BRXQvm-tG6U|Das Leben im Mittelalter · musstewissen Geschichte|Was würde dir im Alltag am meisten fehlen?
zI8IEutHHD4|Mein bester Freund · Easy German|Welche Eigenschaft ist dir besonders wichtig und warum?
YnlUSwOmw_Q|Die Atmosphäre von Gothic|Wie entsteht Atmosphäre? Erfinde einen eigenen Schauplatz.
_QJWE9nEEMw|Der Selbstverteidigungs-Check · Checker Julian|Welche Frage würdest du dem Trainer stellen?
X9-yBM033oA|Obertongesang aus der Mongolei|Beschreibe die Klangfarben auf Deutsch. Vergleiche zwei Stimmen oder Instrumente.
P24tmohytXs|Irrationale Zahlen · Mathewelten, ARTE|Fasse das Thema mit einem konkreten Beispiel zusammen.
90vperHn99s|Einstieg in die Softwareentwicklung · alpha Uni|Welche Fähigkeit ist für den ersten Beruf besonders wichtig?
bsIT-IUwgOs|Küche im Mittelalter · Der Talk|Was hat dich überrascht und welche Quelle würdest du prüfen?
`
export const media = mediaText
  .trim()
  .split('\n')
  .map((row) => {
    const [id, name, question] = row.split('|')
    const podcast = id.startsWith('EG')
    const start = podcast ? (id === 'EG3' ? 2475 : 32) : 15
    const end = podcast ? (id === 'EG3' ? 2526 : 148) : 105
    return {
      name,
      question,
      id,
      start,
      end,
      url: podcast
        ? 'https://play.easygerman.fm/episodes/' + id.slice(2)
        : 'https://www.youtube.com/watch?v=' + id + '&t=' + start + 's',
    }
  })
export const clock = (sec: number) => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')
const text = `
Die stille Stunde|Seit die Bibliothek abends länger öffnet, kommen mehr Besucher. Manche wollen in Ruhe lesen, andere planen hier gemeinsam ihre Projekte. Für einen zweiten Raum reicht das Geld nicht. Die Leitung schlägt vor, Gespräche nur in der letzten Stunde zu erlauben. Ausgerechnet dann können viele Berufstätige zum ersten Mal am Tag ungestört lesen.|Schreib der Leitung einen Gegenvorschlag. Begründe ihn aus beiden Perspektiven.
Das alte Rezept|Im Rezept steht nur, man solle genug Wasser hinzufügen, bis der Teig sich richtig anfühlt. Für die Bäckerin ist das selbstverständlich. Ihr Sohn hält seine Hände unter den Teig und weiß immer noch nicht, was er ändern soll. Erst als sie zwei unterschiedlich feuchte Stücke nebeneinanderlegt, versteht er den Unterschied.|Was lässt sich schwer erklären? Schildere eine ähnliche Erfahrung und gib einen praktischen Rat.
Die zweite Brücke|Die Gemeinde will eine alte Holzbrücke ersetzen. Der neue Entwurf ist günstiger, wenn man nur die Baukosten betrachtet. Für die Wartung müsste jedoch jedes Mal eine Firma von außerhalb anreisen. Das Holz der alten Brücke konnten Handwerker aus dem Dorf selbst austauschen.|Formuliere eine Empfehlung mit einer Bedingung, unter der du deine Meinung ändern würdest.
Eine unerwartete Pause|Als die Musik mitten in der Szene verstummte, glaubte das Publikum zunächst an einen Fehler. Dann hörte man zum ersten Mal den Wind im Hof und die Schritte hinter der Tür. Nach der Vorstellung stritt die Gruppe darüber, ob sie die Pause beim nächsten Mal wiederholen sollte.|Verfasse eine kurze Kritik. Welche Rolle spielt die Stille?
Drei Nachrichten|Samir bat seine Nachbarn um Hilfe beim Umzug. Zwei antworteten sofort, die dritte Nachricht blieb tagelang ungelesen. Am Sonntag stand genau diese Nachbarin mit einem geliehenen Wagen vor der Tür. Sie hatte den Termin im Treppenhaus aufgeschnappt und ihr Handy verloren.|Erzähle den Vorfall aus ihrer Sicht. Erkläre, wie das Missverständnis entstanden ist.
Der hilfreiche Vorschlag|Ein Programm schlägt den Mitarbeitenden fertige Antworten auf häufige Fragen vor. Die Wartezeit ist gesunken. Zugleich beschweren sich mehr Kunden darüber, dass niemand auf Einzelheiten eingeht. Das Team überlegt, die Vorschläge nur bei der ersten Nachricht eines Gesprächs anzuzeigen.|Schreib eine Empfehlung. Welche Messgröße fehlt dem Team?
Der letzte Platz|Bei einer Wanderung ist nur noch ein Platz frei. Lea hat sich früher gemeldet, war sich aber lange nicht sicher. Jonas hat gestern verbindlich zugesagt und bereits eine Fahrkarte gekauft. Niemand hatte erklärt, wann ein Platz als reserviert gilt.|Schreib beiden eine faire Nachricht und schlage eine Regel für das nächste Mal vor.
Ein Tauschgeschäft|Die Bewohner einer kleinen Insel tauschen jede Woche Bücher auf dem Markt. Seit eine Händlerin alte Landkarten anbietet, kommen plötzlich Sammler aus der Stadt. Die Preise steigen, und manche Nachbarn überlegen, eine eigene Tauschbörse ohne Geld zu eröffnen.|Welche unbeabsichtigten Folgen hätte die neue Börse? Begründe deine Vermutung.
Die lange Folge|Für ihren Podcast hat eine Journalistin ein zweistündiges Gespräch auf zwanzig Minuten gekürzt. Der Gast findet, seine Zweifel seien im Schnitt verschwunden. Die Journalistin bietet an, neben der kurzen Fassung auch das vollständige Gespräch zu veröffentlichen.|Schreib dem Gast eine Antwort, die seinen Einwand ernst nimmt und eine Lösung anbietet.
Die Werkstatt|In einer Werkstatt für Instrumente durfte der Lehrling wochenlang nur zuhören. Als ihm endlich ein Kunde eine Geige brachte, erkannte er den Schaden am Klang. Er wusste allerdings nicht, wie er dem Kunden die Reparatur erklären sollte.|Erkläre den Unterschied zwischen Erkennen und Erklären anhand eines eigenen Beispiels.
Die zweite Chance|Der lokale Sportverein hat das Training auf einen früheren Termin verlegt. Wer spät arbeitet, kann kaum noch teilnehmen. Dafür haben sich zehn Jugendliche angemeldet, die vorher abends nicht mehr nach Hause gekommen wären. Die Halle ist nur zweimal pro Woche frei.|Entwirf einen Wochenplan. Antworte auf den stärksten Einwand.
Eine Stadt aus Papier|Die Karte zeigt eine Gasse, die es in der Stadt nie gegeben hat. Der Zeichner hatte sie absichtlich eingefügt, um Kopien seines Werks zu erkennen. Jahrzehnte später findet eine Historikerin dieselbe Gasse auf drei weiteren Karten und beginnt zu zweifeln.|Welche Erklärung ist am wahrscheinlichsten? Welche Belege würdest du suchen?
`
export const readings = text
  .trim()
  .split('\n')
  .map((line) => {
    const [title, text, question] = line.split('|')
    return { title, text, question }
  })
