"""Initial load into an explicitly selected local test database only."""
import sys, json
from pathlib import Path
import psycopg
from psycopg.types.json import Jsonb
if len(sys.argv)!=3 or not sys.argv[2].endswith('_test'):
    raise SystemExit('Informe JSON privado e banco local com sufixo _test')
data=json.loads(Path(sys.argv[1]).read_text())
with psycopg.connect(host='127.0.0.1',dbname=sys.argv[2]) as db:
    count=db.execute("select count(*) from private.finance_clients where bucket='leandro' and not archived and id=any(%s::uuid[])",(data['barter'],)).fetchone()[0]
    if count!=1 or len(data['barter'])!=1:
        raise ValueError('Rever cadastro de permuta')
    db.execute('insert into private.personal_book select * from jsonb_populate_record(null::private.personal_book,%s)',(Jsonb(data),))
