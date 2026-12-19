const assert=require('node:assert/strict'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const load=require('./helpers/carregar-ts.cjs')();
const {prepararProfissionalDaSessao}=load('lib/profissional-cliente');
const {useConsultaImagem}=load('components/uti/consulta-imagem');
const {PortalImagem}=load('components/uti/portal-imagem');
const s={nomeCompleto:'Paciente Fictício',dataNascimento:'1990-01-01',prontuario:'',admissaoHospital:''};
const props={s,numero:1,setor:'UTI',hospital:'Guamá',premium:false,onAdicionar(){}};
const hooks=Object.fromEntries(['useContext','useEffect','useState','useSyncExternalStore'].map(k=>[k,React[k]]));
global.localStorage={getItem:()=>null};
try{
 React.useContext=()=>true;React.useEffect=()=>{};React.useState=()=>[undefined,()=>{}];React.useSyncExternalStore=(_subscribe,snapshot)=>snapshot();
 prepararProfissionalDaSessao({modo:'profissional',perfil:{id:'admin-ficticio'},profissional:'Profissional fictício',administrador:true});
 let consulta=useConsultaImagem(props);
 assert.equal(consulta.podeConsultar,true,'O leitor direto do administrador independe da senha Premium');
 assert.match(consulta.aviso,/Use Atualizar/);
 consulta=useConsultaImagem({...props,s:{...s,dataNascimento:''}});
 assert.equal(consulta.podeConsultar,false);assert.match(consulta.aviso,/nome completo e data de nascimento/);
 consulta=useConsultaImagem({...props,hospital:''});assert.match(consulta.aviso,/hospital do plantão/);
 prepararProfissionalDaSessao({modo:'profissional',perfil:{id:'profissional-ficticio'},profissional:'Profissional fictício',administrador:false});
 assert.equal(useConsultaImagem(props).podeConsultar,false);
}finally{Object.assign(React,hooks);prepararProfissionalDaSessao(null)}
for(const caso of [props,{...props,hospital:''},{...props,s:{...s,dataNascimento:''}}]){
 const html=renderToStaticMarkup(React.createElement(PortalImagem,caso));
 assert.match(html,/Consulta MobileMed/);assert.match(html,/MobileMed · Imagens e laudos/);assert.match(html,/role="status"/);
 assert.match(html,/>Atualizar<\/button>/);
 assert.doesNotMatch(html,/Consultar imagens ao abrir|type="password"|Autorizar e continuar|Renovar acesso/);
}
console.log('OK: MobileMed visível sem Premium, motivos de espera visíveis e acesso restrito ao administrador.');
