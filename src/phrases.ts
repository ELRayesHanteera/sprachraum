import type { Entry, Study } from './model'
import { localEntries } from './model'

// Written for the curriculum. Corpus examples, when present, always keep their own links.
const source = `
entscheiden|sich für etwas entscheiden|choose something|Ich habe mich für den früheren Zug entschieden.
entscheiden|sich dagegen entscheiden|decide against it|Am Ende habe ich mich doch dagegen entschieden.
entscheiden|sich entscheiden, etwas zu tun|decide to do something|Wir haben uns entschieden, noch eine Nacht zu bleiben.
entscheiden|wenn ich mich entscheiden müsste, …|if I had to choose|Wenn ich mich entscheiden müsste, würde ich ans Meer fahren.
Entscheidung|eine Entscheidung treffen|make a decision|Die Entscheidung müssen wir gemeinsam treffen.
Entscheidung|vor einer Entscheidung stehen|face a decision|Ich stehe vor einer schwierigen Entscheidung.
Entscheidung|mit der Entscheidung zufrieden sein|be happy with the decision|Bist du mit deiner Entscheidung zufrieden?
sicher|sich nicht sicher sein, ob …|be unsure whether|Ich bin mir nicht sicher, ob ich das schaffe.
sicher|auf Nummer sicher gehen|play it safe|Ich gehe lieber auf Nummer sicher.
liegen|das liegt daran, dass …|the reason is that|Das liegt daran, dass ich zurzeit wenig schlafe.
liegen|an jemandem liegen|be up to someone|Jetzt liegt es an dir.
Zeit|sich Zeit nehmen für …|make time for|Ich nehme mir abends Zeit für meine Freunde.
Zeit|mit der Zeit|over time|Mit der Zeit wurde es leichter.
Zeit|es wird Zeit, dass …|it is time that|Es wird Zeit, dass sich etwas ändert.
fallen|es fällt mir schwer, … zu …|I find it hard to|Es fällt mir schwer, früh aufzustehen.
fallen|jemandem leichtfallen|come easily to someone|Um Hilfe zu bitten fällt mir nicht leicht.
fallen|mir fällt gerade nichts ein|nothing comes to mind|Mir fällt gerade kein gutes Beispiel ein.
einfallen|mir ist gerade eingefallen, dass …|I just remembered that|Mir ist gerade eingefallen, dass ich noch einkaufen muss.
auffallen|jemandem fällt etwas auf|someone notices something|Das ist mir gar nicht aufgefallen.
gehen|worum geht es bei …?|what is it about?|Worum geht es bei diesem Spiel?
gehen|davon ausgehen, dass …|assume that|Ich bin davon ausgegangen, dass du schon zu Hause bist.
gehen|mir geht es um …|what matters to me is|Mir geht es um die Frage, wer dafür bezahlt.
gehen|wie geht man damit um?|how do you deal with that?|Wie gehst du damit um, wenn etwas schiefgeht?
Jahr|vor einem Jahr|a year ago|Vor einem Jahr konnte ich das noch nicht.
Jahr|im Laufe des Jahres|during the year|Im Laufe des Jahres ist viel passiert.
Grund|aus diesem Grund|for this reason|Genau aus diesem Grund bleibe ich heute zu Hause.
Grund|einen Grund dafür haben|have a reason for it|Sie wird schon einen Grund dafür haben.
kommen|wie kommst du darauf?|what makes you think that?|Wie kommst du denn darauf?
kommen|es kommt darauf an, ob …|it depends on whether|Es kommt darauf an, ob wir rechtzeitig fertig werden.
kommen|zu spät kommen|be late|Wenn wir jetzt gehen, kommen wir nicht zu spät.
Frage|eine Frage stellen|ask a question|Darf ich dir kurz eine Frage stellen?
Frage|für jemanden infrage kommen|be an option for someone|Das kommt für mich nicht infrage.
machen|sich Gedanken über etwas machen|give something thought|Ich habe mir darüber Gedanken gemacht.
machen|es macht mir nichts aus, …|I do not mind|Es macht mir nichts aus, noch zu warten.
machen|das macht einen Unterschied|that makes a difference|Das macht für mich einen großen Unterschied.
geben|es gibt keinen Grund, …|there is no reason to|Es gibt keinen Grund, sich zu beeilen.
geben|jemandem Bescheid geben|let someone know|Gib mir Bescheid, sobald du da bist.
haben|Lust auf etwas haben|feel like something|Hast du Lust auf einen Spaziergang?
haben|etwas vorhaben|have plans|Was hast du heute Abend vor?
haben|es eilig haben|be in a hurry|Ich habe es heute nicht eilig.
sein|es gewohnt sein, …|be used to doing|Ich bin es gewohnt, allein zu arbeiten.
sein|sich einig sein|agree|Da sind wir uns einig.
werden|es wird immer …|it keeps getting|Es wird immer schwieriger, einen Platz zu finden.
werden|etwas loswerden|get something off your chest|Eine Sache möchte ich noch loswerden.
können|es kann sein, dass …|it may be that|Es kann sein, dass ich später komme.
können|ich könnte mir vorstellen, …|I could imagine|Ich könnte mir vorstellen, dort zu wohnen.
sehen|das sehe ich anders|I see it differently|Das sehe ich ehrlich gesagt ein bisschen anders.
sehen|mal sehen, ob …|let us see whether|Mal sehen, ob das klappt.
halten|was hältst du von …?|what do you think of|Was hältst du von dem Vorschlag?
halten|etwas für sinnvoll halten|consider something sensible|Ich halte es für sinnvoll, früher anzufangen.
lassen|sich etwas erklären lassen|have someone explain something|Ich lasse mir den Weg erklären.
lassen|das lässt sich …|that can be …|Das lässt sich leicht ändern.
stehen|zur Verfügung stehen|be available|Wie viel Zeit steht uns zur Verfügung?
stehen|in der Schlange stehen|wait in line|Ich stand fast eine Stunde in der Schlange.
bleiben|mir bleibt nichts anderes übrig|I have no other choice|Mir bleibt wohl nichts anderes übrig, als zu warten.
bleiben|in Erinnerung bleiben|stay in one's memory|Welcher Moment ist dir in Erinnerung geblieben?
nehmen|Rücksicht auf jemanden nehmen|be considerate of someone|Bitte nimm Rücksicht auf die anderen.
nehmen|etwas ernst nehmen|take something seriously|Ich nehme deine Bedenken ernst.
wissen|soweit ich weiß|as far as I know|Soweit ich weiß, hat der Laden noch offen.
wissen|weißt du, was ich meine?|do you know what I mean?|Das klingt komisch, aber weißt du, was ich meine?
denken|wenn ich daran denke, …|when I think about it|Wenn ich daran denke, muss ich lachen.
denken|darüber nachdenken, ob …|consider whether|Ich denke gerade darüber nach, ob sich das lohnt.
Meinung|meiner Meinung nach|in my opinion|Meiner Meinung nach geht das zu weit.
Meinung|anderer Meinung sein|have a different opinion|In dem Punkt bin ich anderer Meinung.
sagen|ehrlich gesagt|honestly|Ehrlich gesagt habe ich keine Ahnung.
sagen|jetzt, wo du es sagst|now that you mention it|Jetzt, wo du es sagst, fällt es mir auch auf.
finden|ich finde es schade, dass …|I think it is a shame|Ich finde es schade, dass du nicht mitkommst.
finden|sich damit abfinden|come to terms with something|Ich muss mich wohl damit abfinden.
Problem|ein Problem lösen|solve a problem|Wie lässt sich das Problem lösen?
Problem|das Problem dabei ist, dass …|the problem with that is|Das Problem dabei ist, dass wir kaum Platz haben.
Weg|auf dem Weg zu …|on the way to|Auf dem Weg zur Arbeit höre ich oft Musik.
Weg|jemandem im Weg stehen|stand in someone's way|Ich will dir nicht im Weg stehen.
Fall|auf jeden Fall|definitely|Da bin ich auf jeden Fall dabei.
Fall|für den Fall, dass …|in case|Für den Fall, dass es regnet, nehme ich eine Jacke mit.
Sache|eine Sache ist mir wichtig|one thing matters to me|Eine Sache ist mir dabei besonders wichtig.
Sache|das ist so eine Sache|that is a tricky one|Mit der Geduld ist das bei mir so eine Sache.
Punkt|auf den Punkt bringen|get to the point|Du hast es genau auf den Punkt gebracht.
fragen|ich frage mich, ob …|I wonder whether|Ich frage mich, ob wir etwas übersehen haben.
verstehen|wenn ich dich richtig verstehe|if I understand you correctly|Wenn ich dich richtig verstehe, möchtest du absagen.
brauchen|etwas braucht Zeit|something takes time|Sich an einen neuen Ort zu gewöhnen braucht Zeit.
passen|es passt mir gut|it suits me|Würde es dir morgen besser passen?
reichen|das reicht mir|that is enough for me|Eine kurze Erklärung reicht mir völlig.
kriegen|etwas hinkriegen|manage something, informal|Das kriegen wir schon hin.
gewöhnen|sich an etwas gewöhnen|get used to something|Ich musste mich erst daran gewöhnen.
lohnen|es lohnt sich, …|it is worth it|Es lohnt sich, den Umweg zu machen.
erinnern|sich an etwas erinnern|remember something|Ich erinnere mich noch genau an den Tag.
freuen|sich auf etwas freuen|look forward to something|Ich freue mich schon auf das Wochenende.
freuen|sich über etwas freuen|be glad about something|Über deine Nachricht habe ich mich sehr gefreut.
beschweren|sich über etwas beschweren|complain about something|Sie hat sich über den Lärm beschwert.
warten|auf jemanden warten|wait for someone|Ich warte seit einer Stunde auf dich.
achten|darauf achten, dass …|make sure that|Achte darauf, dass die Tür zu ist.
schaffen|es schaffen, … zu …|manage to do something|Ich habe es endlich geschafft, früher aufzustehen.
stellen|sich etwas vorstellen|imagine something|Das kann ich mir gut vorstellen.
stellen|sich herausstellen|turn out|Es hat sich herausgestellt, dass wir falsch lagen.
Arbeit|sich an die Arbeit machen|get down to work|Dann machen wir uns mal an die Arbeit.
Tag|von einem Tag auf den anderen|overnight|Das geht nicht von einem Tag auf den anderen.
Leute|unter Leute gehen|get out and socialize|Ich möchte mal wieder unter Leute gehen.
Geschichte|jemandem eine Geschichte erzählen|tell someone a story|Darf ich dir eine kurze Geschichte erzählen?
Beispiel|ein Beispiel dafür geben|give an example|Kannst du mir ein Beispiel dafür geben?
Angst|Angst davor haben, …|be afraid of doing|Ich hatte Angst davor, etwas falsch zu machen.
Idee|auf die Idee kommen|come up with the idea|Wie bist du auf die Idee gekommen?
Möglichkeit|die Möglichkeit haben, …|have the opportunity|Hattest du die Möglichkeit, ihn zu fragen?
Spaß|etwas macht jemandem Spaß|someone enjoys something|Das macht mir viel mehr Spaß, als ich dachte.
eigentlich|was genau meinst du eigentlich …?|what exactly do you mean|Was genau meinst du eigentlich damit?
mal|kannst du mal …?|could you just|Kannst du mal kurz nachsehen?
doch|komm doch mit|why not join us|Komm doch einfach mit!
halt|das ist halt so|that's just how it is|Manchmal ist das halt so.
wohl|das wird wohl …|that will probably …|Das wird wohl noch eine Weile dauern.
eben|dann eben …|in that case, just …|Dann gehen wir eben morgen.
ob|ob … oder nicht|whether or not|Ich weiß noch nicht, ob ich mitkomme oder nicht.
wenn|wenn ich an deiner Stelle wäre|if I were you|Wenn ich an deiner Stelle wäre, würde ich nachfragen.
zwar|zwar … aber …|admittedly … but …|Es ist zwar teuer, aber es hält lange.
damit|…, damit …|so that|Ich schreibe es auf, damit ich es nicht vergesse.
trotzdem|…, trotzdem …|even so|Ich war müde, trotzdem bin ich mitgekommen.
sogar|… und sogar …|and even|Wir hatten Zeit für einen Kaffee und sogar für einen Spaziergang.
`
export const frames = source
  .trim()
  .split('\n')
  .map((line) => {
    const [anchor, word, gloss, example] = line.split('|')
    return { anchor, word, gloss, example }
  })
export const expressions: Entry[] = frames.map((p) => ({
  word: p.word,
  rank: 0,
  pos: 'phrase',
  article: '',
  forms: [],
  gloss: p.gloss,
  examples: [[p.example]],
}))
const starters =
  'entscheiden sicher liegen Zeit fallen Frage gewöhnen Jahr brauchen Weg doch machen Meinung Tag gehen geben Fall halten denken Problem wissen Grund sagen sehen über'.split(
    ' ',
  )
export function deck(core: Entry[], s: Study) {
  const ordered = [...core].sort((a, b) => priority(a) - priority(b))
  function priority(e: Entry) {
    const i = starters.indexOf(e.word)
    return i < 0 ? e.rank : i - 100
  }
  const mix = ordered.flatMap((e, i) =>
    i % 5 === 0 && expressions[i / 5] ? [e, expressions[i / 5]] : [e],
  )
  return [...localEntries(s), ...mix]
}
