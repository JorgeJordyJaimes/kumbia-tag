import { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./Button";

interface Props {
  children: ReactNode;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an unhandled error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full w-full p-6 bg-studio-bg text-slate-200">
          <div className="max-w-md w-full bg-studio-card border border-rose-500/30 rounded-xl p-6 shadow-2xl flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-rose-950/80 border border-rose-500/40 flex items-center justify-center text-rose-400 mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h2 className="text-base font-bold text-white mb-2">
              Error Inesperado en la Vista
            </h2>

            <p className="text-xs text-studio-textMuted mb-4">
              {this.props.fallbackMessage ||
                "Ocurrió un error en el renderizado de este componente. Puedes intentar recargar la vista para continuar."}
            </p>

            {this.state.error && (
              <div className="w-full bg-[#081217] border border-studio-border/50 rounded p-2.5 mb-5 text-[11px] font-mono text-rose-300/80 text-left overflow-x-auto max-h-32">
                {this.state.error.message}
              </div>
            )}

            <div className="flex items-center gap-3 w-full justify-center">
              <Button
                variant="secondary"
                onClick={this.handleReset}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Reintentar
              </Button>
              <Button variant="primary" onClick={this.handleReload}>
                Reiniciar Aplicación
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
