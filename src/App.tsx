import FormOrcamentoPublico from './FormOrcamentoPublico';
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { useNotificacao } from './Notificacao';
import Login from './Login';
import Dashboard from './Dashboard';
import Clientes from './Clientes';
import NovaSessao from './NovaSessao';
import Estoque from './Estoque';
import Financas from './Financas';
import OrcamentoRapido from './OrcamentoRapido';
import ModalNovidades, { VERSAO_ATUAL_SISTEMA } from './ModalNovidades';
import ModalConfiguracoes, { type AbaModalConfig } from './ModalConfiguracoes';
import {
  PERFIL_PADRAO,
  mapPerfilUsuario,
  obterTemaCor,
  type PerfilUsuario,
} from './configUsuario';
import type { ClientePerfil, Produto, SessaoHistorico } from './types';

type Aba = 'dashboard' | 'clientes' | 'sessao' | 'estoque' | 'financas' | 'orcamento';

type ClienteComUser = ClientePerfil & { userId?: string };
type ProdutoComUser = Produto & { userId?: string };

type ClienteFoco = {
  nome: string;
  estudio?: string;
  descricao?: string;
};

type RascunhoAgendamento = {
  cliente: string;
  telefone: string;
  titulo: string;
  estudio: string;
};

type RegistroLeituraVersao = {
  primeiroAcesso: number;
  confirmado: boolean;
};

const JANELA_AVISO_TRES_DIAS_MS = 3 * 24 * 60 * 60 * 1000;

const FOTO_PRODUTO_PADRAO =
  'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?auto=format&fit=crop&q=80&w=400&h=400&dpr=2';

const Icone = ({ tipo, className = 'w-5 h-5' }: { tipo: string; className?: string }) => {
  const props = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (tipo) {
    case 'inicio':
      return (
        <svg {...props}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
          <path d="M9 21v-6h6v6" />
        </svg>
      );
    case 'clientes':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'estoque':
      return (
        <svg {...props}>
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5" />
          <path d="M12 22V12" />
        </svg>
      );
    case 'financas':
      return (
        <svg {...props}>
          <line x1="12" y1="2" x2="12" y2="22" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      );
    case 'raio':
      return (
        <svg {...props}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    case 'info':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      );
    case 'mais':
      return (
        <svg {...props} strokeWidth={2.5}>
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      );
    case 'config':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'chave':
      return (
        <svg {...props}>
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'mensagem':
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case 'escudo':
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case 'sair':
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    default:
      return null;
  }
};

const detectarVolumeMlPeloNome = (nome: string): number => {
  const m = (nome || '').match(/(\d+(?:[.,]\d+)?)\s*ml\b/i);
  if (m) {
    const val = parseFloat(m[1].replace(',', '.'));
    if (val > 0) return val;
  }
  return 30;
};

const calcularBaixaTinta = (prod: Produto, mlGasto: number) => {
  const volume =
    prod.volumeFrascoMl && prod.volumeFrascoMl > 0
      ? prod.volumeFrascoMl
      : detectarVolumeMlPeloNome(prod.nome);

  if (prod.quantidade <= 0) {
    return { novaQtd: 0, novoMlRestante: 0, volume };
  }

  const mlAbertoAtual =
    prod.mlRestante !== undefined && prod.mlRestante > 0
      ? Math.min(prod.mlRestante, volume)
      : volume;

  const totalMlAntes = (prod.quantidade - 1) * volume + mlAbertoAtual;
  const totalMlDepois = Math.max(0, Number((totalMlAntes - mlGasto).toFixed(2)));

  if (totalMlDepois <= 0) {
    return { novaQtd: 0, novoMlRestante: 0, volume };
  }

  const novaQtd = Math.ceil(totalMlDepois / volume);
  const resto = Number((totalMlDepois % volume).toFixed(2));
  const novoMlRestante = resto === 0 ? volume : resto;

  return { novaQtd, novoMlRestante, volume };
};

const mapProduto = (p: any): ProdutoComUser => {
  const ehTinta = (p.categoria || '') === 'Tintas';
  const volumeFrascoMl = ehTinta
    ? Number(p.volume_frasco_ml) > 0
      ? Number(p.volume_frasco_ml)
      : detectarVolumeMlPeloNome(p.nome)
    : undefined;
  const mlRestante = ehTinta
    ? p.ml_restante !== null && p.ml_restante !== undefined
      ? Number(p.ml_restante)
      : (p.quantidade ?? 0) > 0
      ? volumeFrascoMl
      : 0
    : undefined;

  return {
    id: p.id,
    userId: p.user_id,
    nome: p.nome,
    marca: p.marca || '',
    categoria: p.categoria || 'Diversos',
    quantidade: p.quantidade ?? 0,
    minimo: p.minimo ?? 0,
    medida: p.medida || 'unidades',
    custoUnitario: Number(p.custo_unitario) || 0,
    foto: p.foto || FOTO_PRODUTO_PADRAO,
    lote: p.lote || '-',
    validade: p.validade || '-',
    volumeFrascoMl,
    mlRestante,
  };
};

const mapSessao = (s: any): SessaoHistorico => ({
  id: s.id,
  data: s.data,
  estudio: s.estudio,
  descricao: s.descricao,
  regiao: s.regiao,
  duracaoHoras: Number(s.duracao_horas) || 0,
  valorTotal: Number(s.valor_total) || 0,
  valorSinal: Number(s.valor_sinal) || 0,
  valorRestante: Number(s.valor_restante) || 0,
  custoMateriais: Number(s.custo_materiais) || 0,
  lucroLiquido: Number(s.lucro_liquido) || 0,
  foto: s.foto || '',
  materiais: s.materiais || '',
});

const mapCliente = (c: any): ClienteComUser => ({
  id: c.id,
  userId: c.user_id,
  nome: c.nome,
  cpf: c.cpf || '-',
  rg: c.rg || '',
  nascimento: c.nascimento || '-',
  sexo: c.sexo || '',
  tipoSanguineo: c.tipo_sanguineo || 'Não informado',
  comoConheceu: c.como_conheceu || '',
  instagram: c.instagram || '',
  telefone: c.telefone || '',
  email: c.email || '',
  cep: c.cep || '',
  endereco: c.endereco || '',
  bairro: c.bairro || '',
  cidade: c.cidade || 'Curitiba/PR',
  servico: c.servico || 'Tatuagem',
  regiaoCorpo: c.regiao_corpo || '',
  descricaoProcedimento: c.descricao_procedimento || '',
  status: c.status || 'Orçamento Aberto',
  tipo: c.tipo || 'novo',
  orcamentoPendente: c.orcamento_pendente || undefined,
  alertasSaude: c.alertas_saude || [],
  respostasResumo: c.respostas_resumo || [],
  assinaturaTipo: c.assinatura_tipo || 'Pendente de preenchimento',
  assinaturaImg: c.assinatura_img || undefined,
  sessoes: (c.sessoes || []).map(mapSessao),
});

const gerarIniciaisConta = (nome: string, siglaSalva?: string) => {
  const limpa = (siglaSalva || '').trim().toUpperCase().slice(0, 2);
  if (limpa) return limpa;
  const partes = (nome || '').trim().split(/\s+/).filter(Boolean);
  if (partes.length >= 2) return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return 'BA';
};

export default function App() {
  const { aviso, confirmar } = useNotificacao();
  const avisoRef = useRef(aviso);
  avisoRef.current = aviso;

  const [origemRetorno, setOrigemRetorno] = useState<'financas' | null>(null);
  const [sessaoAuth, setSessaoAuth] = useState<any>(null);
  const [verificandoAuth, setVerificandoAuth] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<Aba>('dashboard');
  const [carregando, setCarregando] = useState(true);
  const [clienteFoco, setClienteFoco] = useState<ClienteFoco | null>(null);
  const [rascunhoAgendamento, setRascunhoAgendamento] = useState<RascunhoAgendamento | null>(null);
  const [produtos, setProdutos] = useState<ProdutoComUser[]>([]);
  const [clientes, setClientes] = useState<ClienteComUser[]>([]);

  // Perfil completo do usuário logado + lista global (quando Admin)
  const [perfilUsuario, setPerfilUsuario] = useState<PerfilUsuario>({
    id: '',
    email: '',
    ...PERFIL_PADRAO,
  });
  const [todosPerfis, setTodosPerfis] = useState<PerfilUsuario[]>([]);
  const [usuarioFiltroId, setUsuarioFiltroId] = useState<string>('todos');

  // Estados do Modal de Novidades / Informativos
  const [modalNovidadesAberto, setModalNovidadesAberto] = useState(false);
  const [versaoJaConfirmada, setVersaoJaConfirmada] = useState(false);
  const [temNovidadePendente, setTemNovidadePendente] = useState(false);

  // Estados do Menu da Conta e Modal de Configurações
  const [menuContaAberto, setMenuContaAberto] = useState(false);
  const [modalConfigAberto, setModalConfigAberto] = useState(false);
  const [abaModalConfig, setAbaModalConfig] = useState<AbaModalConfig>('perfil');
  const [onboardingObrigatorio, setOnboardingObrigatorio] = useState(false);
  const menuContaRef = useRef<HTMLDivElement>(null);

  const userId: string = sessaoAuth?.user?.id || '';
  const emailUsuario: string = sessaoAuth?.user?.email || '';
  const isAdmin = perfilUsuario.role === 'admin';

  const nomeExibicaoTopo =
    perfilUsuario.nomeExibicao ||
    sessaoAuth?.user?.user_metadata?.nome ||
    'BaiersArt Studio';

  const siglaAvatar = gerarIniciaisConta(
    nomeExibicaoTopo,
    perfilUsuario.sigla || sessaoAuth?.user?.user_metadata?.sigla
  );

  const temaEstudio1 = obterTemaCor(perfilUsuario.estudio1Cor);
  const temaEstudio2 = obterTemaCor(perfilUsuario.estudio2Cor);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => setSessaoAuth(session))
      .catch((err) => console.error('Erro ao verificar sessão:', err))
      .finally(() => setVerificandoAuth(false));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        sessionStorage.clear();
        setUsuarioFiltroId('todos');
        setTodosPerfis([]);
      }
      setSessaoAuth(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fecha o menu da conta ao clicar fora
  useEffect(() => {
    if (!menuContaAberto) return;
    const aoClicarFora = (e: MouseEvent) => {
      if (menuContaRef.current && !menuContaRef.current.contains(e.target as Node)) {
        setMenuContaAberto(false);
      }
    };
    document.addEventListener('mousedown', aoClicarFora);
    return () => document.removeEventListener('mousedown', aoClicarFora);
  }, [menuContaAberto]);

  // Verifica aviso de Novidades (3 dias + confirmação)
  useEffect(() => {
    if (!userId) return;

    const chaveStorage = `baiersart_novidades_${userId}_${VERSAO_ATUAL_SISTEMA}`;
    const chaveSessaoAdiado = `baiersart_novidades_adiado_${userId}_${VERSAO_ATUAL_SISTEMA}`;

    let registro: RegistroLeituraVersao = {
      primeiroAcesso: Date.now(),
      confirmado: false,
    };

    try {
      const salvo = localStorage.getItem(chaveStorage);
      if (salvo) {
        registro = JSON.parse(salvo);
      } else {
        localStorage.setItem(chaveStorage, JSON.stringify(registro));
      }
    } catch {
      // Ignora erro de storage
    }

    const dentroDosTresDias =
      Date.now() - registro.primeiroAcesso <= JANELA_AVISO_TRES_DIAS_MS;
    const pendente = dentroDosTresDias && !registro.confirmado;
    const adiadoNestaSessao = sessionStorage.getItem(chaveSessaoAdiado) === '1';

    setVersaoJaConfirmada(registro.confirmado);
    setTemNovidadePendente(pendente);

    if (pendente && !adiadoNestaSessao && !onboardingObrigatorio) {
      setModalNovidadesAberto(true);
    }
  }, [userId, onboardingObrigatorio]);

  const confirmarLeituraNovidades = () => {
    if (userId) {
      const chaveStorage = `baiersart_novidades_${userId}_${VERSAO_ATUAL_SISTEMA}`;
      let primeiroAcesso = Date.now();
      try {
        const salvo = localStorage.getItem(chaveStorage);
        if (salvo) {
          primeiroAcesso = JSON.parse(salvo).primeiroAcesso || primeiroAcesso;
        }
        localStorage.setItem(
          chaveStorage,
          JSON.stringify({ primeiroAcesso, confirmado: true })
        );
      } catch {
        // Ignora erro de storage
      }
    }
    setVersaoJaConfirmada(true);
    setTemNovidadePendente(false);
    setModalNovidadesAberto(false);
    aviso(`Atualizações da versão ${VERSAO_ATUAL_SISTEMA} confirmadas!`, 'sucesso');
  };

  const adiarLeituraNovidades = () => {
    if (userId) {
      const chaveSessaoAdiado = `baiersart_novidades_adiado_${userId}_${VERSAO_ATUAL_SISTEMA}`;
      sessionStorage.setItem(chaveSessaoAdiado, '1');
    }
    setModalNovidadesAberto(false);
  };

  const abrirModalConfig = (aba: AbaModalConfig) => {
    setMenuContaAberto(false);
    setAbaModalConfig(aba);
    setModalConfigAberto(true);
  };

  const aoAtualizarPerfil = (novoPerfil: PerfilUsuario) => {
    setPerfilUsuario(novoPerfil);
    setOnboardingObrigatorio(false);
    setTodosPerfis((prev) =>
      prev.some((u) => u.id === novoPerfil.id)
        ? prev.map((u) => (u.id === novoPerfil.id ? novoPerfil : u))
        : [...prev, novoPerfil]
    );
  };

  const solicitarSaidaConta = () => {
    setMenuContaAberto(false);
    confirmar({
      titulo: 'Sair da conta',
      mensagem: 'Deseja encerrar sua sessão neste aparelho?',
      textoConfirmar: 'Sim, sair',
      onConfirmar: async () => {
        await supabase.auth.signOut();
      },
    });
  };

  // Carrega perfil, produtos e clientes do usuário (ou de todos se Admin)
  useEffect(() => {
    if (!userId) return;

    let ativo = true;
    const carregarTudo = async () => {
      setCarregando(true);
      try {
        const [perfisRes, prodRes, cliRes] = await Promise.all([
          supabase.from('perfis').select('*').order('created_at', { ascending: true }),
          supabase.from('produtos').select('*').order('id', { ascending: true }),
          supabase.from('clientes').select('*, sessoes(*)').order('id', { ascending: false }),
        ]);

        if (!ativo) return;

        const listaPerfis = (perfisRes.data || []).map((r) => mapPerfilUsuario(r));
        const meuRow = (perfisRes.data || []).find((r: any) => r.id === userId);
        const meuPerfil = meuRow
          ? mapPerfilUsuario(meuRow, emailUsuario)
          : {
              id: userId,
              email: emailUsuario,
              ...PERFIL_PADRAO,
              nomeExibicao: sessaoAuth?.user?.user_metadata?.nome || '',
              sigla: sessaoAuth?.user?.user_metadata?.sigla || '',
            };

        setPerfilUsuario(meuPerfil);
        if (meuPerfil.role === 'admin') {
          setTodosPerfis(listaPerfis);
        }

        // Primeiro acesso de usuário comum sem perfil configurado -> abre Onboarding
        if (!meuPerfil.perfilConfigurado && meuPerfil.role !== 'admin') {
          setOnboardingObrigatorio(true);
          setAbaModalConfig('perfil');
          setModalConfigAberto(true);
        } else {
          setOnboardingObrigatorio(false);
        }

        if (!prodRes.error && prodRes.data) setProdutos(prodRes.data.map(mapProduto));
        if (!cliRes.error && cliRes.data) setClientes(cliRes.data.map(mapCliente));
      } catch (err) {
        console.error('Erro ao conectar com o Supabase:', err);
      } finally {
        if (ativo) setCarregando(false);
      }
    };

    carregarTudo();
    return () => {
      ativo = false;
    };
  }, [userId, emailUsuario, sessaoAuth?.user?.user_metadata?.nome, sessaoAuth?.user?.user_metadata?.sigla]);

  useEffect(() => {
    if (!userId) return;

    const atualizarClientes = async () => {
      const { data, error } = await supabase
        .from('clientes')
        .select('*, sessoes(*)')
        .order('id', { ascending: false });

      if (!error && data) {
        setClientes(data.map(mapCliente));
      }
    };

    const canal = supabase
      .channel('clientes-tempo-real')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'clientes' },
        (payload) => {
          atualizarClientes();
          if (payload.eventType === 'INSERT') {
            const nomeNovo = (payload.new as { nome?: string })?.nome;
            avisoRef.current(
              nomeNovo
                ? `Novo cadastro recebido: ${nomeNovo}`
                : 'Novo orçamento ou cadastro recebido!',
              'sucesso'
            );
          }
        }
      )
      .subscribe();

    const aoVoltarAba = () => {
      if (document.visibilityState === 'visible') {
        atualizarClientes();
      }
    };

    document.addEventListener('visibilitychange', aoVoltarAba);

    return () => {
      document.removeEventListener('visibilitychange', aoVoltarAba);
      supabase.removeChannel(canal);
    };
  }, [userId]);

  // Dados filtrados quando o Admin seleciona um tatuador específico no topo
  const clientesVisiveis = useMemo(() => {
    if (!isAdmin || usuarioFiltroId === 'todos') return clientes;
    return clientes.filter((c) => c.userId === usuarioFiltroId);
  }, [clientes, isAdmin, usuarioFiltroId]);

  const produtosVisiveis = useMemo(() => {
    if (!isAdmin || usuarioFiltroId === 'todos') return produtos;
    return produtos.filter((p) => p.userId === usuarioFiltroId);
  }, [produtos, isAdmin, usuarioFiltroId]);

  const mapaPerfis = useMemo(() => {
    const mapa: Record<string, PerfilUsuario> = {};
    if (perfilUsuario.id) mapa[perfilUsuario.id] = perfilUsuario;
    for (const u of todosPerfis) {
      mapa[u.id] = u;
    }
    return mapa;
  }, [perfilUsuario, todosPerfis]);

  const navegarPara = useCallback((aba: Aba, limparFoco = true) => {
    setOrigemRetorno(null);
    if (limparFoco) setClienteFoco(null);
    setAbaAtiva(aba);
  }, []);

  const registrarSessaoConcluida = async (
    clienteId: number,
    novaSessao: SessaoHistorico,
    materiaisGastos: { [produtoId: number]: number }
  ) => {
    const { data: sessaoSalva } = await supabase
      .from('sessoes')
      .insert({
        user_id: userId,
        cliente_id: clienteId,
        data: novaSessao.data,
        estudio: novaSessao.estudio,
        descricao: novaSessao.descricao,
        regiao: novaSessao.regiao,
        duracao_horas: novaSessao.duracaoHoras,
        valor_total: novaSessao.valorTotal,
        valor_sinal: novaSessao.valorSinal,
        valor_restante: novaSessao.valorRestante,
        custo_materiais: novaSessao.custoMateriais,
        lucro_liquido: novaSessao.lucroLiquido,
        foto: novaSessao.foto,
        materiais: novaSessao.materiais,
      })
      .select()
      .single();

    const sessaoFinal = sessaoSalva ? { ...novaSessao, id: sessaoSalva.id } : novaSessao;
    const clienteAtual = clientes.find((c) => c.id === clienteId);
    const totalSessoes = (clienteAtual?.sessoes.length || 0) + 1;
    const novoStatus = `Cliente (${totalSessoes} ${totalSessoes === 1 ? 'tattoo' : 'tattoos'})`;

    const produtosPorId = new Map(produtos.map((p) => [p.id, p]));
    const alteracoesEstoque = new Map<
      number,
      { quantidade: number; mlRestante?: number; volumeFrascoMl?: number }
    >();

    const updatesEstoque = Object.entries(materiaisGastos).flatMap(([prodIdStr, qtdGasta]) => {
      if (qtdGasta <= 0) return [];
      const prod = produtosPorId.get(Number(prodIdStr));
      if (!prod) return [];

      if (prod.categoria === 'Tintas') {
        const { novaQtd, novoMlRestante, volume } = calcularBaixaTinta(prod, qtdGasta);
        alteracoesEstoque.set(prod.id, {
          quantidade: novaQtd,
          mlRestante: novoMlRestante,
          volumeFrascoMl: volume,
        });
        return [
          supabase
            .from('produtos')
            .update({
              quantidade: novaQtd,
              ml_restante: novoMlRestante,
              volume_frasco_ml: volume,
            })
            .eq('id', prod.id),
        ];
      }

      const novaQtd = Math.max(0, prod.quantidade - qtdGasta);
      alteracoesEstoque.set(prod.id, { quantidade: novaQtd });
      return [supabase.from('produtos').update({ quantidade: novaQtd }).eq('id', prod.id)];
    });

    await Promise.all([
      supabase
        .from('clientes')
        .update({ tipo: 'fidelizado', status: novoStatus, orcamento_pendente: null })
        .eq('id', clienteId),
      ...updatesEstoque,
    ]);

    setClientes((prev) =>
      prev.map((cli) =>
        cli.id === clienteId
          ? {
              ...cli,
              tipo: 'fidelizado',
              status: novoStatus,
              orcamentoPendente: undefined,
              sessoes: [sessaoFinal, ...cli.sessoes],
            }
          : cli
      )
    );

    if (alteracoesEstoque.size > 0) {
      setProdutos((prev) =>
        prev.map((prod) => {
          const alt = alteracoesEstoque.get(prod.id);
          return alt ? { ...prod, ...alt } : prod;
        })
      );
    }
  };

  const registrarOrcamentoLead = async (dados: any) => {
    const orcamentoObj = {
      valor: dados.valor,
      estudio: dados.estudio,
      descricao: dados.descricao,
      data: new Date().toLocaleDateString('pt-BR'),
      ...(dados.fotoRef ? { fotoRef: dados.fotoRef } : {}),
    };

    const statusInicial = dados.aprovadoComSinal ? 'Agendado (Sinal Pago)' : 'Orçamento Aberto';
    const instaFinal =
      dados.semInstagram || !dados.instagram || dados.instagram === '-'
        ? '-'
        : dados.instagram.startsWith('@')
        ? dados.instagram
        : `@${dados.instagram}`;

    const existente = clientesVisiveis.find(
      (c) => c.nome.trim().toLowerCase() === String(dados.nome || '').trim().toLowerCase()
    );

    if (existente) {
      const { error } = await supabase
        .from('clientes')
        .update({
          telefone: dados.whatsapp || existente.telefone,
          instagram: instaFinal !== '-' ? instaFinal : existente.instagram,
          descricao_procedimento: dados.descricao,
          status: existente.tipo === 'fidelizado' ? existente.status : statusInicial,
          orcamento_pendente: orcamentoObj,
        })
        .eq('id', existente.id);

      if (error) {
        aviso(`Erro ao atualizar cliente no banco: ${error.message}`, 'erro');
        return;
      }

      setClientes((prev) =>
        prev.map((c) =>
          c.id === existente.id
            ? {
                ...c,
                telefone: dados.whatsapp || c.telefone,
                instagram: instaFinal !== '-' ? instaFinal : c.instagram,
                descricaoProcedimento: dados.descricao,
                status: c.tipo === 'fidelizado' ? c.status : statusInicial,
                orcamentoPendente: orcamentoObj,
              }
            : c
        )
      );
    } else {
      const { data, error } = await supabase
        .from('clientes')
        .insert({
          user_id: userId,
          nome: dados.nome,
          cpf: '-',
          nascimento: '-',
          tipo_sanguineo: 'Não informado',
          instagram: instaFinal,
          telefone: dados.whatsapp || '-',
          email: '-',
          cidade: 'Curitiba/PR',
          descricao_procedimento: dados.descricao,
          status: statusInicial,
          tipo: 'novo',
          orcamento_pendente: orcamentoObj,
          alertas_saude: [],
          respostas_resumo: [],
          assinatura_tipo: 'Pendente de preenchimento',
        })
        .select()
        .single();

      if (error) {
        aviso(`Erro ao salvar no banco: ${error.message}`, 'erro');
        return;
      }

      setClientes((prev) => [mapCliente({ ...data, sessoes: [] }), ...prev]);
    }

    if (dados.aprovadoComSinal) {
      setRascunhoAgendamento({
        cliente: dados.nome,
        telefone: dados.whatsapp,
        titulo: dados.descricao,
        estudio: dados.estudio,
      });
      setOrigemRetorno(null);
      setClienteFoco(null);
      setAbaAtiva('dashboard');
      aviso('Orçamento aprovado! Defina a data e o horário na agenda.', 'sucesso');
    } else {
      aviso(`Lead ${dados.nome} salvo com sucesso na aba Clientes!`, 'sucesso');
      navegarPara('clientes', false);
    }
  };

  const abrirSessaoComAgendamento = (dados?: ClienteFoco) => {
    setOrigemRetorno(null);
    setClienteFoco(dados || null);
    setAbaAtiva('sessao');
  };

  const abrirFichaClientePorNome = (nome?: string) => {
    setClienteFoco(nome ? { nome } : null);
    setAbaAtiva('clientes');
  };

  const limparRascunhoAgendamento = useCallback(() => {
    setRascunhoAgendamento(null);
  }, []);

  if (new URLSearchParams(window.location.search).has('orcamento')) {
    return <FormOrcamentoPublico />;
  }

  if (verificandoAuth) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400 text-sm antialiased">
        Verificando acesso...
      </div>
    );
  }

  if (!sessaoAuth) {
    return <Login />;
  }

  const titulosAbaDinamico: Record<Aba, string> = {
    dashboard: nomeExibicaoTopo,
    clientes: 'Meus Clientes',
    sessao: 'Registrar Trabalho',
    estoque: 'Gestão de Estoque',
    financas: 'Meu Dinheiro',
    orcamento: 'Orçamento Rápido',
  };

  const classeBotaoNav = (aba: Aba) =>
    `flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
      abaAtiva === aba ? 'text-blue-600 font-bold' : 'text-gray-400 hover:text-gray-600'
    }`;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900 antialiased">
      <header className="bg-white/95 backdrop-blur-md border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-5xl mx-auto w-full px-4 md:px-6 py-4 flex justify-between items-center gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {/* AVATAR INTERATIVO COM MENU DA CONTA & CONFIGURAÇÕES */}
            <div className="relative shrink-0" ref={menuContaRef}>
              <button
                type="button"
                onClick={() => setMenuContaAberto((prev) => !prev)}
                className={`w-10 h-10 text-white rounded-full flex items-center justify-center font-bold text-base transition-all cursor-pointer select-none shadow-xs ${
                  temaEstudio1.bolinha
                } ${
                  menuContaAberto
                    ? 'ring-2 ring-gray-900 ring-offset-2'
                    : 'hover:opacity-90 hover:scale-105'
                }`}
                title="Conta, estúdios e configurações"
                aria-expanded={menuContaAberto}
                aria-haspopup="menu"
              >
                {siglaAvatar}
              </button>

              {menuContaAberto && (
                <div className="absolute left-0 top-full mt-2.5 w-80 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden z-40 animate-in fade-in zoom-in-95">
                  <div className="p-4 bg-gray-50 border-b border-gray-100 space-y-2.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-full text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-xs ${temaEstudio1.bolinha}`}
                      >
                        {siglaAvatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-gray-900 text-sm truncate">
                          {nomeExibicaoTopo}
                        </p>
                        {emailUsuario && (
                          <p className="text-xs text-gray-500 truncate">{emailUsuario}</p>
                        )}
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isAdmin
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-white text-gray-600 border border-gray-200'
                          }`}
                        >
                          {isAdmin ? 'Administrador Master' : 'Tatuador'}
                        </span>
                      </div>
                    </div>

                    {/* RESUMO DOS ESTÚDIOS CONFIGURADOS */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${temaEstudio1.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${temaEstudio1.bolinha}`} />
                        {perfilUsuario.estudio1Nome}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${temaEstudio2.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${temaEstudio2.bolinha}`} />
                        {perfilUsuario.estudio2Nome} ({perfilUsuario.estudio2Porcentagem}%)
                      </span>
                    </div>
                  </div>

                  <div className="p-2 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => abrirModalConfig('perfil')}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Icone tipo="config" className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="font-semibold text-gray-800 leading-tight">
                          Configurações & Estúdios
                        </p>
                        <p className="text-[11px] text-gray-500">
                          Nome, sigla, cores e porcentagens
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => abrirModalConfig('senha')}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <Icone tipo="chave" className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="font-semibold text-gray-800 leading-tight">Alterar senha</p>
                        <p className="text-[11px] text-gray-500">Atualizar senha de acesso</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => abrirModalConfig('sugestao')}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Icone tipo="mensagem" className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="font-semibold text-gray-800 leading-tight">
                          Sugerir melhoria
                        </p>
                        <p className="text-[11px] text-gray-500">
                          Pedir ajustes ou novas funções
                        </p>
                      </div>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => abrirModalConfig('admin')}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium text-amber-900 bg-amber-50/70 hover:bg-amber-100/80 transition-colors"
                      >
                        <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                          <Icone tipo="escudo" className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="font-bold text-amber-900 leading-tight">
                            Painel Admin Master
                          </p>
                          <p className="text-[11px] text-amber-700">
                            Usuários cadastrados e solicitações
                          </p>
                        </div>
                      </button>
                    )}
                  </div>

                  <div className="p-2 border-t border-gray-100 bg-gray-50/60">
                    <button
                      type="button"
                      onClick={solicitarSaidaConta}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <span className="w-8 h-8 rounded-lg bg-red-100/70 text-red-600 flex items-center justify-center shrink-0">
                        <Icone tipo="sair" className="w-4 h-4" />
                      </span>
                      <span>Sair da conta (Logoff)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="min-w-0">
              <h1 className="text-xl font-bold text-gray-800 tracking-tight leading-none truncate">
                {titulosAbaDinamico[abaAtiva]}
              </h1>
              <span className="text-[10px] font-bold text-green-600 flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] uppercase ${
                    isAdmin ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {isAdmin ? 'Admin' : 'Usuário'}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* FILTRO DE USUÁRIOS EXCLUSIVO DO ADMIN */}
            {isAdmin && todosPerfis.length > 1 && (
              <select
                value={usuarioFiltroId}
                onChange={(e) => setUsuarioFiltroId(e.target.value)}
                title="Filtrar visualização por usuário"
                className="hidden sm:block text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 rounded-full px-3 py-2 outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="todos">Visão Geral (Todos)</option>
                {todosPerfis.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nomeExibicao || u.email}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setModalNovidadesAberto(true)}
              className="relative flex items-center justify-center w-9 h-9 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900 transition-colors"
              title="Novidades e informativos do sistema"
            >
              <Icone tipo="info" className="w-4 h-4" />
              {temNovidadePendente && (
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600" />
                </span>
              )}
            </button>

            <button
              onClick={() => navegarPara('orcamento', false)}
              className="flex items-center gap-1.5 text-sm font-semibold text-blue-600 bg-blue-50 px-4 py-2 rounded-full border border-blue-200 hover:bg-blue-100 transition-colors"
            >
              <Icone tipo="raio" className="w-4 h-4" />
              <span>Orçamento</span>
            </button>
          </div>
        </div>

        {/* BARRA DE FILTRO ADMIN NO CELULAR */}
        {isAdmin && todosPerfis.length > 1 && (
          <div className="sm:hidden px-4 pb-2.5">
            <select
              value={usuarioFiltroId}
              onChange={(e) => setUsuarioFiltroId(e.target.value)}
              className="w-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 rounded-xl px-3 py-2 outline-none"
            >
              <option value="todos">Visão Admin: Todos os Usuários</option>
              {todosPerfis.map((u) => (
                <option key={u.id} value={u.id}>
                  Usuário: {u.nomeExibicao || u.email}
                </option>
              ))}
            </select>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 pt-4 pb-36 md:px-6 md:pt-6 md:pb-40">
        {carregando ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400 space-y-3">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-medium">Sincronizando com a nuvem...</p>
          </div>
        ) : (
          <>
            {abaAtiva === 'dashboard' && (
              <Dashboard
                clientes={clientesVisiveis}
                setClientes={setClientes as any}
                produtos={produtosVisiveis}
                perfilUsuario={perfilUsuario}
                isAdmin={isAdmin}
                usuarioFiltroId={usuarioFiltroId}
                mapaPerfis={mapaPerfis}
                rascunhoAgendamento={rascunhoAgendamento}
                onLimparRascunhoAgendamento={limparRascunhoAgendamento}
                irParaSessao={abrirSessaoComAgendamento}
                irParaOrcamento={() => setAbaAtiva('orcamento')}
                irParaClientes={(nome) => {
                  setOrigemRetorno(null);
                  abrirFichaClientePorNome(nome);
                }}
              />
            )}

            {abaAtiva === 'clientes' && (
              <Clientes
                clientes={clientesVisiveis}
                setClientes={setClientes as any}
                clienteInicialNome={clienteFoco?.nome}
                onLimparFoco={() => setClienteFoco(null)}
                onVoltarOrigem={
                  origemRetorno
                    ? () => {
                        setAbaAtiva(origemRetorno);
                        setOrigemRetorno(null);
                      }
                    : undefined
                }
              />
            )}

            {abaAtiva === 'sessao' && (
              <NovaSessao
                clientes={clientesVisiveis}
                setClientes={setClientes as any}
                produtos={produtosVisiveis}
                perfilUsuario={perfilUsuario}
                agendamentoInicial={clienteFoco as any}
                onConcluirSessao={registrarSessaoConcluida}
                onVoltar={() => {
                  setClienteFoco(null);
                  setAbaAtiva('dashboard');
                }}
              />
            )}

            {abaAtiva === 'estoque' && (
              <Estoque produtos={produtosVisiveis} setProdutos={setProdutos as any} />
            )}

            {abaAtiva === 'financas' && (
              <Financas
                clientes={clientesVisiveis}
                perfilUsuario={perfilUsuario}
                irParaClientes={(nome) => {
                  setOrigemRetorno('financas');
                  abrirFichaClientePorNome(nome);
                }}
              />
            )}

            {abaAtiva === 'orcamento' && (
              <OrcamentoRapido
                perfilUsuario={perfilUsuario}
                onSalvarLead={registrarOrcamentoLead}
                onVoltar={() => setAbaAtiva('dashboard')}
              />
            )}
          </>
        )}
      </main>

      {/* MODAL DE CONFIGURAÇÕES, ONBOARDING, SUGESTÕES E ADMIN */}
      <ModalConfiguracoes
        aberto={modalConfigAberto}
        abaInicial={abaModalConfig}
        modoOnboarding={onboardingObrigatorio}
        perfil={perfilUsuario}
        onAtualizarPerfil={aoAtualizarPerfil}
        onFechar={() => {
          if (!onboardingObrigatorio) {
            setModalConfigAberto(false);
          }
        }}
      />

      <ModalNovidades
        aberto={modalNovidadesAberto}
        jaConfirmado={versaoJaConfirmada}
        onConfirmarLeitura={confirmarLeituraNovidades}
        onLembrarDepois={adiarLeituraNovidades}
      />

      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="max-w-5xl mx-auto w-full px-2 py-2 flex justify-around items-center">
          <button onClick={() => navegarPara('dashboard')} className={classeBotaoNav('dashboard')}>
            <Icone tipo="inicio" />
            <span className="text-xs">Início</span>
          </button>

          <button onClick={() => navegarPara('clientes')} className={classeBotaoNav('clientes')}>
            <Icone tipo="clientes" />
            <span className="text-xs">Clientes</span>
          </button>

          <button
            type="button"
            onClick={() => navegarPara('sessao')}
            className="flex flex-col items-center justify-center -mt-7 group"
            title="Nova Sessão"
          >
            <span className="flex items-center justify-center w-14 h-14 bg-gray-900 text-white rounded-full shadow-lg ring-4 ring-white group-hover:bg-black group-hover:scale-105 group-active:scale-95 transition-all">
              <Icone tipo="mais" className="w-6 h-6" />
            </span>
            <span className="text-xs font-bold text-gray-800 mt-1">
              Sessão
            </span>
          </button>

          <button
            onClick={() => navegarPara('estoque', false)}
            className={classeBotaoNav('estoque')}
          >
            <Icone tipo="estoque" />
            <span className="text-xs">Estoque</span>
          </button>

          <button
            onClick={() => navegarPara('financas', false)}
            className={classeBotaoNav('financas')}
          >
            <Icone tipo="financas" />
            <span className="text-xs">Finanças</span>
          </button>
        </div>
      </nav>
    </div>
  );
}