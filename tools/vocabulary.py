"""Build the static, attributed learner lexicon. Python 3.12, standard library."""
from pathlib import Path
import csv, gzip, json, re, bz2, collections, hashlib
base=Path('.tmp')
names=['de-frequency-2026.tsv','kaikki.gz','deu_sentences_detailed.tsv.bz2']
ranked=list(csv.reader((base/names[0]).read_text('utf8').splitlines(),delimiter='\t'))[1:6501]
def save(path,obj): path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),'utf8')
cache=base/'senses.json'
if not cache.exists():
    vocab={row[1] for row in ranked}
    senses=collections.defaultdict(list)
    for line in gzip.open(base/names[1]):
        d=json.loads(line)
        w=d['word']
        if w not in vocab or d['pos'] in ('name','prefix','suffix','character','symbol','proverb','prep_phrase','phrase','abbrev'): continue
        gloss=[]
        pos=d['pos']
        article=''
        for sense in d.get('senses',[]):
            tags=sense.get('tags',[])
            if set(tags)&{'form-of','alt-of','obsolete','archaic','rare','misspelling','historical','vulgar','offensive'} or sense.get('form_of'):continue
            for t,art in [('masculine','der'),('feminine','die'),('neuter','das')]:
                if t in tags and pos=='noun' and not article:article=art
            for g in sense.get('glosses',[])[:1]:
                g=g.split(' (')[0].split(' — ')[0].split(';')[0].strip()
                if g and len(g)<105 and g not in gloss: gloss.append(g)
        if not gloss: continue
        forms={}
        for f in d.get('forms',[]):
            tags=' '.join(sorted(f.get('tags',[])))
            if tags in ['plural','present singular third-person','past','participle past','auxiliary','comparative','superlative'] and not tags in forms and f['form']!='—':
                forms[tags]=f['form']
        if pos=='noun' and not article and w[0].isupper():
            head=d.get('head_templates',[{}])[0].get('expansion','') if d.get('head_templates') else ''
            article={'m':'der','f':'die','n':'das'}.get(head[len(w)+1:len(w)+2],'')
        if pos=='noun' and not w[0].isupper():continue
        row=dict(w=w,p=pos,g=gloss[:5],a=article,f=forms)
        senses[w].append(row)
    save(cache,senses)
senses=json.loads(cache.read_text('utf8'))
priority='article pron prep conj det verb adj adv particle noun num intj contraction'.split()
def choose(w):
    return min(senses[w],key=lambda s:(priority.index(s['p']) if s['p'] in priority else 25,-len(s['g'])))
items=[]
for rank,w,_ in ranked:
    if w in senses and len(w)>1:
        entry=choose(w)
        if entry['p']=='noun' and not entry['a'] and len(items)>200:continue
        entry['rank']=int(rank)
        items.append(entry)
        if len(items)==5000:break
print('Selected',len(items),items[-1]['rank'],collections.Counter(x['p'] for x in items),flush=True)
save(base/'selection.json',items)
index=collections.defaultdict(list)
for i,x in enumerate(items):
    for f in [x['w']]+[f for k,f in x['f'].items() if k not in ('auxiliary','superlative')]:
        if ' ' not in f: index[f].append(i)
examples=[[] for i in items]
word=re.compile(r"[a-zäöüßA-ZÄÖÜẞ]+")
exclude=re.compile(r"Tom|Mary|Maria|Toms|Boston|Japan|USA|Sex|Porn|Gewalt|Krieg|stirb|Terror|Hitler|Nazi|Russland|China|Mord|nackt|Hass|vergewalt|Drogen|Hure|verdammt|schieß|kill|umbringen|töt|schwul|Dummkopf|blöd|Jude|Moslem|Ausländer|rassis|scheiß|Arsch|Suizid|Waffe|Selbstmord|Opfer|Türk|Verbrechen|Krebs|Zigarette|Rauchen|straf|Muslim|Bier|Alkohol|Explo|Gefängnis|Dieb|Rache|Idiot|Schwein|Schlampe|Hölle|Nigger|Neger|Freitod|Jesus|besteht aus|Bibel|^„|[\\:;«»<>{}\[\]/]|[0-9]",re.I)
for ln in bz2.open(base/names[2],'rt',encoding='utf8'):
    id_,_,sentence,user,*_=ln.rstrip().split('\t')
    if not 19<=len(sentence)<=94 or user in ('\\N','') or sentence[-1] not in '.?!' or exclude.search(sentence):continue
    tokens=word.findall(sentence)
    if not 4<=len(tokens)<=15:continue
    bonus=3 if any(t in ('ich','Ich','wir','Wir','du','Du','mich','dir','mir','uns') for t in tokens) else 0
    seen=set()
    for j,t in enumerate(tokens):
        if j==0 and t not in index:t=t.lower()
        if t not in index: continue
        for idx in index[t]:
            if idx in seen:continue
            seen.add(idx)
            x=items[idx]
            score=bonus-abs(8-len(tokens))*.8+int(t==x['w'])*3+int(x['p']=='noun' and j>0 and tokens[j-1].lower() in ('der','das','die','den','dem','ein','eine','einen','einer','einem'))*3
            group=examples[idx]
            if len(group)<4 or score>group[-1][0]:
                group.append((score,sentence,id_,user,t));group.sort(reverse=True)
                del group[4:]
out=[]
for i,x in enumerate(items):
    f=x['f']
    forms=[f.get(k,'') for k in (['plural'] if x['p']=='noun' else ['present singular third-person','past','participle past','auxiliary'] if x['p']=='verb' else ['comparative','superlative'] if x['p']=='adj' else [])]
    out.append(dict(word=x['w'],rank=x['rank'],pos=x['p'],article=x['a'],forms=forms,gloss=' · '.join(x['g'][:3]),examples=[list(t[1:]) for t in examples[i][:3]]))
save(base/'candidate.json',out)
print('Examples',collections.Counter(len(x['examples']) for x in out))
print([(name,hashlib.sha256((base/name).read_bytes()).hexdigest()) for name in names])
