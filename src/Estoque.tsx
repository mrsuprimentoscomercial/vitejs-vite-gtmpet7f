import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { useNotificacao } from './Notificacao';
import type { Produto } from './types';

interface EstoqueProps {
  produtos: Produto[];
  setProdutos: React.Dispatch<React.SetStateAction<Produto[]>>;
}

type KitItem = { produtoId: number; nome: string; qtd: number };
type Kit = { id: number; nome: string; itens: KitItem[] };
type ItemAvulsoCompra = { id: number; nome: string; qtd: number };
type ItemPedido = {
  produtoId: number | null;
  nome: string;
  marca: string;
  medida: string;
  qtdSolicitada: number;
  qtdRecebida: number;
};
type PedidoCompra = {
  id: number;
  data: string;
  status: 'pendente' | 'baixada' | 'parcial';
  itens: ItemPedido[];
};

const CATEGORIAS = ['Todas', 'Agulhas', 'Tintas', 'Biossegurança', 'Diversos', 'Aftercare'];
const CATEGORIAS_PRODUTO = CATEGORIAS.filter((c) => c !== 'Todas');
const FOTO_PADRAO =
  'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?auto=format&fit=crop&q=80&w=400&h=400&dpr=2';

const formatarMl = (valor: number) => {
  const arred = Math.round(valor * 10) / 10;
  return Number.isInteger(arred) ? String(arred) : arred.toFixed(1).replace('.', ',');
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

const mapProdutoBanco = (p: any): Produto => {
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
    nome: p.nome,
    marca: p.marca,
    categoria: p.categoria,
    quantidade: p.quantidade,
    minimo: p.minimo,
    medida: p.medida,
    custoUnitario: Number(p.custo_unitario) || 0,
    foto: p.foto || FOTO_PADRAO,
    lote: p.lote || '-',
    validade: p.validade || '-',
    volumeFrascoMl,
    mlRestante
  };
};

const isVencendo = (validade: string) => {
  if (!validade || validade === '-') return false;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dataVal = new Date(`${validade}T00:00:00`);
  if (isNaN(dataVal.getTime())) return false;
  const diffDias = Math.ceil((dataVal.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
  return diffDias <= 30;
};

const comprimirFotoProduto = (
  e: React.ChangeEvent<HTMLInputElement>,
  aoCarregar: (base64: string) => void
) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const max = 480;
      const scale = Math.min(max / img.width, max / img.height, 1);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      aoCarregar(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = ev.target?.result as string;
  };
  reader.readAsDataURL(file);
};

// Indicador visual em formato de frasco/tubo de tinta com nível em mL
const BateriaTinta = ({
  mlRestante,
  volumeTotal
}: {
  mlRestante: number;
  volumeTotal: number;
}) => {
  const clipId = `tubo-tinta-${React.useId().replace(/:/g, '')}`;
  const volSeguro = volumeTotal > 0 ? volumeTotal : 30;
  const mlSeguro = Math.max(0, Math.min(mlRestante, volSeguro));
  const pct = (mlSeguro / volSeguro) * 100;

  const nivelBaixo = mlSeguro <= 5;
  const nivelMedio = !nivelBaixo && pct <= 50;

  const corLiquido = nivelBaixo ? '#ef4444' : nivelMedio ? '#f59e0b' : '#10b981';
  const corBrilhoLiquido = nivelBaixo ? '#fca5a5' : nivelMedio ? '#fde68a' : '#6ee7b7';
  const corContorno = nivelBaixo ? '#dc2626' : nivelMedio ? '#d97706' : '#059669';
  const corTexto = nivelBaixo
    ? 'text-red-600'
    : nivelMedio
    ? 'text-amber-700'
    : 'text-emerald-700';

  const alturaLiquido = mlSeguro > 0 ? Math.max(3, (pct / 100) * 23) : 0;
  const yLiquido = 35 - alturaLiquido;

  const corpoPath =
    'M10.5 11.2 C7.2 11.8 5.5 13.6 5.5 16 L5.5 32.4 C5.5 34.2 7 35.4 8.8 35.4 L19.2 35.4 C21 35.4 22.5 34.2 22.5 32.4 L22.5 16 C22.5 13.6 20.8 11.8 17.5 11.2 Z';

  return (
    <div
      className="inline-flex items-center gap-1.5 shrink-0 select-none"
      title={`Frasco em uso: ${formatarMl(mlSeguro)} mL de ${formatarMl(volSeguro)} mL`}
    >
      <svg
        viewBox="0 0 28 38"
        className={`w-6 h-8 shrink-0 ${nivelBaixo && mlSeguro > 0 ? 'animate-pulse' : ''}`}
        aria-label={`Nível da tinta: ${formatarMl(mlSeguro)} mL`}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={corpoPath} />
          </clipPath>
        </defs>

        {/* Bico aplicador + tampa preta do tubo */}
        <path d="M12.6 2.2 C12.6 1.4 15.4 1.4 15.4 2.2 L16.4 7.6 L11.6 7.6 Z" fill="#1f2937" />
        <rect x="9.6" y="7.2" width="8.8" height="3.6" rx="1.2" fill="#374151" />

        {/* Fundo do frasco + nível do líquido */}
        <path d={corpoPath} fill="#f9fafb" />
        <g clipPath={`url(#${clipId})`}>
          {alturaLiquido > 0 && (
            <>
              <rect
                x="4.5"
                y={yLiquido}
                width="19"
                height={alturaLiquido + 2}
                fill={corLiquido}
              />
              <rect
                x="4.5"
                y={yLiquido}
                width="19"
                height="2"
                fill={corBrilhoLiquido}
                fillOpacity="0.65"
              />
            </>
          )}
        </g>

        {/* Reflexo do plástico e marcações de mL */}
        <line
          x1="8.3"
          y1="15.8"
          x2="8.3"
          y2="32"
          stroke="#ffffff"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M18.2 18.2 H21.2 M19.2 23.6 H21.2 M18.2 29 H21.2"
          stroke="#1f2937"
          strokeOpacity="0.3"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Contorno do tubo */}
        <path
          d={corpoPath}
          fill="none"
          stroke={corContorno}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>

      <span className={`text-xs font-extrabold tabular-nums leading-none ${corTexto}`}>
        {formatarMl(mlSeguro)}ml
      </span>
    </div>
  );
};

export default function Estoque({ produtos, setProdutos }: EstoqueProps) {
  const [kitsAtivos, setKitsAtivos] = useState<boolean>(
    () => localStorage.getItem('baiersart_usar_kits') !== 'false'
  );

  const alternarKitsAtivos = () => {
    setKitsAtivos((prev) => {
      const proximo = !prev;
      localStorage.setItem('baiersart_usar_kits', String(proximo));
      aviso(
        proximo
          ? 'Kits ativados na tela Registrar Trabalho.'
          : 'Kits desativados na tela Registrar Trabalho.',
        'info'
      );
      return proximo;
    });
  };
  const { aviso, confirmar } = useNotificacao();

  const [abaAtiva, setAbaAtiva] = useState<'catalogo' | 'kits' | 'novo' | 'historico'>('catalogo');
  const [filtroCat, setFiltroCat] = useState('Todas');
  const [filtroAlerta, setFiltroAlerta] = useState<'todos' | 'critico' | 'validade'>('todos');
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<'ativos' | 'esgotados' | 'todos'>('ativos');

  const [historicoCompras, setHistoricoCompras] = useState<PedidoCompra[]>([]);
  const [kits, setKits] = useState<Kit[]>([]);
  const [salvando, setSalvando] = useState(false);

  // Formulário unificado (Criar + Editar Produto)
  const [produtoEditandoId, setProdutoEditandoId] = useState<number | null>(null);
  const [novoNome, setNovoNome] = useState('');
  const [novaMarca, setNovaMarca] = useState('');
  const [novaCategoria, setNovaCategoria] = useState('Agulhas');
  const [novaQtdStr, setNovaQtdStr] = useState('');
  const [novoMinimoStr, setNovoMinimoStr] = useState('5');
  const [novaMedida, setNovaMedida] = useState('unidades');
  const [valorPacoteStr, setValorPacoteStr] = useState('');
  const [novoCustoStr, setNovoCustoStr] = useState('');
  const [novoLote, setNovoLote] = useState('-');
  const [novaValidade, setNovaValidade] = useState('-');
  const [novaFoto, setNovaFoto] = useState('');
  const [volumeFrascoStr, setVolumeFrascoStr] = useState('30');
  const [mlRestanteStr, setMlRestanteStr] = useState('30');

  const [isAdminAutenticado, setIsAdminAutenticado] = useState(false);
  const [modalPinAcao, setModalPinAcao] = useState<{
    tipo: 'editar' | 'novo';
    produto?: Produto;
  } | null>(null);
  const [pinInput, setPinInput] = useState('');

  const [modalListaCompras, setModalListaCompras] = useState(false);
  const [quantidadesCompra, setQuantidadesCompra] = useState<{ [id: number]: number }>({});
  const [itensAvulsosCompra, setItensAvulsosCompra] = useState<ItemAvulsoCompra[]>([]);

  const [modalAdicionarCompra, setModalAdicionarCompra] = useState(false);
  const [buscaCompraExtra, setBuscaCompraExtra] = useState('');
  const [nomeItemAvulso, setNomeItemAvulso] = useState('');
  const [qtdItemAvulso, setQtdItemAvulso] = useState(1);

  const [pedidoConferencia, setPedidoConferencia] = useState<PedidoCompra | null>(null);
  const [recriarPendentesFaltantes, setRecriarPendentesFaltantes] = useState(true);

  const [kitParaUsar, setKitParaUsar] = useState<Kit | null>(null);
  const [modoBaixaKit, setModoBaixaKit] = useState<'cliente' | 'admin'>('cliente');
  const [clienteSelecionadoKit, setClienteSelecionadoKit] = useState('');
  const [pinAdminKit, setPinAdminKit] = useState('');
  const [motivoAvulso, setMotivoAvulso] = useState('');

  const [modalNovoKit, setModalNovoKit] = useState(false);
  const [novoKitNome, setNovoKitNome] = useState('');
  const [novoKitItens, setNovoKitItens] = useState<{ [id: number]: number }>({});

  useEffect(() => {
    let ativo = true;
    const carregarExtras = async () => {
      const [pedidosRes, kitsRes] = await Promise.all([
        supabase.from('pedidos_compra').select('*').order('id', { ascending: false }),
        supabase.from('kits').select('*').order('id', { ascending: true })
      ]);

      if (!ativo) return;
      if (pedidosRes.data) {
        setHistoricoCompras(
          pedidosRes.data.map((p: any) => ({
            id: p.id,
            data: p.data,
            status: p.status,
            itens: p.itens || []
          }))
        );
      }
      if (kitsRes.data) {
        setKits(kitsRes.data.map((k: any) => ({ id: k.id, nome: k.nome, itens: k.itens || [] })));
      }
    };

    carregarExtras();
    return () => {
      ativo = false;
    };
  }, []);

  const limparFormularioProduto = () => {
    setProdutoEditandoId(null);
    setNovoNome('');
    setNovaMarca('');
    setNovaCategoria('Agulhas');
    setNovaQtdStr('');
    setNovoMinimoStr('5');
    setNovaMedida('unidades');
    setValorPacoteStr('');
    setNovoCustoStr('');
    setNovoLote('-');
    setNovaValidade('-');
    setNovaFoto('');
    setVolumeFrascoStr('30');
    setMlRestanteStr('30');
  };

  const abrirFormularioNovoProduto = () => {
    limparFormularioProduto();
    setAbaAtiva('novo');
  };

  const abrirFormularioEditarProduto = (prod: Produto) => {
    const vol =
      prod.volumeFrascoMl && prod.volumeFrascoMl > 0
        ? prod.volumeFrascoMl
        : detectarVolumeMlPeloNome(prod.nome);
    const mlAtual =
      prod.mlRestante !== undefined ? prod.mlRestante : prod.quantidade > 0 ? vol : 0;

    setProdutoEditandoId(prod.id);
    setNovoNome(prod.nome);
    setNovaMarca(prod.marca);
    setNovaCategoria(prod.categoria);
    setNovaQtdStr(String(prod.quantidade));
    setNovoMinimoStr(String(prod.minimo));
    setNovaMedida(prod.medida);
    setValorPacoteStr('');
    setNovoCustoStr(prod.custoUnitario > 0 ? String(prod.custoUnitario) : '');
    setNovoLote(prod.lote || '-');
    setNovaValidade(prod.validade || '-');
    setNovaFoto(prod.foto || '');
    setVolumeFrascoStr(String(vol));
    setMlRestanteStr(String(mlAtual));
    setAbaAtiva('novo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const recalcularUnitario = (qtdTexto: string, totalTexto: string) => {
    const qtd = parseFloat(qtdTexto.replace(',', '.'));
    const total = parseFloat(totalTexto.replace(',', '.'));
    if (qtd > 0 && total > 0) {
      setNovoCustoStr((total / qtd).toFixed(2));
    }
  };

  const aoAlterarQtdForm = (val: string) => {
    setNovaQtdStr(val);
    if (valorPacoteStr) recalcularUnitario(val, valorPacoteStr);
  };

  const aoAlterarValorPacoteForm = (val: string) => {
    setValorPacoteStr(val);
    recalcularUnitario(novaQtdStr, val);
  };

  const aoAlterarCategoriaForm = (cat: string) => {
    setNovaCategoria(cat);
    if (cat === 'Tintas') {
      if (!novaMedida || novaMedida === 'unidades') setNovaMedida('frascos');
      const volDetectado = detectarVolumeMlPeloNome(novoNome);
      setVolumeFrascoStr(String(volDetectado));
      if (produtoEditandoId === null) setMlRestanteStr(String(volDetectado));
    }
  };

  const aoAlterarNomeForm = (nomeVal: string) => {
    setNovoNome(nomeVal);
    if (novaCategoria === 'Tintas' && produtoEditandoId === null) {
      const m = nomeVal.match(/(\d+(?:[.,]\d+)?)\s*ml\b/i);
      if (m) {
        const vol = parseFloat(m[1].replace(',', '.'));
        if (vol > 0) {
          setVolumeFrascoStr(String(vol));
          setMlRestanteStr(String(vol));
        }
      }
    }
  };

  const { produtosCriticos, tintasVencendo } = useMemo(() => {
    const criticos: Produto[] = [];
    const vencendo: Produto[] = [];
    for (const p of produtos) {
      if (p.quantidade <= p.minimo) criticos.push(p);
      if ((p.categoria === 'Tintas' || p.categoria === 'Agulhas') && isVencendo(p.validade)) {
        vencendo.push(p);
      }
    }
    return { produtosCriticos: criticos, tintasVencendo: vencendo };
  }, [produtos]);

  const pedidosPendentes = useMemo(
    () => historicoCompras.filter((p) => p.status === 'pendente'),
    [historicoCompras]
  );

  const produtosNaListaCompras = useMemo(
    () => produtos.filter((p) => p.quantidade <= p.minimo || quantidadesCompra[p.id] !== undefined),
    [produtos, quantidadesCompra]
  );

  const produtosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return produtos.filter((p) => {
      if (statusFiltro === 'ativos' && p.quantidade === 0) return false;
      if (statusFiltro === 'esgotados' && p.quantidade > 0) return false;
      if (filtroCat !== 'Todas' && p.categoria !== filtroCat) return false;
      if (filtroAlerta === 'critico' && p.quantidade > p.minimo) return false;
      if (
        filtroAlerta === 'validade' &&
        !((p.categoria === 'Tintas' || p.categoria === 'Agulhas') && isVencendo(p.validade))
      ) {
        return false;
      }
      return (
        !termo ||
        p.nome.toLowerCase().includes(termo) ||
        p.marca.toLowerCase().includes(termo)
      );
    });
  }, [produtos, statusFiltro, filtroCat, filtroAlerta, busca]);

  const produtosBuscaExtra = useMemo(() => {
    const termo = buscaCompraExtra.trim().toLowerCase();
    if (!termo) return produtos;
    return produtos.filter(
      (p) => p.nome.toLowerCase().includes(termo) || p.marca.toLowerCase().includes(termo)
    );
  }, [produtos, buscaCompraExtra]);

  const abrirModalListaCompras = () => {
    const iniciais: { [id: number]: number } = {};
    produtosCriticos.forEach((p) => {
      iniciais[p.id] = Math.max(p.minimo * 2 - p.quantidade, 1);
    });
    setQuantidadesCompra(iniciais);
    setItensAvulsosCompra([]);
    setModalListaCompras(true);
  };

  const adicionarItemAvulsoNaCompra = () => {
    if (!nomeItemAvulso.trim()) {
      aviso('Digite o nome do material que deseja comprar.', 'aviso');
      return;
    }
    setItensAvulsosCompra((prev) => [
      ...prev,
      { id: Date.now(), nome: nomeItemAvulso.trim(), qtd: Math.max(1, qtdItemAvulso) }
    ]);
    setNomeItemAvulso('');
    setQtdItemAvulso(1);
    setModalAdicionarCompra(false);
  };

  const salvarPedidoNoHistorico = async () => {
    const itensCatalogoValidos = produtosNaListaCompras.filter(
      (p) => (quantidadesCompra[p.id] || 0) > 0
    );
    const itensAvulsosValidos = itensAvulsosCompra.filter((item) => item.qtd > 0);

    if (itensCatalogoValidos.length === 0 && itensAvulsosValidos.length === 0) {
      aviso('Adicione pelo menos 1 item com quantidade maior que zero.', 'aviso');
      return;
    }

    const itensDoPedido: ItemPedido[] = [
      ...itensCatalogoValidos.map((p) => ({
        produtoId: p.id,
        nome: p.nome,
        marca: p.marca,
        medida: p.medida,
        qtdSolicitada: quantidadesCompra[p.id] || 0,
        qtdRecebida: quantidadesCompra[p.id] || 0
      })),
      ...itensAvulsosValidos.map((a) => ({
        produtoId: null,
        nome: a.nome,
        marca: 'Novo (Editar)',
        medida: 'unid.',
        qtdSolicitada: a.qtd,
        qtdRecebida: a.qtd
      }))
    ];

    const { data, error } = await supabase
      .from('pedidos_compra')
      .insert({
        data: new Date().toLocaleDateString('pt-BR'),
        status: 'pendente',
        itens: itensDoPedido
      })
      .select()
      .single();

    if (error || !data) {
      aviso(`Erro ao salvar pedido: ${error?.message || 'Tente novamente.'}`, 'erro');
      return;
    }

    setHistoricoCompras((prev) => [
      { id: data.id, data: data.data, status: data.status, itens: data.itens },
      ...prev
    ]);
    setModalListaCompras(false);
    setAbaAtiva('historico');
    aviso('Pedido salvo no histórico!', 'sucesso');
  };

  const confirmarEntradaEstoque = async () => {
    if (!pedidoConferencia) return;
    setSalvando(true);

    const recebidosPorId = new Map<number, number>();
    const novosAvulsos: ItemPedido[] = [];
    const itensFaltantes: ItemPedido[] = [];

    for (const item of pedidoConferencia.itens) {
      if (item.qtdRecebida > 0) {
        if (item.produtoId !== null) recebidosPorId.set(item.produtoId, item.qtdRecebida);
        else novosAvulsos.push(item);
      }
      const diferenca = item.qtdSolicitada - item.qtdRecebida;
      if (diferenca > 0) {
        itensFaltantes.push({ ...item, qtdSolicitada: diferenca, qtdRecebida: diferenca });
      }
    }

    const updatesProdutos: PromiseLike<any>[] = [];
    const estoqueAtualizado = produtos.map((prod) => {
      const qtdRecebida = recebidosPorId.get(prod.id);
      if (!qtdRecebida) return prod;
      const novaQtdProd = prod.quantidade + qtdRecebida;

      if (prod.categoria === 'Tintas' && prod.quantidade === 0) {
        const vol = prod.volumeFrascoMl || detectarVolumeMlPeloNome(prod.nome);
        updatesProdutos.push(
          supabase
            .from('produtos')
            .update({ quantidade: novaQtdProd, ml_restante: vol, volume_frasco_ml: vol })
            .eq('id', prod.id)
        );
        return { ...prod, quantidade: novaQtdProd, mlRestante: vol, volumeFrascoMl: vol };
      }

      updatesProdutos.push(
        supabase.from('produtos').update({ quantidade: novaQtdProd }).eq('id', prod.id)
      );
      return { ...prod, quantidade: novaQtdProd };
    });

    const insertsAvulsos = novosAvulsos.map((item) =>
      supabase
        .from('produtos')
        .insert({
          nome: item.nome,
          marca: 'Pendente de Edição',
          categoria: 'Diversos',
          quantidade: item.qtdRecebida,
          minimo: 3,
          medida: item.medida || 'unid.',
          custo_unitario: 0,
          foto: FOTO_PADRAO,
          lote: '-',
          validade: '-'
        })
        .select()
        .single()
    );

    const houveFalta = itensFaltantes.length > 0;
    const novoStatus = (houveFalta ? 'parcial' : 'baixada') as 'parcial' | 'baixada';

    const [, novosRes] = await Promise.all([
      Promise.all([
        ...updatesProdutos,
        supabase
          .from('pedidos_compra')
          .update({ status: novoStatus, itens: pedidoConferencia.itens })
          .eq('id', pedidoConferencia.id)
      ]),
      Promise.all(insertsAvulsos)
    ]);

    const novosProdutosCriados = novosRes
      .map((r) => r.data)
      .filter(Boolean)
      .map(mapProdutoBanco);

    setProdutos([...estoqueAtualizado, ...novosProdutosCriados]);

    let listaPedidosAtualizada = historicoCompras.map((ped) =>
      ped.id === pedidoConferencia.id ? { ...pedidoConferencia, status: novoStatus } : ped
    );

    if (houveFalta && recriarPendentesFaltantes) {
      const { data: residualData } = await supabase
        .from('pedidos_compra')
        .insert({
          data: `${new Date().toLocaleDateString('pt-BR')} (Residual)`,
          status: 'pendente',
          itens: itensFaltantes
        })
        .select()
        .single();

      if (residualData) {
        listaPedidosAtualizada = [
          {
            id: residualData.id,
            data: residualData.data,
            status: residualData.status,
            itens: residualData.itens
          },
          ...listaPedidosAtualizada
        ];
      }
    }

    setHistoricoCompras(listaPedidosAtualizada);
    setSalvando(false);
    setPedidoConferencia(null);
    aviso('Entrada de estoque confirmada!', 'sucesso');
  };

  const solicitarAcessoAdmin = (tipo: 'editar' | 'novo', produto?: Produto) => {
    if (isAdminAutenticado) {
      if (tipo === 'editar' && produto) {
        abrirFormularioEditarProduto(produto);
      } else if (tipo === 'novo') {
        if (abaAtiva === 'novo' && produtoEditandoId === null) {
          setAbaAtiva('catalogo');
        } else {
          abrirFormularioNovoProduto();
        }
      }
    } else {
      setPinInput('');
      setModalPinAcao({ tipo, produto });
    }
  };

  const validarPinAdmin = () => {
    if (pinInput === '1234') {
      setIsAdminAutenticado(true);
      if (modalPinAcao?.tipo === 'editar' && modalPinAcao.produto) {
        abrirFormularioEditarProduto(modalPinAcao.produto);
      } else if (modalPinAcao?.tipo === 'novo') {
        abrirFormularioNovoProduto();
      }
      setModalPinAcao(null);
      setPinInput('');
    } else {
      aviso('PIN de Administrador incorreto! (Dica: 1234)', 'erro');
    }
  };

  const salvarProdutoFormulario = async () => {
    if (!novoNome.trim()) {
      aviso('Informe o nome do produto.', 'aviso');
      return;
    }

    const qtdNum = Math.max(0, parseInt(novaQtdStr, 10) || 0);
    const minNum = Math.max(0, parseInt(novoMinimoStr, 10) || 0);
    const custoNum = Math.max(0, parseFloat(novoCustoStr.replace(',', '.')) || 0);
    const ehTinta = novaCategoria === 'Tintas';
    const volMl = ehTinta ? Math.max(1, parseFloat(volumeFrascoStr.replace(',', '.')) || 30) : null;
    const mlAtual = ehTinta
      ? qtdNum === 0
        ? 0
        : Math.min(
            volMl || 30,
            Math.max(
              0,
              mlRestanteStr === ''
                ? volMl || 30
                : parseFloat(mlRestanteStr.replace(',', '.')) || 0
            )
          )
      : null;

    const payloadBanco: Record<string, any> = {
      nome: novoNome.trim(),
      marca: novaMarca.trim() || 'Sem marca',
      categoria: novaCategoria,
      quantidade: qtdNum,
      minimo: minNum,
      medida: novaMedida.trim() || (ehTinta ? 'frascos' : 'unidades'),
      custo_unitario: Number(custoNum.toFixed(2)),
      foto: novaFoto || FOTO_PADRAO,
      lote: novoLote.trim() || '-',
      validade: novaValidade || '-',
      volume_frasco_ml: volMl,
      ml_restante: mlAtual
    };

    setSalvando(true);

    if (produtoEditandoId !== null) {
      const { data, error } = await supabase
        .from('produtos')
        .update(payloadBanco)
        .eq('id', produtoEditandoId)
        .select()
        .single();

      setSalvando(false);

      if (error) {
        aviso(`Erro ao salvar alterações: ${error.message}`, 'erro');
        return;
      }

      const atualizado = data
        ? mapProdutoBanco(data)
        : mapProdutoBanco({ id: produtoEditandoId, ...payloadBanco });

      setProdutos((prev) => prev.map((p) => (p.id === produtoEditandoId ? atualizado : p)));
      limparFormularioProduto();
      setAbaAtiva('catalogo');
      aviso('Alterações salvas com sucesso!', 'sucesso');
      return;
    }

    const { data, error } = await supabase
      .from('produtos')
      .insert(payloadBanco)
      .select()
      .single();

    setSalvando(false);

    if (error || !data) {
      aviso(`Erro ao cadastrar produto: ${error?.message || 'Tente novamente.'}`, 'erro');
      return;
    }

    setProdutos((prev) => [...prev, mapProdutoBanco(data)]);
    limparFormularioProduto();
    setAbaAtiva('catalogo');
    aviso('Produto cadastrado com sucesso!', 'sucesso');
  };

  const excluirProduto = (id: number) => {
    confirmar({
      titulo: 'Excluir produto',
      mensagem: 'Tem certeza que deseja excluir este produto do catálogo?',
      textoConfirmar: 'Sim, excluir',
      onConfirmar: async () => {
        const { error } = await supabase.from('produtos').delete().eq('id', id);
        if (error) {
          aviso(`Erro ao excluir produto: ${error.message}`, 'erro');
          return;
        }

        setProdutos((prev) => prev.filter((p) => p.id !== id));
        limparFormularioProduto();
        setAbaAtiva('catalogo');
        aviso('Produto excluído do catálogo.', 'sucesso');
      }
    });
  };

  const excluirKit = (id: number) => {
    confirmar({
      titulo: 'Remover kit',
      mensagem: 'Deseja remover este kit padrão?',
      textoConfirmar: 'Sim, remover',
      onConfirmar: async () => {
        const { error } = await supabase.from('kits').delete().eq('id', id);
        if (error) {
          aviso(`Erro ao excluir kit: ${error.message}`, 'erro');
          return;
        }
        setKits((prev) => prev.filter((k) => k.id !== id));
        aviso('Kit removido.', 'sucesso');
      }
    });
  };

  const confirmarUsoKit = async () => {
    if (!kitParaUsar) return;

    if (modoBaixaKit === 'cliente' && !clienteSelecionadoKit) {
      aviso('Selecione um cliente para vincular o lote e os materiais!', 'aviso');
      return;
    }

    if (modoBaixaKit === 'admin') {
      if (pinAdminKit !== '1234') {
        aviso('Senha de Administrador incorreta! (Dica: use 1234)', 'erro');
        return;
      }
      if (!motivoAvulso.trim()) {
        aviso('Informe o motivo da baixa sem cliente.', 'aviso');
        return;
      }
    }

    const itensKitPorId = new Map(kitParaUsar.itens.map((item) => [item.produtoId, item.qtd]));
    const updates: PromiseLike<any>[] = [];

    const estoqueAtualizado = produtos.map((prod) => {
      const qtdUsada = itensKitPorId.get(prod.id);
      if (!qtdUsada) return prod;

      if (prod.categoria === 'Tintas') {
        const { novaQtd, novoMlRestante, volume } = calcularBaixaTinta(prod, qtdUsada);
        updates.push(
          supabase
            .from('produtos')
            .update({
              quantidade: novaQtd,
              ml_restante: novoMlRestante,
              volume_frasco_ml: volume
            })
            .eq('id', prod.id)
        );
        return {
          ...prod,
          quantidade: novaQtd,
          mlRestante: novoMlRestante,
          volumeFrascoMl: volume
        };
      }

      const novaQtd = Math.max(0, prod.quantidade - qtdUsada);
      updates.push(supabase.from('produtos').update({ quantidade: novaQtd }).eq('id', prod.id));
      return { ...prod, quantidade: novaQtd };
    });

    await Promise.all(updates);
    setProdutos(estoqueAtualizado);
    aviso(
      modoBaixaKit === 'cliente'
        ? `Kit baixado para o cliente ${clienteSelecionadoKit}!`
        : `Baixa administrativa concluída! Motivo: ${motivoAvulso}`,
      'sucesso'
    );

    setKitParaUsar(null);
    setClienteSelecionadoKit('');
    setPinAdminKit('');
    setMotivoAvulso('');
    setAbaAtiva('catalogo');
  };

  const salvarNovoKit = async () => {
    if (!novoKitNome.trim()) {
      aviso('Dê um nome ao Kit.', 'aviso');
      return;
    }

    const produtosPorId = new Map(produtos.map((p) => [p.id, p]));
    const itensSelecionados: KitItem[] = Object.entries(novoKitItens).flatMap(([idStr, qtd]) => {
      if (qtd <= 0) return [];
      const prod = produtosPorId.get(Number(idStr));
      return prod ? [{ produtoId: prod.id, nome: prod.nome, qtd }] : [];
    });

    if (itensSelecionados.length === 0) {
      aviso('Adicione pelo menos 1 item do estoque ao kit.', 'aviso');
      return;
    }

    const { data, error } = await supabase
      .from('kits')
      .insert({ nome: novoKitNome.trim(), itens: itensSelecionados })
      .select()
      .single();

    if (error || !data) {
      aviso(`Erro ao salvar kit: ${error?.message || 'Tente novamente.'}`, 'erro');
      return;
    }

    setKits((prev) => [...prev, { id: data.id, nome: data.nome, itens: data.itens }]);
    setNovoKitNome('');
    setNovoKitItens({});
    setModalNovoKit(false);
    aviso('Kit salvo com sucesso!', 'sucesso');
  };

  const atualizarQtdConferencia = (index: number, novaQtd: number) => {
    setPedidoConferencia((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        itens: prev.itens.map((it, i) => (i === index ? { ...it, qtdRecebida: novaQtd } : it))
      };
    });
  };

  const qtdFormNum = parseFloat(novaQtdStr.replace(',', '.')) || 0;
  const pacoteFormNum = parseFloat(valorPacoteStr.replace(',', '.')) || 0;

  return (
    <div className="space-y-6 pb-8 animate-in fade-in max-w-5xl mx-auto">
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-gray-800">Gestão de Estoque</h2>
            {isAdminAutenticado && (
              <span className="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-0.5 rounded-full border border-green-200">
                Admin
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">Catálogo, Lotes e Pedidos de Compra</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setAbaAtiva(abaAtiva === 'historico' ? 'catalogo' : 'historico')}
            className={`px-3.5 py-2 rounded-lg font-medium border-2 transition-colors ${
              abaAtiva === 'historico'
                ? 'border-blue-600 bg-blue-600 text-white shadow'
                : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            Histórico
            {pedidosPendentes.length > 0 && (
              <span className="ml-1.5 bg-amber-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                {pedidosPendentes.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setAbaAtiva(abaAtiva === 'kits' ? 'catalogo' : 'kits')}
            className={`px-3.5 py-2 rounded-lg font-medium border-2 transition-colors ${
              abaAtiva === 'kits'
                ? 'border-purple-600 bg-purple-600 text-white shadow'
                : 'border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100'
            }`}
          >
            Kits
          </button>
          <button
            onClick={() => solicitarAcessoAdmin('novo')}
            className={`px-3.5 py-2 rounded-lg font-medium border-2 transition-colors ${
              abaAtiva === 'novo' && produtoEditandoId === null
                ? 'border-blue-800 bg-blue-800 text-white shadow'
                : 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
            }`}
          >
            + Produto
          </button>
        </div>
      </div>

      {abaAtiva === 'catalogo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => setFiltroAlerta(filtroAlerta === 'critico' ? 'todos' : 'critico')}
              className={`cursor-pointer border-2 p-4 rounded-xl shadow-sm flex items-start gap-3 transition-all ${
                filtroAlerta === 'critico'
                  ? 'bg-red-100 border-red-500 ring-2 ring-red-200'
                  : 'bg-red-50 border-red-200 hover:border-red-400'
              }`}
            >
              <div className="w-3 h-3 mt-1.5 bg-red-600 rounded-full shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-red-800 text-sm">
                    Alerta Crítico ({produtosCriticos.length})
                  </h3>
                  <span className="text-[11px] font-bold text-red-700 underline">
                    {filtroAlerta === 'critico' ? 'Todos' : 'Filtrar'}
                  </span>
                </div>
                <p className="text-xs text-red-600 mt-0.5 mb-2.5">Abaixo do mínimo exigido.</p>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    abrirModalListaCompras();
                  }}
                  className="w-full bg-white border border-red-300 text-red-700 text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-red-600 hover:text-white transition-colors shadow-xs"
                >
                  + Nova Lista de Compras
                </button>
              </div>
            </div>

            <div
              onClick={() => setFiltroAlerta(filtroAlerta === 'validade' ? 'todos' : 'validade')}
              className={`cursor-pointer border-2 p-4 rounded-xl shadow-sm flex items-start gap-3 transition-all ${
                filtroAlerta === 'validade'
                  ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-200'
                  : 'bg-amber-50 border-amber-200 hover:border-amber-400'
              }`}
            >
              <div className="w-3 h-3 mt-1.5 bg-amber-500 rounded-full shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-amber-900 text-sm">
                    Validade Próxima / Vencidos ({tintasVencendo.length})
                  </h3>
                  <span className="text-[11px] font-bold text-amber-800 underline">
                    {filtroAlerta === 'validade' ? 'Todos' : 'Filtrar'}
                  </span>
                </div>
                <p className="text-xs text-amber-800 mt-0.5">
                  Vencidos ou vencendo em até 30 dias.
                </p>
              </div>
            </div>
          </div>

          {filtroAlerta !== 'todos' && (
            <div className="flex justify-between items-center bg-gray-800 text-white px-4 py-2.5 rounded-xl text-sm">
              <span>
                Filtro Ativo:{' '}
                <strong>
                  {filtroAlerta === 'critico'
                    ? 'Itens em Estoque Crítico'
                    : 'Materiais Próximos ao Vencimento'}
                </strong>
              </span>
              <button
                onClick={() => setFiltroAlerta('todos')}
                className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-lg font-bold"
              >
                Limpar
              </button>
            </div>
          )}

          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <input
              type="text"
              placeholder="Buscar por produto ou marca (ex: WJX)..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />

            <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide">
              {CATEGORIAS.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFiltroCat(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                    filtroCat === cat
                      ? 'bg-gray-800 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex bg-gray-100 p-1 rounded-xl w-full sm:w-fit mt-2 border border-gray-200">
              {(
                [
                  ['ativos', 'Em Estoque'],
                  ['esgotados', 'Apenas Esgotados'],
                  ['todos', 'Ver Todos']
                ] as const
              ).map(([valor, label]) => (
                <button
                  key={valor}
                  onClick={() => setStatusFiltro(valor)}
                  className={`flex-1 sm:flex-none px-5 py-2.5 text-sm font-bold rounded-lg transition-all ${
                    statusFiltro === valor
                      ? 'bg-white text-gray-800 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {produtosFiltrados.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500 text-sm">
              Nenhum produto encontrado neste filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {produtosFiltrados.map((prod) => {
                const isCritico = prod.quantidade <= prod.minimo;
                const isZerado = prod.quantidade === 0;
                const volTinta =
                  prod.volumeFrascoMl || detectarVolumeMlPeloNome(prod.nome);
                const mlTinta = isZerado
                  ? 0
                  : prod.mlRestante !== undefined
                  ? prod.mlRestante
                  : volTinta;

                return (
                  <div
                    key={prod.id}
                    className={`bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-all ${
                      isZerado ? 'border-gray-100 opacity-60 hover:opacity-100' : 'border-gray-200'
                    }`}
                  >
                    <div className="h-40 bg-gray-100 relative overflow-hidden">
                      <img
                        src={prod.foto || FOTO_PADRAO}
                        alt={prod.nome}
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-full object-cover mix-blend-multiply transition-transform duration-500 ${
                          isZerado ? 'grayscale opacity-60' : 'group-hover:scale-105'
                        }`}
                      />
                      <div className="absolute top-2 left-2 bg-white/90 backdrop-blur text-gray-800 text-xs font-bold px-2 py-1 rounded shadow-sm">
                        {prod.marca}
                      </div>
                      {isZerado ? (
                        <div className="absolute inset-0 bg-white/40 flex items-center justify-center">
                          <span className="bg-gray-800 text-white font-bold px-4 py-1.5 rounded-full text-xs tracking-wider shadow">
                            ESGOTADO
                          </span>
                        </div>
                      ) : (
                        <div className="absolute top-2 right-2 bg-gray-800/90 text-white text-xs font-medium px-2 py-1 rounded shadow-sm">
                          {prod.categoria}
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h4
                          className={`font-bold text-lg leading-tight ${
                            isZerado ? 'text-gray-500' : 'text-gray-800'
                          }`}
                        >
                          {prod.nome}
                        </h4>
                        {prod.categoria === 'Tintas' && (
                          <BateriaTinta mlRestante={mlTinta} volumeTotal={volTinta} />
                        )}
                      </div>

                      {(prod.categoria === 'Tintas' || prod.categoria === 'Agulhas') && (
                        <div className="flex gap-2 text-xs text-gray-500 mb-3 bg-gray-50 p-1.5 rounded">
                          <span>Lote: {prod.lote}</span> |{' '}
                          <span
                            className={isVencendo(prod.validade) ? 'text-amber-600 font-bold' : ''}
                          >
                            Val: {prod.validade}
                          </span>
                        </div>
                      )}

                      <div className="mt-auto pt-3 border-t border-gray-100 flex justify-between items-center">
                        <div>
                          <p
                            className={`text-xs font-medium ${
                              isZerado ? 'text-gray-400' : 'text-gray-500'
                            }`}
                          >
                            Estoque
                          </p>
                          <p
                            className={`text-2xl font-bold ${
                              isZerado
                                ? 'text-gray-400'
                                : isCritico
                                ? 'text-red-600'
                                : 'text-green-600'
                            }`}
                          >
                            {prod.quantidade}{' '}
                            <span
                              className={`text-sm font-medium ${
                                isZerado ? 'text-gray-400' : 'text-gray-500'
                              }`}
                            >
                              {prod.medida}
                            </span>
                          </p>
                        </div>

                        <button
                          onClick={() => solicitarAcessoAdmin('editar', prod)}
                          className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-600 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50 text-xs font-bold transition-all shadow-xs"
                        >
                          {isAdminAutenticado ? 'Editar' : 'Admin'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA KITS */}
      {abaAtiva === 'kits' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 animate-in slide-in-from-right-4">
          <div className="mb-6 border-b pb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-gray-800">Kits de Sessão (Automação)</h3>
              <p className="text-sm text-gray-500">
                {kitsAtivos
                  ? 'Os kits criados aqui também aparecem automaticamente na tela Registrar Trabalho.'
                  : 'Automação desligada: os kits ficam salvos, mas não aparecem em Registrar Trabalho.'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={kitsAtivos}
              onClick={alternarKitsAtivos}
              title={kitsAtivos ? 'Desativar automação de Kits' : 'Ativar automação de Kits'}
              className={`relative inline-flex items-center w-16 h-8 rounded-full transition-colors duration-300 focus:outline-none shrink-0 ${
                kitsAtivos ? 'bg-purple-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`absolute left-2 text-[10px] font-bold tracking-wider transition-opacity ${
                  kitsAtivos ? 'text-white/75 opacity-100' : 'opacity-0'
                }`}
              >
                ON
              </span>
              <span
                className={`absolute right-2 text-[10px] font-bold tracking-wider transition-opacity ${
                  !kitsAtivos ? 'text-gray-600/75 opacity-100' : 'opacity-0'
                }`}
              >
                OFF
              </span>
              <span
                className={`inline-block w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                  kitsAtivos ? 'translate-x-9' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {kits.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              Nenhum kit cadastrado ainda. Crie o primeiro abaixo!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {kits.map((kit) => (
                <div
                  key={kit.id}
                  className="border border-purple-200 bg-purple-50/30 rounded-xl p-5 hover:bg-purple-50 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <h4 className="font-bold text-purple-900 text-lg leading-tight">
                        {kit.nome}
                      </h4>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setKitParaUsar(kit);
                            setModoBaixaKit('cliente');
                          }}
                          className="bg-purple-600 text-white text-xs font-bold px-3.5 py-2 rounded-lg hover:bg-purple-700 shadow-sm whitespace-nowrap transition-transform active:scale-95"
                        >
                          Usar Kit
                        </button>
                        <button
                          onClick={() => excluirKit(kit.id)}
                          title="Excluir kit"
                          className="px-2.5 py-2 text-xs font-bold text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                    <ul className="text-sm text-gray-600 space-y-1 mb-4">
                      {kit.itens.map((item, idx) => (
                        <li key={idx}>
                          • {item.qtd}x {item.nome}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={() => setModalNovoKit(true)}
            className="w-full mt-6 py-4 border-2 border-dashed border-purple-300 text-purple-700 rounded-xl font-bold hover:bg-purple-50 transition-colors"
          >
            + Criar Novo Kit Padrão
          </button>
        </div>
      )}

      {/* ABA UNIFICADA: ADICIONAR OU EDITAR PRODUTO */}
      {abaAtiva === 'novo' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 animate-in slide-in-from-right-4 max-w-3xl mx-auto">
          <div className="mb-6 border-b pb-4 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-xl font-bold text-gray-800">
                {produtoEditandoId !== null ? 'Editar Produto' : 'Cadastrar Novo Produto'}
              </h3>
              <p className="text-sm text-gray-500">
                {produtoEditandoId !== null
                  ? 'Atualize estoque, custo ou nível do frasco direto na nuvem.'
                  : 'Salva diretamente no estoque na nuvem.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                limparFormularioProduto();
                setAbaAtiva('catalogo');
              }}
              className="px-3.5 py-2 rounded-lg bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition-colors"
            >
              ← Voltar ao Catálogo
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Nome do Produto *
              </label>
              <input
                type="text"
                value={novoNome}
                onChange={(e) => aoAlterarNomeForm(e.target.value)}
                className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Ex: Cartucho WJX 07RL ou Tinta Preto Linha (30ml)"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Marca</label>
                <input
                  type="text"
                  value={novaMarca}
                  onChange={(e) => setNovaMarca(e.target.value)}
                  className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ex: WJX"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Categoria</label>
                <select
                  value={novaCategoria}
                  onChange={(e) => aoAlterarCategoriaForm(e.target.value)}
                  className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {CATEGORIAS_PRODUTO.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Foto do Produto (opcional)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => comprimirFotoProduto(e, setNovaFoto)}
                  className="w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                {novaFoto && (
                  <img
                    src={novaFoto}
                    alt="Preview"
                    className="w-12 h-12 rounded-lg object-cover border shrink-0"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-gray-100 pt-4 mt-2">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {produtoEditandoId !== null ? 'Qtd. Atual' : 'Qtd. Inicial'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={novaQtdStr}
                  onChange={(e) => aoAlterarQtdForm(e.target.value)}
                  placeholder="Ex: 10"
                  className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-red-600 mb-1">
                  Alerta Mínimo
                </label>
                <input
                  type="number"
                  min={0}
                  value={novoMinimoStr}
                  onChange={(e) => setNovoMinimoStr(e.target.value)}
                  placeholder="5"
                  className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none font-bold text-red-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Unidade</label>
                <input
                  type="text"
                  value={novaMedida}
                  onChange={(e) => setNovaMedida(e.target.value)}
                  placeholder="unidades, frascos..."
                  className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* CALCULADORA DE CUSTO DO PACOTE -> CUSTO UNITÁRIO */}
            <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-blue-900 mb-1">
                    Valor Pago no Pacote / Total (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={valorPacoteStr}
                    onChange={(e) => aoAlterarValorPacoteForm(e.target.value)}
                    placeholder="Ex: 18.65 (calcula o unitário)"
                    className="w-full p-3 bg-white border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Custo Unit. (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={novoCustoStr}
                    onChange={(e) => {
                      setValorPacoteStr('');
                      setNovoCustoStr(e.target.value);
                    }}
                    placeholder="Ex: 1.87"
                    className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-emerald-700"
                  />
                </div>
              </div>
              <p className="text-[11px] text-blue-800">
                {pacoteFormNum > 0 && qtdFormNum > 0 ? (
                  <>
                    Cálculo automático: <strong>R$ {pacoteFormNum.toFixed(2)}</strong> ÷{' '}
                    <strong>{qtdFormNum}</strong> ={' '}
                    <strong className="text-emerald-700">
                      R$ {(pacoteFormNum / qtdFormNum).toFixed(2)} por {novaMedida || 'unid.'}
                    </strong>
                  </>
                ) : (
                  'Dica: informe a quantidade acima e o valor total pago no pacote para calcular o custo unitário sozinho.'
                )}
              </p>
            </div>

            {/* CONFIGURAÇÃO DE VOLUME EM ML PARA TINTAS */}
            {novaCategoria === 'Tintas' && (
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                    Controle por mL (Bateria da Tinta)
                  </p>
                  <BateriaTinta
                    mlRestante={parseFloat(mlRestanteStr.replace(',', '.')) || 0}
                    volumeTotal={parseFloat(volumeFrascoStr.replace(',', '.')) || 30}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Volume do Frasco (mL)
                    </label>
                    <input
                      type="number"
                      step="1"
                      min={1}
                      value={volumeFrascoStr}
                      onChange={(e) => {
                        setVolumeFrascoStr(e.target.value);
                        if (produtoEditandoId === null) setMlRestanteStr(e.target.value);
                      }}
                      placeholder="Ex: 30"
                      className="w-full p-3 bg-white border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      mL no Frasco Aberto
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={mlRestanteStr}
                      onChange={(e) => setMlRestanteStr(e.target.value)}
                      placeholder="Ex: 30"
                      className="w-full p-3 bg-white border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-bold"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Lote</label>
                <input
                  type="text"
                  value={novoLote}
                  onChange={(e) => setNovoLote(e.target.value)}
                  className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Validade</label>
                <input
                  type="date"
                  value={novaValidade === '-' ? '' : novaValidade}
                  onChange={(e) => setNovaValidade(e.target.value || '-')}
                  className="w-full p-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              {produtoEditandoId !== null && (
                <button
                  type="button"
                  onClick={() => excluirProduto(produtoEditandoId)}
                  className="py-4 px-5 border-2 border-red-200 bg-red-50 text-red-600 font-bold rounded-xl hover:bg-red-100 transition-colors text-sm"
                >
                  Excluir Produto
                </button>
              )}
              <button
                type="button"
                onClick={salvarProdutoFormulario}
                disabled={salvando}
                className="flex-1 bg-blue-600 text-white font-bold py-4 rounded-xl hover:bg-blue-700 shadow-md disabled:opacity-50"
              >
                {salvando
                  ? 'Salvando...'
                  : produtoEditandoId !== null
                  ? 'Salvar Alterações'
                  : 'Salvar no Catálogo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABA HISTÓRICO DE COMPRAS */}
      {abaAtiva === 'historico' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 animate-in slide-in-from-right-4 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
            <div>
              <h3 className="text-xl font-bold text-gray-800">Histórico de Compras</h3>
              <p className="text-sm text-gray-500">
                Acompanhe pedidos feitos e dê entrada quando os produtos chegarem.
              </p>
            </div>
            <button
              onClick={abrirModalListaCompras}
              className="bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-lg hover:bg-blue-700 shadow-xs"
            >
              + Nova Lista de Compras
            </button>
          </div>

          {historicoCompras.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              Nenhum pedido registrado ainda.
            </div>
          ) : (
            <div className="space-y-4">
              {historicoCompras.map((pedido) => (
                <div
                  key={pedido.id}
                  className="border border-gray-200 rounded-xl p-5 bg-gray-50/40 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-gray-700 bg-white border border-gray-200 px-2.5 py-1 rounded-lg text-sm">
                        Pedido #{pedido.id}
                      </span>
                      <span className="text-sm text-gray-500">{pedido.data}</span>
                    </div>

                    {pedido.status === 'pendente' && (
                      <span className="bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold px-3 py-1 rounded-full">
                        Solicitado / Pendente
                      </span>
                    )}
                    {pedido.status === 'baixada' && (
                      <span className="bg-green-100 text-green-800 border border-green-200 text-xs font-bold px-3 py-1 rounded-full">
                        Baixada (Completo)
                      </span>
                    )}
                    {pedido.status === 'parcial' && (
                      <span className="bg-orange-100 text-orange-800 border border-orange-200 text-xs font-bold px-3 py-1 rounded-full">
                        Baixada Parcial
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {pedido.itens.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center text-sm bg-white p-2.5 rounded-lg border border-gray-100"
                      >
                        <div>
                          <span className="font-semibold text-gray-800">{item.nome}</span>
                          <span className="text-xs text-gray-400 ml-2">({item.marca})</span>
                        </div>
                        <div className="text-right text-xs">
                          {pedido.status === 'pendente' ? (
                            <span className="font-bold text-gray-700">
                              Pedido: {item.qtdSolicitada} {item.medida}
                            </span>
                          ) : (
                            <span
                              className={
                                item.qtdRecebida < item.qtdSolicitada
                                  ? 'text-orange-600 font-bold'
                                  : 'text-green-600 font-bold'
                              }
                            >
                              Recebido: {item.qtdRecebida}/{item.qtdSolicitada} {item.medida}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {pedido.status === 'pendente' && (
                    <div className="pt-1 flex justify-end">
                      <button
                        onClick={() => {
                          setPedidoConferencia({
                            ...pedido,
                            itens: pedido.itens.map((it) => ({ ...it }))
                          });
                          setRecriarPendentesFaltantes(true);
                        }}
                        className="w-full sm:w-auto bg-green-600 text-white font-bold text-sm px-5 py-3 rounded-xl hover:bg-green-700 shadow-sm transition-transform active:scale-95"
                      >
                        Baixar para Estoque (Conferir Chegada)
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL PIN ADMIN */}
      {modalPinAcao && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 p-6 text-center space-y-4">
            <div>
              <h3 className="text-lg font-bold text-gray-800">Acesso Restrito (Admin)</h3>
              <p className="text-xs text-gray-500 mt-1">
                Apenas administradores podem alterar o catálogo.
              </p>
            </div>
            <input
              type="password"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && validarPinAdmin()}
              placeholder="PIN (Teste: 1234)"
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-center tracking-widest font-bold text-xl outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setModalPinAcao(null)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                onClick={validarPinAdmin}
                className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow"
              >
                Desbloquear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LISTA DE COMPRAS */}
      {modalListaCompras && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh] animate-in zoom-in-95">
            <div className="bg-red-50 p-4 border-b border-red-100 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-red-900 text-lg">Nova Lista de Compras</h3>
                <p className="text-xs text-red-700">
                  Ajuste quantidades ou adicione itens extras
                </p>
              </div>
              <button
                onClick={() => setModalListaCompras(false)}
                className="text-gray-400 hover:text-gray-700 font-bold px-2"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3">
              {produtosNaListaCompras.map((item) => {
                const qtdComprar = quantidadesCompra[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-3.5 border rounded-xl transition-opacity ${
                      qtdComprar === 0 ? 'bg-gray-100 opacity-50' : 'bg-gray-50'
                    }`}
                  >
                    <div className="pr-2">
                      <p className="font-bold text-gray-800">{item.nome}</p>
                      <p className="text-xs text-gray-500">
                        Atual: {item.quantidade} (Mín: {item.minimo})
                      </p>
                    </div>
                    <div className="flex items-center bg-green-50 border border-green-200 rounded-lg p-1 shrink-0">
                      <button
                        onClick={() =>
                          setQuantidadesCompra((prev) => ({
                            ...prev,
                            [item.id]: Math.max(0, qtdComprar - 1)
                          }))
                        }
                        className="w-7 h-7 rounded bg-white text-green-800 font-bold"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={0}
                        value={qtdComprar}
                        onChange={(e) =>
                          setQuantidadesCompra((prev) => ({
                            ...prev,
                            [item.id]: Math.max(0, Number(e.target.value))
                          }))
                        }
                        className="w-12 text-center font-bold text-green-700 text-sm bg-transparent outline-none"
                      />
                      <button
                        onClick={() =>
                          setQuantidadesCompra((prev) => ({
                            ...prev,
                            [item.id]: qtdComprar + 1
                          }))
                        }
                        className="w-7 h-7 rounded bg-white text-green-800 font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}

              {itensAvulsosCompra.map((avulso) => (
                <div
                  key={avulso.id}
                  className="flex items-center justify-between p-3.5 border border-blue-200 rounded-xl bg-blue-50/50"
                >
                  <div className="pr-2">
                    <p className="font-bold text-gray-800">{avulso.nome}</p>
                    <p className="text-xs text-blue-600 font-medium">Item extra</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-bold text-blue-800 text-sm px-2">{avulso.qtd}x</span>
                    <button
                      onClick={() =>
                        setItensAvulsosCompra((prev) => prev.filter((i) => i.id !== avulso.id))
                      }
                      className="w-7 h-7 rounded-lg text-gray-400 hover:text-red-600 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
              <button
                onClick={() => {
                  setBuscaCompraExtra('');
                  setModalAdicionarCompra(true);
                }}
                className="w-full py-3.5 border-2 border-dashed border-gray-300 text-gray-600 rounded-xl font-bold hover:text-blue-600 mt-2"
              >
                + Adicionar mais itens
              </button>
            </div>
            <div className="p-4 border-t border-gray-100 bg-white flex gap-3">
              <button
                onClick={() => setModalListaCompras(false)}
                className="px-5 py-3.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                onClick={salvarPedidoNoHistorico}
                className="flex-1 bg-blue-600 text-white font-bold py-3.5 rounded-xl shadow-md hover:bg-blue-700"
              >
                Salvar Pedido
              </button>
            </div>
          </div>
        </div>
      )}

      {modalAdicionarCompra && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold text-gray-800">Adicionar à Lista</h3>
              <button
                onClick={() => setModalAdicionarCompra(false)}
                className="text-gray-400 hover:text-gray-700 font-bold px-2"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-5">
              <div className="space-y-3">
                <label className="block text-xs font-bold text-gray-700 uppercase">
                  1. Buscar no Estoque Atual
                </label>
                <input
                  type="text"
                  value={buscaCompraExtra}
                  onChange={(e) => setBuscaCompraExtra(e.target.value)}
                  placeholder="Pesquisar..."
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm"
                />
                <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-xl">
                  {produtosBuscaExtra.map((prod) => (
                    <div
                      key={prod.id}
                      className="p-3 flex items-center justify-between bg-white border-b"
                    >
                      <p className="font-semibold text-sm text-gray-800">{prod.nome}</p>
                      <button
                        onClick={() =>
                          setQuantidadesCompra((prev) => ({ ...prev, [prod.id]: 1 }))
                        }
                        className="bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                      >
                        + Incluir
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-gray-200 space-y-3">
                <label className="block text-xs font-bold text-gray-700 uppercase">
                  2. Material fora do estoque
                </label>
                <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl space-y-3">
                  <input
                    type="text"
                    value={nomeItemAvulso}
                    onChange={(e) => setNomeItemAvulso(e.target.value)}
                    placeholder="Nome do material"
                    className="w-full p-2.5 bg-white border border-blue-200 rounded-lg text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={qtdItemAvulso}
                      onChange={(e) => setQtdItemAvulso(Math.max(1, Number(e.target.value)))}
                      className="w-16 p-2 font-bold text-center border rounded-lg"
                    />
                    <button
                      onClick={adicionarItemAvulsoNaCompra}
                      className="flex-1 bg-blue-600 text-white font-bold text-sm rounded-lg hover:bg-blue-700"
                    >
                      + Adicionar
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 bg-white">
              <button
                onClick={() => setModalAdicionarCompra(false)}
                className="w-full bg-gray-800 text-white font-bold py-3.5 rounded-xl hover:bg-gray-900"
              >
                Concluir e Voltar
              </button>
            </div>
          </div>
        </div>
      )}

      {pedidoConferencia && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh] animate-in zoom-in-95">
            <div className="bg-green-50 p-4 border-b border-green-100 flex justify-between items-center">
              <h3 className="font-bold text-green-900 text-lg">Conferência do Pedido</h3>
              <button
                onClick={() => setPedidoConferencia(null)}
                className="text-gray-400 hover:text-gray-700 font-bold px-2"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              {pedidoConferencia.itens.map((item, index) => {
                const veioAlgo = item.qtdRecebida > 0;
                return (
                  <div
                    key={index}
                    className="p-3.5 border rounded-xl bg-white border-gray-200 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <label className="flex items-start gap-3 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={veioAlgo}
                          onChange={(e) =>
                            atualizarQtdConferencia(
                              index,
                              e.target.checked ? item.qtdSolicitada : 0
                            )
                          }
                          className="mt-1 w-5 h-5 accent-green-600 rounded"
                        />
                        <div>
                          <p className="font-bold text-sm text-gray-800">{item.nome}</p>
                          <p className="text-xs text-gray-500">Pedido: {item.qtdSolicitada}</p>
                        </div>
                      </label>
                      <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 p-1 rounded-lg">
                        <button
                          onClick={() =>
                            atualizarQtdConferencia(index, Math.max(0, item.qtdRecebida - 1))
                          }
                          className="w-7 h-7 bg-white rounded font-bold hover:bg-gray-100"
                        >
                          -
                        </button>
                        <span className="px-2 font-bold text-sm text-green-700">
                          {item.qtdRecebida}
                        </span>
                        <button
                          onClick={() => atualizarQtdConferencia(index, item.qtdRecebida + 1)}
                          className="w-7 h-7 bg-white rounded font-bold hover:bg-gray-100"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-4 border-t border-gray-100 bg-white flex gap-3">
              <button
                onClick={() => setPedidoConferencia(null)}
                className="px-5 py-3.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200"
              >
                Cancelar
              </button>
              <button
                onClick={confirmarEntradaEstoque}
                disabled={salvando}
                className="flex-1 bg-green-600 text-white font-bold py-3.5 rounded-xl shadow-md hover:bg-green-700 disabled:opacity-50"
              >
                {salvando ? 'Atualizando...' : 'Confirmar Entrada'}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalNovoKit && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="bg-purple-50 p-4 border-b border-purple-100 flex justify-between items-center">
              <h3 className="font-bold text-purple-900 text-lg">Novo Kit Padrão</h3>
              <button
                onClick={() => setModalNovoKit(false)}
                className="text-gray-400 hover:text-gray-700 font-bold px-2"
              >
                ✕
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nome do Kit</label>
                <input
                  type="text"
                  value={novoKitNome}
                  onChange={(e) => setNovoKitNome(e.target.value)}
                  placeholder="Ex: Kit Traço Fino"
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">
                  Itens do Estoque (para tintas, informe em mL)
                </label>
                {produtos.map((prod) => (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <span className="text-sm font-medium text-gray-800">
                      {prod.nome}
                      {prod.categoria === 'Tintas' && (
                        <span className="text-[11px] text-purple-600 font-bold ml-1">(mL)</span>
                      )}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={prod.categoria === 'Tintas' ? '0.5' : '1'}
                      value={novoKitItens[prod.id] || 0}
                      onChange={(e) =>
                        setNovoKitItens((prev) => ({
                          ...prev,
                          [prod.id]: Number(e.target.value)
                        }))
                      }
                      className="w-16 p-1.5 text-center font-bold bg-white border border-gray-300 rounded-lg text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 bg-white flex gap-2">
              <button
                onClick={() => setModalNovoKit(false)}
                className="px-4 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={salvarNovoKit}
                className="flex-1 bg-purple-600 text-white font-bold py-3 rounded-xl text-sm hover:bg-purple-700"
              >
                Salvar Kit
              </button>
            </div>
          </div>
        </div>
      )}

      {kitParaUsar && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-purple-900 text-lg">Baixar {kitParaUsar.nome}</h3>
              <button
                onClick={() => setKitParaUsar(null)}
                className="text-gray-400 hover:text-gray-700 font-bold px-2"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setModoBaixaKit('cliente')}
                className={`py-2 rounded-lg text-xs font-bold border-2 ${
                  modoBaixaKit === 'cliente'
                    ? 'border-purple-600 bg-purple-50 text-purple-700'
                    : 'border-gray-200 text-gray-500'
                }`}
              >
                Vincular Cliente
              </button>
              <button
                onClick={() => setModoBaixaKit('admin')}
                className={`py-2 rounded-lg text-xs font-bold border-2 ${
                  modoBaixaKit === 'admin'
                    ? 'border-purple-600 bg-purple-50 text-purple-700'
                    : 'border-gray-200 text-gray-500'
                }`}
              >
                Baixa Admin
              </button>
            </div>

            {modoBaixaKit === 'cliente' ? (
              <input
                type="text"
                value={clienteSelecionadoKit}
                onChange={(e) => setClienteSelecionadoKit(e.target.value)}
                placeholder="Nome do cliente da sessão..."
                className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm"
              />
            ) : (
              <div className="space-y-2">
                <input
                  type="password"
                  value={pinAdminKit}
                  onChange={(e) => setPinAdminKit(e.target.value)}
                  placeholder="PIN Admin (1234)"
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm"
                />
                <input
                  type="text"
                  value={motivoAvulso}
                  onChange={(e) => setMotivoAvulso(e.target.value)}
                  placeholder="Motivo da baixa..."
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm"
                />
              </div>
            )}

            <button
              onClick={confirmarUsoKit}
              className="w-full bg-purple-600 text-white font-bold py-3.5 rounded-xl hover:bg-purple-700"
            >
              Confirmar Baixa no Estoque
            </button>
          </div>
        </div>
      )}
    </div>
  );
}