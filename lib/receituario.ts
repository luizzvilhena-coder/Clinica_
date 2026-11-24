import {HOSPITAIS_DOCUMENTOS} from './hospitais-documentos-p6'
export type AutorReceituario={id:string|null;nomeCompleto:string;crmNumero:string;crmUf:string;modo:string}
export type DadosReceituario={paciente:string;prontuario?:string;data:string;hospitalCnes:string;texto:string;autor:AutorReceituario}
export async function chavePacienteReceituario(nome:string,prontuario:string,nascimento:string){const v=[nome,prontuario,nascimento].map(s=>s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()).join('|');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,'0')).join('')}
export function conferirReceituario(v:DadosReceituario){
 if(!v.paciente.trim()||v.paciente.length>200)throw Error('Informe o nome do paciente.')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v.data)||!Number.isFinite(Date.parse(v.data+'T12:00:00Z'))||new Date(v.data+'T12:00:00Z').toISOString().slice(0,10)!==v.data)throw Error('Confira a data do receituário.')
 if(!HOSPITAIS_DOCUMENTOS.some(h=>h.cnes===v.hospitalCnes))throw Error('Selecione o hospital do cabeçalho.')
 if(!v.texto.trim()||v.texto.length>20000)throw Error('Preencha a prescrição (até 20.000 caracteres).')
 if(!v.autor.nomeCompleto.trim()||!v.autor.crmNumero||!v.autor.crmUf)throw Error('Confira a identificação do médico e o CRM/UF.')
 return v
}
