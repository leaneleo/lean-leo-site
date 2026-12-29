"""Offline staging only. Inputs and output must remain outside the repository."""
import json,sys,uuid,openpyxl
from decimal import Decimal
from pathlib import Path
src,barter,out,pension=sys.argv[1:5]
if Path(__file__).resolve().parents[2] in Path(out).resolve().parents: raise ValueError('Destino privado obrigatório')
book=openpyxl.load_workbook(src,data_only=True)
s=book['2026']
rows=[]
def money(x):
    return int((Decimal(str(x))*100).quantize(Decimal('1')))
def add(kind,key,name,cents,**kw):
    rows.append(dict(kind=kind,id=key,month=month,name=name,cents=cents,**kw))
for m,i in enumerate([5,25,45,64,85,106,125,145,165,185,205,225],1):
    month=f'2026-{m:02}'
    sheet=book.worksheets[11+m]
    assert sheet.title.endswith('26') and sheet['A2'].value.month==m
    total=money(sheet['N26'].value)
    extra=money(s[f'B{i}'].value)-total
    if extra: add('extra','other','Outras entradas do Excel',extra,origin=f'B{i} − {sheet.title}!N26')
    if m==11:
        grid=[dict(day=c.row-3,label=str(c.value),cell=c.coordinate) for row in sheet['B4:K34'] for c in row if c.value]
        add('reconciled','excel-close','Excel',total,count=sheet['L26'].value,grid=grid)
    end=i+15+(m>=5)
    check=0
    for j in range(i+5,end):
        for col,val in [('B','C'),('D','E')]:
            name=s[f'{col}{j}'].value
            x=s[f'{val}{j}'].value
            if not name or name in ('Total','CASA') or not isinstance(x,(float,int)) or not x: continue
            fixed=col=='B'
            card=name in ('C6','Nubank','Caixa','Itaú','99')
            excluded=name=='C6' and m>=5
            if not excluded: check+=money(x)
            area='Casa' if name in ('Aluguel','Equatorial','Saneago','Claronet','IPTU') else 'Pessoal'
            pending=excluded or name in ('Elisângela','Elisangela','MEI','Mentoria Express')
            if name in ('Elisângela','Elisangela'):
                add('company','team-'+month,'Elisângela',money(x),group='team',pending=True,method='unknown',origin=f'E{j}')
                continue
            add('review' if pending else 'cost',col+str(name),str(name),money(x),area=area,mode='fixed' if fixed else 'monthly' if card else 'variable',origin=f'{val}{j}',excluded=excluded)
    expected=money(s[('D' if m<=2 else 'H')+str(i)].value)
    assert check==expected,(month,check,expected)
    add('comparison','compare','Excel',total,expenses=expected,extra=extra)
    add('pension','pension','Aposentadoria e pensão',int(pension),person='family')
for k,(owner,name,x) in enumerate([
 ('Empresa · Le&LeoFit',s['E227'].value,s['F227'].value),('Empresa · Le&LeoFit',s['G227'].value,s['H227'].value),('Empresa · Le&LeoFit',s['I227'].value,s['J227'].value),
 (s['C225'].value,s['E225'].value,s['D225'].value),(s['C226'].value,s['E226'].value,s['F226'].value),(s['C226'].value,s['G226'].value,s['H226'].value+s['I226'].value)]):
    add('asset',f'asset{k}',name.strip(),money(x),owner=owner)
assert sum(r['cents'] for r in rows if r['kind']=='asset')==money(s['D228'].value)
if len(sys.argv)>5:
    lessons=json.loads(Path(sys.argv[5]).read_text())
    assert all(r['kind'] in ('lesson','lesson_copy') and r['month'].startswith('2026-') and r['person']=='leonardo'
               and (r['reason'] or (r['count']>0 and r['rate']>0 and r['rate']*r['count']==r['cents'])) for r in lessons)
    assert len(set(r['id'] for r in lessons))==len(lessons)
    rows.extend(lessons)
roster=json.loads(Path(sys.argv[6]).read_text()) if len(sys.argv)>6 else []
for r in roster:
    rows.append(dict(kind='member',person='leonardo',id=r['code'],month='2026-01',short=r['short'],name=r['name'],barter=r['barter'],billTo=r['billTo'],referenceFrom=r.get('referenceFrom'),referenceCents=r.get('referenceCents')))
Path(out).write_text(json.dumps(dict(roster=roster,singleton=True,version=0,years=[2026],barter=[str(uuid.UUID(barter))],rows=rows),ensure_ascii=False))
