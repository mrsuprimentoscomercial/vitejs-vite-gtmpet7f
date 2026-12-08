export type Produto = {
  id: number;
  nome: string;
  marca: string;
  categoria: string;
  quantidade: number;
  minimo: number;
  medida: string;
  custoUnitario: number;
  foto: string;
  lote: string;
  validade: string;
  volumeFrascoMl?: number;
  mlRestante?: number;
};

export type SessaoHistorico = {
  id: number;
  data: string;
  estudio: string;
  descricao: string;
  regiao: string;
  duracaoHoras: number;
  valorTotal: number;
  valorSinal: number;
  valorRestante: number;
  custoMateriais: number;
  lucroLiquido: number;
  foto: string;
  materiais?: string;
};

export type RespostaSaudeItem = {
  pergunta: string;
  resposta: 'Sim' | 'Não';
  obs?: string;
};

export type ClientePerfil = {
  id: number;
  nome: string;
  cpf: string;
  rg?: string;
  nascimento: string;
  sexo?: string;
  tipoSanguineo: string;
  comoConheceu?: string;
  instagram: string;
  telefone: string;
  email: string;
  cep?: string;
  endereco?: string;
  bairro?: string;
  cidade: string;
  servico?: string;
  regiaoCorpo?: string;
  descricaoProcedimento?: string;
  status: string;
  tipo: 'novo' | 'fidelizado';
  orcamentoPendente?: {
    valor: number;
    estudio: string;
    descricao: string;
    data: string;
    fotoRef?: string;
  };
  alertasSaude: string[];
  respostasResumo: RespostaSaudeItem[];
  assinaturaTipo: string;
  assinaturaImg?: string | null;
  fotoCliente?: string | null;
  docFrente?: string | null;
  docVerso?: string | null;
  sessoes: SessaoHistorico[];
};