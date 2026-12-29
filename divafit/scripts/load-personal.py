"""Initial load into an explicitly selected local test database only."""
import sys, json, unicodedata, calendar
from pathlib import Path
import psycopg
from psycopg.types.json import Jsonb
if len(sys.argv)!=3 or not sys.argv[2].endswith('_test'):
    raise SystemExit('Informe JSON privado e banco local com sufixo _test')
data=json.loads(Path(sys.argv[1]).read_text())
# Only exact normalized matches to a single confirmed identity are eligible.
def key(value):
    return ''.join(c for c in unicodedata.normalize('NFD',value.strip().casefold()) if not unicodedata.combining(c))
for lesson in data['rows']:
    if lesson['kind']!='lesson' or lesson.get('reason') or not lesson.get('dates'):
        continue
    matches=[m for m in data.get('roster',[]) if not m['barter'] and key(lesson['name']) in (key(m['name']),key(m['short']),key(m['name'].split()[0]))]
    last=calendar.monthrange(*map(int,lesson['month'].split('-')))[1]
    if (len(matches)==1 and len(set(lesson['dates']))==len(lesson['dates'])==lesson['count']
        and all(1<=d<=last for d in lesson['dates']) and lesson['count']*lesson['rate']==lesson['cents']):
        lesson['closing_code']=matches[0]['code']
with psycopg.connect(host='127.0.0.1',dbname=sys.argv[2]) as db:
    count=db.execute("select count(*) from private.finance_clients where bucket='leandro' and not archived and id=any(%s::uuid[])",(data['barter'],)).fetchone()[0]
    if count!=1 or len(data['barter'])!=1:
        raise ValueError('Rever cadastro de permuta')
    db.execute('insert into private.personal_book select * from jsonb_populate_record(null::private.personal_book,%s)',(Jsonb(data),))
    for row in data.get('roster',[]):
        if not row['name'].strip() or not row['code'].startswith('sheet-person-'):
            raise ValueError('Rever identidade')
        if db.execute("select 1 from private.finance_clients where bucket='leonardo' and lower(trim(name))=lower(trim(%s))",(row['name'],)).fetchone():
            raise ValueError('Cadastro já existente. Conferir antes de importar.')
        client=db.execute("insert into private.finance_clients(bucket,name,code) values ('leonardo',%s,%s) returning id",(row['name'],row['code'])).fetchone()[0]
        for rate in row['rates']:
            if not rate['start'].startswith('2026-') or (rate['cents']!=0 if row['barter'] else rate['cents']<=0):
                raise ValueError('Rever tarifa')
            db.execute('insert into private.finance_rates(client_id,starts_on,cents) values (%s,%s,%s)',(client,rate['start'],rate['cents']))

    for recipient in {r['billTo'] for r in data.get('roster',[]) if not r['barter']}:
        members=[r for r in data['roster'] if r['billTo']==recipient and not r['barter']]
        codes=[r['code'] for r in members]
        target=next(r['code'] for r in members if r['name']==recipient)
        closing={'recipient':target}
        if len(codes)>1:
            closing['recipient_only']=True
        source={'calculator':{'kind':'pessoa','people':codes,'active':True,'starts_on':'2026-01-01','bill_to':recipient},'closing':closing}
        invoice_codes=codes.copy()
        for group in [r['group'] for r in members if r.get('group')]:
            if len(codes)!=2 or set(group['people'])!=set(codes) or not group['code'].startswith('sheet-group-') or group['cents']<=0:
                raise ValueError('Rever composição da dupla')
            group_id=db.execute("insert into private.finance_clients(bucket,name,code) values ('leonardo',%s,%s) returning id",(group['name'],group['code'])).fetchone()[0]
            db.execute('insert into private.finance_rates(client_id,starts_on,cents) values (%s,%s,%s)',(group_id,group['start'],group['cents']))
            source['calculator']['tariffs']={'2':group['code']}
            invoice_codes.append(group['code'])
        db.execute("insert into private.finance_contacts(bucket,name,address,client_codes,source,closing) values('leonardo',%s,%s,%s,%s,%s)",(recipient,recipient,invoice_codes,Jsonb(source),'Bom final de semana 😘'))
