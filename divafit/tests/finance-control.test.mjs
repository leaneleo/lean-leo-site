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
import {companySummary,pixCandidates} from '../finance-control.js';
test('CNPJ mantém pendências e gastos pessoais fora do total pago',()=>{
 const rows=[{kind:'company',id:'a',pending:true,cents:110,month:'2026-01',group:'team'},
 {kind:'company',id:'b',method:'card',group:'ads',month:'2026-01',cents:220},cost('c','2026-01',550)];
 assert.equal(companySummary({rows},'2026').total,220);
 assert.equal(companySummary({rows},'2026-01').pending,110);
 assert.equal(companySummary({rows},'2026').card,220);
 assert.equal(controlYear({rows},2026).costs,6600);
 rows[0].pending=false;
 assert.equal(companySummary({rows},'2026').total,330);
 assert.equal(companySummary({rows},'2026-02').total,0);
});
test('Pix só sinaliza saídas liquidadas, sem duplicar ou gravar',()=>{
 const t={recipient:'Elisângela Silva',id:'a',day:'2026-01-01',method:'pix',direction:'out',status:'settled',cents:110};
 const book={rows:[{kind:'company',id:'ref',month:'2026-01',group:'team',cents:110,pending:true}]};
 const hits=pixCandidates([t,t,{...t,id:'b',direction:'in'},{...t,id:'c',status:'failed'},{...t,id:'d',recipient:'Outra'}],book);
 assert.equal(hits.length,1);assert.deepEqual(hits[0].matches,['ref']);assert.equal(book.rows[0].pending,true);
});
import {familySummary} from '../finance-painel-data.js';
test('Importação mensal preserva relatório antigo sem duplicar, pendências ficam fora',()=>{
 const book={rows:[{kind:'lesson',person:'leonardo',month:'2026-01',count:3,rate:100,cents:300},{kind:'lesson',person:'leonardo',month:'2026-01',reason:'dupla',cents:990}]};
 const entries=[{bucket:'leonardo',kind:'recebimento',status:'confirmado',cents:12300,day:'2026-01-01',source:{type:'personal_monthly_revenue',month:'2026-01'}}];
 const r=faturamento({book,entries},[],'2026');
 assert.equal(r.sums.leonardo,300);assert.equal(r.counts.leonardo,3);assert.equal(r.pending.leonardo,1);
 assert.equal(entries[0].cents,12300);
});
test('Família soma renda de três pessoas e só custos de casa dos controles',()=>{
 const month='2026-01',book={rows:[{kind:'extra',month,cents:100},{kind:'extra',person:'leonardo',month,cents:200},{kind:'pension',month,cents:30},{kind:'company',month,cents:800},
 {...cost('x',month,5),area:'Casa'},{...cost('y',month,20,'monthly'),area:'Casa',person:'leonardo'},{...cost('z',month,40),area:'Pessoal'}]};
 const m=familySummary({book,entries:[]},[],month);
 assert.equal(m.entradas,330);assert.equal(m.saidas,25);assert.equal(m.saldo,305);
 assert.equal(familySummary({book,entries:[]},[],'2026').saidas,80);
});
