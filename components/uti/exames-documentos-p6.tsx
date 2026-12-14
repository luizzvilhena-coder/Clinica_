'use client'
import type {LeitoState} from '@/lib/uti'
import {ultimosExamesDocumentoP6} from '@/lib/exames-documentos-p6'
export function ExamesDocumentosP6({s,campos}:{s:LeitoState;campos?:string[]}){
 const fontes=ultimosExamesDocumentoP6(s).fontes.filter(f=>!campos||campos.includes(f.campo))
 if(!fontes.length)return null
 return <details className="my-2 rounded border p-2 text-xs"><summary>Últimos exames disponíveis — conferir datas</summary><p>São os últimos valores registrados de cada exame, mesmo de dias anteriores. Campos editados manualmente são preservados; preencher um exame não o torna obrigatório nem define indicação clínica.</p><ul>{fontes.map(f=><li key={f.campo}>{f.nome}: {f.valor} · {f.data?f.data.split('-').reverse().join('/'):'data não registrada'}</li>)}</ul></details>
}
