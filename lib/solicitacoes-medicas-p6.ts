export type ExameSolicitadoP6={id:string;nome:string;grupo:string;subgrupo?:string;codigo?:string;complemento?:string;chave?:string}
export type SolicitacaoMedicaP6={id:string;chave?:string;criadaEm:string;data:string;paciente:{nome:string;prontuario:string;setor:string;leito:string;hospital:string;nascimento?:string};profissional:string;localColeta:string;indicacao:string;exames:ExameSolicitadoP6[]}
export type ExameCatalogoP6=Omit<ExameSolicitadoP6,'chave'|'complemento'>
const ALFABETO='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
/** 100 bits de aleatoriedade por solicitação; reimpressões mantêm a chave. */
export function novaChaveExameP6(usadas:Set<string>,cryptoFonte:Pick<Crypto,'getRandomValues'>=crypto){
 for(let tentativa=0;tentativa<100;tentativa++){
  const bytes=cryptoFonte.getRandomValues(new Uint8Array(20))
  const chave=Array.from(bytes,n=>ALFABETO[n&31]).join('')
  if(!usadas.has(chave)){usadas.add(chave);return chave}
 }
 throw Error('Não foi possível criar uma chave única. Tente novamente.')
}
export function criarSolicitacaoMedicaP6(dados:Omit<SolicitacaoMedicaP6,'id'|'chave'|'criadaEm'|'exames'>,exames:(ExameCatalogoP6&{complemento?:string})[],historico:SolicitacaoMedicaP6[]=[]):SolicitacaoMedicaP6{
 if(!dados.paciente.nome.trim()||!dados.data||!exames.length)throw Error('Informe o paciente, a data e pelo menos um exame.')
 const usadas=new Set(historico.map(chaveSolicitacaoMedicaP6))
 return {...dados,id:crypto.randomUUID(),chave:novaChaveExameP6(usadas),criadaEm:new Date().toISOString(),exames:exames.map(({id,nome,grupo,subgrupo,codigo,complemento})=>({id,nome,grupo,subgrupo,codigo,complemento}))}
}
// Compatibilidade: solicitações antigas usam seu ID persistido para uma chave única e estável.
export function chaveSolicitacaoMedicaP6(r:SolicitacaoMedicaP6){return r.chave||r.id.replace(/[^a-z0-9]/gi,'').toUpperCase().slice(0,20)}
export const normalizarBuscaExameP6=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g,' ').trim()
/** Catálogos oficiais em caixa alta seguem a mesma leitura dos nomes locais. */
export function nomeExameExibicaoP6(nome:string){
 if(nome!==nome.toLocaleUpperCase('pt-BR'))return nome
 const siglas:Record<string,string>={hiv:'HIV',dna:'DNA',rna:'RNA',pcr:'PCR',rt:'RT',tc:'TC',rm:'RM',usg:'USG',ecg:'ECG',eeg:'EEG',tsh:'TSH',t4:'T4',t3:'T3',psa:'PSA',inr:'INR',tp:'TP',ttpa:'TTPa',abo:'ABO',rh:'Rh',igg:'IgG',igm:'IgM',iga:'IgA',hbsag:'HBsAg',hbs:'HBs',hbc:'HBc',hcv:'HCV',hbv:'HBV',vdrl:'VDRL',lf:'LF',lam:'LAM',baar:'BAAR',sars:'SARS',cov:'CoV',cmv:'CMV',ldh:'LDH',dhl:'DHL',ck:'CK',mb:'MB',bnp:'BNP',nt:'NT',b12:'B12',cd4:'CD4',cd8:'CD8',g6pd:'G6PD',fan:'FAN',anca:'ANCA'}
 const s=nome.toLocaleLowerCase('pt-BR').replace(/\b[a-z]+\d*\b/g,p=>siglas[p]||p)
 return s.charAt(0).toLocaleUpperCase('pt-BR')+s.slice(1)
}
export function grupoSigtapP6(codigo:string,nome:string):[string,string]{
 const n=normalizarBuscaExameP6(nome)
 if(/gasometr/.test(n))return ['Laboratoriais','Gasometria']
 if(/cultura|antibiograma|micobacter|baciloscop/.test(n))return ['Culturas e microbiologia','Outros materiais']
 if(/hiv|hepatite|hbsag|hcv|sifilis|sorolog|anticorp|antigen/.test(n))return ['Sorologias e testes infecciosos','Outros testes']
 const grupos:Record<string,[string,string]>={'0202':['Laboratoriais','Outros exames laboratoriais'],'0203':['Anatomia patológica','Citologia e biópsias'],'0204':['Radiografias','Outras regiões'],'0205':['Ultrassonografias e Doppler','Outros exames'],'0206':['Tomografias','Outras regiões'],'0207':['Ressonâncias','Outras regiões'],'0208':['Medicina nuclear','Cintilografias'],'0209':['Endoscopias','Outros exames'],'0211':['Métodos diagnósticos','Especialidades'],'0214':['Sorologias e testes infecciosos','Testes rápidos']}
 return grupos[codigo.slice(0,4)]||['Outros exames','Diagnóstico']
}
export function unirCatalogoExamesP6(base:ExameCatalogoP6[],oficiais:{codigo:string;nome:string}[]){
 const nomes=new Set(base.map(e=>normalizarBuscaExameP6(e.nome))),ids=new Set(base.map(e=>e.id)),saida=[...base]
 for(const e of oficiais){
  if(!/^02\d{8}$/.test(e.codigo)||!e.nome?.trim()||nomes.has(normalizarBuscaExameP6(e.nome))||ids.has('sus-'+e.codigo))continue
  // As variantes arterial e venosa são selecionadas explicitamente.
  if(/gasometr/i.test(e.nome))continue
  const [grupo,subgrupo]=grupoSigtapP6(e.codigo,e.nome)
  saida.push({id:'sus-'+e.codigo,codigo:e.codigo,nome:e.nome,grupo,subgrupo});nomes.add(normalizarBuscaExameP6(e.nome));ids.add('sus-'+e.codigo)
 }
 return saida
}
