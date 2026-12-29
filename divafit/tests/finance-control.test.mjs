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
import {calculatorPeople,studentRateRows} from '../finance-painel-data.js';
test('Lista do segundo personal inclui cadastro sem tarifa e isola os titulares',()=>{
 const data={rates:[{client_id:'b',starts_on:'2026-01-01',cents:100}],clients:[
  {id:'a',name:'A',code:'sheet-person-a',bucket:'leonardo'},
  {id:'b',name:'B',code:'sheet-person-b',bucket:'leonardo'},
  {id:'c',name:'C',code:'sheet-person-c',bucket:'leandro'},
  {id:'d',name:'D',code:'sheet-person-d',bucket:'leonardo',archived:true}]};
 const contacts=[{bucket:'leonardo',source:{calculator:{active:true,kind:'pessoa',people:['sheet-person-b'],starts_on:'2026-01-01'}}}];
 assert.deepEqual(calculatorPeople(data,contacts,'leonardo').map(x=>x.id),['a','b']);
 assert.deepEqual(studentRateRows(data,contacts,'leonardo','2026-12-12').map(x=>x.id),['a','b']);
});
import {closingText} from '../finance-painel-data.js';
test('A dupla mantém participantes no registro e só o destinatário na mensagem',()=>{
 const snapshot={format_version:2,contact:'Titular',recipient_only:true,total_cents:200,rows:[{quantity:2,people:[{name:'Titular',code:'a'},{name:'Participante',code:'b'}]}]};
 const msg=closingText({snapshot,month:'2026-12-01'});
 assert.match(msg,/Titular/);assert.doesNotMatch(msg,/Participante/);assert.match(msg,/2 aulas/);
 assert.equal(snapshot.rows[0].people.length,2);
});
test('Permuta do segundo personal aparece com nome curto e conta apenas aula',()=>{
 const data=applyBook({clients:[{bucket:'leonardo',id:'a',code:'x',name:'Nome completo'}],rates:[],entries:[{bucket:'leonardo',client_id:'a',day:'2026-12-01',kind:'aula',quantity:1,status:'confirmado',cents:12300}]},{barter:[],rows:[{kind:'member',person:'leonardo',id:'x',short:'Nome C',barter:true}]});
 assert.equal(calculatorPeople(data,[],'leonardo')[0].label,'Nome C');
 assert.equal(faturamento(data,[],'2026').counts.leonardo,1);
 assert.equal(faturamento(data,[],'2026').sums.leonardo,0);
});
import {configuredGroupRate,rateFor} from '../finance-painel-data.js';
test('Tarifa de dupla não vira aluno nem se soma a duas individuais',()=>{
 const bucket='leonardo',day='2026-12-12';
 const data={clients:['a','b','sheet-group-test'].map(code=>({id:code,code,name:code,bucket})),rates:[{client_id:'a',starts_on:day,cents:900},{client_id:'sheet-group-test',starts_on:day,cents:1100}]};
 const contacts=[{bucket,source:{calculator:{kind:'pessoa',active:true,starts_on:day,people:['a','b'],tariffs:{2:'sheet-group-test'}}}}];
 for(const pair of [['a','b'],['b','a']])assert.equal(rateFor(data.rates,configuredGroupRate(data,contacts,bucket,pair,day),day),1100);
 assert.equal(configuredGroupRate(data,contacts,bucket,['b'],day),null);
 assert.equal(calculatorPeople(data,contacts,bucket,true).some(c=>c.code==='sheet-group-test'),false);
});
test('Conferência diária inclui uma recuperação sem duplicar cópias ou pendências',()=>{
 const entry={kind:'lesson',month:'2026-11',person:'leonardo',rate:100,count:3,cents:300,audit:'recovered',originalCount:null};
 const book={rows:[entry,{...entry,kind:'lesson_copy',audit:'repeat'},{...entry,reason:'Revisar',audit:'review'}]};
 const stats=faturamento({entries:[],book},[],'2026');
 assert.equal(stats.counts.leonardo,3);assert.equal(stats.sums.leonardo,300);assert.equal(stats.pending.leonardo,1);
});

test('DAS do MEI entra no CNPJ e fica fora dos dois controles pessoais',async()=>{
 const {companyLabels,companySummary,personalView}=await import('../finance-control.js');
 const book={rows:[{kind:'company',group:'mei',method:'pix',month:'2026-12',cents:123}]};
 assert.ok(companyLabels.mei);
 assert.equal(companySummary(book,'2026').total,123);
 for(const who of ['leandro','leonardo'])assert.equal(personalView(book,who).rows.length,0);
});
import {elapsedBook} from '../finance-control.js';
test('Virada do ano limita receitas recorrentes e despesas aos meses iniciados',()=>{
 const source={rows:[
  {kind:'incomeRule',month:'2026-12',person:'leonardo',cents:100000,id:'rent'},
  {kind:'cost',mode:'fixed',month:'2026-12',cents:2200,id:'bill'}]};
 for(const [through,n] of [['2026-12',0],['2027-01',1],['2027-02',2]]){
  const yr=controlYear(elapsedBook(source,through),2027);
  assert.equal(yr.extra,n*100000);assert.equal(yr.costs,n*2200);
  assert.ok(yr.monthly.slice(n).every(m=>!m.extra&&!m.costs));
 }
 assert.equal(source.rows.length,2);
});
test('Parcela transferida conserva a renda familiar e não presume valores no próximo ano',()=>{
 const rows=[{kind:'incomeRule',month:'2026-12',person:'leonardo',transfer:true,retained:100,id:'transfer'},
 {kind:'pension',month:'2026-12',cents:350}];
 const book=elapsedBook({rows},'2027-01');
 assert.equal(book.rows.reduce((s,r)=>s+(r.cents||0),0),350);
 assert.equal(controlYear(book,2027).extra,0);
});
test('Compra na fatura não é somada duas vezes',()=>{
 const book={rows:[{kind:'cost',month:'2026-12',id:'card',cents:5000},{kind:'cost',month:'2026-12',id:'car',inCard:true,cents:2000}]};
 assert.equal(controlYear(book,2026).costs,5000);
 assert.equal(costsAt(book,'2026-12').length,2);
});

test('Valores individuais e da dupla respeitam o dia selecionado e não se somam na dupla',()=>{
 const bucket='leonardo',day='2026-11-01',clients=['a','b','pair'].map(code=>({code,id:code,name:code,bucket}));
 const data={clients,rates:clients.map(c=>({client_id:c.id,starts_on:day,cents:11000}))};
 const contacts=[{bucket,source:{calculator:{active:true,kind:'pessoa',people:['a','b'],starts_on:'2026-01-01',tariffs:{'2':'pair'}}}}];
 const pair=configuredGroupRate(data,contacts,bucket,['b','a'],day);
 assert.equal(rateFor(data.rates,pair,'2026-10-31'),null);
 assert.equal(rateFor(data.rates,pair,day),11000);
 assert.equal(rateFor(data.rates,'a',day)+rateFor(data.rates,'b',day),22000);
 data.rates.push({client_id:'a',starts_on:'2026-11-03',cents:12000});
 assert.equal(rateFor(data.rates,'a',day),11000);
 assert.equal(rateFor(data.rates,'a','2026-11-03'),12000);
 assert.equal(rateFor(data.rates,pair,'2026-11-03'),11000);
});
