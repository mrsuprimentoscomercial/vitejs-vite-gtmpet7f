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

const criarTema = (
  id: CorEstudioId,
  nome: string,
  hex: string,
  bolinha: string,
  barraLateral: string,
  badge: string,
  botaoAtivo: string,
  cardSuave: string,
  textoForte: string
): TemaCorEstudio => ({
  id,
  nome,
  hex,
  bolinha,
  barraLateral,
  badge,
  botaoAtivo,
  cardSuave,
  textoForte,
});

export const PALETA_CORES_ESTUDIO: Record<CorEstudioId, TemaCorEstudio> = {
  azul: criarTema('azul', 'Azul', '#2563eb', 'bg-blue-600', 'bg-blue-500', 'bg-blue-50 text-blue-700 border-blue-200', 'border-blue-600 bg-blue-50 text-blue-700', 'bg-blue-50/70 border-blue-300 text-blue-950', 'text-blue-700'),
  laranja: criarTema('laranja', 'Laranja', '#f97316', 'bg-orange-500', 'bg-orange-500', 'bg-orange-50 text-orange-700 border-orange-200', 'border-orange-500 bg-orange-50 text-orange-700', 'bg-orange-50/70 border-orange-300 text-orange-950', 'text-orange-700'),
  rosa: criarTema('rosa', 'Rosa', '#ec4899', 'bg-pink-500', 'bg-pink-500', 'bg-pink-50 text-pink-700 border-pink-200', 'border-pink-500 bg-pink-50 text-pink-700', 'bg-pink-50/70 border-pink-300 text-pink-950', 'text-pink-700'),
  amarelo: criarTema('amarelo', 'Amarelo', '#f59e0b', 'bg-amber-400', 'bg-amber-400', 'bg-amber-50 text-amber-800 border-amber-200', 'border-amber-500 bg-amber-50 text-amber-800', 'bg-amber-50/70 border-amber-300 text-amber-950', 'text-amber-800'),
  verde: criarTema('verde', 'Verde', '#059669', 'bg-emerald-600', 'bg-emerald-500', 'bg-emerald-50 text-emerald-700 border-emerald-200', 'border-emerald-600 bg-emerald-50 text-emerald-700', 'bg-emerald-50/70 border-emerald-300 text-emerald-950', 'text-emerald-700'),
  roxo: criarTema('roxo', 'Roxo', '#9333ea', 'bg-purple-600', 'bg-purple-500', 'bg-purple-50 text-purple-700 border-purple-200', 'border-purple-600 bg-purple-50 text-purple-700', 'bg-purple-50/70 border-purple-300 text-purple-950', 'text-purple-700'),
  grafite: criarTema('grafite', 'Grafite', '#1f2937', 'bg-gray-800', 'bg-gray-800', 'bg-gray-100 text-gray-800 border-gray-300', 'border-gray-900 bg-gray-100 text-gray-900', 'bg-gray-100/80 border-gray-300 text-gray-900', 'text-gray-800'),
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

export const obterTemaCor = (cor?: CorEstudioId): TemaCorEstudio =>
  (cor && PALETA_CORES_ESTUDIO[cor]) || PALETA_CORES_ESTUDIO.azul;

export const mapPerfilUsuario = (row: any, fallbackEmail = ''): PerfilUsuario => {
  const cor1 = row?.estudio_1_cor as CorEstudioId;
  const cor2 = row?.estudio_2_cor as CorEstudioId;

  return {
    id: row?.id || '',
    email: row?.email || fallbackEmail,
    role: row?.role === 'admin' ? 'admin' : 'usuario',
    nomeExibicao: row?.nome_exibicao || '',
    sigla: row?.sigla || '',
    fotoUrl: row?.foto_url || '',
    perfilConfigurado: Boolean(row?.perfil_configurado),
    estudio1Nome: (row?.estudio_1_nome || '').trim() || PERFIL_PADRAO.estudio1Nome,
    estudio1Cor: PALETA_CORES_ESTUDIO[cor1] ? cor1 : PERFIL_PADRAO.estudio1Cor,
    estudio2Nome: (row?.estudio_2_nome || '').trim() || PERFIL_PADRAO.estudio2Nome,
    estudio2Cor: PALETA_CORES_ESTUDIO[cor2] ? cor2 : PERFIL_PADRAO.estudio2Cor,
    estudio2Porcentagem: Number(row?.estudio_2_porcentagem ?? PERFIL_PADRAO.estudio2Porcentagem),
    usarSinal: row?.usar_sinal !== false,
    sinalPorcentagem: Number(row?.sinal_porcentagem ?? PERFIL_PADRAO.sinalPorcentagem),
  };
};

export const identificarSlotEstudio = (valorBanco: string, perfil: PerfilUsuario): 1 | 2 => {
  const v = (valorBanco || '').trim().toLowerCase();
  const nome2 = perfil.estudio2Nome.trim().toLowerCase();
  return v === 'red fox' || v === 'estudio_2' || (Boolean(nome2) && v === nome2) ? 2 : 1;
};

export const obterInfoEstudio = (valorBanco: string, perfil: PerfilUsuario) => {
  const slot = identificarSlotEstudio(valorBanco, perfil);
  return slot === 2
    ? {
        slot: 2 as const,
        nome: perfil.estudio2Nome,
        tema: obterTemaCor(perfil.estudio2Cor),
        porcentagemRepasse: perfil.estudio2Porcentagem,
      }
    : {
        slot: 1 as const,
        nome: perfil.estudio1Nome,
        tema: obterTemaCor(perfil.estudio1Cor),
        porcentagemRepasse: 100,
      };
};