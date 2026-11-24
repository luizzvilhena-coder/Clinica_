'use client'
import {useEffect} from 'react'
import {observarRolagemCards} from '@/lib/rolagem-cards'
export function RolagemCardsSuave(){useEffect(()=>observarRolagemCards(),[]);return null}
