export type CorEstudioId =
  | 'azul'
  | 'laranja'
  | 'rosa'
  | 'amarelo'
  | 'verde'
  | 'roxo'
  | 'grafite';

export interface TemaCorEstudio {
  id: CorEstudioId;
  nome: string;
  bolinha: string;
  barraLateral: string;
  badge: string;
  botaoAtivo: string;
  cardSuave: string;
  textoForte: string;
  hex: string;
}

export const PALETA_CORES_ESTUDIO: Record<CorEstudioId, TemaCorEstudio> = {
  azul: {
    id: 'azul',
    nome: 'Azul',
    bolinha: 'bg-blue-600',
    barraLateral: 'bg-blue-500',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    botaoAtivo: 'border-blue-600 bg-blue-50 text-blue-700',
    cardSuave: 'bg-blue-50/70 border-blue-300 text-blue-950',
    textoForte: 'text-blue-700',
    hex: '#2563eb',
  },
  laranja: {
    id: 'laranja',
    nome: 'Laranja',
    bolinha: 'bg-orange-500',
    barraLateral: 'bg-orange-500',
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
    botaoAtivo: 'border-orange-500 bg-orange-50 text-orange-700',
    cardSuave: 'bg-orange-50/70 border-orange-300 text-orange-950',
    textoForte: 'text-orange-700',
    hex: '#f97316',
  },
  rosa: {
    id: 'rosa',
    nome: 'Rosa',
    bolinha: 'bg-pink-500',
    barraLateral: 'bg-pink-500',
    badge: 'bg-pink-50 text-pink-700 border-pink-200',
    botaoAtivo: 'border-pink-500 bg-pink-50 text-pink-700',
    cardSuave: 'bg-pink-50/70 border-pink-300 text-pink-950',
    textoForte: 'text-pink-700',
    hex: '#ec4899',
  },
  amarelo: {
    id: 'amarelo',
    nome: 'Amarelo',
    bolinha: 'bg-amber-400',
    barraLateral: 'bg-amber-400',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    botaoAtivo: 'border-amber-500 bg-amber-50 text-amber-800',
    cardSuave: 'bg-amber-50/70 border-amber-300 text-amber-950',
    textoForte: 'text-amber-800',
    hex: '#f59e0b',
  },
  verde: {
    id: 'verde',
    nome: 'Verde',
    bolinha: 'bg-emerald-600',
    barraLateral: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    botaoAtivo: 'border-emerald-600 bg-emerald-50 text-emerald-700',
    cardSuave: 'bg-emerald-50/70 border-emerald-300 text-emerald-950',
    textoForte: 'text-emerald-700',
    hex: '#059669',
  },
  roxo: {
    id: 'roxo',
    nome: 'Roxo',
    bolinha: 'bg-purple-600',
    barraLateral: 'bg-purple-500',
    badge: 'bg-purple-50 text-purple-700 border-purple-200',
    botaoAtivo: 'border-purple-600 bg-purple-50 text-purple-700',
    cardSuave: 'bg-purple-50/70 border-purple-300 text-purple-950',
    textoForte: 'text-purple-700',
    hex: '#9333ea',
  },
  grafite: {
    id: 'grafite',
    nome: 'Grafite',
    bolinha: 'bg-gray-800',
    barraLateral: 'bg-gray-800',
    badge: 'bg-gray-100 text-gray-800 border-gray-300',
    botaoAtivo: 'border-gray-900 bg-gray-100 text-gray-900',
    cardSuave: 'bg-gray-100/80 border-gray-300 text-gray-900',
    textoForte: 'text-gray-800',
    hex: '#1f2937',
  },
};

export interface PerfilUsuario {
  id: string;
  email: string;
  role: 'admin' | 'usuario';
  nomeExibicao: string;
  sigla: string;
  fotoUrl: string;
  perfilConfigurado: boolean;
  estudio1Nome: string;
  estudio1Cor: CorEstudioId;
  estudio2Nome: string;
  estudio2Cor: CorEstudioId;
  estudio2Porcentagem: number;
  usarSinal: boolean;
  sinalPorcentagem: number;
}

export interface SolicitacaoUsuario {
  id: number;
  userId: string;
  usuarioNome: string;
  usuarioEmail: string;
  categoria: string;
  titulo: string;
  descricao: string;
  status: 'Pendente' | 'Em análise' | 'Concluído';
  respostaAdmin: string;
  createdAt: string;
}

export const PERFIL_PADRAO: Omit<PerfilUsuario, 'id' | 'email'> = {
  role: 'usuario',
  nomeExibicao: '',
  sigla: '',
  fotoUrl: '',
  perfilConfigurado: false,
  estudio1Nome: 'Baiersart',
  estudio1Cor: 'azul',
  estudio2Nome: 'Red Fox',
  estudio2Cor: 'laranja',
  estudio2Porcentagem: 50,
  usarSinal: true,
  sinalPorcentagem: 30,
};

export const mapPerfilUsuario = (row: any, fallbackEmail = ''): PerfilUsuario => {
  const cor1 = (row?.estudio_1_cor || 'azul') as CorEstudioId;
  const cor2 = (row?.estudio_2_cor || 'laranja') as CorEstudioId;

  return {
    id: row?.id || '',
    email: row?.email || fallbackEmail,
    role: row?.role === 'admin' ? 'admin' : 'usuario',
    nomeExibicao: row?.nome_exibicao || '',
    sigla: row?.sigla || '',
    fotoUrl: row?.foto_url || '',
    perfilConfigurado: Boolean(row?.perfil_configurado),
    estudio1Nome: (row?.estudio_1_nome || '').trim() || 'Baiersart',
    estudio1Cor: PALETA_CORES_ESTUDIO[cor1] ? cor1 : 'azul',
    estudio2Nome: (row?.estudio_2_nome || '').trim() || 'Red Fox',
    estudio2Cor: PALETA_CORES_ESTUDIO[cor2] ? cor2 : 'laranja',
    estudio2Porcentagem:
      row?.estudio_2_porcentagem !== null && row?.estudio_2_porcentagem !== undefined
        ? Number(row.estudio_2_porcentagem)
        : 50,
    usarSinal: row?.usar_sinal !== false,
    sinalPorcentagem:
      row?.sinal_porcentagem !== null && row?.sinal_porcentagem !== undefined
        ? Number(row.sinal_porcentagem)
        : 30,
  };
};

export const obterTemaCor = (cor?: CorEstudioId): TemaCorEstudio => {
  if (cor && PALETA_CORES_ESTUDIO[cor]) {
    return PALETA_CORES_ESTUDIO[cor];
  }
  return PALETA_CORES_ESTUDIO.azul;
};

export const identificarSlotEstudio = (
  valorBanco: string,
  perfil: PerfilUsuario
): 1 | 2 => {
  const v = (valorBanco || '').trim().toLowerCase();
  const nome2 = perfil.estudio2Nome.trim().toLowerCase();
  if (v === 'red fox' || v === 'estudio_2' || (nome2 && v === nome2)) {
    return 2;
  }
  return 1;
};

export const obterInfoEstudio = (valorBanco: string, perfil: PerfilUsuario) => {
  const slot = identificarSlotEstudio(valorBanco, perfil);
  if (slot === 2) {
    return {
      slot: 2 as const,
      nome: perfil.estudio2Nome,
      tema: obterTemaCor(perfil.estudio2Cor),
      porcentagemRepasse: perfil.estudio2Porcentagem,
    };
  }
  return {
    slot: 1 as const,
    nome: perfil.estudio1Nome,
    tema: obterTemaCor(perfil.estudio1Cor),
    porcentagemRepasse: 100,
  };
};