import {headers} from 'next/headers'
import {lerAcesso,type ContextoProfissional} from '@/lib/acesso-assinado'
import {IdentidadeProfissional} from '@/components/uti/identidade-profissional'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import {TextoMaiusculoAutomaticoP6} from '@/components/uti/texto-maiusculo-automatico-p6'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'Painel UTI - 10 Leitos',
  description: 'Painel interativo de UTI para evolução, prescrição e problemas ativos de 10 leitos.',
  generator: 'v0.app',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Painel UTI', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0b625c',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const h=await headers()
  const agente=h.get('user-agent')||''
  const celular=/iPhone|iPod|Windows Phone/i.test(agente)||(/Android/i.test(agente)&&/Mobile/i.test(agente)&&!/Tablet/i.test(agente))
  const c=await lerAcesso<ContextoProfissional>(h.get('x-clinica-contexto')||undefined,'contexto-rota')
  const identidade=c?{modo:c.modo,administrador:c.administrador===true,perfil:c.autor,profissional:c.autor?.nomeProfissional||c.nomeLegado||''}:null
  return (
    <html lang="pt-BR" data-p6-celular={celular||undefined} className={`light ${inter.variable}`}>
      <body className="font-sans antialiased">
        <TextoMaiusculoAutomaticoP6 />
        <IdentidadeProfissional inicial={identidade}/>
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}


