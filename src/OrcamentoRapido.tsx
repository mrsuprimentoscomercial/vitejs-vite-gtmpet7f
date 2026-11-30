import React, { useState, useRef } from 'react';
import { useNotificacao } from './Notificacao';

interface OrcamentoProps {
  onSalvarLead?: (dados: any) => void;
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

export default function OrcamentoRapido({ onSalvarLead, onVoltar }: OrcamentoProps) {
  const { aviso } = useNotificacao();

  // Dados do Lead
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [descricao, setDescricao] = useState('');
  const [fotoRef, setFotoRef] = useState<string | null>(null);

  // Finanças
  const [tipoCobranca, setTipoCobranca] = useState<'hora' | 'fixo'>('hora');
  const [horasEst, setHorasEst] = useState(2);
  const [valorHora, setValorHora] = useState(200);
  const [valorFixo, setValorFixo] = useState(400);
  const [estudio, setEstudio] = useState<'Baiersart' | 'Red Fox'>('Baiersart');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const valorTotal = tipoCobranca === 'hora' ? horasEst * valorHora : valorFixo;
  const valorSinal = valorTotal * 0.3;

  const lerArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) comprimirImagemRef(file, setFotoRef);
  };

  const salvarComoLead = (aprovadoComSinal: boolean) => {
    if (!nome.trim() || !whatsapp.trim()) {
      aviso('Por favor, preencha o Nome e o WhatsApp para poder salvar.', 'aviso');
      return;
    }
    if (onSalvarLead) {
      onSalvarLead({
        nome: nome.trim(),
        whatsapp: whatsapp.trim(),
        instagram: instagram.trim(),
        valor: valorTotal,
        estudio,
        descricao: descricao.trim() || 'Orçamento S/ Descrição',
        aprovadoComSinal
      });
      aviso(`Lead ${nome.trim()} salvo com sucesso na aba Clientes!`, 'sucesso');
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
              <input
                type="text"
                placeholder="@instagram"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="w-full p-3 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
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
              onClick={() => setTipoCobranca('hora')}
              className={`flex-1 py-2 rounded-md font-bold text-sm transition-all ${
                tipoCobranca === 'hora'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Por Hora
            </button>
            <button
              type="button"
              onClick={() => setTipoCobranca('fixo')}
              className={`flex-1 py-2 rounded-md font-bold text-sm transition-all ${
                tipoCobranca === 'fixo'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Preço Fixo
            </button>
          </div>

          {tipoCobranca === 'hora' ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Horas Estimadas
                </label>
                <input
                  type="number"
                  min={0}
                  value={horasEst}
                  onChange={(e) => setHorasEst(Number(e.target.value))}
                  className="w-full p-3 bg-white font-bold border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Valor da Hora (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  value={valorHora}
                  onChange={(e) => setValorHora(Number(e.target.value))}
                  className="w-full p-3 bg-white font-bold border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Valor Fechado (R$)
              </label>
              <input
                type="number"
                min={0}
                value={valorFixo}
                onChange={(e) => setValorFixo(Number(e.target.value))}
                className="w-full p-3 bg-white text-xl font-bold border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        {/* PASSO 3: CHECKOUT */}
        <div className="border border-green-200 rounded-xl p-5 bg-white shadow-md relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-bl-xl border-b border-l border-green-200">
            Resumo Final
          </div>

          <div className="mb-6 mt-2">
            <p className="text-gray-500 text-sm font-semibold mb-1">Valor do Procedimento</p>
            <p className="text-4xl font-black text-gray-800">R$ {valorTotal.toFixed(2)}</p>
            <div className="mt-2 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
              <p className="text-xs font-bold text-amber-800">
                Sinal para agendar (30%): R$ {valorSinal.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Onde será realizado?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEstudio('Baiersart')}
                className={`flex-1 py-3 rounded-lg font-bold text-sm border-2 transition-all ${
                  estudio === 'Baiersart'
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}
              >
                Baiersart
              </button>
              <button
                type="button"
                onClick={() => setEstudio('Red Fox')}
                className={`flex-1 py-3 rounded-lg font-bold text-sm border-2 transition-all ${
                  estudio === 'Red Fox'
                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                    : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                }`}
              >
                Red Fox
              </button>
            </div>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => salvarComoLead(true)}
                className="py-4 bg-green-600 text-white font-bold rounded-xl shadow-md hover:bg-green-700 transition-all text-sm"
              >
                Aprovar e Agendar
              </button>
              <button
                type="button"
                onClick={() => salvarComoLead(false)}
                className="py-4 bg-gray-100 text-gray-700 font-bold rounded-xl border border-gray-200 hover:bg-gray-200 transition-colors text-sm"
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