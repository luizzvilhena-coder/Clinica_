'use client'
// Photo features removed; existing patient records remain untouched.
import type {SectionProps} from './types'
type Tipo='identificacao'|'prescricao'|'controles'|'ventilador'
export function FotoClinica(_props:SectionProps&{tipo:Tipo}){return null}
