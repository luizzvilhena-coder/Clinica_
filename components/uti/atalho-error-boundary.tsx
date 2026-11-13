'use client'

import {Component,type ErrorInfo,type ReactNode} from 'react'

type Props={nome:string;onClose:()=>void;children:ReactNode}
type State={erro:Error|null}

/** Impede que dados incompletos derrubem todo o painel; nada é modificado no prontuário. */
export class AtalhoErrorBoundary extends Component<Props,State>{
  state:State={erro:null}
  static getDerivedStateFromError(erro:Error):State{return {erro}}
  componentDidCatch(erro:Error,informacoes:ErrorInfo){
    console.error('[P6] Falha ao renderizar '+this.props.nome,erro,informacoes.componentStack)
  }
  render(){
    if(!this.state.erro)return this.props.children
    return <div role="alert" className="fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[12000] mx-auto max-w-lg rounded-lg border-2 border-destructive bg-card p-3 text-sm text-foreground shadow-2xl">
      <strong>Falha ao abrir {this.props.nome}</strong>
      <p className="mt-1 text-xs text-muted-foreground">A janela encontrou um erro de exibição. Outros leitos e tópicos permanecem disponíveis; os dados clínicos não foram apagados.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="rounded-md border border-primary px-3 py-2 text-xs font-bold text-primary" onClick={()=>this.setState({erro:null})}>Tentar novamente</button>
        <button type="button" className="rounded-md border px-3 py-2 text-xs font-bold" onClick={this.props.onClose}>Fechar</button>
      </div>
    </div>
  }
}
