import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Painel } from '@/components/uti/painel'
import { rotaSetor, setorP6 } from '@/lib/setores-p6'

export default async function Page({ searchParams }: { searchParams: Promise<{ setor?: string }> }) {
  const { setor: solicitado } = await searchParams
  const setor = setorP6(solicitado)
  if (!setor || solicitado !== setor) {
    const cookie = (await cookies()).get('app_setor_p6')?.value ?? ''
    // cookies() já decodificou o transporte. A parte escapada do nome
    // pertence à chave persistida do painel privado e precisa ficar intacta.
    redirect(rotaSetor('/', setor ?? setorP6(cookie) ?? 'UTI'))
  }
  return <Painel setor={setor} />
}
