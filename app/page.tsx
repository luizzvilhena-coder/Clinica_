import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Painel } from '@/components/uti/painel'
import { rotaSetor, setorP6 } from '@/lib/setores-p6'

export default async function Page({ searchParams }: { searchParams: Promise<{ setor?: string }> }) {
  const { setor: solicitado } = await searchParams
  const setor = setorP6(solicitado)
  if (!setor || solicitado !== setor) {
    const cookie = (await cookies()).get('app_setor_p6')?.value ?? ''
    let preferido = setor ?? setorP6(cookie) ?? 'UTI'
    try { preferido = setor ?? setorP6(decodeURIComponent(cookie)) ?? preferido } catch {}
    redirect(rotaSetor('/', preferido))
  }
  return <Painel setor={setor} />
}
