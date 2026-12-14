import type {ProtocoloConduta} from './types'
import {protocolosCardiorrespiratorios} from './cardiorrespiratorio'
import {protocolosRenalEndocrino} from './renal-endocrino'
import {protocolosNeuroTrauma} from './neuro-trauma'
import {protocolosInfeccoes} from './infeccoes'
import {protocolosDigestivoObstetricoHemato} from './digestivo-obstetrico-hemato'
import {protocolosIntoxicacoesPaliativos} from './intoxicacoes-paliativos'

// Importado somente na rota protegida. O catálogo clínico não integra o bundle público.
export const protocolosCondutas:ProtocoloConduta[]=[
  ...protocolosCardiorrespiratorios,...protocolosRenalEndocrino,...protocolosNeuroTrauma,
  ...protocolosInfeccoes,...protocolosDigestivoObstetricoHemato,...protocolosIntoxicacoesPaliativos,
].sort((a,b)=>a.titulo.localeCompare(b.titulo,'pt-BR'))
