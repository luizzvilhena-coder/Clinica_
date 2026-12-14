import type {ProtocoloConduta} from './types'

export function normalizarConduta(texto:string){
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim()
}

export function filtrarCondutas(protocolos:ProtocoloConduta[],busca:string,categoria=''){
  const termos=normalizarConduta(busca).split(/\s+/).filter(Boolean)
  return protocolos.filter(p=>(!categoria||p.categoria===categoria)&&termos.every(termo=>normalizarConduta([p.titulo,p.categoria,...(p.aliases||[]),...p.medicacoes.map(m=>m.nome)].join(' ')).includes(termo)))
}

export function textoConduta(p:ProtocoloConduta){
  return [p.titulo,'Referência para adulto — revisar indicação e ajustes antes de prescrever.',p.contexto,
    '\nAVALIAÇÃO',...p.avaliacao.map(x=>'• '+x),'\nCONDUTA',...p.conduta.map(x=>'• '+x),
    ...(p.medicacoes.length?['\nMEDICAÇÕES',...p.medicacoes.map(m=>[m.nome,'Dose: '+m.dose,'Via: '+m.via,'Intervalo / duração: '+m.intervalo,'Preparo / diluição: '+m.diluicao,'Cuidados: '+m.observacoes].join('\n'))]:[]),
    '\nCUIDADOS',...p.alertas.map(x=>'• '+x),'\nFONTES',...p.fontes.map(f=>f.titulo+' ('+f.ano+'): '+f.url),'Revisão das fontes: '+p.revisadoEm.split('-').reverse().join('/')].join('\n')
}
