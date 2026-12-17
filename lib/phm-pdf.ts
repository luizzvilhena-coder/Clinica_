import {alinharDataPdfP6} from './data-documento-pdf-p6'
import {dataPhmP6} from './data-documento-p6'
import {fonteMultilinhaP6} from './fonte-campo-pdf-p6'
import {PDFDocument,rgb} from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import {CAMPOS_PHM,MARCAS_PHM} from './phm-campos'
import type {LeitoState} from './uti'
import {ultimosExamesDocumentoP6} from './exames-documentos-p6'
export const chavePacientePhm=(s:LeitoState)=>[s.prontuario,s.nomeCompleto,s.admissaoHospital||''].join('|')
const br=(v?:string)=>(v||'').replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')
export function dadosAutomaticosPhm(s:LeitoState,numero:number,hoje:string,profissional:string,agora=new Date()){
 const lab=ultimosExamesDocumentoP6(s).valores
 return {nome:s.nomeCompleto||s.iniciais,mae:s.nomeMae||'',cns:s.cartaoSus||'',nascimento:br(s.dataNascimento),idade:s.idade,sexo:s.sexo==='Masculino'?'M':s.sexo==='Feminino'?'F':'',peso:s.peso?s.peso+' KG':'',pep:s.prontuario,dih:br(s.admissaoHospital),hd:s.diag,setor:'UTI',leito:'UTI '+numero,data:br(hoje),hora:[agora.getHours(),agora.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':'),medico:profissional,ht:lab.ht||'',hb:lab.hb||'',plaquetas:lab.plaquetas||'',tpttpa:[lab.tp&&'TP '+lab.tp,lab.ttpa&&'TTPA '+lab.ttpa].filter(Boolean).join(' / ')} as Record<string,string>
}
export async function gerarPdfPhm(base:Uint8Array,campos:Record<string,string>,fontes:Record<string,Uint8Array>,escalaFonte=1){
 campos={...campos};if(!campos.caraterResumo){const opcoes=[['naoUrgente','NÃO URG'],['urgente','URG'],['extrema','EXT URG'],['programadaUrgente','PROG URG'],['programadaEletiva','PROG ELET']];campos.caraterResumo=opcoes.filter(([k])=>campos[k]==='sim').map(([,v])=>v).join(' / ')}
 const pdf=await PDFDocument.load(base);pdf.registerFontkit(fontkit)
 const fonts=Object.fromEntries(await Promise.all(Object.entries(fontes).map(async([k,v])=>[k,await pdf.embedFont(v,{subset:true})])))
 const form=pdf.getForm()
 for(const f of CAMPOS_PHM){const campo=form.createTextField(f.key+'_'+f.page),font=fonts[f.font];if(!font)throw Error('Fonte do modelo indisponível.')
  const texto=String(campos[f.key]||'').toLocaleUpperCase('pt-BR');campo.setText(texto);if(f.multi)campo.enableMultiline()
  campo.addToPage(pdf.getPage(f.page),{x:f.x,y:595-f.y-f.h,width:f.w,height:f.h,borderWidth:0,borderColor:undefined,backgroundColor:undefined,textColor:rgb(((f.color>>16)&255)/255,((f.color>>8)&255)/255,(f.color&255)/255),font})
  const preferida=Math.min(f.size*escalaFonte,Math.max(f.size,f.h*.85))
  const size=f.multi?fonteMultilinhaP6(texto,font,f.w,f.h,preferida):Math.min(preferida,(f.w-2)/Math.max(1,font.widthOfTextAtSize(texto,1)))
  campo.setFontSize(Math.max(3,size));campo.updateAppearances(font)
  if(dataPhmP6(f.key))alinharDataPdfP6(campo,font,'phm',f.key,f.size*escalaFonte)
 }
 for(const m of MARCAS_PHM){const c=form.createCheckBox(m.key);c.addToPage(pdf.getPage(0),{x:m.x+1.5,y:595-m.y-m.h+1.5,width:m.w-3,height:m.h-3,borderWidth:0,borderColor:undefined,backgroundColor:undefined,textColor:rgb(0,0,0)});if(campos[m.key]==='sim')c.check();else c.uncheck()}
 pdf.setTitle('PHM - Solicitação de procedimentos e produtos hemoterápicos');pdf.setAuthor('');pdf.setSubject('Modelo original HPSM - duas páginas A4 paisagem')
 return pdf.save({updateFieldAppearances:false})
}
export async function carregarPdfPhm(campos:Record<string,string>,escalaFonte=1){
 const nomes=['montserrat-regular','montserrat-bold','lexend-bold','lexend-regular','roboto-mono-bold','roboto-mono-regular']
 const carregar=async(url:string)=>{const r=await fetch(url);if(!r.ok)throw Error('Não foi possível carregar o modelo original.');return new Uint8Array(await r.arrayBuffer())}
 const [base,...fontes]=await Promise.all([carregar('/modelos/phm-original-limpo.pdf'),...nomes.map(n=>carregar('/modelos/phm-fontes/'+n+'.woff'))])
 return gerarPdfPhm(base,campos,Object.fromEntries(nomes.map((n,i)=>[n,fontes[i]])),escalaFonte)
}
