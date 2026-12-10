# 정확도 측정 스크립트 (칸 단위 채점)
# 사용: python3 -I score_script.py 정답표.xlsx 결과.csv 출력접두   (필요 패키지: openpyxl)
import csv,json,re,sys,unicodedata,random,collections
import openpyxl
GOLD,RES,OUT=sys.argv[1],sys.argv[2],sys.argv[3]
NAV={'확인 불가','직접 확인 필요','','null','none','n/a'}
F=['title','authors','author_count','journal','volume_issue','pages','pub_date','doi','issn','author_role']
def na(v): return str(v or '').strip().lower() in {x.lower() for x in NAV}
def n(s):
    s=unicodedata.normalize('NFKD',str(s)); s=''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^0-9a-z가-힣]','',s.lower())
def lst(s): return [n(x) for x in re.split(r',\s*',str(s)) if x.strip()]
def pg(s): return re.sub(r'\s','',str(s)).replace('–','-').replace('—','-')
def yr(s): m=re.search(r'(19|20)\d{2}',str(s)); return m.group(0) if m else None
def strip_par(s): return re.sub(r'\([^)]*\)','',str(s))
# gold
ws=openpyxl.load_workbook(GOLD)['정답표']
gold={}
for r in ws.iter_rows(min_row=2,values_only=True):
    gold[r[2]]=dict(id=r[0],type=r[3],title=r[5],authors=r[6],author_count=r[7],journal=r[8],volume_issue=r[9],pages=r[10],pub_date=r[11],doi=r[12],issn=r[13],author_role=r[14],memo=r[15] or '')
rows=list(csv.DictReader(open(RES,encoding='utf-8')))
rows=[r for r in rows if r['source_file'] in gold]
assert len(rows)==len(gold),(len(rows),len(gold))
def supplemented(note,field):
    pat={'journal':r'저널명: ','volume_issue':r'권호?: |권: ','pages':r'페이지: (?:Crossref API|DOI 조회) 보완','pub_date':r'게재일: ','doi':r'DOI: (?:Crossref API|영문 제목|DOI 조회)','issn':r'ISSN: (?:Crossref|DOI 조회)'}.get(field)
    return bool(pat and re.search(pat,note or ''))
def eq(f,g,s,lenient):
    if f=='title': return n(g)==n(s)
    if f=='authors': return lst(g)==lst(s)
    if f=='author_count': return str(g).strip()==str(s).strip()
    if f=='journal':
        alts=[x for x in re.split(r'\s*\|\s*',str(g))]
        if 'ICLR 2026' in str(g): alts=['ICLR 2026','arXiv']
        for a in alts:
            if n(a)==n(s): return True
            if lenient and (n(strip_par(a))==n(strip_par(s)) or n(strip_par(a)) in n(s) or n(strip_par(s)) in n(a)): return True
        return False
    if f=='pages': return pg(g)==pg(s)
    if f=='pub_date':
        if n(g)==n(s): return True
        return lenient and yr(g) is not None and yr(g)==yr(s)
    if f=='doi': return str(g).lower().strip()==str(s).lower().strip()
    if f=='issn': return set(re.findall(r'\d{4}-\d{3}[\dXx]',str(g)))==set(re.findall(r'\d{4}-\d{3}[\dXx]',str(s)))
    if f=='volume_issue': return n(g)==n(s)
    return str(g).strip()==str(s).strip()
def cell(f,g,s,note,lenient,raw=False):
    gna=(str(g).strip()=='원문 없음')
    if gna:
        if na(s): return 'correct'
        if not raw and supplemented(note,f): return 'supp'
        if lenient and f=='volume_issue' and str(s).strip()=='1': return 'correct'
        return 'wrong'
    if na(s): return 'abstain'
    if eq(f,g,s,lenient): return 'correct'
    if not raw and supplemented(note,f): return 'supp'
    return 'wrong'
def evaluate(mode,lenient):
    out=[]
    for r in rows:
        g=gold[r['source_file']]; raw=json.loads(r['raw_llm_json']) if r['raw_llm_json'].startswith('{') else {}
        for f in F:
            if mode=='raw':
                if f=='author_role': s=r['author_role']
                elif f=='authors': s=', '.join(raw.get('authors',[])) or '확인 불가'
                elif f=='author_count': s=raw.get('author_count','확인 불가')
                else: s=raw.get(f,'확인 불가')
                c=cell(f,g[f],s,'',lenient,raw=True)
            else:
                s=r[f]; c=cell(f,g[f],s,r['review_note'],lenient)
            out.append(dict(id=g['id'],file=r['source_file'],type=g['type'],field=f,gold=g[f],sys=s,cls=c,rv=r['needs_review']=='t'))
    return out
def summ(cells):
    c=collections.Counter(x['cls'] for x in cells); sc=c['correct']+c['wrong']+c['abstain']
    ans=c['correct']+c['wrong']
    return dict(n=len(cells),correct=c['correct'],wrong=c['wrong'],abstain=c['abstain'],supp=c['supp'],
        acc=c['correct']/sc if sc else None,resp_prec=c['correct']/ans if ans else None,
        silent=sum(1 for x in cells if x['cls']=='wrong' and not x['rv']),flag_wrong=sum(1 for x in cells if x['cls']=='wrong' and x['rv']))
def boot(cells,B=5000,seed=1):
    by=collections.defaultdict(list)
    for x in cells: by[x['id']].append(x)
    ids=list(by); rnd=random.Random(seed); vals=[]
    for _ in range(B):
        s=[x for i in (rnd.choice(ids) for _ in ids) for x in by[i]]
        sc=[x for x in s if x['cls']!='supp']
        vals.append(sum(x['cls']=='correct' for x in sc)/len(sc))
    vals.sort(); return vals[int(.025*B)],vals[int(.975*B)]
def pct(x): return '-' if x is None else f'{x*100:.1f}%'
lines=[]; P=lines.append
for lab,mode,len_ in [('최종 구성(엄격)','final',False),('최종 구성(관대)','final',True),('LLM만(엄격)','raw',False),('LLM만(관대)','raw',True)]:
    cells=evaluate(mode,len_); s=summ(cells); lo,hi=boot(cells)
    P(f"## {lab}\n- 칸 {s['n']}: 정답 {s['correct']} / 오답 {s['wrong']} / 보류 {s['abstain']} / 보완(채점 제외) {s['supp']}\n- 정확도(보류=오답, 보완 제외) {pct(s['acc'])}  (95% CI {pct(lo)}~{pct(hi)}, 논문 단위 부트스트랩)\n- 응답 정밀도 {pct(s['resp_prec'])} / 오답 중 검토표시(rv=t) {s['flag_wrong']}건, 표시 없는 오답 {s['silent']}건")
    if mode=='final' and not len_:
        per=collections.defaultdict(list)
        for x in cells: per[x['field']].append(x)
        P('| 필드 | 정답 | 오답 | 보류 | 보완 | 정확도 |\n|---|---|---|---|---|---|')
        for f in F:
            t=summ(per[f]); P(f"| {f} | {t['correct']} | {t['wrong']} | {t['abstain']} | {t['supp']} | {pct(t['acc'])} |")
        bt=collections.defaultdict(list)
        for x in cells: bt[x['type']].append(x)
        P('\n유형별')
        P('| 유형 | 논문 | 정답 | 오답 | 보류 | 보완 | 정확도 |\n|---|---|---|---|---|---|---|')
        for t,v in bt.items():
            q=summ(v); P(f"| {t} | {len(v)//10} | {q['correct']} | {q['wrong']} | {q['abstain']} | {q['supp']} | {pct(q['acc'])} |")
        full=sum(1 for i in {x['id'] for x in cells} if all(x['cls'] in('correct','supp') for x in cells if x['id']==i))
        P(f"\n완전 정답(오답·보류 없음) 논문: {full}/{len({x['id'] for x in cells})}")
        tp=fp=fn=0
        for r in rows:
            g=set(lst(gold[r['source_file']]['authors'])); s=set(lst(r['authors']))
            tp+=len(g&s); fp+=len(s-g); fn+=len(g-s)
        pr=tp/(tp+fp); rc=tp/(tp+fn); P(f"저자 단위 P/R/F1: {pr:.3f}/{rc:.3f}/{2*pr*rc/(pr+rc):.3f} (TP {tp}, FP {fp}, FN {fn})")
        P('\n### 오답 칸 목록(엄격)')
        for x in cells:
            if x['cls']=='wrong': P(f"- #{x['id']} {x['file']} [{x['field']}] 정답: {x['gold']} / 시스템: {x['sys']} / 검토표시 {'O' if x['rv'] else 'X'}")
        P('\n### 보류 칸(정답이 값인데 확인 불가)')
        for x in cells:
            if x['cls']=='abstain': P(f"- #{x['id']} [{x['field']}] 정답: {str(x['gold'])[:60]}")
        P('\n### 보완 칸 수(Crossref가 채움)')
        sp=collections.Counter(x['field'] for x in cells if x['cls']=='supp'); P(str(dict(sp)))
        import csv as _c
        w=_c.writer(open(OUT+'.cells.csv','w',newline='',encoding='utf-8-sig')); w.writerow(['번호','파일','유형','필드','정답','시스템','판정','검토표시'])
        for x in cells: w.writerow([x['id'],x['file'],x['type'],x['field'],x['gold'],x['sys'],x['cls'],x['rv']])
open(OUT+'.md','w',encoding='utf-8').write('\n'.join(lines)); print('\n'.join(lines))
