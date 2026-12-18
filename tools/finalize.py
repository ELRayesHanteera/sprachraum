from pathlib import Path
import json,re,shutil
p=Path('.tmp')
data=json.loads((p/'candidate.json').read_text('utf8'))
def overrides():
    for line in Path('tools/overrides.txt').read_text('utf8').strip().splitlines():
        word,pos,gloss=line.split('|')
        yield word,(pos,gloss)
edits=dict(overrides())
examples=dict(ln.split('|',1) for ln in Path('tools/examples.txt').read_text('utf8').splitlines() if ln)
for r in data:
    word=r['word']
    r['examples']=[ex for ex in r['examples'] if ex[3].lower() in [t.lower() for t in re.findall(r'[^\W\d_]+',ex[0])]]
    if not r['examples']:
        text=examples[word]
        token=re.search(r'\[(.+?)\]',text)[1]
        r['examples']=[[text.replace('[','').replace(']',''),'','',token]]
    for ex in r['examples']:
        # A lemma at sentence start was lowercased for lookup. Preserve the original
        # token for cloze rendering and leave the attributed text untouched.
        if ex[0].split(' ')[0].rstrip(',.!?').lower()==ex[3].lower():
            ex[3]=ex[0][:len(ex[3])]
        elif ex[3] not in ex[0]:
            ex[3]=re.search(re.escape(ex[3]),ex[0],re.I)[0]
        assert ex[3] in ex[0]
    if word in edits:
        r['pos'],r['gloss']=edits[word]
    if word=='sein':r['forms']=['ist','war','gewesen','sein']
    if word=='haben':r['forms']=['hat','hatte','gehabt','haben']
    if word=='werden':r['forms']=['wird','wurde','geworden','sein']
    if word=='alle':r['forms']=[]
    r['gloss']=re.sub(r'\[(.*?)\]',r'(\1)',r['gloss'])
    r['gloss']=r['gloss'].replace(';',' /')
    if r['pos']=='noun' and not r['article'] and word=='Leute':r['article']='die'
    if r['pos']=='verb' and len(r['forms'])!=4:r['forms']=['','','','']
    if r['pos'] not in ('verb','noun','adj'):r['forms']=[]
assert len({x['word'] for x in data})==len(data)==5000
Path('public/data').mkdir(parents=True,exist_ok=True)
Path('public/data/lexicon.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),'utf8')
shutil.copy(p/'de-frequency-2026-README.txt','public/data/')
print('Entries',len(data), 'with linked examples',sum(any(ex[1] for ex in x['examples']) for x in data))
