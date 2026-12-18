from pathlib import Path
import json,re,shutil
p=Path('.tmp')
data=json.loads((p/'candidate.json').read_text('utf8'))
def overrides():
    for line in Path('tools/overrides.txt').read_text('utf8').strip().splitlines():
        word,pos,gloss=line.split('|')
        yield word,(pos,gloss)
edits=dict(overrides())
for r in data:
    word=r['word']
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
print('Entries',len(data), 'with linked examples',sum(bool(x['examples']) for x in data))
