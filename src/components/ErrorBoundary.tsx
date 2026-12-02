import {Component} from 'react';
import type {ErrorInfo, ReactNode} from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Erro inesperado na aplicação.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-slate-800 rounded-xl bg-[#121824] p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Algo deu errado</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Ocorreu um erro ao processar os dados da sua sessão ou carteira. Tente recarregar a página.
            </p>
            <button
              type="button"
              onClick={() => this.setState({hasError: false, message: ''})}
              className="px-4 py-2 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
