import React, { useState, useRef, useEffect } from 'react';
import { useNotificacao } from './Notificacao';
import {
  PERFIL_PADRAO,
  obterTemaCor,
  type PerfilUsuario,
} from './configUsuario';

interface OrcamentoProps {
  perfilUsuario?: PerfilUsuario;
  onSalvarLead?: (dados: any) => void | Promise<void>;
  onVoltar?: () => void;
}

const comprimirImagemRef = (file: File, aoCarregar: (base64: string) => void) => {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const max = 800;
      const scale = Math.min(max / img.width, max / img.height, 1);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      aoCarregar(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = ev.target?.result as string;
  };
  reader.readAsDataURL(file);
};

const limparCampoDecimal = (val: string) => {
  let limpo = val.replace(/[^0-9.,]/g, '');
  if (/^0[0-9]/.test(limpo)) {
    limpo = limpo.replace(/^0+/, '') || '0';
  }
  const matchSep = limpo.match(/[.,]/);
  if (!matchSep || matchSep.index === undefined) return limpo;
  const idx = matchSep.index;
  const antes = limpo.slice(0, idx);
  const sep = limpo[idx];
  const depois = limpo.slice(idx + 1).replace(/[.,]/g, '').slice(0, 2);
  return `${antes}${sep}${depois}`;
};

const parseDecimal = (val: string) => {
  if (!val) return 0;
  const num = parseFloat(val.replace(',', '.'));
  return isNaN(num) ? 0 : num;
};

export default function OrcamentoRapido({
  perfilUsuario,
  onSalvarLead,
  onVoltar,
}: OrcamentoProps) {
  const { aviso } = useNotificacao();

  const perfil: PerfilUsuario = perfilUsuario || {
    id: '',
    email: '',
    ...PERFIL_PADRAO,
  };
  const temaEst1 = obterTemaCor(perfil.estudio1Cor);
  const temaEst2 = obterTemaCor(perfil.estudio2Cor);
  const pctSinal = perfil.sinalPorcentagem ?? 30;

  // Dados do Lead
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [semInstagram, setSemInstagram] = useState(false);
  const [descricao, setDescricao] = useState('');
  const [fotoRef, setFotoRef] = useState<string | null>(null);

  // Precificação
  const [tipoCobranca, setTipoCobranca] = useState<'hora' | 'fixo'>('fixo');
  const [horasEstInput, setHorasEstInput] = useState('2');
  const [valorHoraInput, setValorHoraInput] = useState('200');
  const [valorFixoInput, setValorFixoInput] = useState('250');
  const [estudioSlot, setEstudioSlot] = useState<1 | 2>(1);
  const [temSinal, setTemSinal] = useState<boolean>(perfil.usarSinal);
  const [salvando, setSalvando] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTemSinal(perfil.usarSinal);
  }, [perfil.usarSinal]);

  const horasEst = parseDecimal(horasEstInput);
  const valorHora = parseDecimal(valorHoraInput);
  const valorFixo = parseDecimal(valorFixoInput);

  const valorTotal = tipoCobranca === 'hora' ? horasEst * valorHora : valorFixo;
  const valorSinal = temSinal ? valorTotal * (pctSinal / 100) : 0;

  const lerArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) comprimirImagemRef(file, setFotoRef);
  };

  const salvarComoLead = async (aprovadoParaAgenda: boolean) => {
    if (!nome.trim() || !whatsapp.trim()) {
      aviso('Por favor, preencha o Nome e o WhatsApp para poder salvar.', 'aviso');
      return;
    }

    const instaLimpo = instagram.trim().replace(/^@+/, '');
    const instagramFinal = semInstagram || !instaLimpo ? '-' : `@${instaLimpo}`;
    const nomeEstudioEscolhido =
      estudioSlot === 1 ? perfil.estudio1Nome : perfil.estudio2Nome;

    if (onSalvarLead) {
      setSalvando(true);
      try {
        await onSalvarLead({
          nome: nome.trim(),
          whatsapp: whatsapp.trim(),
          instagram: instagramFinal,
          semInstagram,
          valor: valorTotal,
          estudio: nomeEstudioEscolhido,
          descricao: descricao.trim() || 'Flash / Tattoo',
          fotoRef,
          aprovadoComSinal: aprovadoParaAgenda,
          comSinal: temSinal,
        });
      } finally {
        setSalvando(false);
      }
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 mt-4 pb-8">
      <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-6">
        <div className="flex items-center gap-4">
          {onVoltar && (
            <button
              type="button"
              onClick={onVoltar}
              className="flex items-center justify-center w-11 h-11 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 hover:text-blue-800 transition-colors shadow-xs font-bold text-xl"
              title="Voltar"
            >
              ←
            </button>
          )}
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Orçamento Rápido</h2>
            <p className="text-sm text-gray-500">Calculadora High-End e Captação de Leads</p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* PASSO 1: BRIEFING */}
        <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs">
              1
            </span>
            O Briefing (Lead)
          </h3>

          <div className="space-y-4">
            <input
              type="text"
              placeholder="Nome do Cliente *"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full p-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="tel"
                placeholder="WhatsApp *"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full p-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />

              <div className="flex items-center gap-2">
                <div
                  className={`flex-1 flex items-center border rounded-lg overflow-hidden transition-all ${
                    semInstagram
                      ? 'bg-gray-100 border-gray-200 opacity-60'
                      : 'bg-white border-gray-300 focus-within:ring-2 focus-within:ring-blue-500'
                  }`}
                >
                  <span className="pl-3 pr-2 py-3 text-gray-500 font-bold text-sm select-none bg-gray-100 border-r border-gray-200">
                    @
                  </span>
                  <input
                    type="text"
                    disabled={semInstagram}
                    placeholder={semInstagram ? 'Sem Instagram' : 'instagram'}
                    value={semInstagram ? '' : instagram}
                    onChange={(e) => setInstagram(e.target.value.replace(/^@+/, ''))}
                    className="w-full p-3 bg-transparent outline-none text-sm disabled:cursor-not-allowed"
                  />
                </div>

                <label
                  className={`inline-flex items-center gap-1.5 px-3 py-3 rounded-lg border text-xs font-bold cursor-pointer select-none shrink-0 transition-colors ${
                    semInstagram
                      ? 'bg-gray-800 text-white border-gray-800'
                      : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'
                  }`}
                  title="Marcar caso o cliente não tenha Instagram"
                >
                  <input
                    type="checkbox"
                    checked={semInstagram}
                    onChange={(e) => {
                      const marcado = e.target.checked;
                      setSemInstagram(marcado);
                      if (marcado) setInstagram('');
                    }}
                    className="w-3.5 h-3.5 accent-blue-600 rounded"
                  />
                  <span>Não tem</span>
                </label>
              </div>
            </div>

            <textarea
              placeholder="O que o cliente quer tatuar? (Região, estilo, tamanho...)"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={3}
              className="w-full p-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm"
            />

            <div
              className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:bg-gray-100 transition-colors cursor-pointer bg-white/60"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={lerArquivo}
              />
              {fotoRef ? (
                <img
                  src={fotoRef}
                  alt="Referência"
                  className="h-32 mx-auto object-contain rounded"
                />
              ) : (
                <p className="text-sm font-semibold text-gray-500 py-2">
                  + Anexar Referência Visual
                </p>
              )}
            </div>
          </div>
        </div>

        {/* PASSO 2: CALCULADORA */}
        <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs">
              2
            </span>
            Precificação
          </h3>

          <div className="flex gap-2 bg-gray-200 p-1 rounded-lg mb-4">
            <button
              type="button"
              onClick={() => setTipoCobranca('fixo')}
              className={`flex-1 py-2 rounded-md font-bold text-sm transition-all ${
                tipoCobranca === 'fixo'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Preço Fixo (Flash)
            </button>
            <button
              type="button"
              onClick={() => setTipoCobranca('hora')}
              className={`flex-1 py-2 rounded-md font-bold text-sm transition-all ${
                tipoCobranca === 'hora'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Por Hora
            </button>
          </div>

          {tipoCobranca === 'hora' ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Horas Estimadas
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex: 2"
                  value={horasEstInput}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setHorasEstInput(limparCampoDecimal(e.target.value))}
                  className="w-full p-3 bg-white font-bold border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Valor da Hora (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={valorHoraInput}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setValorHoraInput(limparCampoDecimal(e.target.value))}
                  className="w-full p-3 bg-white font-bold border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-gray-600">
                  Valor Fechado (R$)
                </label>
                <button
                  type="button"
                  onClick={() => setValorFixoInput('250')}
                  className="text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-0.5 rounded-full transition-colors"
                >
                  Padrão Flash 50min: R$ 250
                </button>
              </div>
              <input
                type="text"
                inputMode="decimal"
                placeholder="250,00"
                value={valorFixoInput}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setValorFixoInput(limparCampoDecimal(e.target.value))}
                className="w-full p-3 bg-white text-xl font-bold border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[11px] text-gray-500">
                Valor base configurado em <strong>R$ 250,00</strong> (Flash de até 50 min). Digite livremente para alterar.
              </p>
            </div>
          )}
        </div>

        {/* PASSO 3: CHECKOUT COM INTERRUPTOR SINAL ON/OFF */}
        <div className="border border-green-200 rounded-xl p-5 bg-white shadow-md relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-bl-xl border-b border-l border-green-200">
            Resumo Final
          </div>

          <div className="mb-6 mt-2">
            <p className="text-gray-500 text-sm font-semibold mb-1">Valor do Procedimento</p>
            <p className="text-4xl font-black text-gray-800">R$ {valorTotal.toFixed(2)}</p>

            {/* INTERRUPTOR RÁPIDO SINAL ON/OFF */}
            <div
              className={`mt-4 p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                temSinal
                  ? 'bg-amber-50/80 border-amber-200'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <div>
                <p className="text-xs font-bold text-gray-800">
                  {temSinal
                    ? `Sinal para agendar (${pctSinal}%): R$ ${valorSinal.toFixed(2)}`
                    : 'Sem cobrança de sinal antecipado'}
                </p>
                <p className="text-[11px] text-gray-500">
                  {temSinal
                    ? `Restante no dia: R$ ${Math.max(0, valorTotal - valorSinal).toFixed(2)}`
                    : 'Pagamento integral no dia da sessão'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={temSinal}
                onClick={() => setTemSinal((prev) => !prev)}
                className={`relative inline-flex items-center w-14 h-7 rounded-full transition-colors duration-300 shrink-0 ${
                  temSinal ? 'bg-amber-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`absolute left-1.5 text-[9px] font-bold tracking-wider transition-opacity ${
                    temSinal ? 'text-white/90 opacity-100' : 'opacity-0'
                  }`}
                >
                  ON
                </span>
                <span
                  className={`absolute right-1.5 text-[9px] font-bold tracking-wider transition-opacity ${
                    !temSinal ? 'text-gray-600 opacity-100' : 'opacity-0'
                  }`}
                >
                  OFF
                </span>
                <span
                  className={`inline-block w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                    temSinal ? 'translate-x-8' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Onde será realizado?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEstudioSlot(1)}
                className={`flex-1 py-3 px-3 rounded-lg font-bold text-sm border-2 transition-all flex items-center justify-center gap-2 ${
                  estudioSlot === 1
                    ? temaEst1.botaoAtivo
                    : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${temaEst1.bolinha}`} />
                <span>{perfil.estudio1Nome}</span>
              </button>
              <button
                type="button"
                onClick={() => setEstudioSlot(2)}
                className={`flex-1 py-3 px-3 rounded-lg font-bold text-sm border-2 transition-all flex items-center justify-center gap-2 ${
                  estudioSlot === 2
                    ? temaEst2.botaoAtivo
                    : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${temaEst2.bolinha}`} />
                <span>{perfil.estudio2Nome}</span>
              </button>
            </div>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={salvando}
                onClick={() => salvarComoLead(true)}
                className="py-4 bg-green-600 text-white font-bold rounded-xl shadow-md hover:bg-green-700 transition-all text-sm disabled:opacity-50"
              >
                {salvando ? 'Salvando...' : 'Aprovar e Agendar'}
              </button>
              <button
                type="button"
                disabled={salvando}
                onClick={() => salvarComoLead(false)}
                className="py-4 bg-gray-100 text-gray-700 font-bold rounded-xl border border-gray-200 hover:bg-gray-200 transition-colors text-sm disabled:opacity-50"
              >
                Cliente vai pensar (Salvar)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}