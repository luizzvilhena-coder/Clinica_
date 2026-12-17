import {lerInicioAntibioticoP6} from './data-antibiotico-p6'
/** Leitor determinístico do documento gerado pelo app.
 * Identifica títulos fixos e preserva campos para revisão antes de aplicar. */
export type TrechoEvolucaoReversa = {destino:string;valor:string;evidencia:string;inicio?:number;fim?:number;data?:string;local?:string;tipoImagem?:string;especialidade?:string}
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/:+$/,'').trim().replace(/\s+/g,' ').toUpperCase()
const iso=(s:string)=>{const m=s.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);if(!m)return '';const [d,mes,y]=m.slice(1).map(Number);const dt=new Date(y,mes-1,d);return dt.getFullYear()===y&&dt.getMonth()===mes-1&&dt.getDate()===d?[y,mes,d].map((v,i)=>String(v).padStart(i?2:4,'0')).join('-'):''}
const destinos:Record<string,string>={
 'NOME COMPLETO':'nomeCompleto','IDADE':'idade','HIPOTESE DIAGNOSTICA':'diag','DIAGNOSTICO SECUNDARIO':'diagSecundaria',
 'ANTECEDENTES PESSOAIS':'antecedentes','ALERGIAS':'alergias',
 'RECONCILIACAO MEDICAMENTOSA':'reconciliacaoMedicamentosa','CONCILIACAO MEDICAMENTOSA':'reconciliacaoMedicamentosa',
 'MEDICACOES EM USO':'reconciliacaoMedicamentosa','MEDICAMENTOS EM USO':'reconciliacaoMedicamentosa','MEDICACOES HABITUAIS':'reconciliacaoMedicamentosa','MEDICAMENTOS HABITUAIS':'reconciliacaoMedicamentosa','MEDICACOES DE USO CONTINUO':'reconciliacaoMedicamentosa','MEDICAMENTOS DE USO CONTINUO':'reconciliacaoMedicamentosa','MEDICACOES DOMICILIARES':'reconciliacaoMedicamentosa','MUC':'reconciliacaoMedicamentosa','ANTIBIOTICOS ATUAIS':'atbAtualP6',
 'ANTIMICROBIANOS ATUAIS':'atbAtualP6','ANTIMICROBIANOS':'atbAtualP6','ANTIMICROBIANOS PREVIOS':'atbPrevioP6','ANTIBIOTICOS PREVIOS':'atbPrevioP6','CULTURAS':'culturasP6','DISPOSITIVOS':'dispositivoAtivoP6',
 'DISPOSITIVOS PREVIOS':'dispositivoRetiradoP6','SEDACAO':'sedativoP6','DROGAS VASOATIVAS':'vasoativoP6',
 'PROFILAXIAS':'profilaxias','HDA':'hdaP6','ADMISSOES':'admissoes','EVOLUCAO':'evolucaoRascunhoP6',
 'EXAME FISICO':'exameFisicoP6','LABORATORIO':'laboratorio','EXAMES DE IMAGEM':'exameImagemP6',
 'AVALIACAO':'avaliacaoEspecialistaP6','AVALIACAO DE ESPECIALISTAS':'avaliacaoEspecialistaP6','AVALIACOES DE ESPECIALISTAS':'avaliacaoEspecialistaP6','PENDENCIAS':'pendenciasP6','CONDUTA':'condutasP6',
}
export function lerEvolucaoGeradaP6(texto:string):TrechoEvolucaoReversa[]{
 const titulos=[...texto.matchAll(/^\s*#\s+([^\r\n]+?)\s*$/gm)]
 if(titulos.length<5||titulos.filter(m=>destinos[norm(m[1])]).length<5||!titulos.some(m=>destinos[norm(m[1])]==='evolucaoRascunhoP6'))return []
 const out:TrechoEvolucaoReversa[]=[]
 const add=(destino:string,valor:string,evidencia:string,extra:Partial<TrechoEvolucaoReversa>={})=>{
   if(!valor.trim())return
   const index=texto.indexOf(evidencia)
   out.push({destino,valor:valor.trim(),evidencia,...(index>=0?{inicio:index,fim:index+evidencia.length}:{}),...extra})
 }
 for(let i=0;i<titulos.length;i++){
   const atual=titulos[i],destino=destinos[norm(atual[1])]
   const cru=texto.slice((atual.index||0)+atual[0].length,titulos[i+1]?.index??texto.length)
   const linhas=cru.split(/\r?\n/).map(l=>l.trim().replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
   if(!linhas.length)continue
   if(!destino){add('semDestino',linhas.join('\n'),cru.trim());continue}
   if(destino==='profilaxias'){
     for(const linha of linhas){const m=linha.match(/^(TEV|LAMG)\s*:\s*(.*)$/i);if(m)add(m[1].toUpperCase()==='TEV'?'tevTxt':'lamgTxt',m[2],linha);else add('semDestino',linha,linha)}
     continue
   }
   if(destino==='admissoes'){
     for(const linha of linhas){const partes=linha.split(/\s+[—–]\s+/),local=partes[0]||'',data=partes.length>=3?iso(partes[1]):'',valor=partes.length>=3?partes.slice(2).join(' — '):linha
       if(local&&data&&valor)add('admissaoImportadaP6',valor,linha,{data,local})
       else add('admissaoRascunhoP6',linha,linha)
     }continue
   }
   if(destino==='laboratorio'){
     for(const linha of linhas){const data=iso(linha.match(/^\(?\s*\d{1,2}\/\d{1,2}\/\d{4}/)?.[0]||'');const valor=data?linha.replace(/^\(?\s*\d{1,2}\/\d{1,2}\/\d{4}\s*\)?\s*[:;|—–-]?\s*/,''):linha;add(data?'laboratorioDatadoP6':'outrosLaboratorios',valor,linha,{data})}
     continue
   }
   if(['atbAtualP6','atbPrevioP6','culturasP6','dispositivoAtivoP6','dispositivoRetiradoP6','sedativoP6','vasoativoP6','exameImagemP6','avaliacaoEspecialistaP6'].includes(destino)){
     for(const linha of linhas){const partes=linha.split(/\s*\|\s*/),data=iso(linha),extra:Partial<TrechoEvolucaoReversa>={data};let valor=linha
       if(destino==='exameImagemP6'){
         const novo=linha.match(/^(.+?)\s*\(\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*\)\s*:\s*([\s\S]+)$/);if(novo){add(destino,novo[3],linha,{data:iso(novo[2]),tipoImagem:novo[1].trim()});continue}
         extra.tipoImagem=partes[0]?.trim()||'Exame importado'
         if(partes.length>1)valor=partes.slice(iso(partes[1])?2:1).join(' | ')||linha
       }
       if(destino==='avaliacaoEspecialistaP6'){
         const novo=linha.match(/^(.+?)\s*\(\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*\)\s*:\s*([\s\S]+)$/);if(novo){add(destino,novo[3],linha,{data:iso(novo[2]),especialidade:novo[1].trim()});continue}
         extra.especialidade=partes[0]?.trim()||'Especialidade não informada'
         if(partes.length>1)valor=partes.slice(iso(partes[1])?2:1).join(' | ')||linha
       }
       if(destino==='atbAtualP6'||destino==='atbPrevioP6'){const inicio=lerInicioAntibioticoP6(linha);if(inicio.data)extra.data=inicio.data;valor=linha.replace(inicio.trecho,'').replace(/\s*(?:\||;|\()?\s*(?:D[01]|IN[IÍ]CIO|FIM):?\s*\d{1,2}\/\d{1,2}\/\d{4}\s*\)?/gi,'').replace(/\(\s*\)/g,'').trim()}
       if(destino==='dispositivoAtivoP6'||destino==='dispositivoRetiradoP6'){const segmentos=linha.split(/\s+[—–]\s+/);valor=segmentos[0]||linha;if(segmentos.length>=3)extra.local=segmentos[1]}
       add(destino,valor,linha,extra)
     }continue
   }
   const valor=linhas.join('\n')
   add(destino,destino==='idade'?valor.replace(/\s+ANOS?\b/i,''):valor,cru.trim())
 }
 return out
}
