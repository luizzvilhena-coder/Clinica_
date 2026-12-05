'use client'
import type {ComponentProps} from 'react'
import {AvaliacaoBeiraLeito} from './avaliacao-beira-leito'

/** O atalho e o card principal compartilham a mesma abertura e edição. */
export function SuportesIntensivosEditor(props:ComponentProps<typeof AvaliacaoBeiraLeito>){
 return <AvaliacaoBeiraLeito {...props}/>
}
