import React, { useState, useRef } from 'react';
import { supabase } from './supabaseClient';

const comprimirFotoRef = (file: File, aoCarregar: (base64: string) => void) => {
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

export default function FormOrcamentoPublico() {
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [regiao, setRegiao] = useState('');
  const [ideia, setIdeia] = useState('');
  const [fotoRef, setFotoRef] = useState<string | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) comprimirFotoRef(file, setFotoRef);
  };

  const enviarBriefing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !whatsapp.trim() || !ideia.trim()) {
      setErro('Preencha seu nome, WhatsApp e a ideia da tattoo.');
      return;
    }

    setEnviando(true);
    setErro('');

    try {
      const descricaoCompleta = regiao.trim()
        ? `${ideia.trim()} (${regiao.trim()})`
        : ideia.trim();

      const { error } = await supabase.from('clientes').insert({
        nome: nome.trim(),
        cpf: '-',
        nascimento: '-',
        tipo_sanguineo: 'Não informado',
        instagram: instagram.trim() || '@lead',
        telefone: whatsapp.trim(),
        email: '-',
        cidade: 'Curitiba/PR',
        regiao_corpo: regiao.trim() || '',
        descricao_procedimento: ideia.trim(),
        status: 'Orçamento Aberto',
        tipo: 'novo',
        orcamento_pendente: {
          valor: 0,
          estudio: 'Baiersart',
          descricao: descricaoCompleta,
          data: new Date().toLocaleDateString('pt-BR'),
          fotoRef: fotoRef || undefined
        },
        alertas_saude: [],
        respostas_resumo: [],
        assinatura_tipo: 'Pendente de preenchimento'
      });

      if (error) {
        setErro('Não foi possível enviar agora. Tente novamente em instantes.');
      } else {
        setEnviado(true);
      }
    } catch {
      setErro('Erro de conexão. Verifique sua internet e tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  if (enviado) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans antialiased">
        <div className="bg-white w-full max-w-md rounded-2xl border border-green-200 shadow-lg p-7 text-center space-y-5 animate-in zoom-in-95">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center font-black text-2xl mx-auto">
            ✓
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-gray-800">Pedido Recebido!</h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              Valeu, <strong>{nome.split(' ')[0]}</strong>! Já recebemos sua ideia aqui no estúdio{' '}
              <strong>BaiersArt</strong>. Em breve te chamamos no WhatsApp com o orçamento.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNome('');
              setWhatsapp('');
              setInstagram('');
              setRegiao('');
              setIdeia('');
              setFotoRef(null);
              setEnviado(false);
            }}
            className="w-full py-3 bg-gray-100 text-gray-700 font-bold text-sm rounded-xl hover:bg-gray-200 transition-colors"
          >
            Enviar outra ideia
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans antialiased">
      <div className="bg-white w-full max-w-md rounded-2xl border border-gray-200 shadow-lg p-6 sm:p-7 space-y-6 animate-in fade-in zoom-in-95">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center font-black text-xl mx-auto shadow-xs">
            BA
          </div>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Pedir Orçamento</h1>
          <p className="text-xs text-gray-500">
            Preencha rapidinho sua ideia e te respondemos no WhatsApp em ate 24h
          </p>
        </div>

        <form onSubmit={enviarBriefing} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Seu Nome *</label>
            <input
              type="text"
              required
              disabled={enviando}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Maria Silva"
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">WhatsApp *</label>
              <input
                type="tel"
                required
                disabled={enviando}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="(41) 99999-9999"
                className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Instagram</label>
              <input
                type="text"
                disabled={enviando}
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@seuinsta"
                className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Região do corpo e tamanho aproximado
            </label>
            <input
              type="text"
              disabled={enviando}
              value={regiao}
              onChange={(e) => setRegiao(e.target.value)}
              placeholder="Ex: Antebraço, cerca de 12cm"
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              O que você quer tatuar? *
            </label>
            <textarea
              required
              disabled={enviando}
              rows={3}
              value={ideia}
              onChange={(e) => setIdeia(e.target.value)}
              placeholder="Conte sua ideia, estilo (fineline, preto e cinza, escrita...)"
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 resize-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Referência visual (opcional)
            </label>
            <div
              onClick={() => !enviando && fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={handleFoto}
              />
              {fotoRef ? (
                <div className="space-y-2">
                  <img
                    src={fotoRef}
                    alt="Referência"
                    className="h-32 mx-auto object-contain rounded-lg"
                  />
                  <p className="text-[11px] text-blue-600 font-semibold">
                    Toque para trocar a imagem
                  </p>
                </div>
              ) : (
                <p className="text-xs font-semibold text-gray-500 py-1">
                  + Toque para anexar uma foto de referência
                </p>
              )}
            </div>
          </div>

          {erro && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold p-3 rounded-xl text-center">
              {erro}
            </div>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="w-full bg-blue-600 text-white font-bold py-3.5 rounded-xl hover:bg-blue-700 shadow-md transition-all active:scale-95 disabled:opacity-50"
          >
            {enviando ? 'Enviando...' : 'Enviar Pedido de Orçamento'}
          </button>
        </form>
      </div>
    </div>
  );
}