import {cookies} from 'next/headers'
import {Painel} from '@/components/uti/painel'
import {validPremiumCookie} from '@/app/api/premium/route'
import {LoginMedico} from '@/components/uti/login-medico'

export const dynamic='force-dynamic'
export default async function Page(){
 const cookieStore=await cookies()
 const autorizado=validPremiumCookie(cookieStore.get('p6_premium')?.value)
 return autorizado?<Painel/>:<LoginMedico/>
}
