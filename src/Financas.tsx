import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { useNotificacao } from './Notificacao';
import {
  PERFIL_PADRAO,
  identificarSlotEstudio,
  obterTemaCor,
  type PerfilUsuario,
} from './configUsuario';
import type { ClientePerfil, SessaoHistorico } from './types';

interface FinancasProps {
  clientes?: ClientePerfil[];
  perfilUsuario?: PerfilUsuario;
  irParaClientes?: (nome: string) => void;
}

type Periodo = 'Esta Semana' | 'Este Mês' | 'Últimos 3 Meses' | 'Tudo';
type SlotEstudio = 1 | 2;

type DespesaItem = {
  id: number;
  descricao: string;
  valor: number;
  tipo: 'Fixo' | 'Saída Avulsa';
  data: string;
  pago: boolean;
};

type SessaoComCliente = SessaoHistorico & {
  clienteId: number;
  clienteNome: string;
  clienteTelefone: string;
  dataObj: Date | null;
  dataISO: string;
};

const NOMES_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const PERIODOS: Periodo[] = ['Esta Semana', 'Este Mês', 'Últimos 3 Meses', 'Tudo'];

const parseDataSessao = (dataStr: string): Date | null => {
  if (!dataStr) return null;
  if (dataStr.includes('/')) {
    const p = dataStr.split('/');
    if (p.length === 3) return new Date(Number(p[2]), Number(p[1]) - 1, Number(p[0]));
  }
  if (dataStr.includes('-')) {
    const p = dataStr.split('-');
    if (p.length === 3) return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  return null;
};

const formatarISO = (d: Date) => {
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
};

export default function Financas({
  clientes = [],
  perfilUsuario,
  irParaClientes,
}: FinancasProps) {
  const { aviso, confirmar } = useNotificacao();

  const perfil: PerfilUsuario = perfilUsuario || {
    id: '',
    email: '',
    ...PERFIL_PADRAO,
  };
  const temaEst1 = obterTemaCor(perfil.estudio1Cor);
  const temaEst2 = obterTemaCor(perfil.estudio2Cor);
  const pctEstudio2 = perfil.estudio2Porcentagem ?? 50;
  const chaveBackupLocal = `baiersart_despesas_v2_${perfil.id || 'padrao'}`;

  const salvarBackupLocal = (lista: DespesaItem[]) => {
    try {
      localStorage.setItem(chaveBackupLocal, JSON.stringify(lista));
    } catch {
      // Ignora erro de storage
    }
  };

  const [periodo, setPeriodo] = useState<Periodo>('Este Mês');

  const [estudioExpandido, setEstudioExpandido] = useState<SlotEstudio | null>(() => {
    const salvo = sessionStorage.getItem('financas_estudio_aberto');
    if (salvo === '1' || salvo === 'Baiersart') return 1;
    if (salvo === '2' || salvo === 'Red Fox') return 2;
    return null;
  });

  const [calendarioAberto, setCalendarioAberto] = useState(false);
  const [diasCalendario, setDiasCalendario] = useState<15 | 30>(15);
  const [diaDetalheISO, setDiaDetalheISO] = useState<string | null>(null);

  const [custosExpandido, setCustosExpandido] = useState(false);
  const [mostrarFormDespesa, setMostrarFormDespesa] = useState(false);
  const [despesas, setDespesas] = useState<DespesaItem[]>([]);

  const [novaDesc, setNovaDesc] = useState('');
  const [novoValor, setNovoValor] = useState('');
  const [novoTipo, setNovoTipo] = useState<'Fixo' | 'Saída Avulsa'>('Saída Avulsa');
  const [novoPago, setNovoPago] = useState(true);
  const [novoDiaVencimento, setNovoDiaVencimento] = useState('');

  const { hoje, hojeISO } = useMemo(() => {
    const h = new Date();
    h.setHours(0, 0, 0, 0);
    return { hoje: h, hojeISO: formatarISO(h) };
  }, []);

  useEffect(() => {
    let ativo = true;
    const carregarDespesas = async () => {
      const { data, error } = await supabase
        .from('despesas')
        .select('*')
        .order('id', { ascending: true });

      if (!ativo) return;

      if (!error && data) {
        const formatadas: DespesaItem[] = data.map((d: any) => ({
          id: d.id,
          descricao: d.descricao,
          valor: Number(d.valor) || 0,
          tipo: d.tipo === 'Saída Avulsa' ? 'Saída Avulsa' : 'Fixo',
          data: d.data || '-',
          pago: Boolean(d.pago),
        }));
        setDespesas(formatadas);
        try {
          localStorage.setItem(chaveBackupLocal, JSON.stringify(formatadas));
        } catch {
          // Ignora erro de storage
        }
        return;
      }

      try {
        const local = localStorage.getItem(chaveBackupLocal);
        if (local) {
          setDespesas(JSON.parse(local));
        } else {
          setDespesas([]);
        }
      } catch {
        setDespesas([]);
      }
    };

    carregarDespesas();
    return () => {
      ativo = false;
    };
  }, [chaveBackupLocal]);

  const { todasSessoes, sessoesPorDia } = useMemo(() => {
    const lista: SessaoComCliente[] = [];
    const mapa = new Map<string, SessaoComCliente[]>();

    for (const cli of clientes) {
      for (const s of cli.sessoes) {
        const dt = parseDataSessao(s.data);
        if (dt) dt.setHours(0, 0, 0, 0);
        const iso = dt ? formatarISO(dt) : s.data;
        const item: SessaoComCliente = {
          ...s,
          clienteId: cli.id,
          clienteNome: cli.nome,
          clienteTelefone: cli.telefone,
          dataObj: dt,
          dataISO: iso,
        };
        lista.push(item);
        if (dt) {
          const arr = mapa.get(iso);
          if (arr) arr.push(item);
          else mapa.set(iso, [item]);
        }
      }
    }

    return { todasSessoes: lista, sessoesPorDia: mapa };
  }, [clientes]);

  const resumo = useMemo(() => {
    const sessoesEst2: SessaoComCliente[] = [];
    const sessoesEst1: SessaoComCliente[] = [];
    const diasSet = new Set<string>();

    let faturamentoTotal = 0;
    let lucroEst2 = 0;
    let brutoEst2 = 0;
    let lucroEst1 = 0;
    let custoMateriaisEst1 = 0;
    let horasTotal = 0;
    let totalSessoes = 0;

    const hojeMs = hoje.getTime();
    const mesAtual = hoje.getMonth();
    const anoAtual = hoje.getFullYear();

    for (const s of todasSessoes) {
      if (periodo !== 'Tudo' && s.dataObj) {
        const diffDias = Math.floor((hojeMs - s.dataObj.getTime()) / (1000 * 60 * 60 * 24));
        if (periodo === 'Esta Semana' && (diffDias < 0 || diffDias > 7)) continue;
        if (
          periodo === 'Este Mês' &&
          (s.dataObj.getMonth() !== mesAtual || s.dataObj.getFullYear() !== anoAtual)
        ) {
          continue;
        }
        if (periodo === 'Últimos 3 Meses' && (diffDias < 0 || diffDias > 90)) continue;
      }

      totalSessoes++;
      faturamentoTotal += s.valorTotal;
      horasTotal += s.duracaoHoras || 0;
      if (s.dataISO) diasSet.add(s.dataISO);

      const slot = identificarSlotEstudio(s.estudio, perfil);
      if (slot === 2) {
        sessoesEst2.push(s);
        lucroEst2 += s.lucroLiquido;
        brutoEst2 += s.valorTotal;
      } else {
        sessoesEst1.push(s);
        lucroEst1 += s.lucroLiquido;
        custoMateriaisEst1 += s.custoMateriais || 0;
      }
    }

    const lucroTotalSessoes = lucroEst2 + lucroEst1;
    return {
      sessoesEst2,
      sessoesEst1,
      totalSessoes,
      faturamentoTotal,
      lucroEst2,
      brutoEst2,
      lucroEst1,
      custoMateriaisEst1,
      lucroTotalSessoes,
      ticketMedio: totalSessoes > 0 ? faturamentoTotal / totalSessoes : 0,
      horasTotal,
      valorHoraMedia: horasTotal > 0 ? lucroTotalSessoes / horasTotal : 0,
      qtdDiasTrabalhados: diasSet.size,
    };
  }, [todasSessoes, periodo, hoje, perfil]);

  const { totalDespesasMes, totalSaidasPagas, totalSaidasPendentes } = useMemo(() => {
    let total = 0;
    let pagas = 0;
    for (const d of despesas) {
      total += d.valor;
      if (d.pago) pagas += d.valor;
    }
    return {
      totalDespesasMes: total,
      totalSaidasPagas: pagas,
      totalSaidasPendentes: total - pagas,
    };
  }, [despesas]);

  const barrasSemana = useMemo(() => {
    const diaSemanaHoje = hoje.getDay();
    const diffSegunda = diaSemanaHoje === 0 ? -6 : 1 - diaSemanaHoje;
    const segunda = new Date(hoje);
    segunda.setDate(hoje.getDate() + diffSegunda);

    const dias = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(segunda);
      d.setDate(segunda.getDate() + i);
      const iso = formatarISO(d);
      const sessoesDia = sessoesPorDia.get(iso) || [];
      const horas = sessoesDia.reduce((acc, s) => acc + (s.duracaoHoras || 0), 0);
      return { label: NOMES_DIAS[d.getDay()], iso, horas, isHoje: iso === hojeISO };
    });

    const maxHoras = Math.max(8, ...dias.map((d) => d.horas));
    return dias.map((d) => ({
      ...d,
      alturaPct: d.horas > 0 ? Math.max(14, Math.round((d.horas / maxHoras) * 100)) : 0,
    }));
  }, [sessoesPorDia, hoje, hojeISO]);

  const gradeCalendario = useMemo(() => {
    return Array.from({ length: diasCalendario }, (_, idx) => {
      const i = diasCalendario - 1 - idx;
      const d = new Date(hoje);
      d.setDate(hoje.getDate() - i);
      const iso = formatarISO(d);
      const sessoesNoDia = sessoesPorDia.get(iso) || [];
      let horas = 0;
      let temEst1 = false;
      let temEst2 = false;

      for (const s of sessoesNoDia) {
        horas += s.duracaoHoras || 0;
        if (identificarSlotEstudio(s.estudio, perfil) === 2) temEst2 = true;
        else temEst1 = true;
      }

      return {
        iso,
        diaMes: String(d.getDate()).padStart(2, '0'),
        mes: String(d.getMonth() + 1).padStart(2, '0'),
        diaSemana: NOMES_DIAS[d.getDay()],
        horas,
        temEst1,
        temEst2,
        sessoes: sessoesNoDia,
      };
    });
  }, [sessoesPorDia, diasCalendario, hoje, perfil]);

  const detalheDiaSelecionado = diaDetalheISO
    ? gradeCalendario.find((d) => d.iso === diaDetalheISO)
    : null;

  const adicionarDespesa = async (e: React.FormEvent) => {
    e.preventDefault();
    const valorNum = parseFloat(novoValor);
    if (!novaDesc.trim() || !valorNum || valorNum <= 0) {
      aviso('Informe uma descrição e um valor válido.', 'aviso');
      return;
    }

    let dataFormatada = new Date().toLocaleDateString('pt-BR');

    if (novoTipo === 'Fixo' && novoDiaVencimento.trim()) {
      const diaNum = Math.min(31, Math.max(1, parseInt(novoDiaVencimento, 10) || 1));
      dataFormatada = `Todo dia ${String(diaNum).padStart(2, '0')}`;
    } else if (novoTipo === 'Saída Avulsa' && novoDiaVencimento.includes('-')) {
      const [ano, mes, dia] = novoDiaVencimento.split('-');
      dataFormatada = `${dia}/${mes}/${ano}`;
    }

    const tempItem: DespesaItem = {
      id: Date.now(),
      descricao: novaDesc.trim(),
      valor: valorNum,
      tipo: novoTipo,
      data: dataFormatada,
      pago: novoPago,
    };

    const { data, error } = await supabase
      .from('despesas')
      .insert({
        ...(perfil.id ? { user_id: perfil.id } : {}),
        descricao: tempItem.descricao,
        valor: tempItem.valor,
        tipo: tempItem.tipo,
        data: tempItem.data,
        pago: tempItem.pago,
      })
      .select()
      .single();

    const itemFinal = !error && data ? { ...tempItem, id: data.id } : tempItem;
    setDespesas((prev) => {
      const novaLista = [...prev, itemFinal];
      salvarBackupLocal(novaLista);
      return novaLista;
    });

    setNovaDesc('');
    setNovoValor('');
    setNovoDiaVencimento('');
    setMostrarFormDespesa(false);
    aviso('Saída lançada com sucesso!', 'sucesso');
  };

  const alternarPagoDespesa = async (id: number) => {
    const alvo = despesas.find((d) => d.id === id);
    if (!alvo) return;
    const novoStatus = !alvo.pago;

    setDespesas((prev) => {
      const atualizada = prev.map((d) => (d.id === id ? { ...d, pago: novoStatus } : d));
      salvarBackupLocal(atualizada);
      return atualizada;
    });

    await supabase.from('despesas').update({ pago: novoStatus }).eq('id', id);
  };

  const removerDespesa = (id: number) => {
    confirmar({
      titulo: 'Remover saída',
      mensagem: 'Deseja remover este lançamento de saída?',
      textoConfirmar: 'Sim, remover',
      onConfirmar: async () => {
        setDespesas((prev) => {
          const atualizada = prev.filter((d) => d.id !== id);
          salvarBackupLocal(atualizada);
          return atualizada;
        });

        await supabase.from('despesas').delete().eq('id', id);
        aviso('Lançamento removido.', 'sucesso');
      },
    });
  };

  const alternarEstudioExpandido = (slot: SlotEstudio) => {
    const proximo = estudioExpandido === slot ? null : slot;
    setEstudioExpandido(proximo);
    if (proximo) sessionStorage.setItem('financas_estudio_aberto', String(proximo));
    else sessionStorage.removeItem('financas_estudio_aberto');
  };

  const abrirClientePeloFinancas = (nomeCliente: string) => {
    if (estudioExpandido) sessionStorage.setItem('financas_estudio_aberto', String(estudioExpandido));
    irParaClientes?.(nomeCliente);
  };

  const saldoLivreBolso = resumo.lucroTotalSessoes - totalSaidasPagas;
  const pctMetaFixo =
    totalDespesasMes > 0
      ? Math.min(100, Math.round((resumo.lucroEst1 / totalDespesasMes) * 100))
      : 100;

      const renderCardEstudio = (slot: SlotEstudio) => {
        const isEst2 = slot === 2;
        const aberto = estudioExpandido === slot;
        const lista = isEst2 ? resumo.sessoesEst2 : resumo.sessoesEst1;
        const lucro = isEst2 ? resumo.lucroEst2 : resumo.lucroEst1;
        const nomeEstudio = isEst2 ? perfil.estudio2Nome : perfil.estudio1Nome;
        const tema = isEst2 ? temaEst2 : temaEst1;
        const subtexto = isEst2
          ? `Bruto gerado: R$ ${resumo.brutoEst2.toFixed(2)}`
          : `Materiais descontados: R$ ${resumo.custoMateriaisEst1.toFixed(2)}`;
    
        return (
          <div
            className={`bg-white p-5 rounded-2xl border-2 shadow-sm flex flex-col transition-all ${
              aberto ? 'shadow-md' : 'hover:shadow-md'
            }`}
            style={{ borderColor: aberto ? tema.hex : `${tema.hex}44` }}
          >
            <div
              onClick={() => alternarEstudioExpandido(slot)}
              className="cursor-pointer select-none"
            >
              <div className="flex justify-between items-center gap-2 mb-1">
                <p
                  className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 min-w-0 truncate ${tema.textoForte}`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${tema.bolinha}`} />
                  <span className="truncate">
                    {nomeEstudio} ({isEst2 ? `${pctEstudio2}%` : '100%'})
                  </span>
                </p>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${tema.badge}`}
                >
                  {lista.length} {lista.length === 1 ? 'cliente' : 'clientes'}
                </span>
              </div>
              <h3 className="text-2xl font-black text-gray-800">R$ {lucro.toFixed(2)}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{subtexto}</p>
    
              <div
                className={`mt-4 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs font-bold ${tema.textoForte}`}
              >
                <span>{aberto ? 'Fechar lista de clientes' : 'Ver clientes atendidos'}</span>
                <span className="text-sm">{aberto ? '▲' : '▼'}</span>
              </div>
            </div>
    
            {aberto && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-3 pt-3 border-t border-gray-200/80 space-y-2 animate-in slide-in-from-top-2"
              >
                {lista.length === 0 ? (
                  <p className="text-xs text-center text-gray-400 py-4 rounded-xl bg-gray-50">
                    Nenhuma sessão registrada neste estúdio no período.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                    {lista.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => abrirClientePeloFinancas(item.clienteNome)}
                        className="p-2.5 rounded-xl border border-gray-200/80 bg-gray-50/70 hover:bg-white hover:border-gray-400 flex items-center justify-between gap-2.5 cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={item.foto}
                            alt={item.descricao}
                            loading="lazy"
                            decoding="async"
                            className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-xs text-gray-900 truncate group-hover:text-blue-700">
                              {item.clienteNome}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">{item.descricao}</p>
                            <p className="text-[10px] text-gray-400">
                              {item.data} • {item.duracaoHoras}h
                            </p>
                          </div>
                        </div>
    
                        <div className="text-right shrink-0 flex items-center gap-1.5">
                          <div>
                            <p className="text-xs font-black text-green-600">
                              +R$ {item.lucroLiquido.toFixed(0)}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              de R$ {item.valorTotal.toFixed(0)}
                            </p>
                          </div>
                          <span className="font-bold text-sm text-gray-400 group-hover:text-gray-700">
                            ›
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      };
    
      return (
        <div className="space-y-6 pb-8 animate-in fade-in max-w-5xl mx-auto">
          {/* CABEÇALHO E FILTRO DE PERÍODO */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Meu Dinheiro</h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Toque nos cards dos estúdios ou custos para abrir a gaveta de detalhes
              </p>
            </div>
    
            <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 w-full sm:w-auto overflow-x-auto">
              {PERIODOS.map((op) => (
                <button
                  key={op}
                  onClick={() => setPeriodo(op)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex-1 sm:flex-none ${
                    periodo === op
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  {op}
                </button>
              ))}
            </div>
          </div>
    
          {/* LINHA 1: RESUMO GERAL + CARDS COM GAVETA INTERNA DOS ESTÚDIOS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <div className="bg-gradient-to-br from-emerald-600 to-green-800 p-5 rounded-2xl text-white shadow-md relative overflow-hidden flex flex-col justify-between">
              <div className="relative z-10">
                <p className="text-emerald-100 text-xs font-bold uppercase tracking-wider mb-1">
                  Lucro das Sessões ({periodo})
                </p>
                <h3 className="text-3xl sm:text-4xl font-black tracking-tight">
                  R$ {resumo.lucroTotalSessoes.toFixed(2)}
                </h3>
                <div className="mt-3 pt-3 border-t border-white/15 space-y-1 text-xs text-emerald-50">
                  <div className="flex justify-between">
                    <span>Faturamento Bruto:</span>
                    <strong>R$ {resumo.faturamentoTotal.toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Ticket Médio ({resumo.totalSessoes} sessões):</span>
                    <strong>R$ {resumo.ticketMedio.toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between pt-1 text-amber-200 font-semibold">
                    <span>Livre após saídas pagas:</span>
                    <span>R$ {saldoLivreBolso.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
    
            {renderCardEstudio(2)}
            {renderCardEstudio(1)}
          </div>
    
          {/* LINHA 2: PRODUTIVIDADE + CUSTO FIXO EXPANSÍVEL */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* CARD 1: PRODUTIVIDADE E DIAS TRABALHADOS */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5">
              <div className="flex justify-between items-center gap-2 flex-wrap">
                <div>
                  <h3 className="font-bold text-gray-800 text-lg">Produtividade e Ritmo</h3>
                  <p className="text-xs text-gray-500">
                    Rendimento real das suas horas e dias tatuando
                  </p>
                </div>
                <button
                  onClick={() => {
                    setCalendarioAberto(!calendarioAberto);
                    setDiaDetalheISO(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                    calendarioAberto
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                  }`}
                >
                  {calendarioAberto ? 'Fechar Calendário ▲' : 'Ver Dias Trabalhados ▼'}
                </button>
              </div>
    
              <div className="grid grid-cols-3 gap-2.5">
                <div className="text-center bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Dias Ativos</p>
                  <p className="text-2xl font-black text-gray-800 mt-0.5">
                    {resumo.qtdDiasTrabalhados}d
                  </p>
                </div>
                <div className="text-center bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Horas Maca</p>
                  <p className="text-2xl font-black text-gray-800 mt-0.5">{resumo.horasTotal}h</p>
                </div>
                <div className="text-center bg-indigo-50 p-3.5 rounded-xl border border-indigo-100">
                  <p className="text-[10px] text-indigo-600 font-bold uppercase">Sua Hora Vale</p>
                  <p className="text-xl sm:text-2xl font-black text-indigo-700 mt-0.5">
                    R$ {resumo.valorHoraMedia.toFixed(0)}
                  </p>
                </div>
              </div>
    
              <div>
                <div className="flex justify-between items-center mb-2">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Horas nesta semana (Seg – Dom)
                  </p>
                  <span className="text-[11px] text-gray-400">Dados reais das sessões</span>
                </div>
                <div className="flex items-end gap-2 h-28 pt-4 px-2 bg-gray-50/70 rounded-xl border border-gray-100 pb-2">
                  {barrasSemana.map((b) => (
                    <div
                      key={b.iso}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                    >
                      <span className="text-[10px] font-bold text-gray-500">
                        {b.horas > 0 ? `${b.horas}h` : '-'}
                      </span>
                      <div className="w-full max-w-[30px] bg-indigo-100/80 rounded-t-md h-16 relative overflow-hidden">
                        <div
                          className={`absolute bottom-0 w-full rounded-t-md transition-all duration-500 ${
                            b.isHoje ? 'bg-blue-600' : 'bg-indigo-500'
                          }`}
                          style={{ height: `${b.alturaPct}%` }}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-bold ${
                          b.isHoje ? 'text-blue-700 underline' : 'text-gray-600'
                        }`}
                      >
                        {b.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
    
              {calendarioAberto && (
                <div className="pt-4 border-t border-gray-200 space-y-4 animate-in slide-in-from-top-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-gray-800 text-sm">Mapa de Dias Trabalhados</h4>
                      <p className="text-[11px] text-gray-500">
                        Toque em um dia colorido para ver quem você atendeu
                      </p>
                    </div>
                    <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200 self-start">
                      {([15, 30] as const).map((qtd) => (
                        <button
                          key={qtd}
                          onClick={() => {
                            setDiasCalendario(qtd);
                            setDiaDetalheISO(null);
                          }}
                          className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                            diasCalendario === qtd
                              ? 'bg-white text-indigo-700 shadow-2xs'
                              : 'text-gray-500'
                          }`}
                        >
                          {qtd} Dias
                        </button>
                      ))}
                    </div>
                  </div>
    
                  <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-gray-600">
                    <span className="flex items-center gap-1.5">
                      <span className={`w-3 h-3 rounded inline-block ${temaEst1.bolinha}`} />{' '}
                      {perfil.estudio1Nome}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className={`w-3 h-3 rounded inline-block ${temaEst2.bolinha}`} />{' '}
                      {perfil.estudio2Nome}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-gray-100 border border-gray-300 inline-block" />{' '}
                      Livre / Sem sessão
                    </span>
                  </div>
    
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                    {gradeCalendario.map((d) => {
                      const trabalhou = d.horas > 0;
                      const selecionado = diaDetalheISO === d.iso;
    
                      let corCard = 'bg-gray-50 border-gray-200 text-gray-400';
                      if (d.temEst1 && d.temEst2) {
                        corCard = 'bg-gray-900 border-gray-900 text-white shadow-2xs';
                      } else if (d.temEst1) {
                        corCard = `${temaEst1.cardSuave} shadow-2xs`;
                      } else if (d.temEst2) {
                        corCard = `${temaEst2.cardSuave} shadow-2xs`;
                      }
    
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          disabled={!trabalhou}
                          onClick={() => setDiaDetalheISO(selecionado ? null : d.iso)}
                          className={`p-2 rounded-xl border-2 flex flex-col items-center justify-between transition-all ${corCard} ${
                            trabalhou ? 'cursor-pointer hover:scale-105' : 'cursor-default opacity-65'
                          } ${selecionado ? 'ring-2 ring-indigo-600 scale-105' : ''}`}
                        >
                          <span className="text-[9px] font-bold uppercase">{d.diaSemana}</span>
                          <span className="text-sm font-black leading-tight my-0.5">
                            {d.diaMes}/{d.mes}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-1.5 rounded-full ${
                              trabalhou ? 'bg-white/90 text-gray-800' : 'text-gray-400'
                            }`}
                          >
                            {trabalhou ? `${d.horas}h` : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
    
                  {detalheDiaSelecionado && detalheDiaSelecionado.sessoes.length > 0 && (
                    <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3.5 space-y-2 animate-in fade-in">
                      <div className="flex justify-between items-center">
                        <p className="text-xs font-bold text-indigo-900">
                          Trabalhos em {detalheDiaSelecionado.diaMes}/{detalheDiaSelecionado.mes} (
                          {detalheDiaSelecionado.horas}h no total)
                        </p>
                        <button
                          onClick={() => setDiaDetalheISO(null)}
                          className="text-xs text-indigo-500 font-bold"
                        >
                          ✕
                        </button>
                      </div>
                      {detalheDiaSelecionado.sessoes.map((s) => {
                        const slotS = identificarSlotEstudio(s.estudio, perfil);
                        const nomeEstS = slotS === 2 ? perfil.estudio2Nome : perfil.estudio1Nome;
                        return (
                          <div
                            key={s.id}
                            onClick={() => abrirClientePeloFinancas(s.clienteNome)}
                            className="bg-white p-2.5 rounded-lg border border-indigo-100 flex justify-between items-center text-xs cursor-pointer hover:border-indigo-400"
                          >
                            <div>
                              <p className="font-bold text-gray-800">
                                {s.clienteNome}{' '}
                                <span className="text-[10px] font-normal text-gray-500">
                                  ({nomeEstS})
                                </span>
                              </p>
                              <p className="text-gray-500">
                                {s.descricao} • {s.duracaoHoras}h
                              </p>
                            </div>
                            <span className="font-bold text-green-600">
                              + R$ {s.lucroLiquido.toFixed(2)} ›
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
    
            {/* CARD 2: CUSTO FIXO E SAÍDAS */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col space-y-4">
              <div onClick={() => setCustosExpandido(!custosExpandido)} className="cursor-pointer group">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg group-hover:text-blue-700 transition-colors">
                      Custos Fixos e Saídas ({perfil.estudio1Nome})
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Toque para ver o que já saiu do caixa, contas pagas e lançar despesas
                    </p>
                  </div>
                  <span className="px-3 py-1.5 bg-gray-100 group-hover:bg-blue-50 group-hover:text-blue-700 rounded-xl text-xs font-bold text-gray-700 shrink-0 transition-colors">
                    {custosExpandido ? 'Fechar ▲' : 'Detalhes ▼'}
                  </span>
                </div>
    
                <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 mt-4 hover:border-blue-300 transition-all">
                  <div className="flex justify-between items-end flex-wrap gap-2">
                    <div>
                      <p className="text-xs font-bold text-gray-500 uppercase">
                        Total de Saídas Previstas
                      </p>
                      <p className="text-3xl font-black text-gray-900 mt-0.5">
                        R$ {totalDespesasMes.toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right text-xs space-y-0.5">
                      <p className="font-bold text-green-700">
                        Pago: R$ {totalSaidasPagas.toFixed(2)}
                      </p>
                      <p className="font-bold text-amber-600">
                        Falta pagar: R$ {totalSaidasPendentes.toFixed(2)}
                      </p>
                    </div>
                  </div>
    
                  <div className="mt-5">
                    <div className="flex justify-between text-xs font-bold mb-1.5">
                      <span
                        className={
                          resumo.lucroEst1 >= totalDespesasMes
                            ? 'text-green-600'
                            : 'text-gray-600'
                        }
                      >
                        {resumo.lucroEst1 >= totalDespesasMes
                          ? `O lucro em ${perfil.estudio1Nome} já cobriu 100% das contas!`
                          : `Falta R$ ${(totalDespesasMes - resumo.lucroEst1).toFixed(2)} em ${perfil.estudio1Nome} para cobrir tudo`}
                      </span>
                      <span className="text-gray-800">{pctMetaFixo}%</span>
                    </div>
                    <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          resumo.lucroEst1 >= totalDespesasMes ? 'bg-green-500' : temaEst1.bolinha
                        }`}
                        style={{ width: `${pctMetaFixo}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
    
              {custosExpandido && (
                <div className="pt-2 border-t border-gray-100 space-y-3 animate-in slide-in-from-top-2">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Extrato de Contas e Saídas ({despesas.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => setMostrarFormDespesa(!mostrarFormDespesa)}
                      className="text-xs font-bold bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 shadow-2xs"
                    >
                      {mostrarFormDespesa ? 'Cancelar' : '+ Nova Saída'}
                    </button>
                  </div>
    
                  {mostrarFormDespesa && (
                    <form
                      onSubmit={adicionarDespesa}
                      className="bg-blue-50/60 border border-blue-200 p-3.5 rounded-xl space-y-3 animate-in fade-in"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          value={novaDesc}
                          onChange={(e) => setNovaDesc(e.target.value)}
                          placeholder="Ex: Papel Toalha, Luz, Aluguel..."
                          className="sm:col-span-2 p-2.5 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={novoValor}
                          onChange={(e) => setNovoValor(e.target.value)}
                          placeholder="Valor R$"
                          className="p-2.5 bg-white border border-gray-300 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        {novoTipo === 'Fixo' ? (
                          <input
                            type="number"
                            min={1}
                            max={31}
                            value={novoDiaVencimento}
                            onChange={(e) => setNovoDiaVencimento(e.target.value)}
                            placeholder="Dia do vencimento todo mês (Ex: 10)"
                            className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        ) : (
                          <input
                            type="date"
                            value={novoDiaVencimento}
                            onChange={(e) => setNovoDiaVencimento(e.target.value)}
                            className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-xs text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex gap-2">
                          {(['Fixo', 'Saída Avulsa'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setNovoTipo(t);
                                setNovoDiaVencimento('');
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-bold border ${
                                novoTipo === t
                                  ? 'bg-gray-800 text-white border-gray-800'
                                  : 'bg-white text-gray-600 border-gray-300'
                              }`}
                            >
                              {t === 'Fixo' ? 'Custo Fixo' : 'Saída Avulsa'}
                            </button>
                          ))}
                        </div>
    
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={novoPago}
                            onChange={(e) => setNovoPago(e.target.checked)}
                            className="accent-green-600 w-4 h-4"
                          />
                          Já foi pago
                        </label>
    
                        <button
                          type="submit"
                          className="px-4 py-1.5 bg-green-600 text-white text-xs font-bold rounded-lg hover:bg-green-700"
                        >
                          Salvar
                        </button>
                      </div>
                    </form>
                  )}
    
                  {despesas.length === 0 ? (
                    <p className="text-xs text-center text-gray-400 py-5 bg-gray-50 rounded-xl border border-gray-200">
                      Nenhuma despesa cadastrada ainda. Clique em <strong>+ Nova Saída</strong> para começar.
                    </p>
                  ) : (
                    <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                      {despesas.map((d) => (
                        <div
                          key={d.id}
                          className="p-3 bg-white flex items-center justify-between gap-2 hover:bg-gray-50"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-bold text-sm text-gray-800 truncate">{d.descricao}</p>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  d.tipo === 'Fixo'
                                    ? 'bg-gray-100 text-gray-700'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {d.tipo}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-400">{d.data}</p>
                          </div>
    
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-sm text-gray-900 mr-1">
                              R$ {d.valor.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => alternarPagoDespesa(d.id)}
                              title="Clique para alternar entre Pago e Pendente"
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                d.pago
                                  ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                  : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                              }`}
                            >
                              {d.pago ? 'Pago' : 'Pendente'}
                            </button>
                            <button
                              type="button"
                              onClick={() => removerDespesa(d.id)}
                              className="text-gray-300 hover:text-red-600 px-1.5 text-xs font-bold"
                              title="Excluir saída"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
    
              <p className="text-xs text-center text-gray-400 font-medium pt-1">
                Todo o lucro gerado em {perfil.estudio2Nome} entra livre, sem custo fixo mensal atrelado.
              </p>
            </div>
          </div>
        </div>
      );
    }