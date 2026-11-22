/** Transcrição da Tabela 2 enviada pelo usuário em 22/11/2026. Valores em UI/h, NÃO mL/h. */
export const FAIXAS_GLICEMIA=['<100','100–140','141–180','181–200','201–250','251–300','301–400','>400'] as const
export type RegraGlicemia={direcao:'manter'|'aumentar'|'reduzir';percentual?:number;absoluto?:number}
const manter:RegraGlicemia={direcao:'manter'}
const up=(absoluto:number,percentual?:number):RegraGlicemia=>({direcao:'aumentar',absoluto,percentual})
const down=(absoluto:number,percentual?:number):RegraGlicemia=>({direcao:'reduzir',absoluto,percentual})
// Linhas: glicemia atual. Colunas: glicemia anterior. Células mescladas da foto são expandidas.
export const MATRIZ_GLICEMICA:RegraGlicemia[][]=[
 [down(1),down(.5,25),down(.5,25),down(2,50),down(2,50),down(2,50),down(2,75),down(2,75)],
 [manter,manter,manter,manter,down(2,50),down(2,50),down(2,50),down(2,50)],
 [up(1),up(.5),up(.5),up(1,25),manter,down(2,25),down(2,25),down(2,25)],
 [up(2,25),up(2,25),up(2,25),up(1,25),up(1,25),up(1,25),up(1),manter],
 [up(2.5,33),up(2.5,33),up(1.5,25),up(1,25),up(1),up(1.5),up(2,25),manter],
 Array.from({length:8},()=>up(3,40)),
 Array.from({length:8},()=>up(4,50)),
]
export type CalculoGlicemico={acao:'manter'|'aumentar'|'reduzir'|'pausar'|'continuar-pausa'|'retomar';anterior:number;atual:number;doseAntes:number;doseSugerida:number;vazaoSugerida:number;concentracao:number;mudanca:number;texto:string;intervaloMinutos:number;limitadaZero?:boolean}
export type RegistroGlicemico={id:string;medidoEm:string;registradoEm:string;glicemia:number;concentracao:number;vazaoEmUso:number;vazaoConfirmada:number;doseConfirmada:number;tipo:'base'|'ajuste';calculo?:CalculoGlicemico;observacao:string;profissional:string;proximaEm:string;pausaDesde?:string;doseAntesPausa?:number}
export type SessaoGlicemica={id:string;criadaEm:string;encerradaEm?:string;registros:Record<string,RegistroGlicemico>}
export type ProtocoloGlicemicoP6={sessaoAtiva?:string;sessoes?:Record<string,SessaoGlicemica>}
const numero=(v:unknown)=>{const t=String(v??'').trim().replace(',','.');return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(t)?Number(t):NaN}
export const glicemiaValida=(v:unknown)=>Number.isInteger(numero(v))&&numero(v)>0&&numero(v)<=1000
export function indiceGlicemia(v:number){return v<100?0:v<=140?1:v<=180?2:v<=200?3:v<=250?4:v<=300?5:v<=400?6:7}
export function textoRegra(r:RegraGlicemia){if(r.direcao==='manter')return 'Manter';return `${r.direcao==='aumentar'?'↑':'↓'} ${r.percentual?r.percentual+'% ou ':''}${String(r.absoluto).replace('.',',')} UI/h${r.percentual?' · maior mudança':''}`}
export function calcularManutencao({anterior,atual,vazao,concentracao,pausada=false,doseAntesPausa}:{anterior:string;atual:string;vazao:string;concentracao:string;pausada?:boolean;doseAntesPausa?:number}):CalculoGlicemico|null{
 const a=numero(anterior),g=numero(atual),v=numero(vazao),c=numero(concentracao)
 if(!glicemiaValida(anterior)||!glicemiaValida(atual)||!Number.isFinite(v)||v<0||!Number.isFinite(c)||c<=0)return null
 const dose=v*c
 const base={anterior:a,atual:g,doseAntes:dose,concentracao:c,mudanca:0,intervaloMinutos:60}
 if(g<100)return {...base,acao:'pausar',doseSugerida:0,vazaoSugerida:0,mudanca:dose,intervaloMinutos:g<70?15:30,texto:g<70?'Hipoglicemia: revisão imediata, pausar a infusão conforme avaliação médica, tratar e reavaliar em 15 minutos.':'Abaixo da faixa da tabela: pausar conforme avaliação médica e reavaliar em 30 minutos.'}
 if(pausada){
  if(g<140)return {...base,acao:'continuar-pausa',doseSugerida:0,vazaoSugerida:0,intervaloMinutos:30,texto:'Pausa registrada: a tabela aguarda glicemia ≥140 mg/dL antes de propor retomada.'}
  if(doseAntesPausa===undefined||!Number.isFinite(doseAntesPausa)||doseAntesPausa<=0)return null
  return {...base,acao:'retomar',doseSugerida:doseAntesPausa*.5,vazaoSugerida:doseAntesPausa*.5/c,intervaloMinutos:60,texto:'Retomada da tabela: 50% da dose registrada antes da pausa. Confirmar indicação e condições clínicas.'}
 }
 if(v<=0)return null // Uma bomba já parada não é reiniciada pela matriz de manutenção.
 const regra=MATRIZ_GLICEMICA[indiceGlicemia(g)-1][indiceGlicemia(a)]
 const delta=regra.direcao==='manter'?0:Math.max(regra.absoluto||0,dose*(regra.percentual||0)/100)
 const bruto=regra.direcao==='aumentar'?dose+delta:regra.direcao==='reduzir'?dose-delta:dose
 const nova=Math.max(0,bruto)
 return {...base,acao:regra.direcao,doseSugerida:nova,vazaoSugerida:nova/c,mudanca:delta,texto:textoRegra(regra),limitadaZero:bruto<=0,intervaloMinutos:nova===0?30:60}
}
export function registrosSessao(sessao?:SessaoGlicemica){return Object.values(sessao?.registros||{}).sort((a,b)=>a.medidoEm.localeCompare(b.medidoEm)||a.registradoEm.localeCompare(b.registradoEm))}
export function ultimoRegistro(p?:ProtocoloGlicemicoP6){const s=p?.sessoes?.[p.sessaoAtiva||''];return s&&!s.encerradaEm?registrosSessao(s).at(-1):undefined}
export function avisoGlicemico(p:ProtocoloGlicemicoP6|undefined,agora=Date.now()){
 const ultimo=ultimoRegistro(p);if(!ultimo)return null
 const prazo=Date.parse(ultimo.proximaEm);if(!Number.isFinite(prazo))return null
 const faltam=Math.ceil((prazo-agora)/60000)
 return {vencido:agora>=prazo,minutos:faltam,proximaEm:ultimo.proximaEm,ultimo}
}
export function registrarGlicemia(p:ProtocoloGlicemicoP6|undefined,entrada:{sessaoId:string;id:string;medidoEm:string;registradoEm:string;glicemia:string;concentracao:string;vazaoEmUso:string;vazaoConfirmada:string;profissional:string;observacao:string;tipo:'base'|'ajuste';calculo?:CalculoGlicemico}):ProtocoloGlicemicoP6{
 const {sessaoId,id,medidoEm,registradoEm,tipo,calculo}=entrada,c=numero(entrada.concentracao),v=numero(entrada.vazaoConfirmada),emUso=numero(entrada.vazaoEmUso),g=numero(entrada.glicemia)
 if(!glicemiaValida(g)||!(c>0)||!Number.isFinite(v)||v<0||!Number.isFinite(emUso)||emUso<0||!Number.isFinite(Date.parse(medidoEm))||!Number.isFinite(Date.parse(registradoEm))||Date.parse(medidoEm)>Date.parse(registradoEm)+60000)throw Error('Conferir glicemia, preparo, vazão e horário.')
 const anterior=p?.sessoes?.[sessaoId],ultimo=registrosSessao(anterior).at(-1)
 if(anterior?.encerradaEm)throw Error('Acompanhamento encerrado. Inicie nova sessão.')
 if(ultimo&&Date.parse(medidoEm)<=Date.parse(ultimo.medidoEm))throw Error('A medida deve ter horário posterior à última registrada.')
 if(tipo==='ajuste'&&(!ultimo||!calculo||calculo.atual!==g||calculo.anterior!==ultimo.glicemia||calculo.concentracao!==c||Math.abs(calculo.doseAntes-emUso*c)>1e-8))throw Error('Atualização do prontuário detectada. Recalcule antes de registrar.')
 const novaPausa=g<100||!!ultimo?.pausaDesde&&g<140||(calculo?.acao==='continuar-pausa')||(calculo?.limitadaZero===true)
 if(novaPausa&&v!==0)throw Error('A regra de pausa não admite vazão confirmada diferente de zero.')
 if(tipo==='ajuste'&&Math.abs(v-(calculo?.vazaoSugerida||0))>1e-8&&!entrada.observacao.trim())throw Error('Registre o motivo da vazão diferente da calculada.')
 if(tipo==='base'&&ultimo?.pausaDesde&&v>0&&!entrada.observacao.trim())throw Error('Retomada manual exige justificativa e revisão médica.')
 const pausaDesde=novaPausa?(ultimo?.pausaDesde||medidoEm):undefined
 const doseAntesPausa=novaPausa?(ultimo?.doseAntesPausa??(g<100&&emUso>0?emUso*c:undefined)):undefined
 const intervalo=g<70?15:novaPausa?30:calculo?.intervaloMinutos||60
 const registro:RegistroGlicemico={id,medidoEm,registradoEm,glicemia:g,concentracao:c,vazaoEmUso:emUso,vazaoConfirmada:v,doseConfirmada:v*c,tipo,calculo,observacao:entrada.observacao,profissional:entrada.profissional,proximaEm:new Date(Date.parse(medidoEm)+intervalo*60000).toISOString(),pausaDesde,doseAntesPausa}
 return {...p,sessaoAtiva:sessaoId,sessoes:{...p?.sessoes,[sessaoId]:{...(anterior||{id:sessaoId,criadaEm:registradoEm,registros:{}}),registros:{...anterior?.registros,[id]:registro}}}}
}
