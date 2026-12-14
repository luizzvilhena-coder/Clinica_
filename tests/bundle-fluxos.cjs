const fs=require('fs'),assert=require('assert/strict'),ts=require('typescript'),React=require('react');
const compile=s=>{const r=ts.transpileModule(s,{compilerOptions:{target:99,module:1,jsx:4},reportDiagnostics:true});assert.equal((r.diagnostics||[]).filter(x=>x.category===1).length,0,'TS/JSX válido');return r.outputText};
const load=(path,resolve)=>{const m={};new Function('exports','require',compile(fs.readFileSync(path,'utf8')))(m,resolve||require);return m};
const helper=require('./helpers/carregar-ts.cjs')()('lib/bundle-uti.ts'),fluidos=load('lib/revisao-fluidos.ts'),glicemico=load('lib/protocolo-glicemico.ts');
const form=Object.fromEntries(['Field','Grid','TextInput','TextArea','SelectInput','Checkbox','Alert','Result'].map(k=>[k,()=>null]));
const walk=(n,f)=>{if(!n||typeof n!=='object')return null;if(f(n))return n;for(const c of [n.props?.children].flat(Infinity)){const v=walk(c,f);if(v)return v}return null};
const all=(n,f,out=[])=>{if(!n||typeof n!=='object')return out;if(f(n))out.push(n);for(const c of [n.props?.children].flat(Infinity))all(c,f,out);return out};
const text=n=>n===null||n===undefined||typeof n==='boolean'?'':typeof n==='string'||typeof n==='number'?String(n):Array.isArray(n)?n.map(text).join(' ').replace(/\s+/g,' '):text(n.props?.children);
const control=(tree,label)=>{const f=walk(tree,n=>n.type===form.Field&&n.props.label===label);assert.ok(f,label);return React.Children.toArray(f.props.children)[0]};
const button=(tree,label)=>{const b=walk(tree,n=>n.type==='button'&&text(n)===label);assert.ok(b,label);return b};
const childDetails=tree=>React.Children.toArray(tree.props.children[1].props.children).filter(n=>n.type==='details');
// Different components add div/section wrappers; they are still the same accordion level.
class Elemento{
 constructor(tag,parent=null){this.tagName=tag;this.parentElement=parent;this.children=[];this.listeners=new Set();this.open=false;if(parent)parent.children.push(this)}
 contains(el){for(let p=el;p;p=p.parentElement)if(p===this)return true;return false}
 addEventListener(type,fn,capture){assert.equal(type,'toggle');assert.equal(capture,true,'native capture receives non-bubbling toggle');this.listeners.add(fn)}
 removeEventListener(type,fn,capture){assert.equal(type,'toggle');assert.equal(capture,true);this.listeners.delete(fn)}
 closest(tag){for(let p=this;p;p=p.parentElement)if(p.tagName===tag)return p;return null}
 querySelectorAll(){const out=[];const scan=n=>{for(const c of n.children){if(c.tagName==='details'&&c.open)out.push(c);scan(c)}};scan(this);return out}
}
const root=new Elemento('div'),diet=new Elemento('details',root),atb=new Elemento('details',root),outside=new Elemento('details');
const wrapA=new Elemento('section',diet),wrapB=new Elemento('div',diet),menu=new Elemento('details',wrapA),review=new Elemento('details',wrapB),deep=new Elemento('details',new Elemento('div',menu));
const open=el=>{el.open=true;helper.sincronizarAcordeaoBundle(root,el)};
open(diet);open(menu);open(deep);open(review);
assert.equal(diet.open,true,'ancestor stays open');assert.equal(menu.open,false,'peer across wrapper closes');assert.equal(deep.open,false,'closed branch leaves no hidden open cards');assert.equal(review.open,true);
open(atb);assert.equal(diet.open,false);assert.equal(review.open,false);
open(diet);assert.equal(atb.open,false);assert.equal(review.open,false,'reopening parent starts with closed children');
open(menu);open(deep);menu.open=false;helper.sincronizarAcordeaoBundle(root,menu);assert.equal(deep.open,false,'manual close also resets descendants');
outside.open=true;helper.sincronizarAcordeaoBundle(root,outside);assert.equal(diet.open,true,'outside event cannot close bundle');
console.log('OK: accordion across wrappers, all depths, manual close, reopen and isolation.');
// Hydration: independent results, no invented measured zeros, explicit shortcuts and persistence.
const fluidUI=load('components/uti/revisao-fluidos.tsx',k=>k==='@/lib/revisao-fluidos'?fluidos:k==='./form'?form:k==='./calculadora-insensiveis'?{CalculadoraInsensiveis:()=>null}:require(k));
let patient={peso:'65',p6Integracoes:{diureseMl:'300',diureseHoras:'12'}},dados={};
const renderFluid=()=>fluidUI.RevisaoFluidos({s:patient,dados,dado:(k,v)=>{dados={...dados,[k]:v}},onPeso:peso=>{patient={...patient,peso}},hoje:'2026-11-23'});
let tree=renderFluid(),steps=childDetails(tree);assert.equal(steps.length,4);assert.ok(steps.every(n=>n.props.open!==true),'all hydration steps start closed');assert.match(text(tree),/outras perdas medidas em mL/);
assert.equal(dados.fluidosOutrasPerdas,undefined);assert.equal(control(tree,'Diurese [mL]').props.value,'300');
control(tree,'Entradas totais administradas [mL]').props.onChange('2000');
button(renderFluid(),'Sem perdas (0 mL)').props.onClick();assert.equal(dados.fluidosOutrasPerdas,'0');
const measured=all(renderFluid(),n=>n.type==='output').map(text).join(' ');assert.match(measured,/1.700 mL/);assert.match(measured,/0,38 mL\/kg\/h/);
control(renderFluid(),'Peso do paciente [kg]').props.onChange('80');assert.equal(patient.peso,'80');assert.equal(control(renderFluid(),'Peso de cálculo [kg]').props.value,'80');
walk(renderFluid(),n=>n.type==='button'&&Array.isArray(n.props.children)&&n.props.children[0]===25).props.onClick();
assert.equal(fluidos.planoFluidos({...dados,fluidosHoras:'12'},patient.peso).restante,null,'blank planned inputs remain blank');
button(renderFluid(),'Zerar aportes e reposição não utilizados').props.onClick();
assert.equal(dados.fluidosAportePlanejado,'0');assert.equal(dados.fluidosReposicao,'0');assert.match(text(renderFluid()),/Restante EV simulado:\s+1\.000\s+mL/);
control(renderFluid(),'Outros aportes [mL]').props.onChange('200');button(renderFluid(),'Zerar aportes e reposição não utilizados').props.onClick();assert.equal(dados.fluidosAportePlanejado,'200','shortcut does not overwrite real input');
control(renderFluid(),'Outros aportes [mL]').props.onChange('');assert.match(text(renderFluid()),/outros aportes planejados em mL/);assert.doesNotMatch(text(renderFluid()),/Restante EV simulado:/);
button(renderFluid(),'Usar sugestão no plano').props.onClick();assert.ok(dados.fluidosPlano);assert.equal(dados.fluidosEntradas,'2000');assert.equal(dados.fluidosOutrasPerdas,'0');assert.equal(patient.prescricao,undefined);
const missing=fluidos.pendenciasCalculoFluidos({fluidosHoras:'12',fluidosDiurese:'300',fluidosEntradas:'2000',fluidosOutrasPerdas:'0'},'');
assert.equal(missing.balanco.length,0);assert.equal(missing.diurese.length,1,'measured balance does not depend on patient weight');
console.log('OK: hydration steps, imported urine/period, exact pending fields, explicit zeros, weight link and saved plan.');
// Initial insulin conversion stays visible without pretending the clinical indication is complete.
const fake=()=>null,icons=new Proxy({},{get:()=>fake}),therapy={Terapias:fake,ProfilaxiasAtb:fake},integrations={IntegracoesP6:fake,IconeDispositivo:fake};
const protoPlaceholder=()=>null;
const bundleEffects=[];const bundleUI=load('components/uti/sections/bundle-uti.tsx',k=>k==='react'?{...React,useState:v=>[typeof v==='function'?v():v,()=>{}],useEffect:fn=>{bundleEffects.push(fn)}}:k==='@/lib/bundle-uti'?helper:k==='@/lib/setores-p6'?{rotuloLeitoP6:(_,n)=>String(n)}:k.includes('/form')?form:k==='lucide-react'?icons:k.endsWith('/terapias')?therapy:k.endsWith('/integracoes-p6')?integrations:k.endsWith('/revisao-fluidos')?{RevisaoFluidos:fake}:k.endsWith('/revisao-dieta')?{RevisaoDieta:fake}:k.endsWith('/protocolo-glicemico')?{ProtocoloGlicemico:protoPlaceholder}:k.endsWith('/revisao-ventilatoria')?{RevisaoVentilatoria:fake}:k.endsWith('/cam-icu')?{CamIcu:fake}:require(k));
const stamp=new Date(Date.now()-60000).toLocaleString('sv-SE',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).replace(' ','T'),[date,time]=stamp.split('T');
let state={nomeCompleto:'Paciente sintético',prontuario:'TESTE',peso:'65',sedo:{},atbs:[],camIcu:[],p6Integracoes:{},p6ControlesHistorico:[{data:date,criadoEm:1,glicemiaAfericoes:[{valor:'220',hora:time}]}]};
const renderBundle=()=>bundleUI.BundleUti({s:state,set:v=>{state={...state,...v}},update:fn=>{state=fn(state)},hoje:date,turno:'Diurno',setor:'UTI',numero:1,expandido:true,onExpandir:()=>{}});
tree=renderBundle();assert.match(text(tree),/Conversão:\s+6,5\s+UI\/h/);assert.equal(button(tree,'Usar esta vazão no acompanhamento').props.disabled,false);button(tree,'Usar esta vazão no acompanhamento').props.onClick();assert.equal(walk(renderBundle(),n=>n.type===protoPlaceholder).props.vazaoInicial,'','eligibility still required before transferring');
assert.match(text(tree),/confirmar hiperglicemia persistente/);
for(const [label,value]of [['Contexto glicêmico','Hiperglicemia habitual da UTI'],['Duas glicemias >180 mg/dL / hiperglicemia persistente confirmada','Sim'],['Protocolo / indicação definidos','Protocolo definido pelo médico']])control(renderBundle(),label).props.onChange(value);
tree=renderBundle();assert.equal(button(tree,'Usar esta vazão no acompanhamento').props.disabled,false);assert.equal(walk(tree,n=>n.type===protoPlaceholder).props.vazaoInicial,'','never silently copy a simulated dose');
button(tree,'Usar esta vazão no acompanhamento').props.onClick();tree=renderBundle();
let protoProps=walk(tree,n=>n.type===protoPlaceholder).props;assert.equal(protoProps.vazaoInicial,'6.5');assert.equal(protoProps.glicemiaInicial,'220');assert.equal(protoProps.horarioInicial,stamp);assert.equal(state.bundleUtiP6.glicemico,undefined,'copying is not registering or applying insulin');
control(renderBundle(),'Peso registrado [kg]').props.onChange('80');assert.equal(walk(renderBundle(),n=>n.type===protoPlaceholder).props.vazaoInicial,'','changed calculation invalidates copied draft');
const gly=walk(renderBundle(),n=>n.props?.id==='leito-1-topico-bundle-glicemia');
const glyBody=gly.props.children[1].props.children[0];const glySteps=React.Children.toArray(glyBody.props.children);
assert.equal(glySteps.length,3);assert.ok(glySteps.filter(n=>n.type==='details').every(n=>!n.props.open));
const check=walk(renderBundle(),n=>n.type==='details'&&n.props.className==='p6-bundle-checagem');assert.ok(check);assert.ok(!check.props.open,'plantao assessment is closed rather than loose fields');
// Mount effects bind native capture, including lifecycle cleanup.
const previous=global.HTMLDetailsElement,prevDoc=global.document,prevWindow=global.window;
global.HTMLDetailsElement=Elemento;global.document={getElementById:()=>root};global.window={setInterval:()=>0,clearInterval:()=>{}};
bundleEffects.length=0;renderBundle();const cleanups=bundleEffects.map(fn=>fn()).filter(Boolean);
assert.equal(root.listeners.size,1,'one native capture listener on the bundle root');
open(diet);menu.open=true;review.open=true;for(const fn of root.listeners)fn({target:review});assert.equal(menu.open,false);
for(const fn of cleanups)fn();assert.equal(root.listeners.size,0,'native listener is removed on unmount');
global.HTMLDetailsElement=previous;global.document=prevDoc;global.window=prevWindow;
console.log('OK: visible arithmetic, clinical checks, explicit handoff, stale draft rejection, glucose step structure and closed assessments.');
// Following a first measurement, the old imported value must not become the next hourly reading.
const values=[];let cursor=0;const hooks={...React,useEffect:()=>{},useState:init=>{const i=cursor++;if(!(i in values))values[i]=typeof init==='function'?init():init;return[values[i],v=>{values[i]=typeof v==='function'?v(values[i]):v}]}};
const protoUI=load('components/uti/protocolo-glicemico.tsx',k=>k==='react'?hooks:k==='react-dom'?{createPortal:v=>v}:k==='@/lib/protocolo-glicemico'?glicemico:k==='@/lib/setores-p6'?{rotuloLeitoP6:(_,n)=>String(n)}:k==='./form'?form:k==='./calculadora-insensiveis'?{CalculadoraInsensiveis:()=>null}:require(k));
let pState={nomeCompleto:'Paciente sintético',prontuario:'TESTE'};
const renderProto=extra=>{cursor=0;return protoUI.ProtocoloGlicemico({s:pState,update:fn=>{pState=fn(pState)},profissional:'Teste',glicemiaInicial:'220',horarioInicial:stamp,vazaoInicial:'6.5',...extra})};
const aria=(tree,label)=>{const node=walk(tree,n=>n.props?.['aria-label']===label);assert.ok(node,label);return node};
(async()=>{
 let v=renderProto();assert.equal(aria(v,'Nova glicemia do protocolo').props.value,'220');assert.equal(aria(v,'Data e hora da aferição glicêmica').props.value,stamp);
 walk(v,n=>n.type===form.Checkbox&&text(n).startsWith('Adulto')).props.onChange(true);
 button(renderProto(),'Iniciar acompanhamento com esta medida').props.onClick();await Promise.resolve();
 const first=glicemico.ultimoRegistro(pState.bundleUtiP6.glicemico);assert.equal(first.glicemia,220);assert.equal(first.vazaoConfirmada,6.5);assert.equal(first.medidoEm,new Date(stamp+':00-03:00').toISOString());assert.equal(Date.parse(first.proximaEm)-Date.parse(first.medidoEm),3600000);
 assert.equal(aria(renderProto(),'Nova glicemia do protocolo').props.value,'','next hourly entry is empty, even when imported reference remains 220');
 values.length=0;pState={nomeCompleto:'Outro paciente sintético',prontuario:'OUTRO'};
 v=renderProto({horarioInicial:''});assert.equal(aria(v,'Nova glicemia do protocolo').props.value,'','unknown-time imported value cannot be stamped as current');assert.match(text(v),/nova glicemia entre/);
 aria(v,'Nova glicemia do protocolo').props.onChange('180');assert.equal(aria(renderProto({horarioInicial:''}),'Nova glicemia do protocolo').props.value,'180');
 console.log('OK: paired glucose/time, first-record persistence, hourly deadline, next entry blank and unknown-time guard.');
})().catch(e=>{console.error(e);process.exitCode=1});
