import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { supabase } from './supabaseClient';
import { useNotificacao } from './Notificacao';
import FichaAnamneseForm from './FichaAnamneseForm';
import {
  PERFIL_PADRAO,
  identificarSlotEstudio,
  obterTemaCor,
  type PerfilUsuario,
} from './configUsuario';
import type { ClientePerfil, Produto, SessaoHistorico } from './types';

interface NovaSessaoProps {
  clientes: ClientePerfil[];
  setClientes: React.Dispatch<React.SetStateAction<ClientePerfil[]>>;
  produtos: Produto[];
  perfilUsuario?: PerfilUsuario;
  agendamentoInicial?: {
    nome: string;
    estudio?: string;
    descricao?: string;
  } | null;
  onConcluirSessao: (
    clienteId: number,
    novaSessao: SessaoHistorico,
    materiaisGastos: { [produtoId: number]: number }
  ) => void;
  onVoltar?: () => void;
}

type KitPronto = {
  id: number;
  nome: string;
  descricao: string;
  itens: { produtoId: number; qtd: number }[];
};

const FOTO_PADRAO_SESSAO =
  'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?auto=format&fit=crop&q=80&w=800&h=600&dpr=2';

const OPCOES_DURACAO = [
  { valor: 0.5, label: '30m' },
  { valor: 1, label: '1h' },
  { valor: 2, label: '2h' },
  { valor: 3, label: '3h' },
  { valor: 4, label: '4h' },
  { valor: 6, label: '6h' },
];

const OPCOES_BATOQUE = [
  { sigla: 'P', ml: 0.5, label: '0,5mL' },
  { sigla: 'M', ml: 1, label: '1mL' },
  { sigla: 'G', ml: 2, label: '2mL' },
  { sigla: 'GG', ml: 4, label: '4mL' },
] as const;

const formatarMl = (valor: number) => {
  const arred = Math.round(valor * 10) / 10;
  return Number.isInteger(arred) ? String(arred) : arred.toFixed(1).replace('.', ',');
};

const obterVolumeTinta = (prod: Produto): number => {
  if (prod.volumeFrascoMl && prod.volumeFrascoMl > 0) return prod.volumeFrascoMl;
  const m = (prod.nome || '').match(/(\d+(?:[.,]\d+)?)\s*ml\b/i);
  if (m) {
    const val = parseFloat(m[1].replace(',', '.'));
    if (val > 0) return val;
  }
  return 30;
};

const calcularCustoMaterial = (prod: Produto, qtdOuMl: number): number => {
  if (prod.categoria === 'Tintas') {
    const volume = obterVolumeTinta(prod);
    return (prod.custoUnitario / volume) * qtdOuMl;
  }
  return prod.custoUnitario * qtdOuMl;
};

export default function NovaSessao({
  clientes,
  setClientes,
  produtos,
  perfilUsuario,
  agendamentoInicial,
  onConcluirSessao,
  onVoltar,
}: NovaSessaoProps) {
  const { aviso } = useNotificacao();
  const kitsAtivos = localStorage.getItem('baiersart_usar_kits') !== 'false';

  const perfil: PerfilUsuario = perfilUsuario || {
    id: '',
    email: '',
    ...PERFIL_PADRAO,
  };
  const temaEst1 = obterTemaCor(perfil.estudio1Cor);
  const temaEst2 = obterTemaCor(perfil.estudio2Cor);
  const pctEstudio2 = perfil.estudio2Porcentagem ?? 50;
  const pctSinal = perfil.sinalPorcentagem ?? 30;

  const [busca, setBusca] = useState('');
  const [clienteSelecionado, setClienteSelecionado] = useState<ClientePerfil | null>(null);
  const [modoCadastro, setModoCadastro] = useState<'nenhum' | 'opcoes' | 'formulario'>('nenhum');
  const [preenchendoFichaExistente, setPreenchendoFichaExistente] = useState(false);

  const fichaPendente = clienteSelecionado
    ? clienteSelecionado.respostasResumo.length === 0 ||
      clienteSelecionado.assinaturaTipo === 'Pendente de preenchimento'
    : false;

  // 0 = nenhum selecionado, 1 = Estúdio Principal, 2 = Estúdio Secundário
  const [estudioSlot, setEstudioSlot] = useState<0 | 1 | 2>(0);
  const [descricaoTattoo, setDescricaoTattoo] = useState('');
  const [regiaoTattoo, setRegiaoTattoo] = useState('');
  const [fotoRefAmpliada, setFotoRefAmpliada] = useState<string | null>(null);

  const nomeEstudioAtivo =
    estudioSlot === 1
      ? perfil.estudio1Nome
      : estudioSlot === 2
      ? perfil.estudio2Nome
      : '';

  // Para produtos normais = unidades; para Tintas = mL consumidos
  const [materiaisSelecionados, setMateriaisSelecionados] = useState<{
    [produtoId: number]: number;
  }>({});
  const [modalEstoqueAberto, setModalEstoqueAberto] = useState(false);
  const [buscaEstoque, setBuscaEstoque] = useState('');
  const [kitsProntos, setKitsProntos] = useState<KitPronto[]>([]);

  const [duracaoHoras, setDuracaoHoras] = useState<number>(3);
  const [temSinal, setTemSinal] = useState<boolean>(perfil.usarSinal);
  const [tipoSinal, setTipoSinal] = useState<'porcentagem' | 'cheio'>('porcentagem');
  const [valorSinalManual, setValorSinalManual] = useState('');

  const [valor, setValor] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const [cameraAtiva, setCameraAtiva] = useState(false);
  const [sessaoSalvaComSucesso, setSessaoSalvaComSucesso] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const pararCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraAtiva(false);
  }, []);

  useEffect(() => {
    let ativo = true;
    supabase
      .from('kits')
      .select('*')
      .order('id', { ascending: true })
      .then(({ data }) => {
        if (!ativo || !data) return;
        setKitsProntos(
          data.map((k: any) => ({
            id: k.id,
            nome: k.nome,
            descricao: (k.itens || []).map((i: any) => `${i.qtd}x ${i.nome}`).join(' + '),
            itens: (k.itens || []).map((i: any) => ({ produtoId: i.produtoId, qtd: i.qtd })),
          }))
        );
      });

    return () => {
      ativo = false;
      pararCamera();
    };
  }, [pararCamera]);

  useEffect(() => {
    if (cameraAtiva && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraAtiva]);

  const selecionarCliente = useCallback(
    (cli: ClientePerfil) => {
      setClienteSelecionado(cli);
      setPreenchendoFichaExistente(false);
      setTemSinal(cli.status.includes('Sinal') ? true : perfil.usarSinal);

      const descInicial = cli.descricaoProcedimento || cli.orcamentoPendente?.descricao || '';
      setDescricaoTattoo(descInicial);
      setRegiaoTattoo(cli.regiaoCorpo || '');

      if (cli.orcamentoPendente) {
        setValor(cli.orcamentoPendente.valor > 0 ? String(cli.orcamentoPendente.valor) : '');
        if (cli.orcamentoPendente.estudio) {
          setEstudioSlot(identificarSlotEstudio(cli.orcamentoPendente.estudio, perfil));
        }
      } else {
        setValor('');
      }
    },
    [perfil]
  );

  useEffect(() => {
    if (!agendamentoInicial?.nome || clienteSelecionado) return;

    const nomeBuscado = agendamentoInicial.nome.trim().toLowerCase();
    const encontrado = clientes.find((c) => c.nome.trim().toLowerCase() === nomeBuscado);

    if (encontrado) selecionarCliente(encontrado);
    else setBusca(agendamentoInicial.nome.trim());

    if (agendamentoInicial.estudio) {
      setEstudioSlot(identificarSlotEstudio(agendamentoInicial.estudio, perfil));
    }
    if (agendamentoInicial.descricao) setDescricaoTattoo(agendamentoInicial.descricao);
  }, [agendamentoInicial, clientes, clienteSelecionado, selecionarCliente, perfil]);

  const produtosPorId = useMemo(
    () => new Map(produtos.map((p) => [p.id, p])),
    [produtos]
  );

  const clientesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return [];
    return clientes.filter((c) => c.nome.toLowerCase().includes(termo));
  }, [clientes, busca]);

  const estoqueFiltradoModal = useMemo(() => {
    const termo = buscaEstoque.trim().toLowerCase();
    if (!termo) return produtos;
    return produtos.filter(
      (item) =>
        item.nome.toLowerCase().includes(termo) ||
        item.marca.toLowerCase().includes(termo) ||
        item.categoria.toLowerCase().includes(termo)
    );
  }, [produtos, buscaEstoque]);

  const { totalMateriaisSelecionados, custoMateriais } = useMemo(() => {
    let totalLinhas = 0;
    let custo = 0;
    for (const [idStr, qtd] of Object.entries(materiaisSelecionados)) {
      if (qtd <= 0) continue;
      totalLinhas += 1;
      if (estudioSlot === 1) {
        const prod = produtosPorId.get(Number(idStr));
        if (prod) custo += calcularCustoMaterial(prod, qtd);
      }
    }
    return { totalMateriaisSelecionados: totalLinhas, custoMateriais: custo };
  }, [materiaisSelecionados, estudioSlot, produtosPorId]);

  const valorBrutoNum = parseFloat(valor) || 0;
  const valorSinalCalculado = !temSinal
    ? 0
    : tipoSinal === 'porcentagem'
    ? valorBrutoNum * (pctSinal / 100)
    : parseFloat(valorSinalManual) || 0;
  const restanteAReceber = Math.max(0, valorBrutoNum - valorSinalCalculado);
  const lucroLiquido = !valor
    ? 0
    : estudioSlot === 2
    ? valorBrutoNum * (pctEstudio2 / 100)
    : Math.max(0, valorBrutoNum - custoMateriais);
  const valorHoraReal = duracaoHoras > 0 ? lucroLiquido / duracaoHoras : 0;

  const fotoRefCliente: string | undefined = (clienteSelecionado?.orcamentoPendente as any)
    ?.fotoRef;

  const alterarQtdMaterial = (produtoId: number, novaQtd: number) => {
    const arredondado = Math.round(novaQtd * 100) / 100;
    setMateriaisSelecionados((prev) => {
      const atualizado = { ...prev };
      if (arredondado <= 0) delete atualizado[produtoId];
      else atualizado[produtoId] = arredondado;
      return atualizado;
    });
  };

  const adicionarBatoqueTinta = (produtoId: number, ml: number) => {
    setMateriaisSelecionados((prev) => {
      const atual = prev[produtoId] || 0;
      return { ...prev, [produtoId]: Math.round((atual + ml) * 100) / 100 };
    });
  };

  const aplicarKitPronto = (kit: KitPronto) => {
    setMateriaisSelecionados((prev) => {
      const atualizado = { ...prev };
      for (const item of kit.itens) {
        atualizado[item.produtoId] =
          Math.round(((atualizado[item.produtoId] || 0) + item.qtd) * 100) / 100;
      }
      return atualizado;
    });
  };

  const abrirCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraAtiva(true);
    } catch {
      aviso('Erro ao acessar a câmera.', 'erro');
    }
  };

  const tirarFoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const max = 1080;
    const scale = Math.min(max / video.videoWidth, max / video.videoHeight, 1);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);

    setFoto(canvas.toDataURL('image/jpeg', 0.8));
    pararCamera();
  };

  const finalizarSessao = () => {
    if (!clienteSelecionado || estudioSlot === 0 || !valor || fichaPendente) return;

    const resumoMateriais =
      estudioSlot === 2
        ? `Materiais fornecidos pelo estúdio ${perfil.estudio2Nome}`
        : Object.entries(materiaisSelecionados)
            .map(([idStr, qtd]) => {
              const prod = produtosPorId.get(Number(idStr));
              if (!prod) return '';
              if (prod.categoria === 'Tintas') {
                return `${formatarMl(qtd)}mL ${prod.nome} (Lote ${prod.lote})`;
              }
              return `${qtd}x ${prod.nome} (Lote ${prod.lote})`;
            })
            .filter(Boolean)
            .join(' • ') || 'Sem baixa de material registrada';

    const novaSessao: SessaoHistorico = {
      id: Date.now(),
      data: new Date().toLocaleDateString('pt-BR'),
      estudio: nomeEstudioAtivo,
      descricao: descricaoTattoo.trim() || 'Sessão de Tatuagem',
      regiao: regiaoTattoo.trim() || 'Não especificada',
      duracaoHoras,
      valorTotal: valorBrutoNum,
      valorSinal: valorSinalCalculado,
      valorRestante: restanteAReceber,
      custoMateriais,
      lucroLiquido,
      foto: foto || FOTO_PADRAO_SESSAO,
      materiais: resumoMateriais,
    };

    onConcluirSessao(
      clienteSelecionado.id,
      novaSessao,
      estudioSlot === 1 ? materiaisSelecionados : {}
    );
    setSessaoSalvaComSucesso(true);
  };

  if (sessaoSalvaComSucesso && clienteSelecionado) {
    return (
      <div className="p-8 max-w-lg mx-auto bg-white rounded-2xl shadow-md border-2 border-green-200 mt-8 text-center space-y-5 animate-in zoom-in-95">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center font-black text-2xl mx-auto">
          ✓
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Sessão Registrada!</h2>
          <p className="text-sm text-gray-600 mt-1">
            A foto, os valores e os lotes foram salvos diretamente na ficha de{' '}
            <strong>{clienteSelecionado.nome}</strong>.
          </p>
        </div>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs text-left space-y-1.5">
          <p>
            <strong>Estúdio:</strong> {nomeEstudioAtivo}
          </p>
          <p>
            <strong>Duração:</strong> {duracaoHoras === 0.5 ? '30m' : `${duracaoHoras}h`} (R${' '}
            {valorHoraReal.toFixed(2)}/hora)
          </p>
          <p>
            <strong>Lucro Líquido:</strong>{' '}
            <span className="text-green-600 font-bold">R$ {lucroLiquido.toFixed(2)}</span>
          </p>
          {estudioSlot === 1 && (
            <p>
              <strong>Estoque:</strong> {totalMateriaisSelecionados} material(is) deduzido(s)
              automaticamente
            </p>
          )}
        </div>

        {onVoltar && (
          <button
            onClick={onVoltar}
            className="w-full py-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-md"
          >
            Voltar ao Painel Inicial
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 mt-4 pb-8">
      <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-6">
        <div className="flex items-center gap-4">
          {onVoltar && (
            <button
              onClick={() => {
                pararCamera();
                onVoltar();
              }}
              className="flex items-center justify-center w-11 h-11 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 hover:text-blue-800 transition-colors shadow-xs border border-blue-100 font-bold text-xl"
              title="Voltar"
            >
              ←
            </button>
          )}
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Registrar Trabalho</h2>
            <p className="text-sm text-gray-500">Sessão agendada e execução</p>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* PASSO 1: CLIENTE */}
        <div className="bg-gray-50 p-5 rounded-xl border border-gray-200">
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-2">
            <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs">
              1
            </span>
            A Chegada (Cliente)
          </h3>

          {clienteSelecionado ? (
            <div className="space-y-4 animate-in fade-in">
              <div
                className={`p-4 rounded-xl border-2 shadow-sm transition-all ${
                  fichaPendente ? 'bg-red-50 border-red-300' : 'bg-white border-green-200'
                }`}
              >
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <p className={`font-bold ${fichaPendente ? 'text-red-900' : 'text-gray-800'}`}>
                      {clienteSelecionado.nome}
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        fichaPendente ? 'text-red-600' : 'text-green-600'
                      }`}
                    >
                      Ficha vinculada para esta sessão
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setClienteSelecionado(null);
                      setPreenchendoFichaExistente(false);
                    }}
                    className="text-sm text-gray-500 hover:text-red-600 font-medium shrink-0"
                  >
                    Trocar
                  </button>
                </div>

                {fichaPendente && (
                  <div className="mt-3 pt-3 border-t border-red-200 space-y-3">
                    <div>
                      <p className="text-sm font-bold text-red-800">
                        Ficha de Anamnese ainda não preenchida!
                      </p>
                      <p className="text-xs text-red-700 mt-0.5">
                        É obrigatório preencher e assinar a ficha antes de iniciar o procedimento.
                      </p>
                    </div>

                    {!preenchendoFichaExistente && (
                      <button
                        type="button"
                        onClick={() => setPreenchendoFichaExistente(true)}
                        className="w-full py-3 bg-red-600 text-white font-bold text-sm rounded-xl hover:bg-red-700 shadow-sm transition-colors"
                      >
                        Preencher Ficha Agora
                      </button>
                    )}
                  </div>
                )}
              </div>

              {fichaPendente && preenchendoFichaExistente && (
                <div className="bg-white p-5 border-2 border-red-200 rounded-xl shadow-sm animate-in slide-in-from-top-4">
                  <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h4 className="font-bold text-red-800">
                      Preencher Anamnese: {clienteSelecionado.nome}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setPreenchendoFichaExistente(false)}
                      className="text-gray-400 hover:text-gray-700 font-bold px-2"
                    >
                      ✕
                    </button>
                  </div>

                  <FichaAnamneseForm
                    nomeInicial={clienteSelecionado.nome}
                    telefoneInicial={clienteSelecionado.telefone}
                    onCancelar={() => setPreenchendoFichaExistente(false)}
                    onSalvarConcluir={async (dadosFicha) => {
                      const novoStatus = clienteSelecionado.status.includes('Sinal')
                        ? clienteSelecionado.status
                        : 'Ficha Preenchida';

                      const { error } = await supabase
                        .from('clientes')
                        .update({
                          nome: dadosFicha.nome || clienteSelecionado.nome,
                          cpf: dadosFicha.cpf,
                          rg: dadosFicha.rg,
                          nascimento: dadosFicha.nascimento,
                          sexo: dadosFicha.sexo,
                          tipo_sanguineo: dadosFicha.tipoSanguineo,
                          como_conheceu: dadosFicha.comoConheceu,
                          instagram: dadosFicha.instagram || clienteSelecionado.instagram,
                          telefone: dadosFicha.telefone || clienteSelecionado.telefone,
                          email: dadosFicha.email,
                          cep: dadosFicha.cep,
                          endereco: dadosFicha.endereco,
                          bairro: dadosFicha.bairro,
                          cidade: dadosFicha.cidade || clienteSelecionado.cidade,
                          servico: dadosFicha.servico,
                          regiao_corpo: dadosFicha.regiaoCorpo || clienteSelecionado.regiaoCorpo,
                          descricao_procedimento:
                            dadosFicha.descricaoProcedimento ||
                            clienteSelecionado.descricaoProcedimento,
                          status: novoStatus,
                          alertas_saude: dadosFicha.alertasSaude || [],
                          respostas_resumo: dadosFicha.respostasResumo || [],
                          assinatura_tipo: dadosFicha.assinaturaTipo,
                          assinatura_img: dadosFicha.assinaturaImg || null,
                        })
                        .eq('id', clienteSelecionado.id);

                      if (error) {
                        aviso(`Erro ao atualizar ficha: ${error.message}`, 'erro');
                        return;
                      }

                      const atualizado: ClientePerfil = {
                        ...clienteSelecionado,
                        nome: dadosFicha.nome || clienteSelecionado.nome,
                        cpf: dadosFicha.cpf,
                        rg: dadosFicha.rg,
                        nascimento: dadosFicha.nascimento,
                        sexo: dadosFicha.sexo,
                        tipoSanguineo: dadosFicha.tipoSanguineo,
                        comoConheceu: dadosFicha.comoConheceu,
                        instagram: dadosFicha.instagram || clienteSelecionado.instagram,
                        telefone: dadosFicha.telefone || clienteSelecionado.telefone,
                        email: dadosFicha.email,
                        cep: dadosFicha.cep,
                        endereco: dadosFicha.endereco,
                        bairro: dadosFicha.bairro,
                        cidade: dadosFicha.cidade || clienteSelecionado.cidade,
                        servico: dadosFicha.servico,
                        regiaoCorpo: dadosFicha.regiaoCorpo || clienteSelecionado.regiaoCorpo,
                        descricaoProcedimento:
                          dadosFicha.descricaoProcedimento ||
                          clienteSelecionado.descricaoProcedimento,
                        status: novoStatus,
                        alertasSaude: dadosFicha.alertasSaude || [],
                        respostasResumo: dadosFicha.respostasResumo || [],
                        assinaturaTipo: dadosFicha.assinaturaTipo,
                        assinaturaImg: dadosFicha.assinaturaImg,
                      };

                      setClientes((prev) =>
                        prev.map((c) => (c.id === atualizado.id ? atualizado : c))
                      );
                      setClienteSelecionado(atualizado);
                      setPreenchendoFichaExistente(false);
                      aviso('Ficha assinada! Sessão liberada para registro.', 'sucesso');
                    }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Buscar cliente por nome..."
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setModoCadastro('nenhum');
                }}
                className="w-full p-3 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
              />

              {busca && clientesFiltrados.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                  {clientesFiltrados.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => selecionarCliente(c)}
                      className="w-full text-left p-3 hover:bg-blue-50 border-b last:border-0 border-gray-100 flex justify-between items-center"
                    >
                      <div>
                        <p className="font-semibold text-gray-800">{c.nome}</p>
                        <p className="text-xs text-gray-500">{c.telefone}</p>
                      </div>
                      {c.orcamentoPendente && (
                        <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded">
                          {c.orcamentoPendente.valor > 0
                            ? `Orçamento: R$ ${c.orcamentoPendente.valor}`
                            : 'Briefing recebido'}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {busca && clientesFiltrados.length === 0 && modoCadastro === 'nenhum' && (
                <button
                  onClick={() => setModoCadastro('opcoes')}
                  className="w-full py-3 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg font-semibold hover:bg-blue-100 transition-colors shadow-sm"
                >
                  + Ficha Rápida: &ldquo;{busca}&rdquo;
                </button>
              )}

              {modoCadastro === 'opcoes' && (
                <div className="grid grid-cols-2 gap-3 mt-4 animate-in fade-in zoom-in-95">
                  <button
                    onClick={() => setModoCadastro('formulario')}
                    className="p-4 bg-white border-2 border-blue-600 rounded-xl text-blue-700 hover:bg-blue-50 shadow-sm font-bold text-sm"
                  >
                    Preencher Aqui
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      aviso(
                        'Como o cliente já está no estúdio, use "Preencher Aqui" para assinar na tela. O envio de link remoto fica disponível pela aba Clientes após publicar o app!',
                        'info'
                      )
                    }
                    className="p-4 bg-white border border-gray-300 rounded-xl text-gray-700 hover:bg-green-50 hover:border-green-500 shadow-sm font-bold text-sm"
                  >
                    Enviar Link
                  </button>
                </div>
              )}

              {modoCadastro === 'formulario' && (
                <div className="mt-4 bg-white p-5 border-2 border-blue-200 rounded-xl shadow-sm animate-in slide-in-from-top-4">
                  <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h4 className="font-bold text-blue-800">Ficha Oficial de Anamnese</h4>
                    <button
                      onClick={() => setModoCadastro('opcoes')}
                      className="text-gray-400 hover:text-gray-700 font-bold px-2"
                    >
                      ✕
                    </button>
                  </div>

                  <FichaAnamneseForm
                    nomeInicial={busca}
                    onCancelar={() => setModoCadastro('opcoes')}
                    onSalvarConcluir={async (dadosCliente) => {
                      const { data, error } = await supabase
                        .from('clientes')
                        .insert({
                          ...(perfil.id ? { user_id: perfil.id } : {}),
                          nome: dadosCliente.nome,
                          cpf: dadosCliente.cpf,
                          rg: dadosCliente.rg,
                          nascimento: dadosCliente.nascimento,
                          sexo: dadosCliente.sexo,
                          tipo_sanguineo: dadosCliente.tipoSanguineo,
                          como_conheceu: dadosCliente.comoConheceu,
                          instagram: dadosCliente.instagram,
                          telefone: dadosCliente.telefone,
                          email: dadosCliente.email,
                          cep: dadosCliente.cep,
                          endereco: dadosCliente.endereco,
                          bairro: dadosCliente.bairro,
                          cidade: dadosCliente.cidade,
                          servico: dadosCliente.servico,
                          regiao_corpo: dadosCliente.regiaoCorpo,
                          descricao_procedimento: dadosCliente.descricaoProcedimento,
                          status: 'Ficha Preenchida',
                          tipo: 'novo',
                          alertas_saude: dadosCliente.alertasSaude || [],
                          respostas_resumo: dadosCliente.respostasResumo || [],
                          assinatura_tipo: dadosCliente.assinaturaTipo,
                          assinatura_img: dadosCliente.assinaturaImg || null,
                        })
                        .select()
                        .single();

                      if (error || !data) {
                        aviso(
                          `Erro ao salvar ficha na nuvem: ${error?.message || 'Tente novamente.'}`,
                          'erro'
                        );
                        return;
                      }

                      const novoClientePerfil: ClientePerfil = {
                        id: data.id,
                        nome: dadosCliente.nome,
                        cpf: dadosCliente.cpf,
                        rg: dadosCliente.rg,
                        nascimento: dadosCliente.nascimento,
                        sexo: dadosCliente.sexo,
                        tipoSanguineo: dadosCliente.tipoSanguineo,
                        comoConheceu: dadosCliente.comoConheceu,
                        instagram: dadosCliente.instagram,
                        telefone: dadosCliente.telefone,
                        email: dadosCliente.email,
                        cep: dadosCliente.cep,
                        endereco: dadosCliente.endereco,
                        bairro: dadosCliente.bairro,
                        cidade: dadosCliente.cidade,
                        servico: dadosCliente.servico,
                        regiaoCorpo: dadosCliente.regiaoCorpo,
                        descricaoProcedimento: dadosCliente.descricaoProcedimento,
                        status: 'Ficha Preenchida',
                        tipo: 'novo',
                        alertasSaude: dadosCliente.alertasSaude || [],
                        respostasResumo: dadosCliente.respostasResumo || [],
                        assinaturaTipo: dadosCliente.assinaturaTipo,
                        assinaturaImg: dadosCliente.assinaturaImg,
                        sessoes: [],
                      };

                      setClientes((prev) => [novoClientePerfil, ...prev]);
                      setClienteSelecionado(novoClientePerfil);
                      if (dadosCliente.estudio) {
                        setEstudioSlot(identificarSlotEstudio(dadosCliente.estudio, perfil));
                      }
                      if (dadosCliente.descricaoProcedimento) {
                        setDescricaoTattoo(dadosCliente.descricaoProcedimento);
                      }
                      if (dadosCliente.regiaoCorpo) setRegiaoTattoo(dadosCliente.regiaoCorpo);
                      setModoCadastro('nenhum');
                      setBusca('');
                      aviso('Ficha salva e vinculada à sessão!', 'sucesso');
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* PASSO 2: BANCADA */}
        <div
          className={`space-y-4 transition-all duration-300 ${
            clienteSelecionado && !fichaPendente
              ? 'opacity-100'
              : 'opacity-40 pointer-events-none'
          }`}
        >
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
            <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs">
              2
            </span>
            A Bancada (Preparo)
          </h3>

          {fotoRefCliente && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 flex items-center justify-between gap-3 animate-in fade-in">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Referência enviada pelo cliente
                </p>
                <p className="text-xs text-gray-600 mt-0.5 truncate">
                  Toque na imagem ao lado para consultar em tela cheia
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFotoRefAmpliada(fotoRefCliente)}
                className="relative rounded-lg overflow-hidden border-2 border-amber-300 shrink-0 bg-white group"
                title="Ampliar referência"
              >
                <img
                  src={fotoRefCliente}
                  alt="Referência do cliente"
                  className="w-16 h-16 object-cover group-hover:scale-105 transition-transform"
                />
                <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] font-bold text-center py-0.5">
                  Ampliar
                </span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={descricaoTattoo}
              onChange={(e) => setDescricaoTattoo(e.target.value)}
              placeholder="O que foi tatuado? (Ex: Floral Fineline)"
              className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              value={regiaoTattoo}
              onChange={(e) => setRegiaoTattoo(e.target.value)}
              placeholder="Região do corpo (Ex: Antebraço)"
              className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setEstudioSlot(1)}
              className={`flex-1 py-4 px-3 rounded-xl border-2 font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                estudioSlot === 1
                  ? `${temaEst1.botaoAtivo} shadow-sm`
                  : 'border-gray-200 text-gray-500 bg-white hover:bg-gray-50'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${temaEst1.bolinha}`} />
              <span>{perfil.estudio1Nome}</span>
            </button>
            <button
              type="button"
              onClick={() => setEstudioSlot(2)}
              className={`flex-1 py-4 px-3 rounded-xl border-2 font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                estudioSlot === 2
                  ? `${temaEst2.botaoAtivo} shadow-sm`
                  : 'border-gray-200 text-gray-500 bg-white hover:bg-gray-50'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${temaEst2.bolinha}`} />
              <span>
                {perfil.estudio2Nome} ({pctEstudio2}%)
              </span>
            </button>
          </div>

          {estudioSlot === 1 && (
            <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-xl shadow-sm space-y-4 animate-in slide-in-from-top-2">
              <div className="flex justify-between items-center flex-wrap gap-2">
                <h4 className="font-bold text-blue-900">Baixa de Materiais da Bancada</h4>
                {totalMateriaisSelecionados > 0 && (
                  <span className="bg-blue-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                    {totalMateriaisSelecionados} material(is) • Custo: R$ {custoMateriais.toFixed(2)}
                  </span>
                )}
              </div>

              {kitsAtivos && kitsProntos.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-purple-800 uppercase tracking-wider mb-2">
                    Kits Prontos (Adicionar com 1 clique)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {kitsProntos.map((kit) => (
                      <button
                        key={kit.id}
                        type="button"
                        onClick={() => aplicarKitPronto(kit)}
                        className="text-left p-3 bg-white border-2 border-purple-200 rounded-xl hover:border-purple-500 hover:bg-purple-50/60 transition-all shadow-xs group"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-sm text-purple-900">{kit.nome}</span>
                          <span className="text-xs bg-purple-100 text-purple-700 font-bold px-2 py-0.5 rounded group-hover:bg-purple-600 group-hover:text-white transition-colors">
                            + Usar
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1">{kit.descricao}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {totalMateriaisSelecionados > 0 && (
                <div className="bg-white border border-blue-200 rounded-xl p-3 space-y-2.5">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-1.5">
                    <span className="text-xs font-bold text-gray-700">
                      Itens selecionados nesta sessão:
                    </span>
                    <button
                      type="button"
                      onClick={() => setMateriaisSelecionados({})}
                      className="text-[11px] text-red-500 font-semibold hover:underline"
                    >
                      Limpar tudo
                    </button>
                  </div>
                  {Object.entries(materiaisSelecionados).map(([idStr, qtd]) => {
                    const prod = produtosPorId.get(Number(idStr));
                    if (!prod) return null;
                    const ehTinta = prod.categoria === 'Tintas';
                    const custoLinha = calcularCustoMaterial(prod, qtd);

                    return (
                      <div
                        key={prod.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm py-1.5 border-b last:border-0 border-gray-50"
                      >
                        <div className="pr-2">
                          <p className="font-semibold text-gray-800 leading-tight">{prod.nome}</p>
                          <p className="text-[11px] text-gray-400">
                            {prod.marca} •{' '}
                            {ehTinta ? (
                              <strong className="text-indigo-700">{formatarMl(qtd)} mL</strong>
                            ) : (
                              `${qtd}x`
                            )}{' '}
                            • R$ {custoLinha.toFixed(2)}
                          </p>
                        </div>

                        {ehTinta ? (
                          <div className="flex items-center gap-1 flex-wrap">
                            {OPCOES_BATOQUE.map((b) => (
                              <button
                                key={b.sigla}
                                type="button"
                                onClick={() => adicionarBatoqueTinta(prod.id, b.ml)}
                                title={`Adicionar batoque ${b.sigla} (${b.label})`}
                                className="px-2 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold hover:bg-indigo-600 hover:text-white transition-colors"
                              >
                                +{b.sigla}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => alterarQtdMaterial(prod.id, qtd - 0.5)}
                              title="Reduzir 0,5 mL"
                              className="px-2 py-1 rounded bg-gray-100 text-gray-700 text-[11px] font-bold hover:bg-gray-200"
                            >
                              -0,5
                            </button>
                            <button
                              type="button"
                              onClick={() => alterarQtdMaterial(prod.id, 0)}
                              title="Remover tinta"
                              className="px-2 py-1 rounded text-red-500 text-xs font-bold hover:bg-red-50"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => alterarQtdMaterial(prod.id, qtd - 1)}
                              className="w-7 h-7 rounded bg-gray-100 font-bold text-gray-700 hover:bg-gray-200"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-bold text-blue-700">{qtd}</span>
                            <button
                              type="button"
                              onClick={() => alterarQtdMaterial(prod.id, qtd + 1)}
                              className="w-7 h-7 rounded bg-blue-100 font-bold text-blue-700 hover:bg-blue-200"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setBuscaEstoque('');
                  setModalEstoqueAberto(true);
                }}
                className="w-full bg-white border-2 border-blue-300 text-blue-700 font-bold py-3.5 rounded-xl hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors text-sm shadow-xs"
              >
                + Abrir Lista do Estoque (Selecionar Itens)
              </button>
            </div>
          )}
        </div>

        {/* PASSO 3: FINALIZAÇÃO */}
        <div
          className={`space-y-6 pt-4 border-t border-gray-100 transition-all duration-300 ${
            clienteSelecionado && !fichaPendente && estudioSlot !== 0
              ? 'opacity-100'
              : 'opacity-40 pointer-events-none'
          }`}
        >
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
            <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs">
              3
            </span>
            Finalização (Tempo, Valor e Foto)
          </h3>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <div className="flex justify-between items-center mb-2 flex-wrap gap-2">
              <label className="text-sm font-semibold text-gray-700">
                Tempo de Sessão (Horas)
              </label>
              {valor && (
                <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded-full">
                  Rendimento: R$ {valorHoraReal.toFixed(2)}/hora
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {OPCOES_DURACAO.map((op) => (
                <button
                  key={op.valor}
                  type="button"
                  onClick={() => setDuracaoHoras(op.valor)}
                  className={`py-2.5 rounded-xl font-bold text-sm border-2 transition-all ${
                    duracaoHoras === op.valor
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-300'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`rounded-xl border-2 transition-all overflow-hidden ${
              temSinal
                ? 'border-amber-400 bg-amber-50/40 shadow-sm'
                : 'border-gray-200 bg-gray-50/70 hover:border-gray-300'
            }`}
          >
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-gray-800 text-base">Sinal Pago</p>
                <p className="text-xs text-gray-500">
                  {temSinal
                    ? 'Sinal ativado para desconto no valor restante'
                    : 'Desligado (Flash / pagamento integral na hora)'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={temSinal}
                onClick={() => setTemSinal((prev) => !prev)}
                className={`relative inline-flex items-center w-16 h-8 rounded-full transition-colors duration-300 focus:outline-none shrink-0 ${
                  temSinal ? 'bg-amber-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`absolute left-2 text-[10px] font-bold tracking-wider transition-opacity ${
                    temSinal ? 'text-white/80 opacity-100' : 'opacity-0'
                  }`}
                >
                  ON
                </span>
                <span
                  className={`absolute right-2 text-[10px] font-bold tracking-wider transition-opacity ${
                    !temSinal ? 'text-gray-600/80 opacity-100' : 'opacity-0'
                  }`}
                >
                  OFF
                </span>
                <span
                  className={`inline-block w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                    temSinal ? 'translate-x-9' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {temSinal && (
              <div className="px-4 pb-4 pt-1 border-t border-amber-200/70 space-y-3 animate-in slide-in-from-top-2">
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setTipoSinal('porcentagem')}
                    className={`py-3 px-3 rounded-xl border-2 font-bold text-sm transition-all ${
                      tipoSinal === 'porcentagem'
                        ? 'border-amber-500 bg-white text-amber-800 shadow-xs'
                        : 'border-gray-200 bg-white/60 text-gray-500 hover:bg-white'
                    }`}
                  >
                    Porcentagem ({pctSinal}%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoSinal('cheio')}
                    className={`py-3 px-3 rounded-xl border-2 font-bold text-sm transition-all ${
                      tipoSinal === 'cheio'
                        ? 'border-amber-500 bg-white text-amber-800 shadow-xs'
                        : 'border-gray-200 bg-white/60 text-gray-500 hover:bg-white'
                    }`}
                  >
                    Valor Cheio
                  </button>
                </div>

                {tipoSinal === 'porcentagem' ? (
                  <div className="bg-white p-3 rounded-lg border border-amber-200 flex justify-between items-center text-sm">
                    <span className="text-gray-600">
                      Sinal calculado ({pctSinal}% do total):
                    </span>
                    <span className="font-bold text-amber-700 text-base">
                      R$ {valorSinalCalculado.toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <div className="bg-white p-3 rounded-lg border border-amber-200">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Valor do Sinal pago (R$)
                    </label>
                    <input
                      type="number"
                      value={valorSinalManual}
                      onChange={(e) => setValorSinalManual(e.target.value)}
                      placeholder="Ex: 100.00"
                      className="w-full p-2.5 text-base font-bold bg-gray-50 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Valor Total do Trabalho (R$)
            </label>
            <input
              type="number"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="w-full p-4 text-xl font-bold border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
              placeholder="Ex: 450.00"
            />

            {valor && (
              <div className="mt-3 bg-white p-3.5 rounded-lg border border-green-100 shadow-sm space-y-2">
                {temSinal && (
                  <>
                    <div className="flex justify-between text-xs text-amber-700 font-semibold">
                      <span>
                        Sinal já pago ({tipoSinal === 'porcentagem' ? `${pctSinal}%` : 'Valor cheio'}):
                      </span>
                      <span>- R$ {valorSinalCalculado.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-blue-800 font-bold border-b border-gray-100 pb-2">
                      <span>Restante a cobrar agora:</span>
                      <span>R$ {restanteAReceber.toFixed(2)}</span>
                    </div>
                  </>
                )}

                {estudioSlot === 1 && custoMateriais > 0 && (
                  <div className="flex justify-between text-xs text-red-600">
                    <span>Custo dos materiais usados:</span>
                    <span>- R$ {custoMateriais.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center pt-0.5">
                  <span className="text-gray-600 font-medium">
                    Lucro Líquido Total ({nomeEstudioAtivo}):
                  </span>
                  <span className="font-bold text-green-600 text-lg">
                    R$ {lucroLiquido.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm">
            {!foto && !cameraAtiva && (
              <button
                type="button"
                onClick={abrirCamera}
                className="w-full py-10 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:bg-gray-50 hover:text-blue-600 hover:border-blue-400 transition-colors font-semibold text-sm"
              >
                Fotografar Tattoo Finalizada
              </button>
            )}
            {cameraAtiva && (
              <div className="relative rounded-lg overflow-hidden bg-black">
                <video ref={videoRef} autoPlay playsInline className="w-full h-auto" />
                <div className="absolute bottom-5 inset-x-0 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={pararCamera}
                    className="bg-black/70 text-white font-bold px-5 py-3 rounded-full text-sm border border-white/20"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={tirarFoto}
                    className="bg-white text-black font-bold px-8 py-3 rounded-full shadow-2xl border-4 border-gray-200 active:scale-95 transition-transform"
                  >
                    Capturar
                  </button>
                </div>
              </div>
            )}
            {foto && (
              <div className="space-y-3">
                <img
                  src={foto}
                  alt="Tattoo finalizada"
                  className="w-full rounded-lg border border-gray-200 shadow-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setFoto(null)}
                    className="text-sm text-red-500 font-medium hover:underline"
                  >
                    Tirar outra foto
                  </button>
                </div>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <button
            type="button"
            disabled={estudioSlot === 0 || !valor || !clienteSelecionado || fichaPendente}
            onClick={finalizarSessao}
            className={`w-full text-white text-lg font-bold py-4 rounded-xl shadow-md transition-all ${
              estudioSlot === 0 || !valor || !clienteSelecionado || fichaPendente
                ? 'bg-gray-300 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700 hover:shadow-lg'
            }`}
          >
            Concluir Sessão
          </button>
        </div>
      </div>

      {/* MODAL PARA AMPLIAR FOTO DE REFERÊNCIA */}
      {fotoRefAmpliada && (
        <div
          onClick={() => setFotoRefAmpliada(null)}
          className="fixed inset-0 bg-black/80 backdrop-blur-xs z-[60] flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl animate-in zoom-in-95"
          >
            <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100">
              <span className="font-bold text-sm text-gray-800">Referência do Cliente</span>
              <button
                type="button"
                onClick={() => setFotoRefAmpliada(null)}
                className="text-gray-400 hover:text-gray-800 font-bold px-2"
              >
                ✕
              </button>
            </div>
            <div className="bg-black/95 flex items-center justify-center p-2">
              <img
                src={fotoRefAmpliada}
                alt="Referência ampliada"
                className="max-h-[75vh] w-auto object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL SELEÇÃO DE MATERIAIS (COM BATOQUES P/M/G/GG PARA TINTAS) */}
      {modalEstoqueAberto && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95">
            <div className="bg-blue-50 p-4 border-b border-blue-100 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-blue-900 text-lg">
                  Selecionar Materiais do Estoque
                </h3>
                <p className="text-xs text-blue-700">
                  Para tintas, toque no tamanho do batoque (P, M, G ou GG)
                </p>
              </div>
              <button
                onClick={() => setModalEstoqueAberto(false)}
                className="text-gray-400 hover:text-gray-700 font-bold px-2"
              >
                ✕
              </button>
            </div>

            <div className="p-4 border-b border-gray-100">
              <input
                type="text"
                value={buscaEstoque}
                onChange={(e) => setBuscaEstoque(e.target.value)}
                placeholder="Buscar cartucho, tinta, luva..."
                className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
            </div>

            <div className="p-4 overflow-y-auto divide-y divide-gray-100 space-y-1">
              {estoqueFiltradoModal.map((item) => {
                const qtdEscolhida = materiaisSelecionados[item.id] || 0;
                const ehTinta = item.categoria === 'Tintas';

                if (ehTinta) {
                  const vol = obterVolumeTinta(item);
                  const mlRest = item.quantidade === 0 ? 0 : item.mlRestante ?? vol;

                  return (
                    <div key={item.id} className="py-3 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-sm text-gray-800">{item.nome}</p>
                          <p className="text-xs text-gray-500">
                            {item.marca} • Frasco aberto:{' '}
                            <strong
                              className={mlRest <= 5 ? 'text-red-600' : 'text-emerald-700'}
                            >
                              {formatarMl(mlRest)}mL
                            </strong>{' '}
                            ({item.quantidade} {item.medida})
                          </p>
                        </div>
                        {qtdEscolhida > 0 && (
                          <span className="inline-flex items-center gap-1.5 bg-indigo-100 text-indigo-800 text-xs font-bold px-2.5 py-1 rounded-full shrink-0">
                            {formatarMl(qtdEscolhida)} mL
                            <button
                              type="button"
                              onClick={() => alterarQtdMaterial(item.id, 0)}
                              className="text-indigo-500 hover:text-red-600 ml-0.5"
                              title="Zerar tinta"
                            >
                              ✕
                            </button>
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-4 gap-1.5">
                        {OPCOES_BATOQUE.map((b) => (
                          <button
                            key={b.sigla}
                            type="button"
                            onClick={() => adicionarBatoqueTinta(item.id, b.ml)}
                            className="py-2 px-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 text-indigo-800 transition-colors text-center"
                          >
                            <span className="block text-xs font-extrabold leading-tight">
                              +{b.sigla}
                            </span>
                            <span className="block text-[10px] opacity-80 leading-tight">
                              {b.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-gray-800">{item.nome}</p>
                      <p className="text-xs text-gray-500">
                        {item.marca} • Disponível:{' '}
                        <strong className="text-gray-700">{item.quantidade}</strong> • Custo: R${' '}
                        {item.custoUnitario.toFixed(2)}
                      </p>
                    </div>

                    {qtdEscolhida === 0 ? (
                      <button
                        type="button"
                        onClick={() => alterarQtdMaterial(item.id, 1)}
                        className="bg-blue-600 text-white text-xs font-bold px-3.5 py-2 rounded-lg hover:bg-blue-700 shadow-xs shrink-0"
                      >
                        + Adicionar
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-lg p-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => alterarQtdMaterial(item.id, qtdEscolhida - 1)}
                          className="w-7 h-7 bg-white rounded font-bold text-blue-800 shadow-xs"
                        >
                          -
                        </button>
                        <span className="w-6 text-center font-bold text-sm text-blue-800">
                          {qtdEscolhida}
                        </span>
                        <button
                          type="button"
                          onClick={() => alterarQtdMaterial(item.id, qtdEscolhida + 1)}
                          className="w-7 h-7 bg-white rounded font-bold text-blue-800 shadow-xs"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-gray-100 bg-white">
              <button
                type="button"
                onClick={() => setModalEstoqueAberto(false)}
                className="w-full bg-blue-600 text-white font-bold py-3.5 rounded-xl hover:bg-blue-700 shadow-md"
              >
                Confirmar Materiais ({totalMateriaisSelecionados} selecionados)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}