import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { useNotificacao } from './Notificacao';
import type { ClientePerfil, Produto } from './types';

interface DashboardProps {
  clientes: ClientePerfil[];
  setClientes?: React.Dispatch<React.SetStateAction<ClientePerfil[]>>;
  produtos: Produto[];
  rascunhoAgendamento?: {
    cliente: string;
    telefone: string;
    titulo: string;
    estudio: 'Baiersart' | 'Red Fox';
  } | null;
  onLimparRascunhoAgendamento?: () => void;
  irParaSessao?: (dados?: {
    nome: string;
    estudio?: 'Baiersart' | 'Red Fox';
    descricao?: string;
  }) => void;
  irParaOrcamento?: () => void;
  irParaClientes?: (nome?: string) => void;
}

type Agendamento = {
  id: number;
  titulo: string;
  cliente: string;
  estudio: 'Baiersart' | 'Red Fox';
  data: string;
  horaInicio: string;
  horaFim: string;
  lembretes: {
    h24: boolean;
    h12: boolean;
    h6: boolean;
  };
};

type ItemCicatrizacao = {
  id: string;
  marco: 7 | 30;
  diasPassados: number;
  porcentagem: number;
  clienteNome: string;
  telefone: string;
  descricaoTattoo: string;
  dataSessao: string;
};

type CicatrizacaoAtiva = {
  sessaoId: number;
  diasPassados: number;
  porcentagem: number;
  clienteNome: string;
  descricaoTattoo: string;
  dataSessao: string;
};

const NOMES_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const toLocalISO = (d: Date) => {
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
};

const formatarTelefoneExibicao = (fone: string) => {
  const nums = (fone || '').replace(/\D/g, '');
  if (nums.length === 11) {
    return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}-${nums.slice(7)}`;
  }
  if (nums.length === 10) {
    return `(${nums.slice(0, 2)}) ${nums.slice(2, 6)}-${nums.slice(6)}`;
  }
  return fone;
};

const parseDataSessao = (dataStr: string): Date | null => {
  if (!dataStr) return null;
  const limpo = dataStr.trim();

  if (limpo.includes('/')) {
    const partes = limpo.split('/');
    if (partes.length === 3) {
      const d = new Date(
        Number(partes[2]),
        Number(partes[1]) - 1,
        Number(partes[0])
      );
      if (!isNaN(d.getTime())) return d;
    }
  }

  if (limpo.includes('-')) {
    const partes = limpo.split('-');
    if (partes.length === 3) {
      const d = new Date(
        Number(partes[0]),
        Number(partes[1]) - 1,
        Number(partes[2])
      );
      if (!isNaN(d.getTime())) return d;
    }
  }

  return null;
};

const calcularDiasDesdeSessao = (
  dataStr: string,
  referencia: Date
): number | null => {
  const dataObj = parseDataSessao(dataStr);
  if (!dataObj) return null;

  const inicioHoje = new Date(
    referencia.getFullYear(),
    referencia.getMonth(),
    referencia.getDate()
  ).getTime();
  const inicioSessao = new Date(
    dataObj.getFullYear(),
    dataObj.getMonth(),
    dataObj.getDate()
  ).getTime();

  const diff = Math.floor((inicioHoje - inicioSessao) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
};

const obterEstiloBarra = (dias: number, porcentagem: number) => {
  const largura = dias === 0 ? 4 : porcentagem;
  if (dias >= 30) {
    return {
      width: '100%',
      background: 'linear-gradient(90deg, #10b981, #059669)',
    };
  }
  const hueFinal = Math.round((porcentagem / 100) * 145);
  const hueInicial = Math.max(0, hueFinal - 22);
  return {
    width: `${largura}%`,
    background: `linear-gradient(90deg, hsl(${hueInicial}, 85%, 54%), hsl(${hueFinal}, 82%, 46%))`,
  };
};

const mapAgendamento = (a: any): Agendamento => ({
  id: a.id,
  titulo: a.titulo,
  cliente: a.cliente,
  estudio: a.estudio === 'Red Fox' ? 'Red Fox' : 'Baiersart',
  data: a.data,
  horaInicio: a.hora_inicio,
  horaFim: a.hora_fim,
  lembretes: a.lembretes || { h24: true, h12: true, h6: false },
});

const enviarParaGoogleAgenda = (ag: Agendamento) => {
  const dataLimpa = ag.data.replace(/-/g, '');
  const inicioLimpo = ag.horaInicio.replace(':', '') + '00';
  const fimLimpo = ag.horaFim.replace(':', '') + '00';
  const titulo = encodeURIComponent(`Tattoo: ${ag.cliente} - ${ag.titulo}`);
  const detalhes = encodeURIComponent(
    `Estúdio: ${ag.estudio} | Agendado via BaiersArt App`
  );
  const local = encodeURIComponent(
    ag.estudio === 'Red Fox' ? 'The Red Fox Tattoo' : 'BaiersArt Tattoo Studio'
  );
  const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${titulo}&dates=${dataLimpa}T${inicioLimpo}/${dataLimpa}T${fimLimpo}&details=${detalhes}&location=${local}`;
  window.open(url, '_blank');
};

const Icone = ({
  tipo,
  className = 'w-4 h-4',
}: {
  tipo: string;
  className?: string;
}) => {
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
    case 'calendario':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case 'seta':
      return (
        <svg {...props}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );
    case 'fechar':
      return (
        <svg {...props}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    case 'check':
      return (
        <svg {...props}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case 'checkCirculo':
      return (
        <svg {...props}>
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      );
    case 'erro':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      );
    case 'alerta':
      return (
        <svg {...props}>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg {...props}>
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case 'ficha':
      return (
        <svg {...props}>
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <path d="M12 11h4" />
          <path d="M12 16h4" />
          <path d="M8 11h.01" />
          <path d="M8 16h.01" />
        </svg>
      );
    case 'cadeado':
      return (
        <svg {...props}>
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'sessoes':
      return (
        <svg {...props}>
          <path d="m18 2 4 4" />
          <path d="m17 7 3-3" />
          <path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5" />
          <path d="m9 11 4 4" />
          <path d="m5 19-3 3" />
          <path d="m14 4 6 6" />
        </svg>
      );
    case 'usuario':
      return (
        <svg {...props}>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
    case 'lixeira':
      return (
        <svg {...props}>
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case 'editar':
      return (
        <svg {...props}>
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        </svg>
      );
    default:
      return null;
  }
};

export default function Dashboard({
  clientes,
  setClientes,
  produtos,
  rascunhoAgendamento,
  onLimparRascunhoAgendamento,
  irParaSessao,
  irParaClientes,
}: DashboardProps) {
  const { aviso, confirmar } = useNotificacao();

  const { hojeDate, hojeISO, amanhaISO } = useMemo(() => {
    const hoje = new Date();
    const amanha = new Date(hoje);
    amanha.setDate(amanha.getDate() + 1);
    return {
      hojeDate: hoje,
      hojeISO: toLocalISO(hoje),
      amanhaISO: toLocalISO(amanha),
    };
  }, []);

  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [carregandoAgenda, setCarregandoAgenda] = useState(true);
  const [salvandoAgenda, setSalvandoAgenda] = useState(false);

  const [diaSelecionado, setDiaSelecionado] = useState(hojeISO);
  const [gavetaMapaAberta, setGavetaMapaAberta] = useState(false);
  const [periodoMapa, setPeriodoMapa] = useState<15 | 30>(30);
  const [deslocamentoMapa, setDeslocamentoMapa] = useState(0);

  const [modalNovoAgendamento, setModalNovoAgendamento] = useState(false);
  const [agendamentoAtivo, setAgendamentoAtivo] = useState<Agendamento | null>(
    null
  );
  const [agendamentoEditando, setAgendamentoEditando] =
    useState<Agendamento | null>(null);

  const [cicatrizacaoExpandida, setCicatrizacaoExpandida] = useState(false);
  const [notificacoesLidas, setNotificacoesLidas] = useState<string[]>(() => {
    try {
      const salvo = localStorage.getItem('baiersart_inbox_lidas');
      return salvo ? JSON.parse(salvo) : [];
    } catch {
      return [];
    }
  });
  const [mostrarLidas, setMostrarLidas] = useState(true);

  const atualizarLidas = (proximaLista: string[]) => {
    setNotificacoesLidas(proximaLista);
    localStorage.setItem('baiersart_inbox_lidas', JSON.stringify(proximaLista));
  };

  const alternarLida = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const jaLida = notificacoesLidas.includes(id);
    const proxima = jaLida
      ? notificacoesLidas.filter((item) => item !== id)
      : [...notificacoesLidas, id];
    atualizarLidas(proxima);
  };

  const marcarComoLida = (id: string) => {
    if (!notificacoesLidas.includes(id)) {
      atualizarLidas([...notificacoesLidas, id]);
    }
  };

  const [novoCliente, setNovoCliente] = useState('');
  const [novoTelefone, setNovoTelefone] = useState('');
  const [novoTitulo, setNovoTitulo] = useState('');
  const [novoEstudio, setNovoEstudio] = useState<'Baiersart' | 'Red Fox'>(
    'Baiersart'
  );
  const [novaData, setNovaData] = useState(hojeISO);
  const [novaHoraInicio, setNovaHoraInicio] = useState('14:00');
  const [novaHoraFim, setNovaHoraFim] = useState('16:00');
  const [adicionarNoGoogle, setAdicionarNoGoogle] = useState(false);

  const [lemb24h, setLemb24h] = useState(true);
  const [lemb12h, setLemb12h] = useState(true);
  const [lemb6h, setLemb6h] = useState(false);

  // Abre automaticamente o pop-up quando vem do botão "Aprovar e Agendar" no Orçamento Rápido
  useEffect(() => {
    if (!rascunhoAgendamento) return;
    setAgendamentoEditando(null);
    setNovoCliente(rascunhoAgendamento.cliente);
    setNovoTelefone(rascunhoAgendamento.telefone || '');
    setNovoTitulo(rascunhoAgendamento.titulo || '');
    setNovoEstudio(rascunhoAgendamento.estudio || 'Baiersart');
    setNovaData(diaSelecionado !== 'todos' ? diaSelecionado : hojeISO);
    setModalNovoAgendamento(true);
    onLimparRascunhoAgendamento?.();
  }, [
    rascunhoAgendamento,
    diaSelecionado,
    hojeISO,
    onLimparRascunhoAgendamento,
  ]);

  useEffect(() => {
    let ativo = true;
    const carregarAgendamentos = async () => {
      setCarregandoAgenda(true);
      const { data, error } = await supabase
        .from('agendamentos')
        .select('*')
        .order('data', { ascending: true })
        .order('hora_inicio', { ascending: true });

      if (!ativo) return;
      if (!error && data) setAgendamentos(data.map(mapAgendamento));
      setCarregandoAgenda(false);
    };

    carregarAgendamentos();
    return () => {
      ativo = false;
    };
  }, []);

  const clienteVinculadoModal = useMemo(() => {
    const termo = novoCliente.trim().toLowerCase();
    if (!termo) return null;
    return clientes.find((c) => c.nome.trim().toLowerCase() === termo) || null;
  }, [clientes, novoCliente]);

  const fecharModalAgendamento = () => {
    if (agendamentoEditando) {
      setNovoCliente('');
      setNovoTelefone('');
      setNovoTitulo('');
      setNovoEstudio('Baiersart');
      setNovaHoraInicio('14:00');
      setNovaHoraFim('16:00');
    }
    setModalNovoAgendamento(false);
    setAgendamentoEditando(null);
  };

  const abrirModalNovoAgendamento = (dataAlvo?: string) => {
    const dataEscolhida =
      dataAlvo || (diaSelecionado !== 'todos' ? diaSelecionado : hojeISO);
    setAgendamentoEditando(null);
    setNovoCliente('');
    setNovoTelefone('');
    setNovoTitulo('');
    setNovaData(dataEscolhida);
    setLemb24h(true);
    setLemb12h(true);
    setLemb6h(false);
    setAdicionarNoGoogle(false);
    setModalNovoAgendamento(true);
  };

  const abrirModalEditarAgendamento = (ag: Agendamento) => {
    const cliExistente = clientes.find(
      (c) => c.nome.trim().toLowerCase() === ag.cliente.trim().toLowerCase()
    );
    setAgendamentoEditando(ag);
    setNovoCliente(ag.cliente);
    setNovoTelefone(
      cliExistente?.telefone && cliExistente.telefone !== '-'
        ? cliExistente.telefone
        : ''
    );
    setNovoTitulo(ag.titulo);
    setNovoEstudio(ag.estudio);
    setNovaData(ag.data);
    setNovaHoraInicio(ag.horaInicio);
    setNovaHoraFim(ag.horaFim);
    setLemb24h(ag.lembretes?.h24 ?? true);
    setLemb12h(ag.lembretes?.h12 ?? true);
    setLemb6h(ag.lembretes?.h6 ?? false);
    setAdicionarNoGoogle(false);
    setAgendamentoAtivo(null);
    setModalNovoAgendamento(true);
  };

  const aoMudarNomeClienteAgenda = (valor: string) => {
    setNovoCliente(valor);
    const termo = valor.trim().toLowerCase();
    if (!termo) return;
    const existente = clientes.find(
      (c) => c.nome.trim().toLowerCase() === termo
    );
    if (existente && existente.telefone && existente.telefone !== '-') {
      setNovoTelefone(existente.telefone);
    }
  };

  const formatarEtiquetaData = (dataISO: string) => {
    if (dataISO === hojeISO) return 'HOJE';
    if (dataISO === amanhaISO) return 'AMANHÃ';
    const [, mes, dia] = dataISO.split('-');
    return `${dia}/${mes}`;
  };

  // Calcula notificações de 7 e 30 dias + cicatrizações em andamento (0 a 29 dias)
  const { alertasCicatrizacao, cicatrizacoesEmAndamento } = useMemo(() => {
    const alertas: ItemCicatrizacao[] = [];
    const emAndamento: CicatrizacaoAtiva[] = [];

    for (const cli of clientes) {
      for (const s of cli.sessoes) {
        const dias = calcularDiasDesdeSessao(s.data, hojeDate);
        if (dias === null) continue;

        const porcentagem = Math.min(100, Math.round((dias / 30) * 100));

        if (dias >= 0 && dias < 30) {
          emAndamento.push({
            sessaoId: s.id,
            diasPassados: dias,
            porcentagem,
            clienteNome: cli.nome,
            descricaoTattoo: s.descricao,
            dataSessao: s.data,
          });
        }

        if (dias >= 7 && dias < 30) {
          alertas.push({
            id: `cicat-7-${s.id}`,
            marco: 7,
            diasPassados: dias,
            porcentagem,
            clienteNome: cli.nome,
            telefone: cli.telefone,
            descricaoTattoo: s.descricao,
            dataSessao: s.data,
          });
        } else if (dias >= 30 && dias <= 60) {
          alertas.push({
            id: `cicat-30-${s.id}`,
            marco: 30,
            diasPassados: dias,
            porcentagem: 100,
            clienteNome: cli.nome,
            telefone: cli.telefone,
            descricaoTattoo: s.descricao,
            dataSessao: s.data,
          });
        }
      }
    }

    emAndamento.sort((a, b) => b.diasPassados - a.diasPassados);
    alertas.sort((a, b) => a.marco - b.marco);

    return {
      alertasCicatrizacao: alertas,
      cicatrizacoesEmAndamento: emAndamento,
    };
  }, [clientes, hojeDate]);

  const calendarioDias = useMemo(() => {
    const porData = new Map<string, { baiersart: boolean; redFox: boolean }>();
    for (const ag of agendamentos) {
      const atual = porData.get(ag.data) || { baiersart: false, redFox: false };
      if (ag.estudio === 'Baiersart') atual.baiersart = true;
      else atual.redFox = true;
      porData.set(ag.data, atual);
    }

    const totalDias = gavetaMapaAberta ? periodoMapa : 14;
    const offset = gavetaMapaAberta ? deslocamentoMapa : 0;

    return Array.from({ length: totalDias }, (_, i) => {
      const d = new Date(hojeDate);
      d.setDate(d.getDate() + offset + i);
      const iso = toLocalISO(d);
      const flags = porData.get(iso);
      const mudouMes = d.getMonth() !== hojeDate.getMonth() || d.getDate() === 1;

      return {
        iso,
        diaSemana: NOMES_DIAS[d.getDay()],
        diaMes: d.getDate(),
        mesCurto: String(d.getMonth() + 1).padStart(2, '0'),
        mostrarMes: gavetaMapaAberta && mudouMes,
        temBaiersart: Boolean(flags?.baiersart),
        temRedFox: Boolean(flags?.redFox),
      };
    });
  }, [agendamentos, hojeDate, gavetaMapaAberta, periodoMapa, deslocamentoMapa]);

  const agendamentosExibidos = useMemo(
    () =>
      diaSelecionado === 'todos'
        ? agendamentos
        : agendamentos.filter((ag) => ag.data === diaSelecionado),
    [agendamentos, diaSelecionado]
  );

  const { orcamentosPendentes, fichasParaRevisar, totalNotificacoes } =
    useMemo(() => {
      const nomesAgendados = new Set(
        agendamentos.map((ag) => ag.cliente.trim().toLowerCase())
      );
      const orcamentos: ClientePerfil[] = [];
      const fichas: ClientePerfil[] = [];

      for (const c of clientes) {
        if (c.orcamentoPendente) orcamentos.push(c);
        if (
          c.status === 'Ficha Preenchida' &&
          c.tipo === 'novo' &&
          !nomesAgendados.has(c.nome.trim().toLowerCase())
        ) {
          fichas.push(c);
        }
      }

      return {
        orcamentosPendentes: orcamentos,
        fichasParaRevisar: fichas,
        totalNotificacoes:
          orcamentos.length + fichas.length + alertasCicatrizacao.length,
      };
    }, [clientes, agendamentos, alertasCicatrizacao.length]);

  const { produtosCriticos, produtosEsgotados } = useMemo(() => {
    const criticos: Produto[] = [];
    const esgotados: Produto[] = [];
    for (const p of produtos) {
      if (p.quantidade === 0) esgotados.push(p);
      else if (p.quantidade <= p.minimo) criticos.push(p);
    }
    return { produtosCriticos: criticos, produtosEsgotados: esgotados };
  }, [produtos]);

  const enviarMensagemCicatrizacao = (
    item: ItemCicatrizacao,
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation();
    const foneLimpo = (item.telefone || '').replace(/\D/g, '');
    const numeroDDI = foneLimpo
      ? foneLimpo.startsWith('55')
        ? foneLimpo
        : `55${foneLimpo}`
      : '';
    const primeiroNome = item.clienteNome.split(' ')[0];

    const texto =
      item.marco === 7
        ? `Oi ${primeiroNome}! Tudo bem? Já se passaram ${item.diasPassados} dias desde que fizemos sua tattoo (${item.descricaoTattoo}) aqui no *BaiersArt Tattoo*. Passando para saber como está a cicatrização e se ficou alguma dúvida nos cuidados!`
        : `Oi ${primeiroNome}! Tudo bem? Sua tattoo (${item.descricaoTattoo}) completou 30 dias e já deve estar 100% cicatrizada! Como ela ficou? Se puder me mandar uma foto dela pronta, vou adorar ver o resultado!`;

    const msg = encodeURIComponent(texto);
    window.open(
      numeroDDI
        ? `https://wa.me/${numeroDDI}?text=${msg}`
        : `https://wa.me/?text=${msg}`,
      '_blank'
    );
    marcarComoLida(item.id);
  };

  const enviarLembreteWhatsAppAgendamento = (ag: Agendamento) => {
    const cliEncontrado = clientes.find(
      (c) => c.nome.trim().toLowerCase() === ag.cliente.trim().toLowerCase()
    );
    const foneLimpo = cliEncontrado?.telefone
      ? cliEncontrado.telefone.replace(/\D/g, '')
      : '';
    const numeroDDI = foneLimpo
      ? foneLimpo.startsWith('55')
        ? foneLimpo
        : `55${foneLimpo}`
      : '';
    const dataFormatada = formatarEtiquetaData(ag.data);
    const msg = encodeURIComponent(
      `Oi ${
        ag.cliente.split(' ')[0]
      }! Tudo bem? Passando para confirmar nossa sessão (${ag.titulo}) ${
        dataFormatada === 'HOJE' || dataFormatada === 'AMANHÃ'
          ? dataFormatada.toLowerCase()
          : `no dia ${dataFormatada}`
      } das ${ag.horaInicio} às ${ag.horaFim} no estúdio *${
        ag.estudio
      }*. Nos vemos lá!`
    );
    window.open(
      numeroDDI
        ? `https://wa.me/${numeroDDI}?text=${msg}`
        : `https://wa.me/?text=${msg}`,
      '_blank'
    );
  };

  const salvarAgendamento = async (e: React.FormEvent) => {
    e.preventDefault();
    const nomeLimpo = novoCliente.trim();
    const foneLimpo = novoTelefone.trim();
    const tituloLimpo = novoTitulo.trim();

    if (!nomeLimpo || !tituloLimpo) {
      aviso('Preencha o nome do cliente e o procedimento.', 'aviso');
      return;
    }

    setSalvandoAgenda(true);
    const lembretesObj = { h24: lemb24h, h12: lemb12h, h6: lemb6h };

    // MODO EDIÇÃO: atualiza o agendamento e corrige o cadastro vinculado em Clientes
    if (agendamentoEditando) {
      const { data, error } = await supabase
        .from('agendamentos')
        .update({
          titulo: tituloLimpo,
          cliente: nomeLimpo,
          estudio: novoEstudio,
          data: novaData,
          hora_inicio: novaHoraInicio,
          hora_fim: novaHoraFim,
          lembretes: lembretesObj,
        })
        .eq('id', agendamentoEditando.id)
        .select()
        .single();

      if (error || !data) {
        setSalvandoAgenda(false);
        aviso(
          `Erro ao atualizar agendamento: ${error?.message || 'Tente novamente.'}`,
          'erro'
        );
        return;
      }

      const cliOriginal = clientes.find(
        (c) =>
          c.nome.trim().toLowerCase() ===
          agendamentoEditando.cliente.trim().toLowerCase()
      );
      const cliDestino = clienteVinculadoModal || cliOriginal;

      if (cliDestino) {
        const corrigindoMesmoCliente =
          !clienteVinculadoModal && Boolean(cliOriginal);
        const novoNomeCli = corrigindoMesmoCliente
          ? nomeLimpo
          : cliDestino.nome;
        const novoFoneCli = foneLimpo || cliDestino.telefone;
        const deveAtualizarDesc =
          !cliDestino.descricaoProcedimento ||
          cliDestino.descricaoProcedimento === agendamentoEditando.titulo;
        const novaDescCli = deveAtualizarDesc
          ? tituloLimpo
          : cliDestino.descricaoProcedimento;

        await supabase
          .from('clientes')
          .update({
            nome: novoNomeCli,
            telefone: novoFoneCli,
            descricao_procedimento: novaDescCli,
          })
          .eq('id', cliDestino.id);

        setClientes?.((prev) =>
          prev.map((c) =>
            c.id === cliDestino.id
              ? {
                  ...c,
                  nome: novoNomeCli,
                  telefone: novoFoneCli,
                  descricaoProcedimento: novaDescCli,
                }
              : c
          )
        );
      }

      const itemAtualizado = mapAgendamento({
        ...data,
        lembretes: data.lembretes || lembretesObj,
      });

      setAgendamentos((prev) =>
        prev
          .map((a) => (a.id === itemAtualizado.id ? itemAtualizado : a))
          .sort((a, b) =>
            `${a.data} ${a.horaInicio}`.localeCompare(
              `${b.data} ${b.horaInicio}`
            )
          )
      );
      setDiaSelecionado(novaData);

      if (adicionarNoGoogle) enviarParaGoogleAgenda(itemAtualizado);

      setSalvandoAgenda(false);
      fecharModalAgendamento();
      aviso('Agendamento e cadastro atualizados com sucesso!', 'sucesso');
      return;
    }

    // MODO CRIAÇÃO
    const { data, error } = await supabase
      .from('agendamentos')
      .insert({
        titulo: tituloLimpo,
        cliente: nomeLimpo,
        estudio: novoEstudio,
        data: novaData,
        hora_inicio: novaHoraInicio,
        hora_fim: novaHoraFim,
        lembretes: lembretesObj,
      })
      .select()
      .single();

    if (error || !data) {
      setSalvandoAgenda(false);
      aviso(
        `Erro ao salvar agendamento: ${error?.message || 'Tente novamente.'}`,
        'erro'
      );
      return;
    }

    // Vincula ou cria o cadastro do cliente automaticamente na tabela clientes
    if (clienteVinculadoModal) {
      const foneAtualizado = foneLimpo || clienteVinculadoModal.telefone;
      const mudouFone = Boolean(
        foneLimpo && foneLimpo !== clienteVinculadoModal.telefone
      );
      const novoStatusLead =
        clienteVinculadoModal.tipo === 'novo' &&
        clienteVinculadoModal.status === 'Orçamento Aberto'
          ? 'Agendado'
          : clienteVinculadoModal.status;

      if (mudouFone || novoStatusLead !== clienteVinculadoModal.status) {
        await supabase
          .from('clientes')
          .update({
            telefone: foneAtualizado,
            status: novoStatusLead,
          })
          .eq('id', clienteVinculadoModal.id);

        setClientes?.((prev) =>
          prev.map((c) =>
            c.id === clienteVinculadoModal.id
              ? { ...c, telefone: foneAtualizado, status: novoStatusLead }
              : c
          )
        );
      }
    } else {
      const { data: cliCriado } = await supabase
        .from('clientes')
        .insert({
          nome: nomeLimpo,
          cpf: '-',
          nascimento: '-',
          tipo_sanguineo: 'Não informado',
          instagram: '-',
          telefone: foneLimpo || '-',
          email: '-',
          cidade: 'Curitiba/PR',
          servico: 'Tatuagem',
          descricao_procedimento: tituloLimpo,
          status: 'Agendado',
          tipo: 'novo',
          alertas_saude: [],
          respostas_resumo: [],
          assinatura_tipo: 'Pendente de preenchimento',
        })
        .select()
        .single();

      if (cliCriado && setClientes) {
        const novoPerfil: ClientePerfil = {
          id: cliCriado.id,
          nome: cliCriado.nome,
          cpf: cliCriado.cpf || '-',
          rg: '',
          nascimento: cliCriado.nascimento || '-',
          sexo: '',
          tipoSanguineo: cliCriado.tipo_sanguineo || 'Não informado',
          comoConheceu: '',
          instagram: '',
          telefone: cliCriado.telefone || '',
          email: '',
          cep: '',
          endereco: '',
          bairro: '',
          cidade: cliCriado.cidade || 'Curitiba/PR',
          servico: cliCriado.servico || 'Tatuagem',
          regiaoCorpo: '',
          descricaoProcedimento: cliCriado.descricao_procedimento || '',
          status: cliCriado.status || 'Agendado',
          tipo: 'novo',
          alertasSaude: [],
          respostasResumo: [],
          assinaturaTipo: 'Pendente de preenchimento',
          sessoes: [],
        };
        setClientes((prev) => [novoPerfil, ...prev]);
      }
    }

    setSalvandoAgenda(false);

    const item = mapAgendamento({
      ...data,
      lembretes: data.lembretes || lembretesObj,
    });

    setAgendamentos((prev) =>
      [...prev, item].sort((a, b) =>
        `${a.data} ${a.horaInicio}`.localeCompare(`${b.data} ${b.horaInicio}`)
      )
    );
    setDiaSelecionado(novaData);

    if (adicionarNoGoogle) enviarParaGoogleAgenda(item);

    setNovoCliente('');
    setNovoTelefone('');
    setNovoTitulo('');
    setAdicionarNoGoogle(false);
    fecharModalAgendamento();
    aviso('Horário agendado e cliente vinculado com sucesso!', 'sucesso');
  };

  const removerAgendamento = (id: number) => {
    confirmar({
      titulo: 'Cancelar horário',
      mensagem: 'Tem certeza que deseja cancelar este horário?',
      textoConfirmar: 'Sim, cancelar',
      onConfirmar: async () => {
        const { error } = await supabase
          .from('agendamentos')
          .delete()
          .eq('id', id);
        if (error) {
          aviso(`Erro ao cancelar horário: ${error.message}`, 'erro');
          return;
        }

        setAgendamentos((prev) => prev.filter((a) => a.id !== id));
        setAgendamentoAtivo(null);
        aviso('Horário cancelado com sucesso!', 'sucesso');
      },
    });
  };

  return (
    <div className="space-y-6 pb-8 animate-in fade-in max-w-4xl mx-auto">
      {/* 1. AGENDA DO ESTÚDIO */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-50/70 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
              <Icone tipo="calendario" className="w-5 h-5 text-blue-600" />
              <span>Agenda do Estúdio</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Toque em um horário para ações ou em um dia livre para agendar
            </p>
          </div>
          <button
            type="button"
            onClick={() => abrirModalNovoAgendamento()}
            className="bg-blue-600 text-white text-xs font-bold px-4 py-2.5 rounded-lg hover:bg-blue-700 shadow-xs transition-transform active:scale-95 shrink-0"
          >
            + Agendar Novo
          </button>
        </div>

        <div
          className={`bg-gray-50/50 border-b border-gray-100 p-3.5 transition-all ${
            gavetaMapaAberta ? '' : 'overflow-x-auto'
          }`}
        >
          <div
            className={`flex gap-2 ${
              gavetaMapaAberta ? 'flex-wrap' : 'min-w-max'
            }`}
          >
            {/* Botão Visão Geral */}
            <button
              type="button"
              onClick={() => setDiaSelecionado('todos')}
              className={`w-16 pt-2.5 pb-2 rounded-xl flex flex-col items-center justify-center border-2 transition-all shrink-0 ${
                diaSelecionado === 'todos'
                  ? 'border-blue-600 bg-blue-50/80 text-blue-700 shadow-xs'
                  : 'border-gray-200 bg-white text-gray-500 hover:border-blue-200'
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider mb-1">
                Visão
              </span>
              <span className="text-sm font-black leading-none">Geral</span>
            </button>

            {/* Botão Abrir / Fechar Grade de Quadradinhos */}
            <button
              type="button"
              onClick={() => {
                setGavetaMapaAberta((prev) => {
                  if (prev) setDeslocamentoMapa(0);
                  return !prev;
                });
              }}
              title={
                gavetaMapaAberta
                  ? 'Recolher calendário em linha'
                  : 'Expandir próximos dias abaixo'
              }
              className={`w-16 pt-2.5 pb-2 rounded-xl flex flex-col items-center justify-center border-2 transition-all shrink-0 ${
                gavetaMapaAberta
                  ? 'border-gray-900 bg-gray-900 text-white shadow-xs'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-blue-300'
              }`}
            >
              <span
                className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${
                  gavetaMapaAberta ? 'text-gray-300' : 'text-gray-400'
                }`}
              >
                {gavetaMapaAberta ? 'Fechar' : 'Mapa'}
              </span>
              <span className="text-sm font-black leading-none">
                {gavetaMapaAberta ? '▴' : `${periodoMapa}d ▾`}
              </span>
            </button>

            {/* Quadradinhos contínuos dos dias (quebram linha quando aberto) */}
            {calendarioDias.map((dia) => {
              const isSelecionado = diaSelecionado === dia.iso;
              const isHoje = dia.iso === hojeISO;
              const temAlgum = dia.temBaiersart || dia.temRedFox;

              return (
                <button
                  key={dia.iso}
                  type="button"
                  onClick={() => {
                    setDiaSelecionado(dia.iso);
                    if (!temAlgum) {
                      abrirModalNovoAgendamento(dia.iso);
                    }
                  }}
                  title={
                    temAlgum
                      ? 'Ver horários desta data'
                      : 'Dia livre — toque para agendar'
                  }
                  className={`w-16 pt-2.5 pb-2 rounded-xl flex flex-col items-center justify-between border-2 transition-all shrink-0 ${
                    isSelecionado
                      ? 'border-blue-600 bg-blue-50/80 text-blue-700 shadow-xs'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-blue-300'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${
                      isSelecionado
                        ? 'text-blue-700'
                        : isHoje
                        ? 'text-blue-600'
                        : 'text-gray-400'
                    }`}
                  >
                    {isHoje ? 'Hoje' : dia.diaSemana}
                  </span>

                  <span className="text-lg font-black leading-none">
                    {dia.diaMes}
                    {dia.mostrarMes && (
                      <span className="text-[10px] font-bold text-gray-400 ml-0.5">
                        /{dia.mesCurto}
                      </span>
                    )}
                  </span>

                  <div className="h-2.5 flex items-end justify-center mt-1.5">
                    {temAlgum &&
                      (dia.temBaiersart && dia.temRedFox ? (
                        <span className="w-6 h-1.5 rounded-full overflow-hidden flex shadow-2xs">
                          <span className="w-1/2 h-full bg-blue-600" />
                          <span className="w-1/2 h-full bg-orange-500" />
                        </span>
                      ) : dia.temBaiersart ? (
                        <span className="w-5 h-1.5 rounded-full bg-blue-600 transition-all" />
                      ) : (
                        <span className="w-5 h-1.5 rounded-full bg-orange-500 transition-all" />
                      ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* BARRA INFERIOR COM LEGENDAS E CONTROLES (ENTRE OS QUADRADINHOS E OS AGENDAMENTOS) */}
          {gavetaMapaAberta && (
            <div className="mt-3.5 pt-3 border-t border-gray-200/80 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-3.5 flex-wrap text-[11px] text-gray-500 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-1.5 rounded-full bg-blue-600 inline-block" />
                  Baiersart
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-1.5 rounded-full bg-orange-500 inline-block" />
                  Red Fox
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded border border-gray-300 bg-white inline-block" />
                  Dia livre (toque p/ agendar)
                </span>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <div className="inline-flex bg-white p-0.5 rounded-lg border border-gray-200">
                  <button
                    type="button"
                    onClick={() => setPeriodoMapa(15)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      periodoMapa === 15
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    15 dias
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriodoMapa(30)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      periodoMapa === 30
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    30 dias
                  </button>
                </div>

                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDeslocamentoMapa((prev) => prev - periodoMapa)
                    }
                    className="w-7 h-7 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 font-bold text-xs flex items-center justify-center"
                    title="Período anterior"
                  >
                    ‹
                  </button>
                  {deslocamentoMapa !== 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeslocamentoMapa(0);
                        setDiaSelecionado(hojeISO);
                      }}
                      className="px-2 h-7 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 font-bold text-[11px]"
                    >
                      Hoje
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setDeslocamentoMapa((prev) => prev + periodoMapa)
                    }
                    className="w-7 h-7 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-100 font-bold text-xs flex items-center justify-center"
                    title="Próximo período"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="divide-y divide-gray-100">
          {carregandoAgenda ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              Carregando agenda...
            </div>
          ) : agendamentosExibidos.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-gray-400 text-sm">
                Nenhum horário marcado para esta data.
              </p>
              <button
                type="button"
                onClick={() =>
                  abrirModalNovoAgendamento(
                    diaSelecionado !== 'todos' ? diaSelecionado : hojeISO
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3.5 py-2 rounded-lg transition-colors"
              >
                + Agendar neste dia
              </button>
            </div>
          ) : (
            agendamentosExibidos.map((ag) => {
              const ehHoje = ag.data === hojeISO;
              return (
                <div
                  key={ag.id}
                  onClick={() => setAgendamentoAtivo(ag)}
                  className="p-5 flex items-center justify-between gap-3 hover:bg-blue-50/30 cursor-pointer transition-colors group"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-1.5 self-stretch rounded-full shrink-0 ${
                        ag.estudio === 'Baiersart'
                          ? 'bg-blue-500'
                          : 'bg-orange-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-gray-800 text-base leading-tight group-hover:text-blue-700 transition-colors">
                          {ag.titulo}
                        </h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            ag.estudio === 'Baiersart'
                              ? 'bg-blue-50 text-blue-700 border border-blue-100'
                              : 'bg-orange-50 text-orange-700 border border-orange-100'
                          }`}
                        >
                          {ag.estudio}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5 truncate">
                        Com{' '}
                        <strong className="text-gray-700">{ag.cliente}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span
                        className={`text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded ${
                          ehHoje
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {formatarEtiquetaData(ag.data)}
                      </span>
                      <p className="text-sm text-gray-500 font-medium mt-0.5">
                        {ag.horaInicio} - {ag.horaFim}
                      </p>
                    </div>
                    <Icone
                      tipo="seta"
                      className="w-4 h-4 text-gray-300 group-hover:text-blue-500 transition-colors"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. CAIXA DE ENTRADA (FEED DE NOTIFICAÇÕES) */}
      {(() => {
        const todosIdsInbox = [
          ...orcamentosPendentes.map((cli) => `orc-${cli.id}`),
          ...fichasParaRevisar.map((cli) => `fic-${cli.id}`),
          ...alertasCicatrizacao.map((item) => item.id),
        ];
        const naoLidasCount = todosIdsInbox.filter(
          (id) => !notificacoesLidas.includes(id)
        ).length;
        const temAlgumaLida = todosIdsInbox.some((id) =>
          notificacoesLidas.includes(id)
        );

        const orcamentosVisiveis = mostrarLidas
          ? orcamentosPendentes
          : orcamentosPendentes.filter(
              (cli) => !notificacoesLidas.includes(`orc-${cli.id}`)
            );

        const fichasVisiveis = mostrarLidas
          ? fichasParaRevisar
          : fichasParaRevisar.filter(
              (cli) => !notificacoesLidas.includes(`fic-${cli.id}`)
            );

        const cicatrizacoesVisiveis = mostrarLidas
          ? alertasCicatrizacao
          : alertasCicatrizacao.filter(
              (item) => !notificacoesLidas.includes(item.id)
            );

        const totalVisivel =
          orcamentosVisiveis.length +
          fichasVisiveis.length +
          cicatrizacoesVisiveis.length;

        return (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap justify-between items-center gap-3 bg-gray-50/50">
              <div className="flex items-center gap-2.5">
                <h3 className="font-bold text-gray-800 text-lg">
                  Caixa de entrada
                </h3>
                <span
                  className={`font-bold px-2.5 py-0.5 rounded-full text-xs transition-colors ${
                    naoLidasCount > 0
                      ? 'bg-red-100 text-red-700 border border-red-200'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {naoLidasCount} {naoLidasCount === 1 ? 'nova' : 'novas'}
                </span>
              </div>

              {totalNotificacoes > 0 && (
                <div className="flex items-center gap-2">
                  {temAlgumaLida && (
                    <button
                      type="button"
                      onClick={() => setMostrarLidas((prev) => !prev)}
                      className="text-xs font-bold text-gray-500 hover:text-gray-800 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      {mostrarLidas ? 'Ocultar lidas' : 'Mostrar lidas'}
                    </button>
                  )}

                  {naoLidasCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        atualizarLidas(
                          Array.from(
                            new Set([...notificacoesLidas, ...todosIdsInbox])
                          )
                        );
                        aviso(
                          'Todas as notificações marcadas como lidas.',
                          'sucesso'
                        );
                      }}
                      className="text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      Marcar todas como lidas
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        atualizarLidas(
                          notificacoesLidas.filter(
                            (id) => !todosIdsInbox.includes(id)
                          )
                        );
                        aviso(
                          'Notificações reabertas como não lidas.',
                          'info'
                        );
                      }}
                      className="text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      Marcar como não lidas
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="divide-y divide-gray-100">
              {totalNotificacoes === 0 ? (
                <div className="p-6 text-center text-gray-500 text-sm">
                  Nenhuma pendência na caixa de entrada. Tudo em dia!
                </div>
              ) : totalVisivel === 0 ? (
                <div className="p-6 text-center text-gray-400 text-sm">
                  Todas as pendências foram lidas. Clique em{' '}
                  <strong>Mostrar lidas</strong> para revisar.
                </div>
              ) : (
                <>
                  {/* ORÇAMENTOS PENDENTES */}
                  {orcamentosVisiveis.map((cli) => {
                    const idItem = `orc-${cli.id}`;
                    const lida = notificacoesLidas.includes(idItem);

                    return (
                      <div
                        key={idItem}
                        onClick={() => {
                          marcarComoLida(idItem);
                          irParaClientes?.(cli.nome);
                        }}
                        className={`p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer group ${
                          lida
                            ? 'bg-gray-50/50 opacity-65 hover:opacity-100'
                            : 'hover:bg-red-50/30'
                        }`}
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="relative flex h-3 w-3 mt-1.5 shrink-0">
                            {!lida && (
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                            )}
                            <span
                              className={`relative inline-flex rounded-full h-3 w-3 ${
                                lida
                                  ? 'bg-gray-300'
                                  : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]'
                              }`}
                            />
                          </div>

                          <div className="min-w-0">
                            <h4
                              className={`font-bold ${
                                lida
                                  ? 'text-gray-500'
                                  : 'text-gray-800 group-hover:text-red-700'
                              }`}
                            >
                              Orçamento Aguardando Resposta
                            </h4>
                            <p className="text-sm text-gray-500 mt-0.5">
                              <strong>{cli.nome}</strong> pediu um orçamento
                              para &ldquo;{cli.orcamentoPendente?.descricao}
                              &rdquo;.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => alternarLida(idItem, e)}
                          title={
                            lida ? 'Marcar como não lida' : 'Marcar como lida'
                          }
                          className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors ${
                            lida
                              ? 'bg-white text-gray-500 border-gray-200 hover:text-blue-600 hover:border-blue-300'
                              : 'bg-white text-gray-600 border-gray-200 hover:bg-green-50 hover:text-green-700 hover:border-green-300'
                          }`}
                        >
                          {lida ? 'Reabrir' : 'Lida'}
                        </button>
                      </div>
                    );
                  })}

                  {/* FICHAS DE ANAMNESE RECEBIDAS */}
                  {fichasVisiveis.map((cli) => {
                    const idItem = `fic-${cli.id}`;
                    const lida = notificacoesLidas.includes(idItem);

                    return (
                      <div
                        key={idItem}
                        onClick={() => {
                          marcarComoLida(idItem);
                          irParaClientes?.(cli.nome);
                        }}
                        className={`p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer group ${
                          lida
                            ? 'bg-gray-50/50 opacity-65 hover:opacity-100'
                            : 'hover:bg-blue-50/30'
                        }`}
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="relative flex h-3 w-3 mt-1.5 shrink-0">
                            <span
                              className={`inline-flex rounded-full h-3 w-3 transition-all ${
                                lida
                                  ? 'bg-gray-300'
                                  : 'bg-blue-500 animate-pulse ring-4 ring-blue-100 shadow-[0_0_10px_rgba(59,130,246,0.7)]'
                              }`}
                            />
                          </div>

                          <div className="min-w-0">
                            <h4
                              className={`font-bold ${
                                lida
                                  ? 'text-gray-500'
                                  : 'text-gray-800 group-hover:text-blue-700'
                              }`}
                            >
                              Nova ficha de anamnese recebida
                            </h4>
                            <p className="text-sm text-gray-500 mt-0.5">
                              <strong>{cli.nome}</strong> preencheu e assinou a
                              ficha de anamnese. Chame para agendar.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => alternarLida(idItem, e)}
                          title={
                            lida ? 'Marcar como não lida' : 'Marcar como lida'
                          }
                          className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors ${
                            lida
                              ? 'bg-white text-gray-500 border-gray-200 hover:text-blue-600 hover:border-blue-300'
                              : 'bg-white text-gray-600 border-gray-200 hover:bg-green-50 hover:text-green-700 hover:border-green-300'
                          }`}
                        >
                          {lida ? 'Reabrir' : 'Lida'}
                        </button>
                      </div>
                    );
                  })}

                  {/* NOTIFICAÇÕES DE CICATRIZAÇÃO: MARCO DE 7 DIAS E 30 DIAS */}
                  {cicatrizacoesVisiveis.map((item) => {
                    const lida = notificacoesLidas.includes(item.id);
                    const ehTrinta = item.marco === 30;
                    const estiloBarra = obterEstiloBarra(
                      item.diasPassados,
                      item.porcentagem
                    );

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          marcarComoLida(item.id);
                          irParaClientes?.(item.clienteNome);
                        }}
                        className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors cursor-pointer group ${
                          lida
                            ? 'bg-gray-50/50 opacity-65 hover:opacity-100'
                            : ehTrinta
                            ? 'hover:bg-emerald-50/40'
                            : 'hover:bg-amber-50/40'
                        }`}
                      >
                        <div className="flex items-start gap-4 min-w-0 flex-1">
                          <div className="relative flex h-3 w-3 mt-1.5 shrink-0">
                            {!lida && (
                              <span
                                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                                  ehTrinta ? 'bg-emerald-400' : 'bg-amber-400'
                                }`}
                              />
                            )}
                            <span
                              className={`relative inline-flex rounded-full h-3 w-3 ${
                                lida
                                  ? 'bg-gray-300'
                                  : ehTrinta
                                  ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
                                  : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
                              }`}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4
                                className={`font-bold ${
                                  lida
                                    ? 'text-gray-500'
                                    : ehTrinta
                                    ? 'text-gray-800 group-hover:text-emerald-700'
                                    : 'text-gray-800 group-hover:text-amber-700'
                                }`}
                              >
                                {ehTrinta
                                  ? 'Cicatrização de 30 Dias Concluída'
                                  : 'Acompanhamento de 7 Dias'}
                              </h4>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  ehTrinta
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {ehTrinta
                                  ? '100% cicatrizada'
                                  : `Dia ${item.diasPassados}/30 • ${item.porcentagem}%`}
                              </span>
                            </div>

                            <p className="text-sm text-gray-500 mt-0.5">
                              <strong>{item.clienteNome}</strong> • Tattoo
                              &ldquo;{item.descricaoTattoo}&rdquo; feita em{' '}
                              {item.dataSessao}.{' '}
                              {ehTrinta
                                ? 'Peça uma foto cicatrizada!'
                                : 'Pergunte como está a casquinha e os cuidados.'}
                            </p>

                            <div className="mt-2 max-w-xs h-1.5 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200/70">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={estiloBarra}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                          <button
                            type="button"
                            onClick={(e) =>
                              enviarMensagemCicatrizacao(item, e)
                            }
                            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg text-white shadow-2xs transition-colors ${
                              ehTrinta
                                ? 'bg-emerald-600 hover:bg-emerald-700'
                                : 'bg-amber-500 hover:bg-amber-600'
                            }`}
                          >
                            <Icone tipo="whatsapp" className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => alternarLida(item.id, e)}
                            title={
                              lida ? 'Marcar como não lida' : 'Marcar como lida'
                            }
                            className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border transition-colors ${
                              lida
                                ? 'bg-white text-gray-500 border-gray-200 hover:text-blue-600 hover:border-blue-300'
                                : 'bg-white text-gray-600 border-gray-200 hover:bg-green-50 hover:text-green-700 hover:border-green-300'
                            }`}
                          >
                            {lida ? 'Reabrir' : 'Feito'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* 3. ATENÇÃO RÁPIDA */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="font-bold text-gray-800 text-lg">Atenção Rápida</h3>
        </div>

        <div className="p-5 space-y-3">
          {produtosEsgotados.map((prod) => (
            <div
              key={`esg-${prod.id}`}
              className="bg-red-50 border border-red-200 rounded-xl p-4 flex justify-between items-center gap-3"
            >
              <div className="flex items-center gap-3">
                <Icone tipo="erro" className="w-5 h-5 text-red-600 shrink-0" />
                <span className="font-semibold text-red-800">
                  {prod.nome} esgotou!
                </span>
              </div>
              <span className="text-xs font-bold text-red-700 bg-red-100 px-3 py-1 rounded-full shrink-0">
                Comprar urgente
              </span>
            </div>
          ))}

          {produtosCriticos.map((prod) => (
            <div
              key={`cri-${prod.id}`}
              className="bg-orange-50/70 border border-orange-200 rounded-xl p-4 flex justify-between items-center gap-3"
            >
              <div className="flex items-center gap-3">
                <Icone
                  tipo="alerta"
                  className="w-5 h-5 text-orange-500 shrink-0"
                />
                <span className="font-semibold text-orange-800">
                  {prod.nome} acabando
                </span>
              </div>
              <span className="text-sm font-bold text-orange-700 shrink-0">
                Restam {prod.quantidade}
              </span>
            </div>
          ))}

          {produtosCriticos.length === 0 && produtosEsgotados.length === 0 && (
            <div className="bg-green-50/50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
              <Icone
                tipo="checkCirculo"
                className="w-5 h-5 text-green-600 shrink-0"
              />
              <span className="font-medium text-green-800 text-sm">
                Seu estoque está abastecido e saudável.
              </span>
            </div>
          )}

          {/* RADAR DE CICATRIZAÇÕES ATIVAS (0 A 29 DIAS) */}
          {cicatrizacoesEmAndamento.length > 0 && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-xl overflow-hidden transition-all">
              <button
                type="button"
                onClick={() =>
                  setCicatrizacaoExpandida(!cicatrizacaoExpandida)
                }
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-amber-100/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Icone
                    tipo="sessoes"
                    className="w-5 h-5 text-amber-600 shrink-0"
                  />
                  <span className="font-medium text-amber-900 text-sm">
                    <strong>
                      {cicatrizacoesEmAndamento.length}{' '}
                      {cicatrizacoesEmAndamento.length === 1
                        ? 'tattoo em fase'
                        : 'tattoos em fase'}
                    </strong>{' '}
                    de cicatrização (acompanhamento de 30 dias).
                  </span>
                </div>
                <span className="text-xs font-bold text-amber-800 bg-white border border-amber-200 px-2.5 py-1 rounded-lg shrink-0">
                  {cicatrizacaoExpandida ? 'Fechar' : 'Ver barras'}
                </span>
              </button>

              {cicatrizacaoExpandida && (
                <div className="px-4 pb-4 pt-2 border-t border-amber-200/70 space-y-2.5 animate-in slide-in-from-top-2">
                  {cicatrizacoesEmAndamento.map((item) => (
                    <div
                      key={item.sessaoId}
                      onClick={() => irParaClientes?.(item.clienteNome)}
                      className="bg-white p-3.5 rounded-xl border border-amber-200/80 space-y-2 cursor-pointer hover:border-amber-400 transition-colors shadow-2xs"
                    >
                      <div className="flex justify-between items-center gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-gray-800 text-sm truncate">
                            {item.clienteNome}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {item.descricaoTattoo} • Feita em {item.dataSessao}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-lg shrink-0">
                          Dia {item.diasPassados}/30 ({item.porcentagem}%)
                        </span>
                      </div>

                      <div className="relative pt-0.5 pb-2.5">
                        <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200/70">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={obterEstiloBarra(
                              item.diasPassados,
                              item.porcentagem
                            )}
                          />
                        </div>
                        <div
                          className="absolute top-0 flex flex-col items-center -translate-x-1/2 pointer-events-none"
                          style={{ left: '23.33%' }}
                        >
                          <span
                            className={`w-1 h-3 rounded-full border border-white ${
                              item.diasPassados >= 7
                                ? 'bg-amber-500'
                                : 'bg-gray-400'
                            }`}
                          />
                          <span className="text-[9px] font-bold text-gray-400 leading-none mt-0.5">
                            7d
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* MODAL DE AÇÕES DO AGENDAMENTO */}
      {agendamentoAtivo &&
        (() => {
          const cliAgendamento = clientes.find(
            (c) =>
              c.nome.trim().toLowerCase() ===
              agendamentoAtivo.cliente.trim().toLowerCase()
          );
          const fichaPendente =
            !cliAgendamento ||
            cliAgendamento.respostasResumo.length === 0 ||
            cliAgendamento.assinaturaTipo === 'Pendente de preenchimento';
          const ehRedFox = agendamentoAtivo.estudio === 'Red Fox';
          const exigirFicha = fichaPendente && !ehRedFox;
          const foneVinculado =
            cliAgendamento?.telefone && cliAgendamento.telefone !== '-'
              ? formatarTelefoneExibicao(cliAgendamento.telefone)
              : '';

          return (
            <div
              onClick={() => setAgendamentoAtivo(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-4 animate-in fade-in"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl animate-in zoom-in-95"
              >
                <div className="p-5 border-b border-gray-100 flex justify-between items-start gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          agendamentoAtivo.estudio === 'Baiersart'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {agendamentoAtivo.estudio} •{' '}
                        {formatarEtiquetaData(agendamentoAtivo.data)} (
                        {agendamentoAtivo.horaInicio})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          !fichaPendente
                            ? 'bg-green-100 text-green-700 border border-green-200'
                            : ehRedFox
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-red-100 text-red-700 border border-red-200'
                        }`}
                      >
                        <Icone
                          tipo={
                            !fichaPendente || ehRedFox
                              ? 'checkCirculo'
                              : 'alerta'
                          }
                          className="w-3 h-3"
                        />
                        {!fichaPendente
                          ? 'Anamnese OK'
                          : ehRedFox
                          ? 'Ficha Red Fox (Liberado)'
                          : 'Ficha Pendente'}
                      </span>
                    </div>
                    <h3 className="font-bold text-gray-900 text-xl mt-2">
                      {agendamentoAtivo.cliente}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {agendamentoAtivo.titulo}
                    </p>
                    {foneVinculado && (
                      <p className="text-xs font-medium text-gray-500 mt-1">
                        WhatsApp:{' '}
                        <strong className="text-gray-700">
                          {foneVinculado}
                        </strong>
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAgendamentoAtivo(null)}
                    className="text-gray-400 hover:text-gray-700 p-1 rounded-lg"
                  >
                    <Icone tipo="fechar" className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 space-y-2.5">
                  {exigirFicha ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const nome = agendamentoAtivo.cliente;
                          setAgendamentoAtivo(null);
                          irParaClientes?.(nome);
                        }}
                        className="w-full py-3.5 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95"
                      >
                        <Icone tipo="ficha" className="w-4 h-4" />
                        <span>Preencher Ficha de Anamnese</span>
                      </button>

                      <button
                        type="button"
                        disabled
                        className="w-full py-3 px-4 bg-gray-100 text-gray-400 font-bold rounded-xl cursor-not-allowed flex flex-col items-center justify-center border border-gray-200"
                      >
                        <span className="flex items-center gap-1.5 text-sm">
                          <Icone tipo="cadeado" className="w-4 h-4" />
                          <span>Iniciar / Registrar Trabalho</span>
                        </span>
                        <span className="text-[10px] font-medium text-gray-400 mt-0.5">
                          Preencha a ficha do cliente antes de iniciar
                        </span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const dados = {
                            nome: agendamentoAtivo.cliente,
                            estudio: agendamentoAtivo.estudio,
                            descricao: agendamentoAtivo.titulo,
                          };
                          setAgendamentoAtivo(null);
                          irParaSessao?.(dados);
                        }}
                        className="w-full py-3.5 px-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95"
                      >
                        <Icone tipo="sessoes" className="w-4 h-4" />
                        <span>Iniciar / Registrar Trabalho</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nome = agendamentoAtivo.cliente;
                          setAgendamentoAtivo(null);
                          irParaClientes?.(nome);
                        }}
                        className="w-full py-3.5 px-4 bg-gray-100 text-gray-800 font-bold rounded-xl hover:bg-gray-200 flex items-center justify-center gap-2 transition-colors"
                      >
                        <Icone tipo="usuario" className="w-4 h-4" />
                        <span>
                          {fichaPendente && ehRedFox
                            ? 'Abrir Cadastro do Cliente (Ficha Opcional)'
                            : 'Abrir Ficha / Anamnese do Cliente'}
                        </span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      enviarLembreteWhatsAppAgendamento(agendamentoAtivo)
                    }
                    className="w-full py-3.5 px-4 bg-green-50 text-green-700 border border-green-200 font-bold rounded-xl hover:bg-green-100 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Icone tipo="whatsapp" className="w-4 h-4" />
                    <span>Confirmar Horário no WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => abrirModalEditarAgendamento(agendamentoAtivo)}
                    className="w-full py-3.5 px-4 bg-amber-50 text-amber-800 border border-amber-200 font-bold rounded-xl hover:bg-amber-100 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Icone tipo="editar" className="w-4 h-4" />
                    <span>Editar Agendamento</span>
                  </button>

                  <div className="pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => removerAgendamento(agendamentoAtivo.id)}
                      className="w-full py-2.5 text-red-600 text-xs font-bold hover:bg-red-50 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Icone tipo="lixeira" className="w-3.5 h-3.5" />
                      <span>Cancelar e Remover Horário</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      {/* MODAL NOVO / EDITAR AGENDAMENTO */}
      {modalNovoAgendamento && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <form
            onSubmit={salvarAgendamento}
            className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 flex flex-col max-h-[90vh]"
          >
            <div className="bg-blue-50 p-4 border-b border-blue-100 flex justify-between items-center shrink-0">
              <h3 className="font-bold text-blue-900 text-lg flex items-center gap-2">
                <Icone tipo="calendario" className="w-5 h-5 text-blue-700" />
                <span>
                  {agendamentoEditando
                    ? 'Editar Agendamento'
                    : 'Novo Agendamento'}
                </span>
              </h3>
              <button
                type="button"
                onClick={fecharModalAgendamento}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-lg"
              >
                <Icone tipo="fechar" className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Cliente *
                </label>
                <input
                  type="text"
                  list="lista-clientes-agenda"
                  required
                  value={novoCliente}
                  onChange={(e) => aoMudarNomeClienteAgenda(e.target.value)}
                  placeholder="Digite ou selecione um cliente..."
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <datalist id="lista-clientes-agenda">
                  {clientes.map((c) => (
                    <option key={c.id} value={c.nome} />
                  ))}
                </datalist>

                {novoCliente.trim() && (
                  <p
                    className={`text-[11px] font-semibold mt-1.5 ${
                      clienteVinculadoModal
                        ? 'text-emerald-700'
                        : 'text-blue-600'
                    }`}
                  >
                    {clienteVinculadoModal
                      ? `✓ Cliente encontrado na carteira (${clienteVinculadoModal.status})`
                      : '+ Novo cliente: será salvo automaticamente em Clientes'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Telefone / WhatsApp do Cliente
                </label>
                <input
                  type="tel"
                  value={novoTelefone}
                  onChange={(e) => setNovoTelefone(e.target.value)}
                  placeholder="Ex: (41) 99999-0000"
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Procedimento / Tattoo *
                </label>
                <input
                  type="text"
                  required
                  value={novoTitulo}
                  onChange={(e) => setNovoTitulo(e.target.value)}
                  placeholder="Ex: Floral Fineline Antebraço"
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNovoEstudio('Baiersart')}
                  className={`py-2.5 rounded-xl font-bold text-xs border-2 transition-all ${
                    novoEstudio === 'Baiersart'
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 text-gray-500'
                  }`}
                >
                  Baiersart
                </button>
                <button
                  type="button"
                  onClick={() => setNovoEstudio('Red Fox')}
                  className={`py-2.5 rounded-xl font-bold text-xs border-2 transition-all ${
                    novoEstudio === 'Red Fox'
                      ? 'border-orange-500 bg-orange-50 text-orange-700'
                      : 'border-gray-200 text-gray-500'
                  }`}
                >
                  Red Fox
                </button>
              </div>

              <label className="flex items-center gap-3 p-3 border border-gray-200 bg-gray-50/50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                <input
                  type="checkbox"
                  checked={adicionarNoGoogle}
                  onChange={(e) => setAdicionarNoGoogle(e.target.checked)}
                  className="w-5 h-5 accent-blue-600 rounded"
                />
                <div>
                  <p className="text-sm font-bold text-gray-800">
                    Adicionar ao meu Google Agenda
                  </p>
                  <p className="text-[11px] text-gray-500 leading-tight mt-0.5">
                    Abre o app do Google ao concluir para salvar este horário na
                    sua conta.
                  </p>
                </div>
              </label>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={novaData}
                    onChange={(e) => setNovaData(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Início
                  </label>
                  <input
                    type="time"
                    required
                    value={novaHoraInicio}
                    onChange={(e) => setNovaHoraInicio(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Término
                  </label>
                  <input
                    type="time"
                    required
                    value={novaHoraFim}
                    onChange={(e) => setNovaHoraFim(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center mb-3">
                  <label className="block text-xs font-bold text-gray-700 uppercase">
                    Lembretes para o Cliente
                  </label>
                  <span className="text-[9px] bg-purple-100 text-purple-700 font-bold px-2 py-0.5 rounded uppercase">
                    Salvo no Banco
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label
                    className={`flex flex-col items-center justify-center p-2 rounded-lg border-2 cursor-pointer transition-colors ${
                      lemb24h
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-gray-50 hover:border-purple-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={lemb24h}
                      onChange={(e) => setLemb24h(e.target.checked)}
                      className="hidden"
                    />
                    <span
                      className={`text-xs font-bold ${
                        lemb24h ? 'text-purple-700' : 'text-gray-500'
                      }`}
                    >
                      24 horas
                    </span>
                  </label>
                  <label
                    className={`flex flex-col items-center justify-center p-2 rounded-lg border-2 cursor-pointer transition-colors ${
                      lemb12h
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-gray-50 hover:border-purple-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={lemb12h}
                      onChange={(e) => setLemb12h(e.target.checked)}
                      className="hidden"
                    />
                    <span
                      className={`text-xs font-bold ${
                        lemb12h ? 'text-purple-700' : 'text-gray-500'
                      }`}
                    >
                      12 horas
                    </span>
                  </label>
                  <label
                    className={`flex flex-col items-center justify-center p-2 rounded-lg border-2 cursor-pointer transition-colors ${
                      lemb6h
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 bg-gray-50 hover:border-purple-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={lemb6h}
                      onChange={(e) => setLemb6h(e.target.checked)}
                      className="hidden"
                    />
                    <span
                      className={`text-xs font-bold ${
                        lemb6h ? 'text-purple-700' : 'text-gray-500'
                      }`}
                    >
                      6 horas
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-100 bg-white flex gap-2 shrink-0">
              <button
                type="button"
                onClick={fecharModalAgendamento}
                className="px-4 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvandoAgenda}
                className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl text-sm hover:bg-blue-700 shadow-md disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Icone tipo="check" className="w-4 h-4" />
                <span>
                  {salvandoAgenda
                    ? 'Salvando...'
                    : agendamentoEditando
                    ? 'Salvar Alterações'
                    : 'Salvar Horário'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}