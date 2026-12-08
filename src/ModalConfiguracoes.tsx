import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { useNotificacao } from './Notificacao';
import {
  PALETA_CORES_ESTUDIO,
  mapPerfilUsuario,
  obterTemaCor,
  type CorEstudioId,
  type PerfilUsuario,
  type SolicitacaoUsuario,
} from './configUsuario';

export type AbaModalConfig = 'perfil' | 'senha' | 'sugestao' | 'admin';

interface ModalConfiguracoesProps {
  aberto: boolean;
  abaInicial: AbaModalConfig;
  modoOnboarding?: boolean;
  perfil: PerfilUsuario;
  onAtualizarPerfil: (novoPerfil: PerfilUsuario) => void;
  onFechar: () => void;
}

const gerarSiglaPreview = (nome: string, siglaDigitada: string) => {
  const limpa = siglaDigitada.trim().toUpperCase().slice(0, 2);
  if (limpa) return limpa;
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length >= 2) return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return 'BA';
};

export default function ModalConfiguracoes({
  aberto,
  abaInicial,
  modoOnboarding = false,
  perfil,
  onAtualizarPerfil,
  onFechar,
}: ModalConfiguracoesProps) {
  const { aviso } = useNotificacao();
  const isAdmin = perfil.role === 'admin';

  const [aba, setAba] = useState<AbaModalConfig>(abaInicial);
  const [salvando, setSalvando] = useState(false);

  // Campos do Perfil e Estúdios
  const [nomeExibicao, setNomeExibicao] = useState(perfil.nomeExibicao);
  const [sigla, setSigla] = useState(perfil.sigla);
  const [estudio1Nome, setEstudio1Nome] = useState(perfil.estudio1Nome);
  const [estudio1Cor, setEstudio1Cor] = useState<CorEstudioId>(perfil.estudio1Cor);
  const [estudio2Nome, setEstudio2Nome] = useState(perfil.estudio2Nome);
  const [estudio2Cor, setEstudio2Cor] = useState<CorEstudioId>(perfil.estudio2Cor);
  const [estudio2Porcentagem, setEstudio2Porcentagem] = useState<string>(
    String(perfil.estudio2Porcentagem)
  );
  const [usarSinal, setUsarSinal] = useState<boolean>(perfil.usarSinal);
  const [sinalPorcentagem, setSinalPorcentagem] = useState<string>(
    String(perfil.sinalPorcentagem)
  );

  // Campos de Senha
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  // Campos de Sugestão / Solicitação
  const [categoriaSugestao, setCategoriaSugestao] = useState('Melhoria');
  const [tituloSugestao, setTituloSugestao] = useState('');
  const [descricaoSugestao, setDescricaoSugestao] = useState('');
  const [minhasSolicitacoes, setMinhasSolicitacoes] = useState<SolicitacaoUsuario[]>([]);

  // Dados exclusivos do Painel Admin
  const [todosPerfis, setTodosPerfis] = useState<PerfilUsuario[]>([]);
  const [todasSolicitacoes, setTodasSolicitacoes] = useState<SolicitacaoUsuario[]>([]);
  const [carregandoAdmin, setCarregandoAdmin] = useState(false);
  const [respostasAdmin, setRespostasAdmin] = useState<Record<number, string>>({});

  useEffect(() => {
    if (!aberto) return;
    setAba(modoOnboarding ? 'perfil' : abaInicial);
    setNomeExibicao(perfil.nomeExibicao);
    setSigla(perfil.sigla);
    setEstudio1Nome(perfil.estudio1Nome);
    setEstudio1Cor(perfil.estudio1Cor);
    setEstudio2Nome(perfil.estudio2Nome);
    setEstudio2Cor(perfil.estudio2Cor);
    setEstudio2Porcentagem(String(perfil.estudio2Porcentagem));
    setUsarSinal(perfil.usarSinal);
    setSinalPorcentagem(String(perfil.sinalPorcentagem));
    setNovaSenha('');
    setConfirmarSenha('');
  }, [aberto, abaInicial, modoOnboarding, perfil]);

  // Carrega solicitações próprias ou painel Admin quando a respectiva aba abre
  useEffect(() => {
    if (!aberto) return;

    const mapSolicitacao = (s: any): SolicitacaoUsuario => ({
      id: s.id,
      userId: s.user_id,
      usuarioNome: s.usuario_nome || 'Usuário',
      usuarioEmail: s.usuario_email || '',
      categoria: s.categoria || 'Melhoria',
      titulo: s.titulo,
      descricao: s.descricao,
      status: s.status || 'Pendente',
      respostaAdmin: s.resposta_admin || '',
      createdAt: s.created_at,
    });

    if (aba === 'sugestao') {
      supabase
        .from('solicitacoes_usuarios')
        .select('*')
        .eq('user_id', perfil.id)
        .order('id', { ascending: false })
        .then(({ data }) => {
          if (data) setMinhasSolicitacoes(data.map(mapSolicitacao));
        });
    }

    if (aba === 'admin' && isAdmin) {
      setCarregandoAdmin(true);
      Promise.all([
        supabase.from('perfis').select('*').order('created_at', { ascending: true }),
        supabase.from('solicitacoes_usuarios').select('*').order('id', { ascending: false }),
      ])
        .then(([perfisRes, solRes]) => {
          if (perfisRes.data) {
            setTodosPerfis(perfisRes.data.map((r) => mapPerfilUsuario(r)));
          }
          if (solRes.data) {
            const lista = solRes.data.map(mapSolicitacao);
            setTodasSolicitacoes(lista);
            const mapaResp: Record<number, string> = {};
            lista.forEach((item) => {
              mapaResp[item.id] = item.respostaAdmin;
            });
            setRespostasAdmin(mapaResp);
          }
        })
        .finally(() => setCarregandoAdmin(false));
    }
  }, [aberto, aba, isAdmin, perfil.id]);

  if (!aberto) return null;

  const salvarPerfilConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const nomeLimpo = nomeExibicao.trim();
    const est1Limpo = estudio1Nome.trim();
    const est2Limpo = estudio2Nome.trim();

    if (!nomeLimpo) {
      aviso('Informe seu nome de exibição para aparecer no topo do app.', 'aviso');
      return;
    }
    if (!est1Limpo || !est2Limpo) {
      aviso('Preencha o nome do Estúdio Principal e do Estúdio Secundário.', 'aviso');
      return;
    }

    const pctEst2 = Math.min(100, Math.max(0, Number(estudio2Porcentagem) || 0));
    const pctSinal = Math.min(100, Math.max(0, Number(sinalPorcentagem) || 0));
    const siglaFinal = gerarSiglaPreview(nomeLimpo, sigla);

    setSalvando(true);

    const payload = {
      id: perfil.id,
      email: perfil.email,
      nome_exibicao: nomeLimpo,
      sigla: siglaFinal,
      perfil_configurado: true,
      estudio_1_nome: est1Limpo,
      estudio_1_cor: estudio1Cor,
      estudio_2_nome: est2Limpo,
      estudio_2_cor: estudio2Cor,
      estudio_2_porcentagem: pctEst2,
      usar_sinal: usarSinal,
      sinal_porcentagem: pctSinal,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('perfis')
      .upsert(payload)
      .select()
      .single();

    if (error) {
      setSalvando(false);
      aviso(`Erro ao salvar configurações: ${error.message}`, 'erro');
      return;
    }

    await supabase.auth.updateUser({
      data: { nome: nomeLimpo, sigla: siglaFinal },
    });

    setSalvando(false);
    const atualizado = mapPerfilUsuario(data || payload, perfil.email);
    onAtualizarPerfil(atualizado);
    aviso(
      modoOnboarding
        ? 'Perfil configurado! Bem-vindo ao sistema.'
        : 'Configurações do perfil atualizadas!',
      'sucesso'
    );
    onFechar();
  };

  const salvarNovaSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novaSenha.length < 6) {
      aviso('A nova senha precisa ter pelo menos 6 caracteres.', 'aviso');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      aviso('As senhas digitadas não conferem.', 'aviso');
      return;
    }

    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    setSalvando(false);

    if (error) {
      aviso(`Erro ao alterar senha: ${error.message}`, 'erro');
      return;
    }

    setNovaSenha('');
    setConfirmarSenha('');
    aviso('Senha atualizada com sucesso!', 'sucesso');
  };

  const enviarSolicitacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tituloSugestao.trim() || !descricaoSugestao.trim()) {
      aviso('Preencha o título e a descrição da sua solicitação.', 'aviso');
      return;
    }

    setSalvando(true);
    const { data, error } = await supabase
      .from('solicitacoes_usuarios')
      .insert({
        user_id: perfil.id,
        usuario_nome: perfil.nomeExibicao || perfil.email,
        usuario_email: perfil.email,
        categoria: categoriaSugestao,
        titulo: tituloSugestao.trim(),
        descricao: descricaoSugestao.trim(),
        status: 'Pendente',
      })
      .select()
      .single();

    setSalvando(false);

    if (error) {
      aviso(`Erro ao enviar solicitação: ${error.message}`, 'erro');
      return;
    }

    if (data) {
      setMinhasSolicitacoes((prev) => [
        {
          id: data.id,
          userId: data.user_id,
          usuarioNome: data.usuario_nome,
          usuarioEmail: data.usuario_email,
          categoria: data.categoria,
          titulo: data.titulo,
          descricao: data.descricao,
          status: data.status,
          respostaAdmin: data.resposta_admin || '',
          createdAt: data.created_at,
        },
        ...prev,
      ]);
    }

    setTituloSugestao('');
    setDescricaoSugestao('');
    aviso('Solicitação enviada ao administrador!', 'sucesso');
  };

  const atualizarSolicitacaoAdmin = async (
    id: number,
    novoStatus: 'Pendente' | 'Em análise' | 'Concluído'
  ) => {
    const resposta = (respostasAdmin[id] || '').trim();
    const { error } = await supabase
      .from('solicitacoes_usuarios')
      .update({ status: novoStatus, resposta_admin: resposta })
      .eq('id', id);

    if (error) {
      aviso(`Erro ao atualizar solicitação: ${error.message}`, 'erro');
      return;
    }

    setTodasSolicitacoes((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status: novoStatus, respostaAdmin: resposta } : s
      )
    );
    aviso('Status da solicitação atualizado!', 'sucesso');
  };

  const alternarCargoUsuario = async (alvo: PerfilUsuario) => {
    if (alvo.id === perfil.id) {
      aviso('Você não pode remover seu próprio acesso Admin.', 'aviso');
      return;
    }
    const novoRole = alvo.role === 'admin' ? 'usuario' : 'admin';
    const { error } = await supabase
      .from('perfis')
      .update({ role: novoRole })
      .eq('id', alvo.id);

    if (error) {
      aviso(`Erro ao alterar permissão: ${error.message}`, 'erro');
      return;
    }

    setTodosPerfis((prev) =>
      prev.map((u) => (u.id === alvo.id ? { ...u, role: novoRole } : u))
    );
    aviso(
      `Permissão de ${alvo.nomeExibicao || alvo.email} alterada para ${novoRole.toUpperCase()}.`,
      'sucesso'
    );
  };

  const temaEst1Preview = obterTemaCor(estudio1Cor);
  const temaEst2Preview = obterTemaCor(estudio2Cor);
  const siglaAvatarPreview = gerarSiglaPreview(nomeExibicao, sigla);

  const listaCores = Object.values(PALETA_CORES_ESTUDIO);
  return (
    <div
      onClick={modoOnboarding ? undefined : onFechar}
      className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95"
      >
        {/* CABEÇALHO */}
        <div className="px-5 py-4 border-b border-gray-200 bg-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-bold text-gray-900 text-base sm:text-lg">
              {modoOnboarding
                ? 'Bem-vindo! Configure seu Perfil Inicial'
                : 'Configurações da Conta & Estúdios'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {modoOnboarding
                ? 'Defina como seu nome, sigla, estúdios e porcentagens aparecerão no sistema.'
                : 'Personalize sua identidade visual, cores dos estúdios e regras de repasse.'}
            </p>
          </div>

          {!modoOnboarding && (
            <button
              type="button"
              onClick={onFechar}
              className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
              title="Fechar"
            >
              ✕
            </button>
          )}
        </div>

        {/* ABAS DE NAVEGAÇÃO (OCULTAS NO PRIMEIRO ACESSO) */}
        {!modoOnboarding && (
          <div className="px-5 pt-2.5 border-b border-gray-200 bg-gray-50/70 flex gap-1.5 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setAba('perfil')}
              className={`px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                aba === 'perfil'
                  ? 'border-blue-600 text-blue-700 bg-white'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              Meu Perfil & Estúdios
            </button>

            <button
              type="button"
              onClick={() => setAba('senha')}
              className={`px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                aba === 'senha'
                  ? 'border-blue-600 text-blue-700 bg-white'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              Segurança & Senha
            </button>

            <button
              type="button"
              onClick={() => setAba('sugestao')}
              className={`px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                aba === 'sugestao'
                  ? 'border-blue-600 text-blue-700 bg-white'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              Sugerir Melhoria
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setAba('admin')}
                className={`px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  aba === 'admin'
                    ? 'border-amber-600 text-amber-800 bg-white'
                    : 'border-transparent text-amber-700/80 hover:text-amber-900'
                }`}
              >
                <span>Painel Admin</span>
                <span className="px-1.5 py-0.5 text-[9px] rounded bg-amber-100 text-amber-800 uppercase">
                  Master
                </span>
              </button>
            )}
          </div>
        )}

        {/* CONTEÚDO ROLÁVEL */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* ABA 1: PERFIL E ESTÚDIOS */}
          {aba === 'perfil' && (
            <form id="form-perfil-config" onSubmit={salvarPerfilConfig} className="space-y-5">
              {/* PRÉ-VISUALIZAÇÃO AO VIVO */}
              <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200/90 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-full text-white font-black text-base flex items-center justify-center shrink-0 shadow-xs ${temaEst1Preview.bolinha}`}
                  >
                    {siglaAvatarPreview}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Prévia no Cabeçalho
                    </p>
                    <p className="font-bold text-gray-900 text-sm truncate">
                      {nomeExibicao.trim() || 'Seu Nome de Exibição'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5 ${temaEst1Preview.badge}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${temaEst1Preview.bolinha}`} />
                    {estudio1Nome.trim() || 'Estúdio 1'}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5 ${temaEst2Preview.badge}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${temaEst2Preview.bolinha}`} />
                    {estudio2Nome.trim() || 'Estúdio 2'} ({estudio2Porcentagem || 0}%)
                  </span>
                </div>
              </div>

              {/* IDENTIDADE DO USUÁRIO */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Nome de Exibição (aparece no topo) *
                  </label>
                  <input
                    type="text"
                    required
                    value={nomeExibicao}
                    onChange={(e) => setNomeExibicao(e.target.value)}
                    placeholder="Ex: Letícia Baiers ou Studio João"
                    className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Sigla (até 2 letras)
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={sigla}
                    onChange={(e) => setSigla(e.target.value.toUpperCase())}
                    placeholder={siglaAvatarPreview}
                    className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm font-black uppercase tracking-widest text-center outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* ESTÚDIO 1 (PRINCIPAL) */}
              <div className="p-4 rounded-2xl border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    1. Estúdio Principal (100% seu)
                  </span>
                  <span className={`text-xs font-bold ${temaEst1Preview.textoForte}`}>
                    Cor: {temaEst1Preview.nome}
                  </span>
                </div>

                <input
                  type="text"
                  required
                  value={estudio1Nome}
                  onChange={(e) => setEstudio1Nome(e.target.value)}
                  placeholder="Nome do Estúdio Principal"
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                />

                <div>
                  <p className="text-[11px] font-semibold text-gray-500 mb-2">
                    Cor de identificação na agenda e telas:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {listaCores.map((cor) => {
                      const selecionada = estudio1Cor === cor.id;
                      return (
                        <button
                          key={cor.id}
                          type="button"
                          onClick={() => setEstudio1Cor(cor.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                            selecionada
                              ? 'border-gray-900 bg-gray-900 text-white shadow-xs scale-105'
                              : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          <span
                            className={`w-3 h-3 rounded-full border border-white/60 ${cor.bolinha}`}
                          />
                          <span>{cor.nome}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ESTÚDIO 2 (SECUNDÁRIO / CONVIDADO) */}
              <div className="p-4 rounded-2xl border border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    2. Estúdio Secundário / Parceiro
                  </span>
                  <span className={`text-xs font-bold ${temaEst2Preview.textoForte}`}>
                    Cor: {temaEst2Preview.nome}
                  </span>
                </div>

                <input
                  type="text"
                  required
                  value={estudio2Nome}
                  onChange={(e) => setEstudio2Nome(e.target.value)}
                  placeholder="Nome do Estúdio Secundário"
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                />

                <div>
                  <p className="text-[11px] font-semibold text-gray-500 mb-2">
                    Cor de identificação na agenda e telas:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {listaCores.map((cor) => {
                      const selecionada = estudio2Cor === cor.id;
                      return (
                        <button
                          key={cor.id}
                          type="button"
                          onClick={() => setEstudio2Cor(cor.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                            selecionada
                              ? 'border-gray-900 bg-gray-900 text-white shadow-xs scale-105'
                              : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          <span
                            className={`w-3 h-3 rounded-full border border-white/60 ${cor.bolinha}`}
                          />
                          <span>{cor.nome}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* PORCENTAGENS FINANCEIRAS + INTERRUPTOR SINAL ON/OFF */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    % Recebida no Estúdio Secundário
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={estudio2Porcentagem}
                      onChange={(e) => setEstudio2Porcentagem(e.target.value)}
                      className="w-full p-2.5 pr-8 bg-white border border-gray-300 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                      %
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Fatia líquida que fica com você ao atender no {estudio2Nome || 'Estúdio 2'}.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-gray-700">
                      Cobrar Sinal por Padrão
                    </label>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={usarSinal}
                      onClick={() => setUsarSinal((prev) => !prev)}
                      className={`relative inline-flex items-center w-14 h-7 rounded-full transition-colors duration-300 shrink-0 ${
                        usarSinal ? 'bg-amber-500' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`absolute left-1.5 text-[9px] font-bold tracking-wider transition-opacity ${
                          usarSinal ? 'text-white/90 opacity-100' : 'opacity-0'
                        }`}
                      >
                        ON
                      </span>
                      <span
                        className={`absolute right-1.5 text-[9px] font-bold tracking-wider transition-opacity ${
                          !usarSinal ? 'text-gray-600 opacity-100' : 'opacity-0'
                        }`}
                      >
                        OFF
                      </span>
                      <span
                        className={`inline-block w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                          usarSinal ? 'translate-x-8' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    className={`relative transition-opacity ${
                      usarSinal ? 'opacity-100' : 'opacity-45 pointer-events-none'
                    }`}
                  >
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      disabled={!usarSinal}
                      value={sinalPorcentagem}
                      onChange={(e) => setSinalPorcentagem(e.target.value)}
                      className="w-full p-2.5 pr-8 bg-white border border-gray-300 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                      %
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    {usarSinal
                      ? 'Sinal ativado automaticamente nos orçamentos e sessões.'
                      : 'Desativado por padrão (você ainda pode ligar na hora).'}
                  </p>
                </div>
              </div>
            </form>
          )}

          {/* ABA 2: ALTERAR SENHA */}
          {aba === 'senha' && (
            <form onSubmit={salvarNovaSenha} className="space-y-4 max-w-md mx-auto py-2">
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-blue-900">
                Conta conectada: <strong>{perfil.email}</strong>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Nova Senha (mínimo 6 caracteres)
                </label>
                <input
                  type="password"
                  required
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="••••••••"
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Confirmar Nova Senha
                </label>
                <input
                  type="password"
                  required
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="••••••••"
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={salvando}
                className="w-full py-3 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 shadow-xs disabled:opacity-50"
              >
                {salvando ? 'Atualizando...' : 'Atualizar Senha de Acesso'}
              </button>
            </form>
          )}

          {/* ABA 3: SUGESTÕES / SOLICITAÇÕES DE MELHORIA */}
          {aba === 'sugestao' && (
            <div className="space-y-6">
              <form onSubmit={enviarSolicitacao} className="space-y-3.5">
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-600">
                  Sentiu falta de alguma função, cálculo ou ajuste no dia a dia? Envie direto para o administrador avaliar nas próximas atualizações.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Tipo
                    </label>
                    <select
                      value={categoriaSugestao}
                      onChange={(e) => setCategoriaSugestao(e.target.value)}
                      className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Melhoria">Melhoria</option>
                      <option value="Novo Recurso">Novo Recurso</option>
                      <option value="Ajuste Visual">Ajuste Visual</option>
                      <option value="Problema / Bug">Problema / Bug</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Assunto *
                    </label>
                    <input
                      type="text"
                      required
                      value={tituloSugestao}
                      onChange={(e) => setTituloSugestao(e.target.value)}
                      placeholder="Ex: Adicionar forma de pagamento Pix parcelado"
                      className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Detalhes da solicitação *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={descricaoSugestao}
                    onChange={(e) => setDescricaoSugestao(e.target.value)}
                    placeholder="Explique como isso ajudaria na sua rotina..."
                    className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={salvando}
                  className="px-5 py-2.5 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black disabled:opacity-50"
                >
                  {salvando ? 'Enviando...' : 'Enviar Solicitação'}
                </button>
              </form>

              {minhasSolicitacoes.length > 0 && (
                <div className="pt-4 border-t border-gray-200 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Minhas Solicitações Enviadas ({minhasSolicitacoes.length})
                  </h4>
                  {minhasSolicitacoes.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-gray-200 bg-gray-50/60 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-gray-800 text-xs">
                          [{item.categoria}] {item.titulo}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.status === 'Concluído'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.status === 'Em análise'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600">{item.descricao}</p>
                      {item.respostaAdmin && (
                        <p className="text-xs text-blue-800 bg-blue-50 border border-blue-100 p-2 rounded-lg mt-1">
                          <strong>Retorno Admin:</strong> {item.respostaAdmin}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ABA 4: PAINEL ADMIN MASTER */}
          {aba === 'admin' && isAdmin && (
            <div className="space-y-6">
              {carregandoAdmin ? (
                <p className="text-center text-xs text-gray-400 py-8">
                  Carregando dados administrativos...
                </p>
              ) : (
                <>
                  {/* LISTA DE USUÁRIOS CADASTRADOS */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                        Usuários Cadastrados no Sistema ({todosPerfis.length})
                      </h3>
                      <span className="text-[11px] text-gray-400">
                        Crie novos logins em Supabase &gt; Authentication
                      </span>
                    </div>

                    <div className="space-y-2">
                      {todosPerfis.map((u) => {
                        const t1 = obterTemaCor(u.estudio1Cor);
                        const t2 = obterTemaCor(u.estudio2Cor);
                        return (
                          <div
                            key={u.id}
                            className="p-3.5 rounded-xl border border-gray-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0 ${t1.bolinha}`}
                              >
                                {gerarSiglaPreview(u.nomeExibicao || u.email, u.sigla)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="font-bold text-gray-900 text-sm truncate">
                                    {u.nomeExibicao || 'Sem nome configurado'}
                                  </p>
                                  <span
                                    className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                                      u.role === 'admin'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-gray-100 text-gray-600'
                                    }`}
                                  >
                                    {u.role}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-500 truncate">{u.email}</p>
                                <div className="flex items-center gap-2 flex-wrap mt-1 text-[11px] text-gray-600">
                                  <span className="inline-flex items-center gap-1">
                                    <span className={`w-2 h-2 rounded-full ${t1.bolinha}`} />
                                    {u.estudio1Nome}
                                  </span>
                                  <span>•</span>
                                  <span className="inline-flex items-center gap-1">
                                    <span className={`w-2 h-2 rounded-full ${t2.bolinha}`} />
                                    {u.estudio2Nome} ({u.estudio2Porcentagem}%)
                                  </span>
                                  <span>•</span>
                                  <span>
                                    Sinal: {u.usarSinal ? `${u.sinalPorcentagem}%` : 'OFF'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {u.id !== perfil.id && (
                              <button
                                type="button"
                                onClick={() => alternarCargoUsuario(u)}
                                className="px-3 py-1.5 rounded-lg border border-gray-200 text-[11px] font-bold text-gray-700 hover:bg-gray-100 shrink-0 self-start sm:self-center"
                              >
                                {u.role === 'admin' ? 'Tornar Usuário' : 'Promover Admin'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* SOLICITAÇÕES DOS USUÁRIOS */}
                  <div className="pt-4 border-t border-gray-200 space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Solicitações & Sugestões Recebidas ({todasSolicitacoes.length})
                    </h3>

                    {todasSolicitacoes.length === 0 ? (
                      <p className="text-xs text-gray-400 bg-gray-50 p-4 rounded-xl text-center">
                        Nenhuma solicitação enviada pelos usuários até o momento.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {todasSolicitacoes.map((sol) => (
                          <div
                            key={sol.id}
                            className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-bold uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                                  {sol.categoria}
                                </span>
                                <h4 className="font-bold text-gray-900 text-sm mt-1">
                                  {sol.titulo}
                                </h4>
                                <p className="text-[11px] text-gray-500">
                                  Por <strong>{sol.usuarioNome}</strong> ({sol.usuarioEmail})
                                </p>
                              </div>
                              <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                                  sol.status === 'Concluído'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : sol.status === 'Em análise'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {sol.status}
                              </span>
                            </div>

                            <p className="text-xs text-gray-700 bg-white p-2.5 rounded-lg border border-gray-200/80">
                              {sol.descricao}
                            </p>

                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={respostasAdmin[sol.id] ?? ''}
                                onChange={(e) =>
                                  setRespostasAdmin((prev) => ({
                                    ...prev,
                                    [sol.id]: e.target.value,
                                  }))
                                }
                                placeholder="Escreva um retorno opcional para o usuário..."
                                className="flex-1 p-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                              />
                              <div className="flex gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    atualizarSolicitacaoAdmin(sol.id, 'Em análise')
                                  }
                                  className="px-2.5 py-1.5 bg-blue-100 text-blue-800 font-bold text-[11px] rounded-lg hover:bg-blue-200"
                                >
                                  Analisar
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    atualizarSolicitacaoAdmin(sol.id, 'Concluído')
                                  }
                                  className="px-2.5 py-1.5 bg-emerald-600 text-white font-bold text-[11px] rounded-lg hover:bg-emerald-700"
                                >
                                  Concluir
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* RODAPÉ FIXO PARA SALVAR O PERFIL */}
        {aba === 'perfil' && (
          <div className="px-5 py-3.5 border-t border-gray-200 bg-white flex justify-end gap-2 shrink-0">
            {!modoOnboarding && (
              <button
                type="button"
                onClick={onFechar}
                className="px-4 py-2.5 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl hover:bg-gray-200"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              form="form-perfil-config"
              disabled={salvando}
              className="px-5 py-2.5 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 shadow-xs disabled:opacity-50"
            >
              {salvando
                ? 'Salvando...'
                : modoOnboarding
                ? 'Concluir Configuração Inicial'
                : 'Salvar Alterações'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}