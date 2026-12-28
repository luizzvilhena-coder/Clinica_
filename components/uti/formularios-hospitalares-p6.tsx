'use client'
import {alinharDataPdfP6} from '@/lib/data-documento-pdf-p6'
import {DataDocumentoP6} from './data-documento-p6'
import {dataHospitalarP6,lerDataDocumentoP6} from '@/lib/data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {ControleZoom} from './controle-zoom'

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { LAYOUTS } from '@/lib/formularios-layout-p6'
import { associadosImpressos, chaveImpresso, formasImpresso, sugestaoOrdemImpressos, type OrdemImpresso } from '@/lib/impressos-prescricao-p6'
import { HOSPITAIS_DOCUMENTOS, hospitalDocumento } from '@/lib/hospitais-documentos-p6'
import {lerLocalPlantao} from '@/lib/local-plantao'
import { PDFCheckBox, PDFDocument, PDFTextField, StandardFonts, rgb, drawLine, layoutMultilineText, TextAlignment, type PDFFont } from 'pdf-lib'

export type ModeloHospitalar = 'antimicrobiano' | 'controlados' | 'sumarioAlta' | 'AIH' | 'APAC'
type Campo = { nome: string; tipo: 'texto' | 'marcacao' }
type SecaoSumario = { chave: string; titulo: string; campos: string[] }
type PacienteDocumento={leito:number;nome:string;setor:string;medicamentos:string[];ordens?:OrdemImpresso[];sumario:Record<string,string>}
type Props = {
  pacientesDocumentos?:PacienteDocumento[]
  leitoOrigem?:number
  modelo: ModeloHospitalar
  nomePaciente: string
  idadePaciente: string
  dataHoje: string
  dataAdmissao: string
  setor: string
  sugestoes: string[]
  catalogo: readonly string[]
  dadosAutomaticos?: Record<string,string>
  valores: Record<string, string>
  onChange: (nome: string, valor: string) => void
  onSave: (campos:Record<string,string>) => void
  salvando: boolean
  avisoSalvamento: string
}

const MODELOS: Record<ModeloHospitalar, { titulo: string; arquivo: string; nomes: string[] }> = {
  AIH: { titulo: 'AIH — solicitação de internação hospitalar', arquivo: '/formularios/AIH-editavel.pdf', nomes: ['paciente'] },
  APAC: { titulo: 'APAC — solicitação de procedimentos ambulatoriais', arquivo: '/formularios/APAC-editavel.pdf', nomes: ['paciente'] },
  antimicrobiano: {
    titulo: 'Solicitação de antimicrobiano',
    arquivo: '/formularios/antimicrobiano-humberto-editavel.pdf',
    nomes: ['NOME'],
  },
  controlados: {
    titulo: 'Controlados',
    arquivo: '/formularios/controlados-humberto-editavel.pdf',
    nomes: ['NOME', ...Array.from({ length: 5 }, (_, i) => `Nome do paciente_${i + 2}`)],
  },
  sumarioAlta: {
    titulo: 'Sumário de alta',
    arquivo: '/formularios/sumario-alta-humberto-editavel.pdf',
    nomes: ['PACIENTE LEITO'],
  },
}

const ROTULOS_OFICIAIS: Record<string,string> = {
  hospital:'Estabelecimento solicitante', cnes:'CNES solicitante', executante:'Estabelecimento executante', cnesExecutante:'CNES executante', paciente:'Nome completo do paciente', prontuario:'Prontuário', cns:'CNS do paciente', nascimento:'Data de nascimento', sexoMasc:'Sexo masculino', sexoFem:'Sexo feminino', raca:'Raça/cor', etnia:'Etnia', mae:'Nome da mãe', ddd:'DDD', telefone:'Telefone', responsavel:'Nome do responsável', dddResponsavel:'DDD do responsável', telefoneResponsavel:'Telefone do responsável', endereco:'Endereço', municipio:'Município', ibge:'Código IBGE do município', uf:'UF', cep:'CEP', sintomas:'Sinais e sintomas clínicos', justificativa:'Condições que justificam a internação', exames:'Resultados dos exames', diagnostico:'Diagnóstico', cidPrincipal:'CID principal', cidSecundario:'CID secundário', cidAssociado:'CID causas associadas', procedimento:'Procedimento solicitado', codigoProcedimento:'Código do procedimento', quantidade:'Quantidade', servico:'Serviço', classe:'Classificação', setor:'Clínica', carater:'Caráter da internação', documentoTipo:'Tipo de documento (CNS/CPF)', numeroDocProfissional:'CNS/CPF do solicitante', prescritor:'Profissional solicitante', emissao:'Data da solicitação', assinatura:'Assinatura e carimbo', observacoes:'Observações', cnsProfissional:'CNS do profissional solicitante', cnsAutorizador:'CNS do autorizador', autorizador:'Profissional autorizador', orgaoEmissor:'Órgão emissor', numeroAutorizacao:'Número da autorização', dataAutorizacao:'Data da autorização', assinaturaAutorizador:'Assinatura e carimbo do autorizador', pa:'Pressão arterial', fc:'Frequência cardíaca', fr:'Frequência respiratória', medicamentos:'Medicamentos em uso', motivoEncaminhamento:'Motivo do encaminhamento', fisico:'Outros achados do exame físico', laboratorio:'Exames laboratoriais'
}

const SECOES_SUMARIO: SecaoSumario[] = [
  { chave: 'motivo', titulo: 'MOTIVO DA INTERNAÇÃO', campos: Array.from({length:3},(_,i)=>`MOTIVO DA INTERNAÇÃO ${i+1}`) },
  { chave: 'historia', titulo: 'PRINCIPAIS ACHADOS DA HISTÓRIA, EXAME FÍSICO E INVESTIGAÇÕES', campos: Array.from({length:5},(_,i)=>String(i+1)) },
  { chave: 'evolucao', titulo: 'EVOLUÇÃO DURANTE A INTERNAÇÃO', campos: Array.from({length:9},(_,i)=>`EVOLUÇÃO DURANTE A INTERNAÇÃO ${i+1}`) },
  { chave: 'tratamentos', titulo: 'TRATAMENTOS REALIZADOS (INDICAR DATAS)', campos: Array.from({length:3},(_,i)=>`TRATAMENTOS REALIZADOS INDICAR DATAS ${i+1}`) },
  { chave: 'diagnosticos', titulo: 'DIAGNÓSTICOS NA ALTA', campos: Array.from({length:2},(_,i)=>`DIAGNÓSTICOS NA ALTA ${i+1}`) },
  { chave: 'condicoes', titulo: 'CONDIÇÕES NA ALTA', campos: Array.from({length:2},(_,i)=>`CONDIÇÕES NA ALTA ${i+1}`) },
  { chave: 'orientacoes', titulo: 'ORIENTAÇÕES E MEDICAMENTOS NA ALTA', campos: Array.from({length:5},(_,i)=>`ORIENTAÇÃOÕES E MEDICAMENTOS NA ALTA ${i+1}`) },
]

function tituloCampo(nome: string, modelo: ModeloHospitalar) {
  if (modelo === 'AIH' || modelo === 'APAC') return ROTULOS_OFICIAIS[nome] || nome.replace(/([A-Z0-9])/g, ' $1').replace(/^./, letra=>letra.toUpperCase())
  if (modelo === 'sumarioAlta') {
    if (/^[1-5]$/.test(nome)) return `História clínica — linha ${nome}`
    if (nome === 'fill_32') return 'Data da internação'
    if (nome === 'fill_33') return 'Data da alta'
    if (nome === 'fill_34') return 'Data do preenchimento'
  }
  if (modelo === 'antimicrobiano') {
    const rotulos:Record<string,string>={S:'Sim',N:'Não',EA:'Em andamento',C:'Cultura',VD:'Visualização direta',T:'Terapêutico',P:'Profilático'}
    if(rotulos[nome])return rotulos[nome]
    if (/^Dia\d+$/.test(nome)) return `Dia ${nome.slice(3)}`
    if (/^Qte\d+$/.test(nome)) return `Quantidade ${nome.slice(3)}`
  }
  return nome.replace(/_\d+$/, '').replace(/_/g, ' ')
}

function grupoCampo(nome: string, modelo: ModeloHospitalar) {
  if (modelo === 'AIH' || modelo === 'APAC') {
    const campo = LAYOUTS[modelo].campos.find(item=>item.nome===nome)
    if (campo?.pagina) return 'Anexo clínico — página 2'
    if (/^(hospital|cnes$|executante|cnesExecutante)/.test(nome)) return 'Estabelecimento de saúde'
    if (/^(autorizador|orgaoEmissor|numeroAutorizacao|dataAutorizacao|assinaturaAutorizador|cnsAutorizador|documentoAutorizador|validade)/.test(nome)) return 'Autorização'
    if (/^(sintomas|justificativa|exames|diagnostico|cid|procedimento|codigo|quantidade|servico|classe|observacoes)/.test(nome)) return 'Justificativa e procedimento'
    if (/^(prescritor|emissao|assinatura|cnsProfissional|numeroDocProfissional|documentoTipo|setor|carater)/.test(nome)) return 'Solicitação'
    if (/^(acidente|cnpj|bilhete|serie|cnae|cbor|empreg|autonom|desemp|aposent|naoSeg)/.test(nome)) return 'Causas externas e previdência'
    return 'Identificação do paciente'
  }
  if (modelo === 'controlados') {
    const via = nome.match(/_(\d+)$/)?.[1] || nome.match(/^(?:DATA|MES|ANO)([1-6])$/)?.[1] || '1'
    return `Via ${via}`
  }
  if (modelo === 'antimicrobiano') {
    if (/^(?:Dia|Qte)\d+$/.test(nome)) return 'Dispensação diária'
    if (/^(?:N2|S2|T2|A|AD|DD|SUSP|Sim dose diária|Via adm_2|Tempo de uso|Troca|Associação|DATA2|CARIMBO E ASSINATURA DO MÉDICO_2)$/.test(nome)) return 'Avaliação e dispensação'
    if (/^(?:DINICIO|MINICIO|AINICIO|DFINAL|MFINAL|AFINAL|ASSINATURA)$/.test(nome)) return 'Período e assinatura'
    return 'Solicitação'
  }
  if (/^(?:fill_32|fill_33|LEITO|REGISTRO)$/.test(nome)) return 'Identificação e datas'
  if (/^(?:NOME LEGÍVEL|ASSINATURA|fill_34|MÉDICO REGISTRO)/.test(nome)) return 'Responsáveis e assinaturas'
  return 'Dados da alta'
}

function camposEditaveis(pdf: PDFDocument, modelo: ModeloHospitalar): Campo[] {
  return pdf.getForm().getFields().filter(field => !/^FUNDO\d*$/.test(field.getName())).flatMap((field): Campo[] => {
    if (field instanceof PDFTextField) return [{ nome: field.getName(), tipo: 'texto' }]
    if (field instanceof PDFCheckBox) return [{ nome: field.getName(), tipo: 'marcacao' }]
    return []
  })
}

function valoresAutomaticos(modelo: ModeloHospitalar, idade: string, data: string, admissao: string, setor: string): Record<string,string> {
  if (modelo === 'AIH' || modelo === 'APAC') return { emissao: data, setor: 'UTI' }
  if (modelo === 'antimicrobiano') return { IDADE: idade, DATA1: data }
  if (modelo === 'sumarioAlta') return { fill_32: admissao, fill_33: data, fill_34: data }
  const partes = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  return Object.fromEntries(Array.from({length:6},(_,i)=>{
    const via=i+1
    return [[via===1?'Setor':`Setor_${via}`,setor],[`DATA${via}`,partes?.[1]||''],[`MES${via}`,partes?.[2]||''],[`ANO${via}`,partes?.[3]?.slice(-2)||'']]
  }).flat())
}

function tamanhoCampo(campo: PDFTextField, texto: string, base: number, larguraTexto: (texto: string) => number) {
  const limites = campo.acroField.getWidgets().map(widget=>widget.getRectangle())
  const menorLargura = Math.min(...limites.map(limite=>Math.max(limite.width,limite.height)))
  const espaco = Math.max(1,menorLargura-6)
  // O codificador WinAnsi mede apenas uma linha; o texto original fica intacto no campo.
  // Repete a normalização de espaços usada pelo pdf-lib nas aparências dos campos.
  const linhas = texto.replace(/\t|\u0085|\u2028|\u2029/g, '    ').replace(/[\b\v]/g, '').split(/[\n\f\r]/)
  const necessario = campo.isMultiline()
    ? Math.max(0, ...linhas.map(linha=>larguraTexto(linha)))
    : larguraTexto(linhas.join(' '))
  return Math.max(5, Math.min(base, ...limites.map(c=>Math.max(5,Math.min(c.width,c.height)*.95)), necessario ? espaco/necessario : base))
}

function tamanhoMultilinha(texto:string, fonte:PDFFont, caixa:{width:number;height:number}, base:number) {
  for(let size=base;size>=5;size-=0.25){
    const {lines,lineHeight}=layoutMultilineText(texto,{alignment:TextAlignment.Left,fontSize:size,font:fonte,bounds:{x:0,y:0,width:Math.max(1,caixa.width-4),height:Math.max(1,caixa.height-4)}})
    if(lines.length*lineHeight<=caixa.height-4 && lines.every(linha=>linha.width<=caixa.width-4))return size
  }
  throw new Error('O texto excedeu o espaço de um campo. Reduza o conteúdo antes de gerar o PDF; o rascunho permanece completo.')
}

/** Flui texto livre pelos campos de uma seção sem cortar palavras nem descartar conteúdo. */
function distribuirSecao(secao: SecaoSumario, texto: string, campos: PDFTextField[], larguraTexto: (texto: string) => number) {
  const linhas = ['']
  const proximaLinha = () => {
    if (linhas.length >= campos.length) throw new Error(`${secao.titulo}: o texto excedeu as ${campos.length} linhas disponíveis no modelo. Reduza o texto para gerar o PDF.`)
    linhas.push('')
  }
  const cabe = (textoLinha: string, indice: number) => {
    const largura = campos[indice].acroField.getWidgets()[0]?.getRectangle().width || 0
    return larguraTexto(textoLinha) <= Math.max(1, largura - 10)
  }
  if (texto.trim()) for (const [indiceParagrafo, paragrafo] of texto.replace(/\r/g,'').trimEnd().split('\n').entries()) {
    if (indiceParagrafo) proximaLinha()
    for (const palavra of paragrafo.trim().split(/\s+/).filter(Boolean)) {
      let restante = palavra
      while (restante) {
        const indice = linhas.length - 1
        const tentativa = linhas[indice] ? `${linhas[indice]} ${restante}` : restante
        if (cabe(tentativa, indice)) { linhas[indice] = tentativa; break }
        if (linhas[indice]) { proximaLinha(); continue }
        let tamanho = 0
        while (tamanho < restante.length && cabe(restante.slice(0,tamanho+1),indice)) tamanho++
        if (!tamanho) throw new Error(`${secao.titulo}: há um caractere que não cabe no campo do PDF.`)
        linhas[indice] = restante.slice(0,tamanho)
        restante = restante.slice(tamanho)
        if (restante) proximaLinha()
      }
    }
  }
  return Object.fromEntries(secao.campos.map((nome,i)=>[nome,linhas[i]||''])) as Record<string,string>
}

/** Preserva todo o valor revisado, inclusive datas importadas com espaços/horário. */
export function preencherCampoSumarioP6(campo:PDFTextField,valor:string){
 const limite=campo.getMaxLength()
 if(/^fill_3[234]$/.test(campo.getName())){campo.disableCombing();for(const widget of campo.acroField.getWidgets())widget.getOrCreateAppearanceCharacteristics().setBackgroundColor([1,1,1])}
 if(limite!==undefined)campo.setMaxLength(Math.max(limite,valor.length,/^fill_3[234]$/.test(campo.getName())?10:0))
 campo.setText(valor)
}

export function planejarSumarioP6(pdf:PDFDocument,fonte:PDFFont,valor:(secao:SecaoSumario)=>string,escalaFonte=1){
 const linhas:Record<string,string>={},continuacoes:{secao:SecaoSumario;texto:string}[]=[]
 for(const secao of SECOES_SUMARIO){
  const texto=valor(secao)
  try{Object.assign(linhas,distribuirSecao(secao,texto,secao.campos.map(nome=>pdf.getForm().getTextField(nome)),t=>fonte.widthOfTextAtSize(t,12.5*escalaFonte)))}
  catch(erro){if(!(erro instanceof Error)||!erro.message.includes('o texto excedeu as'))throw erro
   continuacoes.push({secao,texto});for(const [i,nome] of secao.campos.entries())linhas[nome]=i===0?'CONTINUACAO EM ANEXO - TEXTO INTEGRAL':''
  }
 }
 return {linhas,continuacoes}
}
export function anexarSumarioP6(pdf:PDFDocument,fonte:PDFFont,continuacoes:ReturnType<typeof planejarSumarioP6>['continuacoes'],paciente:string,escalaFonte=1){
 const tamanho=10*escalaFonte,porPagina=Math.floor(50/escalaFonte)
 for(const [indice,{secao,texto}] of continuacoes.entries()){
  const linhas:string[]=[]
  for(const paragrafo of texto.replace(/\r/g,'').split('\n')){
   let atual=''
   for(const palavra of paragrafo.split(/\s+/).filter(Boolean)){
    if(atual&&fonte.widthOfTextAtSize(atual+' '+palavra,tamanho)>525){linhas.push(atual);atual=''}
    if(atual)atual+=' '
    for(const letra of palavra){if(fonte.widthOfTextAtSize(atual+letra,tamanho)>525){linhas.push(atual);atual=''}atual+=letra}
   }
   linhas.push(atual)
  }
  for(let inicio=0;inicio<linhas.length;inicio+=porPagina){
   const page=pdf.addPage([595,842])
   page.drawText('SUMARIO DE ALTA - CONTINUACAO',{x:32,y:806,size:12,font:fonte})
   page.drawText(paciente,{x:32,y:784,size:Math.min(10,525/Math.max(1,fonte.widthOfTextAtSize(paciente,1))),font:fonte})
   page.drawText(secao.titulo,{x:32,y:764,size:Math.min(10,525/Math.max(1,fonte.widthOfTextAtSize(secao.titulo,1))),font:fonte})
   const campo=pdf.getForm().createTextField('sumario_anexo_'+indice+'_'+inicio)
   campo.enableMultiline();campo.setText(linhas.slice(inicio,inicio+porPagina).join('\n'));campo.addToPage(page,{x:32,y:74,width:531,height:670,borderWidth:0});campo.setFontSize(tamanho);campo.updateAppearances(fonte)
   page.drawText('Continuacao do mesmo sumario - pagina '+pdf.getPageCount(),{x:32,y:38,size:8,font:fonte})
  }
 }
}

export function FormularioHospitalarP6({ modelo, nomePaciente, idadePaciente, dataHoje, dataAdmissao, setor, sugestoes, catalogo, dadosAutomaticos={}, valores, onChange, onSave, salvando, avisoSalvamento,pacientesDocumentos=[],leitoOrigem }: Props) {
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6(modelo)
  const config = MODELOS[modelo]
  const layout = LAYOUTS[modelo]
  const oficial = modelo === 'AIH' || modelo === 'APAC'
  const [pagina,setPagina] = useState(0)
  const [zoom,setZoom]=useState(100)
  const hospitalPlantao=hospitalDocumento(dadosAutomaticos.hospital|| (typeof window!=='undefined'?lerLocalPlantao(localStorage,sessionStorage):''))
  const [cnes,setCnes]=useState('')
  useEffect(()=>{setCnes('')},[hospitalPlantao?.cnes])
  const hospitalEscolhido=hospitalPlantao??HOSPITAIS_DOCUMENTOS.find(h=>h.cnes===cnes)
  // O PDF de antimicrobianos tem rotação de 90°. As duas vias já contêm
  // a unidade correta no próprio modelo, inclusive na impressão e na cópia de texto.
  const antimicrobianoPinotti=modelo==='antimicrobiano'&&hospitalEscolhido?.cnes==='2337339'
  const arquivoPdf=antimicrobianoPinotti?'/formularios/antimicrobiano-pinotti-editavel.pdf':config.arquivo
  const imagemModelo=antimicrobianoPinotti?'/formularios/antimicrobiano-pinotti-original.png':'/formularios/'+modelo+'-original'+(pagina?'-'+(pagina+1):'')+'.png'
  const cabecalhos=modelo==='controlados'?Array.from({length:6},(_,i)=>({x:73+(i%2)*297.6,y:55+Math.floor(i/2)*280.7,w:190,h:7,size:5.3})):
    modelo==='sumarioAlta'?[{x:82,y:62,w:470,h:14,size:11}]:[]
  const nomeCabecalho=hospitalEscolhido?.nome||''
  const [larguraDisponivel,setLarguraDisponivel]=useState(760)
  const previewRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{const el=previewRef.current;if(!el)return;const medir=()=>setLarguraDisponivel(Math.max(1,el.clientWidth-16));medir();const ro=new ResizeObserver(medir);ro.observe(el);return()=>ro.disconnect()},[])
  const catalogoFormulario=modelo==='controlados'?Array.from(new Set([...catalogo,'Haloperidol','Tramadol','Clonazepam'])):catalogo
  const fonteRef=useRef<PDFFont|null>(null)
  const modeloRef=useRef<PDFDocument|null>(null)
  const [campoAtivo,setCampoAtivo]=useState('')
  const [campos, setCampos] = useState<Campo[]>([])
  const [mensagem, setMensagem] = useState('')
  const [gerando, setGerando] = useState(false)
  const [buscas, setBuscas] = useState<Record<string,string>>({})
  const automaticos = {...valoresAutomaticos(modelo, idadePaciente, dataHoje, dataAdmissao, setor),...dadosAutomaticos,...Object.fromEntries(config.nomes.map(nome=>[nome,nomePaciente]))}
  const alterarCampo=(nome:string,valor:string)=>{
    if(modelo==='antimicrobiano'&&valor==='sim'){
      const grupo=['T','P'].includes(nome)?['T','P']:['S','N','EA'].includes(nome)?['S','N','EA']:[]
      grupo.filter(chave=>chave!==nome).forEach(chave=>onChange(chave,''))
    }
    onChange(nome,valor)
    if(campoMedicamento(nome)&&valor.trim()){
      const chave=chaveImpresso(valor)
      const digitado=valor.trim().toLocaleLowerCase('pt-BR')
      const apelido=['TRAMAL','HALDOL','ALOPERIDOL','RIVOTRIL','DIMORF','MERONEM','VANCOCIN','TAZOCIN'].includes(valor.trim().toUpperCase())
      if(catalogoFormulario.some(n=>(apelido||n.trim().toLocaleLowerCase('pt-BR')===digitado)&&chaveImpresso(n)===chave))preencherMedicamento(nome,valor)
    }
  }
  const unidadePlantao:Record<string,string>=hospitalPlantao?{hospital:hospitalPlantao.nome,cnes:hospitalPlantao.cnes,executante:hospitalPlantao.nome,cnesExecutante:hospitalPlantao.cnes}:{}
  const valorCampo=(nome:string)=>unidadePlantao[nome]??(Object.prototype.hasOwnProperty.call(valores,nome)?valores[nome]:automaticos[nome]||'')
  const dataEmBlocos=(nome:string,naImagem=false)=>{
    const via=modelo==='controlados'?/^(?:DATA|MES|ANO)([1-6])$/.exec(nome)?.[1]:undefined
    if(via&&!nome.startsWith('DATA'))return null
    if(!via&&!dataHospitalarP6(nome))return undefined
    const chaves=via?['DATA'+via,'MES'+via,'ANO'+via]:[nome]
    const blocos=chaves.map(k=>layout.campos.find(c=>c.nome===k)!)
    const rotulo=via?'Data da via '+via:tituloCampo(nome,modelo)
    const valor=chaves.map(valorCampo).join('/')
    return <DataDocumentoP6 rotulo={rotulo+(naImagem?' no documento':'')} valor={valor} anoCurto={!!via}
     onChange={v=>{if(!via)alterarCampo(nome,v);else lerDataDocumentoP6(v).partes.forEach((p,i)=>alterarCampo(chaves[i],p))}}
     folha={naImagem?{modelo,chave:nome,campo:blocos[0],blocos:via?blocos:undefined,escala:escalaDocumento,fonte:(via?11.5:12.5)*escalaFonte}:undefined}/>
  }
  const leitoSelecionado=(via:number)=>Number(valores['meta:leito:'+via]||leitoOrigem||0)
  const normalizarNome=(nome:string)=>nome.trim().replace(/\s+/g,' ').toLocaleUpperCase('pt-BR')
  const outraIdentificacao=(modelo==='controlados'||modelo==='sumarioAlta')&&(Object.entries(valores).some(([k,v])=>k.startsWith('meta:leito:')&&Number(v)!==leitoOrigem)||config.nomes.some(nome=>valorCampo(nome).trim()&&normalizarNome(valorCampo(nome))!==normalizarNome(nomePaciente)))
  const campoMedicamento=(nome:string)=>modelo==='antimicrobiano'?nome==='Medicamento':modelo==='controlados'&&/^Medicamento(?:_[2-6])?$/.test(nome)
  const selecionarMedicamento=(campo:string,nome:string)=>{onChange(campo,nome);preencherMedicamento(campo,nome)}
  const preencherMedicamento=(campo:string,nome:string)=>{
    const via=modelo==='controlados'?Number(campo.match(/_(\d+)$/)?.[1]||1):1
    const pac=pacientesDocumentos.find(p=>p.leito===(modelo==='controlados'?leitoSelecionado(via):leitoOrigem))
    const ordens=pac?.ordens||[]
    const sugestao=sugestaoOrdemImpressos(ordens,nome)
    // Do not transfer treatment from a different patient if the name was edited manually.
    const campoPaciente=modelo==='controlados'?config.nomes[via-1]:'NOME'
    if(!pac||normalizarNome(valorCampo(campoPaciente))!==normalizarNome(pac.nome)){
      setMensagem('Identificação editada: confira a prescrição deste paciente e preencha os dados manualmente.');return
    }
    if(modelo==='antimicrobiano'){
      onChange('Via adm',sugestao.via)
      onChange('Dose diária',sugestao.doseDiaria)
      onChange('Antibióticos associados',associadosImpressos(ordens,nome))
    }else if(modelo==='controlados'){
      const sufixo=via===1?'':'_'+via
      onChange('Dosagem'+sufixo,sugestao.dose)
      const formas=formasImpresso(nome)
      onChange('Forma Farmacêutica'+sufixo,sugestao.forma||(formas.length===1?formas[0]:''))
    }
  }
  const valorSecao=(secao:SecaoSumario)=>Object.prototype.hasOwnProperty.call(valores,'secao:'+secao.chave)
    ? valores['secao:'+secao.chave]
    : secao.campos.some(nome=>Object.prototype.hasOwnProperty.call(valores,nome))?secao.campos.map(nome=>valores[nome]||'').join('\n'):dadosAutomaticos['secao:'+secao.chave]||''

  useEffect(() => {
    let ativo = true
    setCampos([])
    modeloRef.current=null
    fonteRef.current=null
    setMensagem('Carregando campos do formulário…')
    fetch(arquivoPdf).then(async resposta => {
      if (!resposta.ok) throw new Error(`O modelo PDF não foi encontrado (${resposta.status}).`)
      const pdf = await PDFDocument.load(await resposta.arrayBuffer())
      const fonte=await pdf.embedFont(StandardFonts.Helvetica)
      if (ativo) {
        modeloRef.current=pdf
        fonteRef.current=fonte
        setCampos(camposEditaveis(pdf, modelo))
        setMensagem('')
      }
    }).catch(erro => { if (ativo) setMensagem(erro instanceof Error ? erro.message : 'Não foi possível abrir o modelo PDF.') })
    return () => { ativo = false }
  }, [arquivoPdf, modelo])

  const valoresAssinatura=useDeferredValue(modelo==='sumarioAlta'?JSON.stringify([valores,automaticos]):'')
  const distribuicao=useMemo(()=>{
    const erros:string[]=[]
    const pdf=modeloRef.current,fonte=fonteRef.current
    let plano:ReturnType<typeof planejarSumarioP6>={linhas:{},continuacoes:[]}
    if(valoresAssinatura&&pdf&&fonte)try{plano=planejarSumarioP6(pdf,fonte,valorSecao,escalaFonte)}catch(erro){erros.push(erro instanceof Error?erro.message:'Revise o texto do sumário.')}
    return {...plano,erros}
  },[modelo,campos,valoresAssinatura,escalaFonte])
  const valorNoDocumento=(nome:string)=>valorCampo(nome)
  const medirTexto=(texto:string)=>{try{return fonteRef.current?.widthOfTextAtSize(texto.replace(/\n/g,' '),1)||0}catch{return texto.length*0.55}}
  const escalaDocumento=larguraDisponivel*zoom/100/layout.largura
  const faltantes:string[]=[]
  if(!oficial&&!hospitalEscolhido)faltantes.push('Hospital do cabeçalho')
  if(modelo==='antimicrobiano'){
    for(const nome of ['Medicamento','Via adm','Diagnóstico infeccioso','Dose diária'])if(!valorCampo(nome).trim())faltantes.push(tituloCampo(nome,modelo))
    if(['T','P'].filter(nome=>valorCampo(nome)==='sim').length!==1)faltantes.push('Uso terapêutico ou profilático')
    if(!['S','N','EA','C','VD'].some(nome=>valorCampo(nome)==='sim'))faltantes.push('Identificação do microrganismo')
  }

  async function gerarPdf() {
    if(faltantes.length){setMensagem('Preencha os campos obrigatórios: '+faltantes.join(', '));return}
    if (!nomePaciente.trim()) { setMensagem('Preencha o nome completo em Identificação antes de gerar o PDF.'); return }
    const visualizacao=window.open('', '_blank')
    if(!visualizacao){setMensagem('Permita abrir uma nova aba para visualizar o documento.');return}
    setGerando(true)
    setMensagem('')
    try {
      const resposta = await fetch(arquivoPdf)
      if (!resposta.ok) throw new Error('Não foi possível carregar o modelo PDF.')
      const pdf = await PDFDocument.load(await resposta.arrayBuffer())
      const form = pdf.getForm()
      const fonte = await pdf.embedFont(StandardFonts.Helvetica)
      const planoSumario=modelo==='sumarioAlta'?planejarSumarioP6(pdf,fonte,valorSecao,escalaFonte):{linhas:{},continuacoes:[]}
      const distribuido=planoSumario.linhas
      const valorPdf = (nome:string)=>Object.prototype.hasOwnProperty.call(distribuido,nome)?distribuido[nome]:valorCampo(nome)
      for (const nome of config.nomes){const campo=form.getTextField(nome);if(modelo==='sumarioAlta')preencherCampoSumarioP6(campo,valorCampo(nome));else campo.setText(valorCampo(nome))}
      for (const campo of camposEditaveis(pdf, modelo)) {
        const valor = valorPdf(campo.nome)
        if (campo.tipo === 'texto') {
          const texto = form.getTextField(campo.nome)
          if(modelo==='sumarioAlta')preencherCampoSumarioP6(texto,valor)
          else texto.setText(valor)
        }
        else {
          const check=form.getCheckBox(campo.nome)
          if(valor==='sim')check.check();else check.uncheck()
          // A marca da ficha original depende de uma fonte que pode sumir na impressão.
          if(modelo==='antimicrobiano')check.updateAppearances((_,widget)=>{
            const {width,height}=widget.getRectangle()
            const traco={thickness:1.1,color:rgb(0,0,0)}
            const on=[
              ...drawLine({...traco,start:{x:1.5,y:1.5},end:{x:width-1.5,y:height-1.5}}),
              ...drawLine({...traco,start:{x:1.5,y:height-1.5},end:{x:width-1.5,y:1.5}})
            ]
            return {normal:{on,off:[]}}
          })
        }
      }
      const tamanhoBase = (modelo === 'sumarioAlta' ? 12.5 : modelo === 'controlados' ? 11.5 : 11)*escalaFonte
      for (const field of form.getFields()) {
        if (!(field instanceof PDFTextField) || /^FUNDO\d*$/.test(field.getName())) continue
        const texto = valorPdf(field.getName())
        // Alguns campos do PDF original não possuem operador Tf na aparência.
        field.acroField.setDefaultAppearance('/Helv 10 Tf 0 g')
        field.setFontSize(oficial && field.isMultiline()
          ? tamanhoMultilinha(texto,fonte,field.acroField.getWidgets()[0].getRectangle(),tamanhoBase)
          : tamanhoCampo(field,texto,tamanhoBase,textoAtual=>fonte.widthOfTextAtSize(textoAtual,1)))
      }
      form.updateFieldAppearances(fonte)
      for(const campo of form.getFields()){
        if(!(campo instanceof PDFTextField))continue
        const nome=campo.getName()
        if(modelo==='controlados'&&/^(DATA|MES|ANO)[1-6]$/.test(nome)){
          campo.setAlignment(TextAlignment.Center)
          campo.updateAppearances(fonte)
        }else if(dataHospitalarP6(nome))alinharDataPdfP6(campo,fonte,modelo,nome,tamanhoBase)
      }
      if(cabecalhos.length&&hospitalEscolhido?.cnes==='2337339'){
        const page=pdf.getPages()[0],fonteCabecalho=await pdf.embedFont(modelo==='controlados'?StandardFonts.TimesRoman:StandardFonts.HelveticaBold),altura=page.getHeight()
        for(const c of cabecalhos){
          const size=Math.min(c.size,(c.w-2)/Math.max(1,fonteCabecalho.widthOfTextAtSize(nomeCabecalho,1)))
          page.drawRectangle({x:c.x,y:altura-c.y-c.h,width:c.w,height:c.h,color:rgb(1,1,1)})
          page.drawText(nomeCabecalho,{x:modelo==='controlados'?c.x+(c.w-fonteCabecalho.widthOfTextAtSize(nomeCabecalho,size))/2:c.x+1,y:altura-c.y-c.h+(c.h-size)/2+1,size,font:fonteCabecalho,color:rgb(0,0,0)})
        }
      }
      if(modelo==='sumarioAlta')anexarSumarioP6(pdf,fonte,planoSumario.continuacoes,valorCampo('PACIENTE LEITO')+(valorCampo('LEITO')?' - LEITO '+valorCampo('LEITO'):''),escalaFonte)
      const bytes = await pdf.save()
      const arquivo = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })
      const url = URL.createObjectURL(arquivo)
      visualizacao.location.href=url
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setMensagem('Documento aberto em nova aba. Imprima ou salve somente se precisar.')
    } catch (erro) {
      visualizacao.close()
      setMensagem(erro instanceof Error ? erro.message : 'Erro ao gerar PDF.')
    } finally {
      setGerando(false)
    }
  }

  const selecionarPaciente=(via:number,leito:number)=>{
    const pac=pacientesDocumentos.find(item=>item.leito===leito);if(!pac)return
    onChange('meta:leito:'+via,String(leito))
    if(modelo==='controlados'){
      const grupo='Via '+via
      for(const campo of campos.filter(c=>grupoCampo(c.nome,modelo)===grupo)){
        const nome=campo.nome
        if(config.nomes.includes(nome))onChange(nome,pac.nome)
        else if(/^Setor(?:_\d+)?$/.test(nome))onChange(nome,pac.setor)
        else if(!/^(?:DATA|MES|ANO)\d+$|^Carimbo(?:_\d+)?$/.test(nome))onChange(nome,'')
      }
    }else if(modelo==='sumarioAlta'){
      // Não misturar informações da alta de pacientes distintos.
      for(const campo of campos)if(!/^(?:MÉDICO REGISTRO|REGISTRO|NOME LEGÍVEL DO RESP PREENCHIMENTO DO SUMÁRIO|fill_34)$/.test(campo.nome))onChange(campo.nome,'')
      for(const secao of SECOES_SUMARIO)onChange('secao:'+secao.chave,'')
      for(const [nome,valor] of Object.entries(pac.sumario))onChange(nome,valor)
    }
  }
  const grupos = campos.reduce<Record<string, Campo[]>>((resultado, campo) => {
    const grupo = grupoCampo(campo.nome, modelo)
    ;(resultado[grupo] ||= []).push(campo)
    return resultado
  }, {})

  const botaoSalvarRascunho = <button type="button" className="rounded-md border-2 border-[#056579] bg-[#056579] px-4 py-2 text-sm font-extrabold text-white shadow-md disabled:opacity-50" onClick={()=>onSave({...automaticos,...valores})} disabled={!campos.length||salvando||outraIdentificacao} data-p6-acao="principal">{salvando?'SALVANDO...':'Salvar rascunho'}</button>
  return <div {...atributosFonte} className="mt-3 rounded-lg border border-primary/30 p-3">
  {controleFonte}
    <h3 className="text-sm font-bold">{config.titulo}</h3>
    {hospitalPlantao&&<p className="mt-2 text-sm font-semibold">Unidade: {hospitalPlantao.nome}</p>}
    {!hospitalPlantao&&oficial&&<label className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">Hospital<select aria-label="Hospital e CNES do documento" className="max-w-full rounded-md border bg-background px-2 py-1.5" value={HOSPITAIS_DOCUMENTOS.some(item=>item.cnes===valorCampo('cnes'))?valorCampo('cnes'):''} onChange={event=>{const hospital=HOSPITAIS_DOCUMENTOS.find(item=>item.cnes===event.target.value);if(hospital)for(const [nome,valor] of Object.entries({hospital:hospital.nome,cnes:hospital.cnes,executante:hospital.nome,cnesExecutante:hospital.cnes}))onChange(nome,valor)}}><option value="" disabled>Escolha o hospital</option>{HOSPITAIS_DOCUMENTOS.map(item=><option key={item.cnes} value={item.cnes}>{item.rotulo} — CNES {item.cnes}</option>)}</select></label>}
    {!hospitalPlantao&&!oficial&&<label className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">Hospital do cabeçalho — obrigatório<select aria-label="Hospital do cabeçalho" className="rounded-md border bg-background px-2 py-1.5" value={cnes} onChange={e=>setCnes(e.target.value)}><option value="" disabled>Selecione</option>{HOSPITAIS_DOCUMENTOS.map(h=><option key={h.cnes} value={h.cnes}>{h.rotulo}</option>)}</select></label>}
    <p className="mt-1 text-sm text-muted-foreground">Nome, datas e demais dados disponíveis do leito aparecem automaticamente. Você pode editar os campos antes de gerar o PDF. Preencha nos campos acima ou diretamente no documento. As duas áreas ficam sincronizadas; use o zoom para ampliar. O modelo de controlados mantém as seis vias.</p>
    <div className="mt-3 grid min-w-0 gap-3 grid-cols-1">
    <details open className="p6-documento-modo"><summary>Preencher por campos</summary><div className="flex min-w-0 flex-col gap-2">
    {Object.entries(grupos).map(([grupo, itens], indice) => <details key={grupo} open={modelo==='sumarioAlta'||indice===0} className="min-w-0 w-full rounded-md border bg-background p-2">
      <summary className="cursor-pointer text-sm font-semibold">{grupo} · {itens.length} campos</summary>
      {((modelo==='controlados'&&grupo.startsWith('Via '))||(modelo==='sumarioAlta'&&grupo==='Identificação e datas'))&&<label className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">Selecionar paciente do leito<select className="min-w-0 rounded border bg-background px-2 py-1" value={leitoSelecionado(modelo==='controlados'?Number(grupo.slice(4)):1)||''} onChange={e=>selecionarPaciente(modelo==='controlados'?Number(grupo.slice(4)):1,Number(e.target.value))}><option value="" disabled>Selecione o leito</option>{pacientesDocumentos.map(pac=><option key={pac.leito} value={pac.leito}>Leito {pac.leito} — {pac.nome}</option>)}</select></label>}
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {itens.map(campo => {
          const secao = modelo === 'sumarioAlta' ? SECOES_SUMARIO.find(item=>item.campos.includes(campo.nome)) : undefined
          if (secao && campo.nome !== secao.campos[0]) return null
          if (secao) return <label key={secao.chave} className="text-sm font-semibold sm:col-span-2">{secao.titulo}
            <textarea className="mt-1 w-full resize-y rounded-md border bg-background px-2 py-2 text-base" rows={Math.min(7,Math.max(3,secao.campos.length))} value={valorSecao(secao)} onChange={e=>onChange('secao:'+secao.chave,e.target.value)} placeholder="Escreva livremente; o PDF distribui o texto nas linhas desta seção." />
          </label>
          if (campo.tipo === 'marcacao') return <label key={campo.nome} className="flex items-center gap-2 rounded border px-2 py-2 text-sm">
            <input type="checkbox" checked={valorCampo(campo.nome) === 'sim'} onChange={e => alterarCampo(campo.nome, e.target.checked ? 'sim' : '')} />{tituloCampo(campo.nome, modelo)}
          </label>
          const data=dataEmBlocos(campo.nome)
          if(data!==undefined)return data&&<div key={campo.nome} className="min-w-0 text-sm font-semibold">{modelo==='controlados'?'Data':tituloCampo(campo.nome,modelo)}{data}</div>
          const med = campoMedicamento(campo.nome)
          const sugestoesVia=modelo==='controlados'?(pacientesDocumentos.find(p=>p.leito===leitoSelecionado(Number(grupo.slice(4))))?.medicamentos||[]):sugestoes
          const termo=med?buscas[campo.nome]?.toLocaleLowerCase('pt-BR'):''
          const encontrados=termo?catalogoFormulario.filter(nome=>nome.toLocaleLowerCase('pt-BR').includes(termo)):catalogoFormulario
          const formaCampo=modelo==='controlados'&&/^Forma Farmacêutica(?:_[2-6])?$/.test(campo.nome)
          const medicamentoDaVia=formaCampo?valorCampo('Medicamento'+(campo.nome.match(/_[2-6]$/)?.[0]||'')):''
          const formas=formaCampo?formasImpresso(medicamentoDaVia):[]
          return <div key={campo.nome} className="min-w-0"><label className="text-sm font-semibold">{tituloCampo(campo.nome, modelo)}
            {layout.campos.find(item=>item.nome===campo.nome)?.multilinha?<textarea rows={4} className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-base" value={valorCampo(campo.nome)} onChange={e=>alterarCampo(campo.nome,e.target.value)}/>:(<input className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-base" value={valorCampo(campo.nome)} onChange={e => alterarCampo(campo.nome, e.target.value)} list={med?'p6-medicamentos-'+modelo:undefined} />)}
          </label>
          {formaCampo&&formas.length>0&&<label className="mt-1 block text-xs">Selecionar forma farmacêutica<select className="mt-1 w-full rounded border bg-background px-2 py-1" value={formas.includes(valorCampo(campo.nome))?valorCampo(campo.nome):''} onChange={e=>{if(e.target.value)alterarCampo(campo.nome,e.target.value)}}><option value="">Selecione (ou edite acima)</option>{formas.map(forma=><option key={forma}>{forma}</option>)}</select></label>}
          {med && <div className="mt-1 text-xs">
            {sugestoesVia.length>0 && <div className="mb-1 flex flex-wrap gap-1"><span className="w-full font-semibold">Registrados na prescrição:</span>{sugestoesVia.map(nome=><button key={nome} type="button" className="rounded border border-primary/40 bg-primary/5 px-2 py-1 font-medium" onClick={()=>selecionarMedicamento(campo.nome,nome)}>{nome}</button>)}</div>}
            <details className="rounded-md border bg-background p-2"><summary className="cursor-pointer font-semibold">Selecionar {modelo==='antimicrobiano'?'antimicrobiano':'medicação da sedação'} ({catalogoFormulario.length})</summary>
              <input aria-label="Buscar nome da medicação" type="search" className="mt-2 w-full rounded border bg-background px-2 py-1.5 text-sm" value={buscas[campo.nome]||''} onChange={e=>setBuscas(anteriores=>({...anteriores,[campo.nome]:e.target.value}))} placeholder="Buscar pelo nome" />
              <div className="mt-2 flex max-h-48 flex-wrap gap-1 overflow-auto">{encontrados.map(nome=><button key={nome} type="button" className="rounded border border-primary/40 px-2 py-1 text-left" onClick={()=>selecionarMedicamento(campo.nome,nome)}>{nome}</button>)}</div>
            </details>
          </div>}
          </div>
        })}
      </div>
    </details>)}
    </div></details>
    <details className="p6-documento-modo"><summary>Preencher na imagem</summary><section className="min-w-0 space-y-2" aria-label="Documento original editável">
      <div className="flex flex-wrap items-center gap-2"><b className="text-sm">Documento original — clique nos campos para editar</b><div className="ml-auto"><ControleZoom valor={zoom} onChange={setZoom} padrao={100} rotulo="Zoom do documento"/></div></div>
      {(layout.paginas||1)>1&&<div className="flex gap-2" aria-label="Páginas do formulário">{Array.from({length:layout.paginas||1},(_,i)=><button key={i} type="button" className={'rounded-md border px-3 py-1.5 text-sm '+(pagina===i?'bg-primary text-primary-foreground':'')} onClick={()=>setPagina(i)}>Página {i+1}</button>)}</div>}
      {distribuicao.continuacoes.map(({secao})=><p key={secao.chave} role="status" className="text-sm">{secao.titulo}: o texto integral seguirá em continuação no PDF. Você pode continuar editando normalmente.</p>)}
      {distribuicao.erros.map(erro=><p key={erro} role="alert" className="rounded border border-amber-600 bg-amber-50 p-2 text-xs text-amber-900">{erro} O texto completo permanece nos campos ao lado.</p>)}
      <div ref={previewRef} className="max-h-[80vh] overflow-auto rounded border bg-muted p-2">
        <div className="p6-formulario-documento relative shrink-0 bg-white text-black shadow" style={{width:layout.largura*escalaDocumento,height:layout.altura*escalaDocumento}}>
          <img key={imagemModelo} src={imagemModelo} alt={config.titulo+' — modelo original'} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none"/>
          {!oficial&&hospitalEscolhido?.cnes==='2337339'&&cabecalhos.map((c,i)=><div key={'hospital-overlay-'+i} aria-hidden="true" className="pointer-events-none absolute flex items-center overflow-hidden bg-white text-black" style={{left:c.x*escalaDocumento,top:c.y*escalaDocumento,width:c.w*escalaDocumento,height:c.h*escalaDocumento,fontFamily:modelo==='controlados'?'Times New Roman':'Arial',fontWeight:modelo==='controlados'?400:700,fontSize:Math.min(c.size,(c.w-2)/Math.max(1,nomeCabecalho.length*.56))*escalaDocumento,lineHeight:1,justifyContent:modelo==='controlados'?'center':'flex-start',whiteSpace:'nowrap'}}>{nomeCabecalho}</div>)}
          {campos.length>0&&layout.campos.filter(campo=>(campo.pagina||0)===pagina).map((campo,i)=>{
            const secao=modelo==='sumarioAlta'?SECOES_SUMARIO.find(s=>s.campos.includes(campo.nome)):undefined
            if(secao){
              if(campo.nome!==secao.campos[0])return null
              const caixas=layout.campos.filter(c=>secao.campos.includes(c.nome)),x=Math.min(...caixas.map(c=>c.x)),y=Math.min(...caixas.map(c=>c.y)),w=Math.max(...caixas.map(c=>c.x+c.w))-x,h=Math.max(...caixas.map(c=>c.y+c.h))-y
              const entrelinha=caixas.length>1?caixas[1].y-caixas[0].y:17.64
              const inicio=y+(campo.x>x+1?entrelinha:0),altura=h-(inicio-y)
              return <textarea key={secao.chave} aria-label={secao.titulo+' — texto contínuo'} value={valorSecao(secao)} onChange={e=>onChange('secao:'+secao.chave,e.target.value)} className="rounded-none border border-sky-300/50 bg-transparent text-black focus:bg-sky-100/20 focus:outline-sky-600" style={{position:'absolute',left:x*escalaDocumento,top:inicio*escalaDocumento,width:w*escalaDocumento,height:altura*escalaDocumento,resize:'none',boxSizing:'border-box',overflow:'auto'}} ref={el=>{if(el){el.style.setProperty('font-size',Math.min(12.5,entrelinha*.8)*escalaFonte*escalaDocumento+'px','important');el.style.setProperty('font-family','Arial, sans-serif','important');el.style.setProperty('line-height',entrelinha*escalaDocumento+'px','important');el.style.setProperty('padding','0 2px','important');el.style.setProperty('min-height','0','important');el.style.setProperty('height',altura*escalaDocumento+'px','important')}}}/>
            }
            const base=modelo==='sumarioAlta'?12.5:modelo==='controlados'?11.5:11
            if(modelo==='controlados'&&/^(DATA|MES|ANO)[1-6]$/.test(campo.nome)){
              const data=dataEmBlocos(campo.nome,true)
              return data&&<span key={i} className="contents">{data}</span>
            }
            const texto=valorNoDocumento(campo.nome)
            if(dataHospitalarP6(campo.nome))return <DataDocumentoP6 key={i} rotulo={tituloCampo(campo.nome,modelo)+' no documento'} valor={texto} onChange={v=>alterarCampo(campo.nome,v)}
             folha={{modelo,chave:campo.nome,campo,escala:escalaDocumento,fonte:(modelo==='sumarioAlta'?12.5:11)*escalaFonte}}/>
            const larguraTexto=medirTexto(texto)
            let pontos=Math.max(5,Math.min(base,campo.h*.8,larguraTexto?(campo.w-6)/larguraTexto:base))
            if(campo.multilinha&&fonteRef.current)try{pontos=tamanhoMultilinha(texto,fonteRef.current,{width:campo.w,height:campo.h},base)}catch{pontos=5}
            const tamanho=pontos*escalaFonte*escalaDocumento
            const estilo={position:'absolute' as const,left:campo.x*escalaDocumento,top:campo.y*escalaDocumento,width:campo.w*escalaDocumento,height:campo.h*escalaDocumento,boxSizing:'border-box' as const}
            const rotulo=tituloCampo(campo.nome,modelo)+' — campo '+(i+1)
            const ControleTexto = campo.multilinha ? 'textarea' : 'input'
            return campo.tipo==='marcacao'?<input key={i} type="checkbox" aria-label={rotulo} title={rotulo} style={estilo} className="m-0 cursor-pointer accent-sky-600" checked={texto==='sim'} onChange={e=>alterarCampo(campo.nome,e.target.checked?'sim':'')} ref={el=>{if(el){el.style.setProperty('height',campo.h*escalaDocumento+'px','important');el.style.setProperty('min-height','0','important');el.style.setProperty('padding','0','important')}}}/>:<ControleTexto key={i} aria-label={rotulo} title={rotulo} list={campoMedicamento(campo.nome)?'p6-medicamentos-'+modelo:undefined} maxLength={campo.comb} style={{...estilo,resize:'none',...(campo.comb?{letterSpacing:(campo.w/campo.comb-tamanho/escalaDocumento*0.556)*escalaDocumento}:{} )}} className={'m-0 rounded-none border font-sans text-black outline-none focus:z-10 focus:bg-sky-100 '+(campoAtivo===campo.nome?'border-sky-700 bg-sky-100/80':'border-sky-300/50 bg-sky-100/20')} value={texto} onFocus={()=>setCampoAtivo(campo.nome)} onBlur={()=>setCampoAtivo('')} onChange={e=>alterarCampo(campo.nome,e.target.value)} ref={(el:HTMLInputElement|HTMLTextAreaElement|null)=>{if(el){/* Preserva a geometria do PDF diante dos estilos globais do prontuário. */el.style.setProperty('height',campo.h*escalaDocumento+'px','important');el.style.setProperty('max-height','none','important');el.style.setProperty('border-radius','0','important');el.style.setProperty('background',campoAtivo===campo.nome?'rgba(224,242,254,.8)':'rgba(224,242,254,.2)','important');el.style.setProperty('border','1px solid '+(campoAtivo===campo.nome?'rgb(3,105,161)':'rgba(125,211,252,.5)'),'important');el.style.setProperty('color','#000','important');el.style.setProperty('font-family','Arial, sans-serif','important');el.style.setProperty('font-size',tamanho+'px','important');el.style.setProperty('line-height',campo.multilinha?'1.2':'1','important');el.style.setProperty('padding','0 '+(campo.comb?Math.max(0,(campo.w/campo.comb-tamanho/escalaDocumento*0.556)/2):2)*escalaDocumento+'px','important');el.style.setProperty('min-height','0','important')}}}/>
          })}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Nos controlados, nome, leito e medicação são independentes por via. Revise cada paciente e medicamento antes de imprimir. O PDF baixado continua editável.</p>
    </section></details>
    </div>
    {modelo!=='sumarioAlta'&&<datalist id={'p6-medicamentos-'+modelo}>{catalogoFormulario.map(nome=><option key={nome} value={nome}/>)}</datalist>}
    <div className="mt-3 flex flex-wrap gap-2" data-p6-acoes="linha">
      <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" onClick={gerarPdf} disabled={gerando || !campos.length || distribuicao.erros.length>0 || faltantes.length>0} data-p6-acao="documento">{gerando ? 'Gerando…' : 'Gerar PDF editável'}</button>
      {botaoSalvarRascunho}
    </div>
    {outraIdentificacao&&<p role="status" className="mt-2 text-xs text-amber-700">Impressão com identificação diferente do leito de origem: o rascunho não será salvo neste prontuário. Revise a identidade antes de imprimir.</p>}
    {faltantes.length>0&&<p role="status" className="mt-2 text-xs text-amber-700">Obrigatório para gerar: {faltantes.join(' · ')}</p>}
    {avisoSalvamento&&<p role={avisoSalvamento.includes('AINDA NÃO')?'alert':'status'} className={'mt-2 rounded border p-2 text-sm font-bold '+(avisoSalvamento.includes('AINDA NÃO')?'border-red-600 text-red-700':'border-emerald-600 text-emerald-800')}>{avisoSalvamento}</p>}
    {mensagem && <p role="status" className="mt-2 text-xs">{mensagem}</p>}
  </div>
}
