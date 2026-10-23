'use client'

import { useEffect, useState } from 'react'
import { PDFCheckBox, PDFDocument, PDFTextField, StandardFonts } from 'pdf-lib'

export type ModeloHospitalar = 'antimicrobiano' | 'controlados' | 'sumarioAlta'
type Campo = { nome: string; tipo: 'texto' | 'marcacao' }
type SecaoSumario = { chave: string; titulo: string; campos: string[] }
type Props = {
  modelo: ModeloHospitalar
  nomePaciente: string
  idadePaciente: string
  dataHoje: string
  dataAdmissao: string
  setor: string
  sugestoes: string[]
  catalogo: readonly string[]
  valores: Record<string, string>
  onChange: (nome: string, valor: string) => void
  onSave: () => void
  salvando: boolean
  avisoSalvamento: string
}

const MODELOS: Record<ModeloHospitalar, { titulo: string; arquivo: string; nomes: string[] }> = {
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
  if (modelo === 'sumarioAlta') {
    if (/^[1-5]$/.test(nome)) return `História clínica — linha ${nome}`
    if (nome === 'fill_32') return 'Data da internação'
    if (nome === 'fill_33') return 'Data da alta'
    if (nome === 'fill_34') return 'Data do preenchimento'
  }
  if (modelo === 'antimicrobiano') {
    if (/^Dia\d+$/.test(nome)) return `Dia ${nome.slice(3)}`
    if (/^Qte\d+$/.test(nome)) return `Quantidade ${nome.slice(3)}`
  }
  return nome.replace(/_\d+$/, '').replace(/_/g, ' ')
}

function grupoCampo(nome: string, modelo: ModeloHospitalar) {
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
  const nomes = new Set(MODELOS[modelo].nomes)
  return pdf.getForm().getFields().filter(field => !nomes.has(field.getName()) && !/^FUNDO\d*$/.test(field.getName())).flatMap((field): Campo[] => {
    if (field instanceof PDFTextField) return [{ nome: field.getName(), tipo: 'texto' }]
    if (field instanceof PDFCheckBox) return [{ nome: field.getName(), tipo: 'marcacao' }]
    return []
  })
}

function valoresAutomaticos(modelo: ModeloHospitalar, idade: string, data: string, admissao: string, setor: string): Record<string,string> {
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
  const necessario = texto ? larguraTexto(texto) : 0
  return Math.max(5, Math.min(base, necessario ? espaco/necessario : base))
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

export function FormularioHospitalarP6({ modelo, nomePaciente, idadePaciente, dataHoje, dataAdmissao, setor, sugestoes, catalogo, valores, onChange, onSave, salvando, avisoSalvamento }: Props) {
  const config = MODELOS[modelo]
  const [campos, setCampos] = useState<Campo[]>([])
  const [mensagem, setMensagem] = useState('')
  const [gerando, setGerando] = useState(false)
  const [buscas, setBuscas] = useState<Record<string,string>>({})
  const automaticos = valoresAutomaticos(modelo, idadePaciente, dataHoje, dataAdmissao, setor)
  const valorCampo=(nome:string)=>Object.prototype.hasOwnProperty.call(valores,nome)?valores[nome]:automaticos[nome]||''
  const campoMedicamento=(nome:string)=>modelo==='antimicrobiano'?nome==='Medicamento':modelo==='controlados'&&/^Medicamento(?:_[2-6])?$/.test(nome)
  const valorSecao=(secao:SecaoSumario)=>Object.prototype.hasOwnProperty.call(valores,'secao:'+secao.chave)
    ? valores['secao:'+secao.chave]
    : secao.campos.map(nome=>valores[nome]||'').filter(Boolean).join('\n')

  useEffect(() => {
    let ativo = true
    setCampos([])
    setMensagem('Carregando campos do formulário…')
    fetch(config.arquivo).then(async resposta => {
      if (!resposta.ok) throw new Error(`O modelo PDF não foi encontrado (${resposta.status}).`)
      const pdf = await PDFDocument.load(await resposta.arrayBuffer())
      if (ativo) {
        setCampos(camposEditaveis(pdf, modelo))
        setMensagem('')
      }
    }).catch(erro => { if (ativo) setMensagem(erro instanceof Error ? erro.message : 'Não foi possível abrir o modelo PDF.') })
    return () => { ativo = false }
  }, [config.arquivo, modelo])

  async function gerarPdf() {
    if (!nomePaciente.trim()) { setMensagem('Preencha o nome completo em Identificação antes de gerar o PDF.'); return }
    setGerando(true)
    setMensagem('')
    try {
      const resposta = await fetch(config.arquivo)
      if (!resposta.ok) throw new Error('Não foi possível carregar o modelo PDF.')
      const pdf = await PDFDocument.load(await resposta.arrayBuffer())
      const form = pdf.getForm()
      const fonte = await pdf.embedFont(StandardFonts.Helvetica)
      const distribuido = modelo === 'sumarioAlta' ? Object.assign({}, ...SECOES_SUMARIO.map(secao=>distribuirSecao(secao,valorSecao(secao),secao.campos.map(nome=>form.getTextField(nome)),texto=>fonte.widthOfTextAtSize(texto,12.5)))) as Record<string,string> : {}
      const valorPdf = (nome:string)=>Object.prototype.hasOwnProperty.call(distribuido,nome)?distribuido[nome]:valorCampo(nome)
      for (const nome of config.nomes) form.getTextField(nome).setText(nomePaciente.trim())
      for (const campo of camposEditaveis(pdf, modelo)) {
        const valor = valorPdf(campo.nome)
        if (campo.tipo === 'texto') {
          const texto = form.getTextField(campo.nome)
          if (modelo === 'sumarioAlta' && /^fill_3[234]$/.test(campo.nome)) texto.setMaxLength(10)
          texto.setText(valor)
        }
        else if (valor === 'sim') form.getCheckBox(campo.nome).check()
      }
      const tamanhoBase = modelo === 'sumarioAlta' ? 12.5 : modelo === 'controlados' ? 11.5 : 11
      for (const field of form.getFields()) {
        if (!(field instanceof PDFTextField) || /^FUNDO\d*$/.test(field.getName())) continue
        const texto = config.nomes.includes(field.getName()) ? nomePaciente.trim() : valorPdf(field.getName())
        // Alguns campos do PDF original não possuem operador Tf na aparência.
        field.acroField.setDefaultAppearance('/Helv 10 Tf 0 g')
        field.setFontSize(tamanhoCampo(field,texto,tamanhoBase,textoAtual=>fonte.widthOfTextAtSize(textoAtual,1)))
      }
      form.updateFieldAppearances(fonte)
      const bytes = await pdf.save()
      const arquivo = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })
      const url = URL.createObjectURL(arquivo)
      const link = document.createElement('a')
      link.href = url
      link.download = `${modelo === 'sumarioAlta' ? 'sumario-de-alta' : modelo}-${nomePaciente.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setMensagem('PDF editável gerado. Os campos que você preencheu também aparecem no arquivo.')
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : 'Erro ao gerar PDF.')
    } finally {
      setGerando(false)
    }
  }

  const grupos = campos.reduce<Record<string, Campo[]>>((resultado, campo) => {
    const grupo = grupoCampo(campo.nome, modelo)
    ;(resultado[grupo] ||= []).push(campo)
    return resultado
  }, {})

  return <div className="mt-3 rounded-lg border border-primary/30 p-3">
    <h3 className="text-sm font-bold">{config.titulo} — HUMBERTO MARADEI PEREIRIA</h3>
    <p className="mt-1 text-sm text-muted-foreground">Nome, datas e demais dados disponíveis do leito aparecem automaticamente. Você pode editar os campos antes de gerar o PDF. O modelo de controlados é um único documento com seis vias.</p>
    <label className="mt-3 block text-xs font-semibold">Nome completo do paciente
      <input className="mt-1 w-full rounded-md border bg-muted px-2 py-2 text-base" value={nomePaciente} readOnly placeholder="Preencha em Identificação" />
    </label>
    {Object.entries(grupos).map(([grupo, itens], indice) => <details key={grupo} open={indice === 0} className="mt-2 rounded-md border bg-background p-2">
      <summary className="cursor-pointer text-sm font-semibold">{grupo} · {itens.length} campos</summary>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {itens.map(campo => {
          const secao = modelo === 'sumarioAlta' ? SECOES_SUMARIO.find(item=>item.campos.includes(campo.nome)) : undefined
          if (secao && campo.nome !== secao.campos[0]) return null
          if (secao) return <label key={secao.chave} className="text-sm font-semibold sm:col-span-2">{secao.titulo}
            <textarea className="mt-1 w-full resize-y rounded-md border bg-background px-2 py-2 text-base" rows={Math.min(7,Math.max(3,secao.campos.length))} value={valorSecao(secao)} onChange={e=>onChange('secao:'+secao.chave,e.target.value)} placeholder="Escreva livremente; o PDF distribui o texto nas linhas desta seção." />
          </label>
          if (campo.tipo === 'marcacao') return <label key={campo.nome} className="flex items-center gap-2 rounded border px-2 py-2 text-sm">
            <input type="checkbox" checked={valorCampo(campo.nome) === 'sim'} onChange={e => onChange(campo.nome, e.target.checked ? 'sim' : '')} />{tituloCampo(campo.nome, modelo)}
          </label>
          const med = campoMedicamento(campo.nome)
          const encontrados = catalogo.filter(nome=>nome.toLocaleLowerCase('pt-BR').includes((buscas[campo.nome]||'').toLocaleLowerCase('pt-BR')))
          return <div key={campo.nome} className="min-w-0"><label className="text-sm font-semibold">{tituloCampo(campo.nome, modelo)}
            <input className="mt-1 w-full rounded-md border bg-background px-2 py-2 text-base" value={valorCampo(campo.nome)} onChange={e => onChange(campo.nome, e.target.value)} list={med?'p6-medicamentos-'+modelo:undefined} />
          </label>
          {med && <div className="mt-1 text-xs">
            {sugestoes.length>0 && <div className="mb-1 flex flex-wrap gap-1"><span className="w-full font-semibold">Registrados na prescrição:</span>{sugestoes.map(nome=><button key={nome} type="button" className="rounded border border-primary/40 bg-primary/5 px-2 py-1 font-medium" onClick={()=>onChange(campo.nome,nome)}>{nome}</button>)}</div>}
            <details className="rounded-md border bg-background p-2"><summary className="cursor-pointer font-semibold">Selecionar {modelo==='antimicrobiano'?'antimicrobiano':'medicação da sedação'} ({catalogo.length})</summary>
              <input aria-label="Buscar nome da medicação" type="search" className="mt-2 w-full rounded border bg-background px-2 py-1.5 text-sm" value={buscas[campo.nome]||''} onChange={e=>setBuscas(anteriores=>({...anteriores,[campo.nome]:e.target.value}))} placeholder="Buscar pelo nome" />
              <div className="mt-2 flex max-h-48 flex-wrap gap-1 overflow-auto">{encontrados.map(nome=><button key={nome} type="button" className="rounded border border-primary/40 px-2 py-1 text-left" onClick={()=>onChange(campo.nome,nome)}>{nome}</button>)}</div>
            </details>
          </div>}
          </div>
        })}
      </div>
    </details>)}
    {modelo!=='sumarioAlta'&&<datalist id={'p6-medicamentos-'+modelo}>{catalogo.map(nome=><option key={nome} value={nome}/>)}</datalist>}
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className="rounded-md border-2 border-[#056579] bg-[#056579] px-4 py-2 text-sm font-extrabold text-white shadow-md disabled:opacity-50" onClick={onSave} disabled={!campos.length||salvando}>{salvando?'SALVANDO...':'💾 SALVAR RASCUNHO NO BANCO'}</button>
      <button type="button" className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" onClick={gerarPdf} disabled={gerando || !campos.length}>{gerando ? 'Gerando…' : 'Gerar PDF editável'}</button>
    </div>
    {avisoSalvamento&&<p role={avisoSalvamento.includes('AINDA NÃO')?'alert':'status'} className={'mt-2 rounded border p-2 text-sm font-bold '+(avisoSalvamento.includes('AINDA NÃO')?'border-red-600 text-red-700':'border-emerald-600 text-emerald-800')}>{avisoSalvamento}</p>}
    {mensagem && <p role="status" className="mt-2 text-xs">{mensagem}</p>}
  </div>
}
