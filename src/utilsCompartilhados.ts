import type { Produto, SessaoHistorico, ClientePerfil } from './types';

export const NOMES_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

export const FOTO_PRODUTO_PADRAO =
  'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?auto=format&fit=crop&q=80&w=400&h=400&dpr=2';

export const toLocalISO = (d: Date): string => {
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
};

export const parseDataSessao = (dataStr?: string): Date | null => {
  const limpo = (dataStr || '').trim();
  if (!limpo) return null;

  if (limpo.includes('/')) {
    const [d, m, a] = limpo.split('/').map(Number);
    if (d && m && a) {
      const dt = new Date(a, m - 1, d);
      return isNaN(dt.getTime()) ? null : dt;
    }
  }
  if (limpo.includes('-')) {
    const [a, m, d] = limpo.split('-').map(Number);
    if (a && m && d) {
      const dt = new Date(a, m - 1, d);
      return isNaN(dt.getTime()) ? null : dt;
    }
  }
  return null;
};

export const calcularDiasDesde = (dataStr: string, ref = new Date()): number | null => {
  const dt = parseDataSessao(dataStr);
  if (!dt) return null;
  const inicioRef = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime();
  const inicioDt = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  return Math.max(0, Math.floor((inicioRef - inicioDt) / 86_400_000));
};

export const formatarTelefone = (fone?: string): string => {
  const nums = (fone || '').replace(/\D/g, '');
  if (nums.length === 11) return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}-${nums.slice(7)}`;
  if (nums.length === 10) return `(${nums.slice(0, 2)}) ${nums.slice(2, 6)}-${nums.slice(6)}`;
  return fone || '';
};

export const paraLinkWhatsApp = (telefone: string, texto: string): string => {
  const foneLimpo = (telefone || '').replace(/\D/g, '');
  const ddi = foneLimpo ? (foneLimpo.startsWith('55') ? foneLimpo : `55${foneLimpo}`) : '';
  const msg = encodeURIComponent(texto);
  return ddi ? `https://wa.me/${ddi}?text=${msg}` : `https://wa.me/?text=${msg}`;
};

export const comprimirImagem = (
  file: File,
  maxDim: number,
  qualidade = 0.8
): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler imagem'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', qualidade));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  });

export const detectarVolumeMlPeloNome = (nome?: string): number => {
  const m = (nome || '').match(/(\d+(?:[.,]\d+)?)\s*ml\b/i);
  const val = m ? parseFloat(m[1].replace(',', '.')) : 0;
  return val > 0 ? val : 30;
};

export const calcularBaixaTinta = (prod: Produto, mlGasto: number) => {
  const volume =
    prod.volumeFrascoMl && prod.volumeFrascoMl > 0
      ? prod.volumeFrascoMl
      : detectarVolumeMlPeloNome(prod.nome);

  if (prod.quantidade <= 0) return { novaQtd: 0, novoMlRestante: 0, volume };

  const mlAbertoAtual =
    prod.mlRestante !== undefined && prod.mlRestante > 0
      ? Math.min(prod.mlRestante, volume)
      : volume;

  const totalMlDepois = Math.max(
    0,
    Number(((prod.quantidade - 1) * volume + mlAbertoAtual - mlGasto).toFixed(2))
  );

  if (totalMlDepois <= 0) return { novaQtd: 0, novoMlRestante: 0, volume };

  const novaQtd = Math.ceil(totalMlDepois / volume);
  const resto = Number((totalMlDepois % volume).toFixed(2));
  return { novaQtd, novoMlRestante: resto === 0 ? volume : resto, volume };
};

export const mapProdutoRow = (p: any): Produto & { userId?: string } => {
  const ehTinta = (p.categoria || '') === 'Tintas';
  const volumeFrascoMl = ehTinta
    ? Number(p.volume_frasco_ml) > 0
      ? Number(p.volume_frasco_ml)
      : detectarVolumeMlPeloNome(p.nome)
    : undefined;
  const mlRestante = ehTinta
    ? p.ml_restante != null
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

export const mapSessaoRow = (s: any): SessaoHistorico => ({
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

export const mapClienteRow = (c: any): ClientePerfil & { userId?: string } => ({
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
  sessoes: (c.sessoes || []).map(mapSessaoRow),
});