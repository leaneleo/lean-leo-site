import test from 'node:test';
import assert from 'node:assert/strict';
import {applyBook,costsAt,positions,controlYear} from '../finance-control.js';
import {faturamento,shiftDay} from '../finance-painel-data.js';
const cost=(id,month,cents,mode='fixed')=>({id,month,cents,mode,kind:'cost'});
test('Fixo mantém histórico, cartão e variável expiram',()=>{
 const book={rows:[cost('a','2025-12',100),cost('a','2026-03',120),cost('b','2026-03',10,'monthly'),cost('c','2026-03',25,'variable')]};
 assert.equal(costsAt(book,'2026-02')[0].cents,100);
 assert.equal(costsAt(book,'2026-04').length,1);
 assert.equal(controlYear(book,2026).costs,1435);
});
test('Permuta mantém quantidade e fechamento não duplica os registros',()=>{
 const book={barter:['p'],rows:[{kind:'reconciled',month:'2026-11',cents:450,count:3}]};
 const raw={clients:[{id:'p',bucket:'leandro'}],entries:['01','11','12'].map(m=>({day:'2026-'+m+'-01',client_id:m==='01'?'p':'q',bucket:'leandro',kind:'aula',cents:100,quantity:1,status:'confirmado'}))};
 const d=applyBook(raw,book),sum=faturamento(d,[],'2026');
 assert.equal(sum.counts.leandro,5);assert.equal(sum.sums.leandro,550);assert.equal(raw.entries[0].cents,100);
});
test('Último saldo sem somar rendimento duas vezes',()=>{
 const book={rows:['2026-01','2026-02','2027-01'].map((month,i)=>({kind:'asset',id:'x',month,cents:i+1,yield:i}))};
 assert.equal(positions(book,2026)[0].cents,2);
 assert.equal(shiftDay('2026-12-31',1),'2027-01-01');
});
