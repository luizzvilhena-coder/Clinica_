export type RetanguloDataP6={x:number;y:number;w:number;h:number}
export type PartesDataP6=[string,string,string]
export const nomesDataP6=['dia','mês','ano'] as const
export const dataHospitalarP6=(nome:string)=>/^(?:fill_3[234]|DATA[12]|nascimento|emissao|dataAutorizacao|validadeInicio|validadeFim)$/.test(nome)
export const dataAdicionalP6=(nome:string)=>/^(?:data|12-dt_nasc|35-DT_expo|Text64|p6-data-dispensacao|p6-data-recebimento)$/.test(nome)
export const dataPhmP6=(nome:string)=>/^(?:data|nascimento|reservaData|dih)$/.test(nome)
export const dataAnexoP6=(nome:string)=>/^(?:dataObito|dataAdmissao|dataEncaminhamento|nascimento)$/.test(nome)

// O rascunho continua com as chaves originais, inclusive quando só parte da data foi preenchida.
export function lerDataDocumentoP6(valor:string):{partes:PartesDataP6;resto:string}{
 const s=valor.trim()
 const iso=/^(\d{4})-(\d{1,2})-(\d{1,2})([ T].*)?$/.exec(s)
 if(iso)return {partes:[iso[3].padStart(2,'0'),iso[2].padStart(2,'0'),iso[1]],resto:iso[4]||''}
 const br=/^(\d{0,2})\s*[./-]\s*(\d{0,2})\s*[./-](\d{0,4})(\s.*)?$/.exec(s)
 if(br)return {partes:[br[1],br[2],br[3]],resto:br[4]||''}
 if(/^[0-9_]{0,8}$/.test(s)){
  const parte=(i:number,f:number)=>s.slice(i,f).replace(/_/g,'')
  return {partes:[parte(0,2),parte(2,4),parte(4,8)],resto:''}
 }
 return {partes:['','',''],resto:valor}
}
export function gravarDataDocumentoP6([d,m,a]:PartesDataP6,formato:'br'|'iso'|'digitos'='br'){
 if(!d&&!m&&!a)return ''
 if(formato==='digitos')return (d.padEnd(2,'_')+m.padEnd(2,'_')+a).replace(/_+$/,'')
 if(formato==='iso'&&d.length===2&&m.length===2&&a.length===4)return a+'-'+m+'-'+d
 return [d,m,a].join('/')
}
export function dataColadaP6(texto:string):PartesDataP6|undefined{
 const {partes:[d,m,a],resto}=lerDataDocumentoP6(texto)
 if(resto||!d||!m||a.length!==4)return
 return [d.padStart(2,'0'),m.padStart(2,'0'),a]
}
export function dataValidaP6([d,m,a]:PartesDataP6){
 if(!d&&!m&&!a)return true
 if(!d||!m||![2,4].includes(a.length))return false
 const ano=a.length===2?2000+Number(a):Number(a)
 return ano>0&&+m>=1&&+m<=12&&+d>=1&&+d<=new Date(Date.UTC(ano,+m,0)).getUTCDate()
}
// Medidas em pontos no impresso. As barras desses modelos já fazem parte do fundo.
const barras:Record<string,[number,number]>={
 'parenteralPinotti:data':[24.5,52],
 'pep:p6-data-dispensacao':[16,34], 'pep:p6-data-recebimento':[16,34],
 'sumarioAlta:fill_32':[35.3,70.1],'sumarioAlta:fill_33':[36.2,68.9],'sumarioAlta:fill_34':[20.3,38.7],
 'APAC:nascimento':[28.6,51.5],'APAC:emissao':[23.3,45.5],
 'APAC:validadeInicio':[20.3,48.6],'APAC:validadeFim':[22.7,51.1]
}
export function layoutDataP6(modelo:string,chave:string,original:RetanguloDataP6){
 const id=modelo+':'+chave
 let {x,y,w,h}=original
 if(id==='pep:p6-data-dispensacao'){x=238;y=767;w=61;h=11}
 if(id==='pep:p6-data-recebimento'){x=424;y=773;w=61;h=11}
 if(id==='parenteralPinotti:data'){y=446;w=78;h=11}
 const impresso=barras[id]
 const [a,b]=impresso||[w*.25,w*.52]
 const folga=impresso?2.7:w*.042
 const blocos=[[0,a-folga],[a+folga,b-folga],[b+folga,w]].map(([l,r])=>({x:x+l,y,w:r-l,h}))
 return {x,y,w,h,blocos,separadores:impresso?[]:[a,b]}
}
export function fonteDataP6(blocos:RetanguloDataP6[],base:number){
 return Math.min(base,...blocos.map((b,i)=>Math.min(b.h*.91,b.w/(i===2?2.52:1.34))))
}
