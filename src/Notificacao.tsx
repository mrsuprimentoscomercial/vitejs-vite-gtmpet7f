import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from 'react';

type TipoAviso = 'sucesso' | 'erro' | 'aviso' | 'info';

type AvisoItem = {
  id: number;
  mensagem: string;
  tipo: TipoAviso;
  expiraEm: number;
};

type ConfigConfirmacao = {
  titulo: string;
  mensagem: string;
  textoConfirmar?: string;
  perigoso?: boolean;
  onConfirmar: () => void | Promise<void>;
};

type NotificacaoContexto = {
  aviso: (mensagem: string, tipo?: TipoAviso) => void;
  confirmar: (config: ConfigConfirmacao) => void;
};

const Contexto = createContext<NotificacaoContexto | null>(null);

const ESTILOS_AVISO: Record<TipoAviso, string> = {
  sucesso: 'bg-emerald-950/95 text-emerald-50 border-emerald-500/40',
  erro: 'bg-red-950/95 text-red-50 border-red-500/40',
  aviso: 'bg-amber-950/95 text-amber-50 border-amber-500/40',
  info: 'bg-slate-900/95 text-white border-blue-400/40',
};

const PONTOS_AVISO: Record<TipoAviso, string> = {
  sucesso: 'bg-emerald-400',
  erro: 'bg-red-400',
  aviso: 'bg-amber-400',
  info: 'bg-blue-400',
};

export function NotificacaoProvider({ children }: { children: React.ReactNode }) {
  const [avisos, setAvisos] = useState<AvisoItem[]>([]);
  const [confirmacao, setConfirmacao] = useState<ConfigConfirmacao | null>(null);
  const [executando, setExecutando] = useState(false);
  const idRef = useRef(1);

  const removerAviso = useCallback((id: number) => {
    setAvisos((prev) => prev.filter((a) => a.id !== id));
  }, []);

  useEffect(() => {
    if (avisos.length === 0) return;
    const intervalId = window.setInterval(() => {
      const agora = Date.now();
      setAvisos((prev) => prev.filter((a) => a.expiraEm > agora));
    }, 250);
    return () => window.clearInterval(intervalId);
  }, [avisos.length]);

  useEffect(() => {
    if (!confirmacao || executando) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmacao(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmacao, executando]);

  const aviso = useCallback((mensagem: string, tipo: TipoAviso = 'info') => {
    const id = idRef.current++;
    const expiraEm = Date.now() + 3500;
    setAvisos((prev) => [...prev.slice(-3), { id, mensagem, tipo, expiraEm }]);
  }, []);

  const confirmar = useCallback((config: ConfigConfirmacao) => {
    setConfirmacao(config);
  }, []);

  const handleConfirmar = async () => {
    if (!confirmacao) return;
    setExecutando(true);
    try {
      await confirmacao.onConfirmar();
    } finally {
      setExecutando(false);
      setConfirmacao(null);
    }
  };

  const valorContexto = useMemo(() => ({ aviso, confirmar }), [aviso, confirmar]);

  return (
    <Contexto.Provider value={valorContexto}>
      {children}

      <div className="fixed top-20 right-4 left-4 sm:left-auto sm:w-96 z-[70] flex flex-col gap-2 pointer-events-none">
        {avisos.map((item) => (
          <div
            key={item.id}
            onClick={() => removerAviso(item.id)}
            className={`pointer-events-auto cursor-pointer border backdrop-blur-md px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 text-xs sm:text-sm font-medium animate-in fade-in slide-in-from-top-2 ${ESTILOS_AVISO[item.tipo]}`}
          >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${PONTOS_AVISO[item.tipo]}`} />
            <span className="flex-1 leading-snug">{item.mensagem}</span>
            <span className="text-[11px] opacity-60 font-bold">✕</span>
          </div>
        ))}
      </div>

      {confirmacao && (
        <div
          onClick={() => !executando && setConfirmacao(null)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[75] flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-sm rounded-2xl border border-gray-200 shadow-2xl p-6 space-y-5 animate-in zoom-in-95"
          >
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-gray-900">{confirmacao.titulo}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{confirmacao.mensagem}</p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={executando}
                onClick={() => setConfirmacao(null)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold text-sm rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={executando}
                onClick={handleConfirmar}
                className={`flex-1 py-3 text-white font-bold text-sm rounded-xl shadow-sm transition-colors disabled:opacity-50 ${
                  confirmacao.perigoso !== false
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {executando ? 'Aguarde...' : confirmacao.textoConfirmar || 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Contexto.Provider>
  );
}

export function useNotificacao() {
  const ctx = useContext(Contexto);
  if (!ctx) {
    throw new Error('useNotificacao deve ser usado dentro de NotificacaoProvider');
  }
  return ctx;
}