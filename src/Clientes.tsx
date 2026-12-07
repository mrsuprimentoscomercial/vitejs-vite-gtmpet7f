import React, { useState, useEffect, useMemo, useId, useRef } from 'react';
import { supabase } from './supabaseClient';
import { useNotificacao } from './Notificacao';
import FichaAnamneseForm, { PERGUNTAS_SAUDE } from './FichaAnamneseForm';
import { clienteParaDocumento, ModalDocumentoFicha } from './DocumentoFicha';
import { extrairDadosFichaPdf, type DadosFichaImportada } from './importarFichaPdf';
import type { ClientePerfil, SessaoHistorico } from './types';

interface ClientesProps {
  clientes: ClientePerfil[];
  setClientes: React.Dispatch<React.SetStateAction<ClientePerfil[]>>;
  clienteInicialNome?: string;
  onLimparFoco?: () => void;
  onVoltarOrigem?: () => void;
}

const isFichaPendente = (cli: ClientePerfil) =>
  cli.respostasResumo.length === 0 || cli.assinaturaTipo === 'Pendente de preenchimento';

const parseDataSessao = (dataStr: string): Date | null => {
  if (!dataStr) return null;
  const limpo = dataStr.trim();

  if (limpo.includes('/')) {
    const partes = limpo.split('/');
    if (partes.length === 3) {
      const d = new Date(Number(partes[2]), Number(partes[1]) - 1, Number(partes[0]));
      if (!isNaN(d.getTime())) return d;
    }
  }

  if (limpo.includes('-')) {
    const partes = limpo.split('-');
    if (partes.length === 3) {
      const d = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
      if (!isNaN(d.getTime())) return d;
    }
  }

  return null;
};

const calcularDiasCicatrizacao = (dataStr: string): number | null => {
  const dataSessao = parseDataSessao(dataStr);
  if (!dataSessao) return null;

  const agora = new Date();
  const inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime();
  const inicioSessao = new Date(
    dataSessao.getFullYear(),
    dataSessao.getMonth(),
    dataSessao.getDate()
  ).getTime();

  const diff = Math.floor((inicioHoje - inicioSessao) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
};

const obterUltimaSessao = (sessoes: SessaoHistorico[]): SessaoHistorico | null => {
  if (!sessoes || sessoes.length === 0) return null;
  let maisRecente = sessoes[0];
  let maiorTempo = parseDataSessao(sessoes[0].data)?.getTime() ?? 0;

  for (let i = 1; i < sessoes.length; i++) {
    const tempo = parseDataSessao(sessoes[i].data)?.getTime() ?? 0;
    if (tempo > maiorTempo) {
      maiorTempo = tempo;
      maisRecente = sessoes[i];
    }
  }
  return maisRecente;
};

const Icone = ({ tipo, className = 'w-4 h-4' }: { tipo: string; className?: string }) => {
  const props = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const
  };

  switch (tipo) {
    case 'clientes':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'busca':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );
    case 'link':
      return (
        <svg {...props}>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      );
    case 'importar':
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <path d="M12 18v-6" />
          <path d="m9 15 3-3 3 3" />
        </svg>
      );
    case 'fogo':
      return (
        <svg {...props}>
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
      );
    case 'diamante':
      return (
        <svg {...props}>
          <path d="M6 3h12l4 6-10 13L2 9Z" />
          <path d="M11 3 8 9l4 13 4-13-3-6" />
          <path d="M2 9h20" />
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
    case 'voltar':
      return (
        <svg {...props}>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      );
    case 'seta':
      return (
        <svg {...props}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );
    case 'pdf':
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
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
    case 'calendario':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case 'local':
      return (
        <svg {...props}>
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );
    case 'caixa':
      return (
        <svg {...props}>
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5" />
          <path d="M12 22V12" />
        </svg>
      );
    case 'editar':
      return (
        <svg {...props}>
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        </svg>
      );
    case 'lixeira':
      return (
        <svg {...props}>
          <path d="M3 6h18" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      );
    default:
      return null;
  }
};

const PONTOS_SELO_ESTRELADO = Array.from({ length: 32 }, (_, i) => {
  const angulo = (i * Math.PI) / 16;
  const raio = i % 2 === 0 ? 22.2 : 18.2;
  const x = (24 + Math.cos(angulo) * raio).toFixed(2);
  const y = (24 + Math.sin(angulo) * raio).toFixed(2);
  return `${x},${y}`;
}).join(' ');

const SeloCicatrizada = ({
  dias,
  tamanho = 'sm'
}: {
  dias: number;
  tamanho?: 'sm' | 'md';
}) => {
  const rawId = useId().replace(/:/g, '');
  const gradCorpoId = `selo-corpo-${rawId}`;
  const gradBordaId = `selo-borda-${rawId}`;
  const classeTamanho = tamanho === 'md' ? 'w-8 h-8' : 'w-6 h-6';

  return (
    <span
      className="inline-flex items-center shrink-0 select-none group/selo"
      title={`100% Cicatrizada (${dias} dias desde a sessão)`}
    >
      <svg
        viewBox="0 0 48 48"
        className={`${classeTamanho} drop-shadow-[0_2px_4px_rgba(5,150,105,0.35)] transition-transform duration-200 group-hover/selo:scale-110`}
        aria-label="Selo de tattoo cicatrizada"
      >
        <defs>
          <linearGradient id={gradCorpoId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="50%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id={gradBordaId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#a7f3d0" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>

        <polygon
          points={PONTOS_SELO_ESTRELADO}
          fill={`url(#${gradCorpoId})`}
          stroke={`url(#${gradBordaId})`}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        <circle
          cx="24"
          cy="24"
          r="14.2"
          fill="none"
          stroke="#064e3b"
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />

        <circle
          cx="24"
          cy="24"
          r="12.4"
          fill="none"
          stroke="#fef3c7"
          strokeOpacity="0.9"
          strokeWidth="1.1"
          strokeDasharray="2.2 1.8"
        />

        <path
          d="M 16 15.5 A 10 10 0 0 1 31 15"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.35"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        <polyline
          points="17.8 24.5 22.1 28.8 30.5 19.8"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};

const enviarLembreteRetoqueWhatsApp = (nome: string, telefone: string, dias: number) => {
  const foneLimpo = (telefone || '').replace(/\D/g, '');
  if (!foneLimpo) return;
  const numeroDDI = foneLimpo.startsWith('55') ? foneLimpo : `55${foneLimpo}`;
  const primeiroNome = nome.trim().split(' ')[0] || nome;
  const msg = encodeURIComponent(
    `Olá ${primeiroNome}! Tudo bem? Sua tattoo já completou ${dias} dias de cicatrização! Passando para lembrar que o prazo para agendamento do retoque é de até 30 dias. Como ela está ficando? Se precisar de algum retoque, já podemos deixar seu horário reservado!`
  );
  window.open(`https://wa.me/${numeroDDI}?text=${msg}`, '_blank');
};

const BarraCicatrizacao = ({
  dataSessao,
  ocultarApos45Dias = false,
  clienteNome,
  clienteTelefone
}: {
  dataSessao: string;
  ocultarApos45Dias?: boolean;
  clienteNome?: string;
  clienteTelefone?: string;
}) => {
  const dias = calcularDiasCicatrizacao(dataSessao);
  if (dias === null) return null;

  if (dias >= 45 && ocultarApos45Dias) {
    return null;
  }

  if (dias >= 45) {
    return (
      <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SeloCicatrizada dias={dias} tamanho="md" />
          <div>
            <p className="text-xs font-bold text-emerald-800 leading-tight">
              Tattoo 100% Cicatrizada
            </p>
            <p className="text-[11px] text-gray-500">
              Ciclo concluído • {dias} dias desde o procedimento
            </p>
          </div>
        </div>
      </div>
    );
  }

  const porcentagem = Math.min(100, Math.round((dias / 30) * 100));
  const largura = dias === 0 ? 4 : porcentagem;

  const hueFinal = Math.round((porcentagem / 100) * 145);
  const hueInicial = Math.max(0, hueFinal - 22);
  const corFundoBarra =
    dias >= 30
      ? 'linear-gradient(90deg, #10b981, #059669)'
      : `linear-gradient(90deg, hsl(${hueInicial}, 85%, 54%), hsl(${hueFinal}, 82%, 46%))`;

  const classeCorTexto =
    dias < 7 ? 'text-red-600' : dias < 22 ? 'text-amber-600' : 'text-emerald-600';

  const emJanelaRetoque = dias >= 20 && dias <= 30;
  const diasRestantesRetoque = Math.max(0, 30 - dias);
  const temTelefone = Boolean((clienteTelefone || '').replace(/\D/g, ''));

  return (
    <div className="mt-3 pt-2.5 border-t border-gray-100">
      <div className="flex justify-between items-center text-[11px] mb-1.5 gap-2">
        <span className="text-gray-500 font-medium">
          {dias >= 30 ? (
            <>
              Cicatrização:{' '}
              <strong className="text-emerald-700">Concluída ({dias} dias)</strong>
            </>
          ) : (
            <>
              Dias para cicatrização:{' '}
              <strong className="text-gray-800">{dias} de 30 dias</strong>
            </>
          )}
        </span>
        <span className={`font-bold ${classeCorTexto}`}>{porcentagem}% cicatrizado</span>
      </div>

      <div className="relative pt-0.5 pb-3.5">
        <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200/80">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${largura}%`, background: corFundoBarra }}
          />
        </div>

        {/* Marco de 7 dias (23.33%) */}
        <div
          className="absolute top-0 flex flex-col items-center -translate-x-1/2 pointer-events-none"
          style={{ left: '23.33%' }}
          title="Marco de 7 dias (1º retorno)"
        >
          <span
            className={`w-1.5 h-3.5 rounded-full border border-white shadow-2xs ${
              dias >= 30
                ? 'bg-emerald-600'
                : dias >= 7
                ? 'bg-amber-500'
                : 'bg-gray-400'
            }`}
          />
          <span
            className={`text-[9px] font-bold leading-none mt-0.5 ${
              dias >= 30
                ? 'text-emerald-700'
                : dias >= 7
                ? 'text-amber-700'
                : 'text-gray-400'
            }`}
          >
            7d
          </span>
        </div>

        {/* Marco de 20 dias (66.67%) - Aviso para agendar retoque antes dos 30d */}
        <div
          className="absolute top-0 flex flex-col items-center -translate-x-1/2 pointer-events-none"
          style={{ left: '66.67%' }}
          title="Marco de 20 dias (Enviar lembrete de retoque)"
        >
          <span
            className={`w-1.5 h-3.5 rounded-full border border-white shadow-2xs ${
              dias >= 30
                ? 'bg-emerald-600'
                : dias >= 20
                ? 'bg-blue-600'
                : 'bg-gray-400'
            }`}
          />
          <span
            className={`text-[9px] font-bold leading-none mt-0.5 ${
              dias >= 30
                ? 'text-emerald-700'
                : dias >= 20
                ? 'text-blue-700'
                : 'text-gray-400'
            }`}
          >
            20d
          </span>
        </div>

        <span
          className={`absolute right-0 bottom-0 text-[9px] font-bold leading-none ${
            dias >= 30 ? 'text-emerald-700' : 'text-gray-400'
          }`}
        >
          30d
        </span>
      </div>

      {emJanelaRetoque && clienteNome && temTelefone && (
        <div className="mt-1.5 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-blue-900">
            {diasRestantesRetoque === 0
              ? 'Último dia para agendar retoque (30d)'
              : `Lembrete de retoque • faltam ${diasRestantesRetoque} dia(s) para 30d`}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              enviarLembreteRetoqueWhatsApp(clienteNome, clienteTelefone || '', dias);
            }}
            className="inline-flex items-center gap-1 bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-md hover:bg-emerald-700 transition-colors shadow-2xs shrink-0"
          >
            <Icone tipo="whatsapp" className="w-3.5 h-3.5" />
            <span>Lembrar Retoque</span>
          </button>
        </div>
      )}
    </div>
  );
};

const obterIniciais = (nome: string) => {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'CL';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
};

const PALETA_AVATAR = [
  'bg-blue-100 text-blue-700 border-blue-200',
  'bg-purple-100 text-purple-700 border-purple-200',
  'bg-emerald-100 text-emerald-700 border-emerald-200',
  'bg-amber-100 text-amber-800 border-amber-200',
  'bg-rose-100 text-rose-700 border-rose-200',
  'bg-cyan-100 text-cyan-800 border-cyan-200',
  'bg-indigo-100 text-indigo-700 border-indigo-200'
];

const obterCorAvatar = (nome: string) => {
  let soma = 0;
  for (let i = 0; i < nome.length; i++) {
    soma += nome.charCodeAt(i);
  }
  return PALETA_AVATAR[soma % PALETA_AVATAR.length];
};

const formatarTelefone = (fone: string) => {
  const nums = (fone || '').replace(/\D/g, '');
  if (nums.length === 11) return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}-${nums.slice(7)}`;
  if (nums.length === 10) return `(${nums.slice(0, 2)}) ${nums.slice(2, 6)}-${nums.slice(6)}`;
  return fone;
};

const formatarInsta = (insta: string) => {
  const limpo = (insta || '').trim();
  if (!limpo || limpo === '-' || limpo === '@lead' || limpo === '@cliente') return '';
  return limpo.startsWith('@') ? limpo : `@${limpo}`;
};

const corBadgeStatus = (status: string) => {
  if (status.includes('Sinal')) return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (status.includes('Orçamento')) return 'bg-amber-100 text-amber-800 border-amber-200';
  return 'bg-blue-100 text-blue-800 border-blue-200';
};

const montarPayloadBanco = (dados: any, status: string, base?: ClientePerfil) => ({
  nome: dados.nome || base?.nome,
  cpf: dados.cpf,
  rg: dados.rg,
  nascimento: dados.nascimento,
  sexo: dados.sexo,
  tipo_sanguineo: dados.tipoSanguineo,
  como_conheceu: dados.comoConheceu,
  instagram:
    dados.instagram && dados.instagram !== '@cliente'
      ? dados.instagram
      : base?.instagram || '-',
  telefone: dados.telefone || base?.telefone,
  email: dados.email,
  cep: dados.cep,
  endereco: dados.endereco,
  bairro: dados.bairro,
  cidade: dados.cidade || base?.cidade,
  servico: dados.servico,
  regiao_corpo: dados.regiaoCorpo,
  descricao_procedimento: dados.descricaoProcedimento,
  status,
  alertas_saude: dados.alertasSaude || [],
  respostas_resumo: dados.respostasResumo || [],
  assinatura_tipo: dados.assinaturaTipo,
  assinatura_img: dados.assinaturaImg || null
});

const enviarWhatsAppCliente = (cli: ClientePerfil) => {
  const foneLimpo = cli.telefone.replace(/\D/g, '');
  const numeroDDI = foneLimpo.startsWith('55') ? foneLimpo : `55${foneLimpo}`;
  const msg = encodeURIComponent(
    `Olá ${cli.nome}! Tudo bem? Aqui está a sua cópia atualizada da Ficha de Anamnese e comprovante de sessões no estúdio *BaiersArt Tattoo*. Qualquer dúvida sobre os cuidados, estou à disposição!`
  );
  window.open(`https://wa.me/${numeroDDI}?text=${msg}`, '_blank');
};

export default function Clientes({
  clientes,
  setClientes,
  clienteInicialNome,
  onLimparFoco,
  onVoltarOrigem
}: ClientesProps) {
  const { aviso, confirmar } = useNotificacao();

  const [modo, setModo] = useState<'lista' | 'nova_ficha' | 'preencher_existente' | 'perfil'>('lista');
  const [clienteAtivo, setClienteAtivo] = useState<ClientePerfil | null>(null);
  const [abaPerfil, setAbaPerfil] = useState<'anamnese' | 'sessoes'>('sessoes');
  const [busca, setBusca] = useState('');
  const [verDocumento, setVerDocumento] = useState(false);

  // Estados do Importador de Ficha PDF
  const inputPdfRef = useRef<HTMLInputElement>(null);
  const destinoImportacaoRef = useRef<'novo' | 'existente'>('novo');
  const [importandoPdf, setImportandoPdf] = useState(false);
  const [dadosPdfImportado, setDadosPdfImportado] = useState<DadosFichaImportada | null>(null);

  // Estados do Card de Briefing / Pré-Orçamento
  const [valorOrcamentoInput, setValorOrcamentoInput] = useState('');
  const [incluirSinalMsg, setIncluirSinalMsg] = useState(true);
  const [salvandoOrcamento, setSalvandoOrcamento] = useState(false);
  const [fotoRefAmpliada, setFotoRefAmpliada] = useState<string | null>(null);

  useEffect(() => {
    if (clienteAtivo?.orcamentoPendente) {
      const val = clienteAtivo.orcamentoPendente.valor;
      setValorOrcamentoInput(val && val > 0 ? String(val) : '');
    } else {
      setValorOrcamentoInput('');
    }
  }, [clienteAtivo]);

  useEffect(() => {
    if (!clienteInicialNome) return;

    const termo = clienteInicialNome.toLowerCase();
    const encontrado = clientes.find((c) => c.nome.toLowerCase() === termo);
    if (encontrado) {
      setClienteAtivo(encontrado);
      setAbaPerfil(isFichaPendente(encontrado) ? 'anamnese' : 'sessoes');
      setModo('perfil');
    } else {
      setBusca(clienteInicialNome);
      setModo('lista');
    }
    onLimparFoco?.();
  }, [clienteInicialNome, clientes, onLimparFoco]);

  const { leads, fidelizados } = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const listaLeads: ClientePerfil[] = [];
    const listaFidelizados: ClientePerfil[] = [];

    for (const c of clientes) {
      if (
        termo &&
        !c.nome.toLowerCase().includes(termo) &&
        !c.instagram.toLowerCase().includes(termo)
      ) {
        continue;
      }
      if (c.tipo === 'novo') listaLeads.push(c);
      else if (c.tipo === 'fidelizado') listaFidelizados.push(c);
    }

    return { leads: listaLeads, fidelizados: listaFidelizados };
  }, [clientes, busca]);

  const abrirSeletorImportarPdf = (destino: 'novo' | 'existente') => {
    destinoImportacaoRef.current = destino;
    inputPdfRef.current?.click();
  };

  const aoSelecionarPdfFicha = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      aviso('Selecione um arquivo PDF válido para importar a ficha.', 'aviso');
      return;
    }

    setImportandoPdf(true);
    try {
      const extraido = await extrairDadosFichaPdf(file, PERGUNTAS_SAUDE);
      setDadosPdfImportado(extraido);

      if (destinoImportacaoRef.current === 'existente' && clienteAtivo) {
        setModo('preencher_existente');
      } else {
        setModo('nova_ficha');
      }

      aviso(
        `Ficha lida! ${extraido.camposPreenchidos} campos e ${extraido.perguntasPreenchidas} perguntas preenchidos para revisão.`,
        'sucesso'
      );
    } catch (err) {
      console.error('Erro ao ler PDF da ficha:', err);
      aviso(
        'Não foi possível ler este PDF. Verifique se o arquivo não está protegido por senha.',
        'erro'
      );
    } finally {
      setImportandoPdf(false);
    }
  };

  const abrirPerfilCliente = (cli: ClientePerfil) => {
    setClienteAtivo(cli);
    setAbaPerfil(
      isFichaPendente(cli) ? 'anamnese' : cli.sessoes.length > 0 ? 'sessoes' : 'anamnese'
    );
    setModo('perfil');
  };

  const excluirLead = (cli: ClientePerfil) => {
    confirmar({
      titulo: 'Excluir cadastro',
      mensagem: `Tem certeza que deseja excluir "${cli.nome}"? Essa ação apaga o briefing e não pode ser desfeita.`,
      textoConfirmar: 'Sim, excluir',
      onConfirmar: async () => {
        const { error } = await supabase.from('clientes').delete().eq('id', cli.id);

        if (error) {
          aviso(`Erro ao excluir no banco: ${error.message}`, 'erro');
          return;
        }

        setClientes((prev) => prev.filter((c) => c.id !== cli.id));
        setClienteAtivo(null);
        if (onVoltarOrigem) onVoltarOrigem();
        else setModo('lista');
        aviso('Cadastro removido com sucesso.', 'sucesso');
      }
    });
  };

  const salvarValorOrcamento = async () => {
    if (!clienteAtivo?.orcamentoPendente) return;
    const valorNum = parseFloat(valorOrcamentoInput);
    if (!valorNum || valorNum <= 0) {
      aviso('Digite um valor válido para o orçamento.', 'aviso');
      return;
    }

    setSalvandoOrcamento(true);
    const novoOrcamento = {
      ...clienteAtivo.orcamentoPendente,
      valor: valorNum
    };

    const { error } = await supabase
      .from('clientes')
      .update({ orcamento_pendente: novoOrcamento })
      .eq('id', clienteAtivo.id);

    setSalvandoOrcamento(false);

    if (error) {
      aviso(`Erro ao salvar valor: ${error.message}`, 'erro');
      return;
    }

    const atualizado: ClientePerfil = {
      ...clienteAtivo,
      orcamentoPendente: novoOrcamento
    };
    setClientes((prev) => prev.map((c) => (c.id === atualizado.id ? atualizado : c)));
    setClienteAtivo(atualizado);
    aviso('Valor do orçamento atualizado!', 'sucesso');
  };

  const enviarOrcamentoWhatsApp = () => {
    if (!clienteAtivo?.orcamentoPendente) return;
    const foneLimpo = clienteAtivo.telefone.replace(/\D/g, '');
    const numeroDDI = foneLimpo.startsWith('55') ? foneLimpo : `55${foneLimpo}`;
    const primeiroNome = clienteAtivo.nome.split(' ')[0];
    const valorNum = parseFloat(valorOrcamentoInput) || clienteAtivo.orcamentoPendente.valor || 0;
    const desc =
      clienteAtivo.orcamentoPendente.descricao ||
      clienteAtivo.descricaoProcedimento ||
      'sua tattoo';

    let texto = '';
    if (valorNum > 0) {
      texto = `Olá ${primeiroNome}! Tudo bem? Analisei sua ideia de tattoo (${desc}) aqui no estúdio *BaiersArt Tattoo*. O orçamento ficou em *R$ ${valorNum.toFixed(2)}*.`;
      if (incluirSinalMsg) {
        const valorSinal = valorNum * 0.3;
        texto += ` Para reservar o horário, trabalhamos com um sinal de 30% (*R$ ${valorSinal.toFixed(2)}*), que é abatido do valor total no dia.`;
      } else {
        texto += ` O pagamento pode ser feito diretamente no dia da sessão.`;
      }
      texto += ` Vamos agendar seu horário?`;
    } else {
      texto = `Olá ${primeiroNome}! Tudo bem? Recebi seu pedido de orçamento (${desc}) aqui no estúdio *BaiersArt Tattoo*. Podemos alinhar alguns detalhes para eu te passar o valor certinho?`;
    }

    window.open(`https://wa.me/${numeroDDI}?text=${encodeURIComponent(texto)}`, '_blank');
  };

  const salvarNovaFichaNoBanco = async (novoCli: any) => {
    const payload = { ...montarPayloadBanco(novoCli, 'Ficha Preenchida'), tipo: 'novo' };
    const { data, error } = await supabase.from('clientes').insert(payload).select().single();

    if (error || !data) {
      aviso(`Erro ao salvar ficha na nuvem: ${error?.message || 'Tente novamente.'}`, 'erro');
      return;
    }

    const clienteCriado: ClientePerfil = {
      id: data.id,
      nome: novoCli.nome,
      cpf: novoCli.cpf,
      rg: novoCli.rg,
      nascimento: novoCli.nascimento,
      sexo: novoCli.sexo,
      tipoSanguineo: novoCli.tipoSanguineo,
      comoConheceu: novoCli.comoConheceu,
      instagram: novoCli.instagram && novoCli.instagram !== '@cliente' ? novoCli.instagram : '-',
      telefone: novoCli.telefone,
      email: novoCli.email,
      cep: novoCli.cep,
      endereco: novoCli.endereco,
      bairro: novoCli.bairro,
      cidade: novoCli.cidade,
      servico: novoCli.servico,
      regiaoCorpo: novoCli.regiaoCorpo,
      descricaoProcedimento: novoCli.descricaoProcedimento,
      status: 'Ficha Preenchida',
      tipo: 'novo',
      alertasSaude: novoCli.alertasSaude || [],
      respostasResumo: novoCli.respostasResumo || [],
      assinaturaTipo: novoCli.assinaturaTipo,
      assinaturaImg: novoCli.assinaturaImg,
      sessoes: []
    };

    setDadosPdfImportado(null);
    setClientes((prev) => [clienteCriado, ...prev]);
    setClienteAtivo(clienteCriado);
    setAbaPerfil('anamnese');
    setModo('perfil');
    aviso('Ficha salva com sucesso!', 'sucesso');
  };

  const atualizarFichaClienteExistente = async (dadosFicha: any) => {
    if (!clienteAtivo) return;

    const novoStatus = clienteAtivo.status.includes('Sinal')
      ? clienteAtivo.status
      : 'Ficha Preenchida';

    const { error } = await supabase
      .from('clientes')
      .update(montarPayloadBanco(dadosFicha, novoStatus, clienteAtivo))
      .eq('id', clienteAtivo.id);

    if (error) {
      aviso(`Erro ao atualizar ficha na nuvem: ${error.message}`, 'erro');
      return;
    }

    const clienteAtualizado: ClientePerfil = {
      ...clienteAtivo,
      nome: dadosFicha.nome || clienteAtivo.nome,
      cpf: dadosFicha.cpf,
      rg: dadosFicha.rg,
      nascimento: dadosFicha.nascimento,
      sexo: dadosFicha.sexo,
      tipoSanguineo: dadosFicha.tipoSanguineo,
      comoConheceu: dadosFicha.comoConheceu,
      instagram:
        dadosFicha.instagram && dadosFicha.instagram !== '@cliente'
          ? dadosFicha.instagram
          : clienteAtivo.instagram,
      telefone: dadosFicha.telefone || clienteAtivo.telefone,
      email: dadosFicha.email,
      cep: dadosFicha.cep,
      endereco: dadosFicha.endereco,
      bairro: dadosFicha.bairro,
      cidade: dadosFicha.cidade || clienteAtivo.cidade,
      servico: dadosFicha.servico,
      regiaoCorpo: dadosFicha.regiaoCorpo,
      descricaoProcedimento: dadosFicha.descricaoProcedimento,
      status: novoStatus,
      alertasSaude: dadosFicha.alertasSaude || [],
      respostasResumo: dadosFicha.respostasResumo || [],
      assinaturaTipo: dadosFicha.assinaturaTipo,
      assinaturaImg: dadosFicha.assinaturaImg
    };

    setDadosPdfImportado(null);
    setClientes((prev) => prev.map((c) => (c.id === clienteAtualizado.id ? clienteAtualizado : c)));
    setClienteAtivo(clienteAtualizado);
    setAbaPerfil('anamnese');
    setModo('perfil');
    aviso('Ficha atualizada com sucesso!', 'sucesso');
  };

  const renderItemCliente = (cli: ClientePerfil, isLead: boolean) => {
    const faltaFicha = isFichaPendente(cli);
    const classeStatus = !isLead
      ? 'bg-blue-100 text-blue-700'
      : cli.status.includes('Sinal')
      ? 'bg-green-100 text-green-700'
      : 'bg-orange-100 text-orange-700';

    const foneFormatado = formatarTelefone(cli.telefone);
    const instaFormatado = formatarInsta(cli.instagram);
    const ultimaSessao = !isLead ? obterUltimaSessao(cli.sessoes) : null;
    const diasUltimaSessao = ultimaSessao ? calcularDiasCicatrizacao(ultimaSessao.data) : null;

    return (
      <div
        key={cli.id}
        onClick={() => abrirPerfilCliente(cli)}
        className="p-4 hover:bg-blue-50/40 cursor-pointer transition-colors"
      >
        <div className="flex justify-between items-center gap-3">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-gray-800 capitalize">{cli.nome}</p>

              {diasUltimaSessao !== null && diasUltimaSessao >= 30 && (
                <SeloCicatrizada dias={diasUltimaSessao} />
              )}

              {isLead && cli.orcamentoPendente && (
                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded">
                  {cli.orcamentoPendente.valor > 0
                    ? `R$ ${cli.orcamentoPendente.valor}`
                    : 'Aguardando valor'}
                </span>
              )}
              {faltaFicha && (
                <span className="inline-flex items-center gap-1 text-[10px] bg-red-100 text-red-700 border border-red-200 font-bold px-2 py-0.5 rounded-full">
                  <Icone tipo="alerta" className="w-3 h-3" />
                  Ficha Pendente
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 truncate">
              {foneFormatado}
              {instaFormatado ? ` • ${instaFormatado}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${classeStatus}`}>
              {cli.status}
            </span>
            <Icone tipo="seta" className="w-4 h-4 text-gray-400" />
          </div>
        </div>

        {ultimaSessao && (
          <BarraCicatrizacao
            dataSessao={ultimaSessao.data}
            ocultarApos45Dias
            clienteNome={cli.nome}
            clienteTelefone={cli.telefone}
          />
        )}
      </div>
    );
  };

  const fichaAtivaPendente = clienteAtivo ? isFichaPendente(clienteAtivo) : false;
  const fotoRefBriefing: string | undefined = (clienteAtivo?.orcamentoPendente as any)?.fotoRef;
  const valorDigitadoNum = parseFloat(valorOrcamentoInput) || 0;

  return (
    <div className="space-y-6 pb-8 animate-in fade-in max-w-4xl mx-auto">
      {/* INPUT OCULTO COMPARTILHADO PARA IMPORTAR FICHA EM PDF */}
      <input
        ref={inputPdfRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={aoSelecionarPdfFicha}
        className="hidden"
      />

      {/* MODO 1: LISTA DE CLIENTES E LEADS */}
      {modo === 'lista' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <div>
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2.5">
                  <Icone tipo="clientes" className="w-6 h-6 text-blue-600" />
                  <span>Clientes e Leads</span>
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Toque em um cliente para abrir a ficha completa
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={importandoPdf}
                  onClick={() => abrirSeletorImportarPdf('novo')}
                  className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 px-3.5 py-2 rounded-lg font-semibold text-sm hover:bg-indigo-100 shadow-2xs transition-colors disabled:opacity-50"
                  title="Ler PDF de anamnese e criar cadastro automaticamente"
                >
                  <Icone tipo="importar" className="w-4 h-4" />
                  <span>{importandoPdf ? 'Lendo PDF...' : 'Importar Ficha'}</span>
                </button>
                <button
                  onClick={() => {
                    setDadosPdfImportado(null);
                    setModo('nova_ficha');
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium text-sm hover:bg-blue-700 shadow-sm transition-colors"
                >
                  + Nova Ficha
                </button>
              </div>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none">
                <Icone tipo="busca" className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Buscar cliente por nome ou @..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full pl-10 p-3 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex justify-between items-center gap-3 shadow-sm">
            <div>
              <p className="font-semibold text-blue-800">Ficha Online</p>
              <p className="text-sm text-blue-600">Envie o link para o cliente preencher de casa.</p>
            </div>
            <button
              onClick={() =>
                aviso('Link da ficha online copiado para a área de transferência!', 'sucesso')
              }
              className="inline-flex items-center gap-1.5 bg-white border border-blue-200 text-blue-700 px-4 py-2 rounded-lg shadow-sm hover:bg-blue-50 font-medium text-sm transition-colors shrink-0"
            >
              <Icone tipo="link" className="w-4 h-4" />
              <span>Copiar</span>
            </button>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex justify-between items-center gap-3 shadow-sm">
            <div>
              <p className="font-semibold text-emerald-900">Orçamento Online</p>
              <p className="text-sm text-emerald-700">
                Envie o link para o cliente solicitar um orçamento.
              </p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/?orcamento`);
                aviso('Link de orçamento copiado para a área de transferência!', 'sucesso');
              }}
              className="inline-flex items-center gap-1.5 bg-white border border-emerald-200 text-emerald-700 px-4 py-2 rounded-lg shadow-sm hover:bg-emerald-50 font-medium text-sm transition-colors shrink-0"
            >
              <Icone tipo="link" className="w-4 h-4" />
              <span>Copiar</span>
            </button>
          </div>

          {leads.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 bg-orange-50/40 flex items-center gap-2">
                <Icone tipo="fogo" className="w-4 h-4 text-orange-500" />
                <h3 className="font-semibold text-gray-800">Leads e Pendências</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {leads.map((cli) => renderItemCliente(cli, true))}
              </div>
            </div>
          )}

          {fidelizados.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/60 flex items-center gap-2">
                <Icone tipo="diamante" className="w-4 h-4 text-blue-500" />
                <h3 className="font-semibold text-gray-800">Carteira de Clientes</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {fidelizados.map((cli) => renderItemCliente(cli, false))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODO 2: NOVA FICHA DE ANAMNESE COMPLETA */}
      {modo === 'nova_ficha' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center justify-between gap-3 border-b pb-4 mb-6 flex-wrap">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  setDadosPdfImportado(null);
                  if (onVoltarOrigem) onVoltarOrigem();
                  else setModo('lista');
                }}
                className="flex items-center justify-center w-10 h-10 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors shadow-sm"
                title="Voltar à lista"
              >
                <Icone tipo="voltar" className="w-5 h-5" />
              </button>
              <h3 className="text-xl font-bold text-gray-800 m-0">Nova Ficha de Anamnese</h3>
            </div>

            <button
              type="button"
              disabled={importandoPdf}
              onClick={() => abrirSeletorImportarPdf('novo')}
              className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 px-3.5 py-2 rounded-lg font-semibold text-xs hover:bg-indigo-100 transition-colors disabled:opacity-50"
            >
              <Icone tipo="importar" className="w-4 h-4" />
              <span>{importandoPdf ? 'Lendo PDF...' : 'Importar Ficha'}</span>
            </button>
          </div>

          <FichaAnamneseForm
            dadosImportados={dadosPdfImportado}
            onCancelar={() => {
              setDadosPdfImportado(null);
              setModo('lista');
            }}
            onSalvarConcluir={salvarNovaFichaNoBanco}
          />
        </div>
      )}

      {/* MODO 2B: PREENCHER FICHA DE CLIENTE EXISTENTE */}
      {modo === 'preencher_existente' && clienteAtivo && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 animate-in fade-in">
          <div className="flex items-center justify-between gap-3 border-b pb-4 mb-6 flex-wrap">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  setDadosPdfImportado(null);
                  setModo('perfil');
                }}
                className="flex items-center justify-center w-10 h-10 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors shadow-sm"
                title="Voltar ao perfil"
              >
                <Icone tipo="voltar" className="w-5 h-5" />
              </button>
              <div>
                <h3 className="text-xl font-bold text-gray-800 m-0 capitalize">
                  Preencher Ficha: {clienteAtivo.nome}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Os dados serão salvos diretamente no cadastro deste cliente.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={importandoPdf}
              onClick={() => abrirSeletorImportarPdf('existente')}
              className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 px-3.5 py-2 rounded-lg font-semibold text-xs hover:bg-indigo-100 transition-colors disabled:opacity-50"
            >
              <Icone tipo="importar" className="w-4 h-4" />
              <span>{importandoPdf ? 'Lendo PDF...' : 'Importar Ficha'}</span>
            </button>
          </div>

          <FichaAnamneseForm
            nomeInicial={clienteAtivo.nome}
            telefoneInicial={clienteAtivo.telefone}
            dadosImportados={dadosPdfImportado}
            onCancelar={() => {
              setDadosPdfImportado(null);
              setModo('perfil');
            }}
            onSalvarConcluir={atualizarFichaClienteExistente}
          />
        </div>
      )}

      {/* MODO 3: DOSSIÊ DO CLIENTE */}
      {modo === 'perfil' && clienteAtivo && (
        <div className="space-y-5 animate-in slide-in-from-right-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <button
                onClick={() => (onVoltarOrigem ? onVoltarOrigem() : setModo('lista'))}
                className="flex items-center justify-center w-10 h-10 bg-gray-50 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-100 hover:text-gray-900 transition-colors shrink-0"
                title="Voltar"
              >
                <Icone tipo="voltar" className="w-4 h-4" />
              </button>
              <div
                className={`w-12 h-12 rounded-2xl border font-bold text-sm flex items-center justify-center shrink-0 tracking-wider ${obterCorAvatar(
                  clienteAtivo.nome
                )}`}
              >
                {obterIniciais(clienteAtivo.nome)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900 capitalize truncate">
                    {clienteAtivo.nome}
                  </h2>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${corBadgeStatus(
                      clienteAtivo.status
                    )}`}
                  >
                    {clienteAtivo.status}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap mt-2">
                  {clienteAtivo.telefone && clienteAtivo.telefone !== '-' && (
                    <span className="inline-flex items-center text-xs font-medium text-gray-700 bg-gray-100 px-2.5 py-1 rounded-lg">
                      {formatarTelefone(clienteAtivo.telefone)}
                    </span>
                  )}
                  {formatarInsta(clienteAtivo.instagram) && (
                    <span className="inline-flex items-center text-xs font-medium text-gray-600 bg-gray-100 px-2.5 py-1 rounded-lg">
                      {formatarInsta(clienteAtivo.instagram)}
                    </span>
                  )}
                  {clienteAtivo.cidade && (
                    <span className="inline-flex items-center text-xs text-gray-500 bg-gray-50 border border-gray-200/80 px-2.5 py-1 rounded-lg">
                      {clienteAtivo.cidade}
                    </span>
                  )}
                </div>
              </div>

              {clienteAtivo.sessoes.length === 0 && (
                <button
                  type="button"
                  onClick={() => excluirLead(clienteAtivo)}
                  className="flex items-center justify-center w-10 h-10 bg-gray-50 border border-gray-200 text-gray-400 rounded-xl hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors shrink-0"
                  title="Excluir lead ou cadastro de teste"
                >
                  <Icone tipo="lixeira" className="w-4 h-4" />
                </button>
              )}
            </div>

            {!fichaAtivaPendente && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-gray-100">
                <button
                  onClick={() => setVerDocumento(true)}
                  className="py-2.5 px-4 bg-blue-50 border border-blue-200 text-blue-700 font-semibold text-xs sm:text-sm rounded-xl hover:bg-blue-100 flex items-center justify-center gap-2 transition-colors"
                >
                  <Icone tipo="pdf" className="w-4 h-4" />
                  <span>Gerar Cópia em PDF</span>
                </button>
                <button
                  onClick={() => enviarWhatsAppCliente(clienteAtivo)}
                  className="py-2.5 px-4 bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-xs sm:text-sm rounded-xl hover:bg-emerald-100 flex items-center justify-center gap-2 transition-colors"
                >
                  <Icone tipo="whatsapp" className="w-4 h-4" />
                  <span>Enviar Ficha no WhatsApp</span>
                </button>
              </div>
            )}
          </div>

          {clienteAtivo.orcamentoPendente && (
            <div className="bg-amber-50/70 border-2 border-amber-300 rounded-2xl p-5 shadow-sm space-y-4 animate-in fade-in">
              <div className="flex justify-between items-start gap-3 flex-wrap">
                <div>
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full">
                    Briefing / Pedido de Orçamento
                  </span>
                  <h3 className="font-bold text-gray-900 text-lg mt-1.5 leading-snug">
                    {clienteAtivo.descricaoProcedimento || clienteAtivo.orcamentoPendente.descricao}
                  </h3>
                  <div className="mt-2 space-y-0.5 text-xs">
                    {clienteAtivo.regiaoCorpo && (
                      <p className="text-gray-600">
                        <span className="text-gray-500">Região:</span>{' '}
                        <strong className="text-gray-800">{clienteAtivo.regiaoCorpo}</strong>
                      </p>
                    )}
                    <p className="text-[11px] text-gray-400 font-medium">
                      Pedido em {clienteAtivo.orcamentoPendente.data}
                    </p>
                  </div>
                </div>

                {fotoRefBriefing && (
                  <button
                    type="button"
                    onClick={() => setFotoRefAmpliada(fotoRefBriefing)}
                    className="group relative rounded-xl overflow-hidden border-2 border-amber-300 shadow-xs shrink-0 bg-white"
                    title="Toque para ampliar referência"
                  >
                    <img
                      src={fotoRefBriefing}
                      alt="Referência do cliente"
                      className="w-20 h-20 object-cover group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] font-bold text-center py-0.5">
                      Ampliar
                    </span>
                  </button>
                )}
              </div>

              <div className="bg-white rounded-xl border border-amber-200 p-4 space-y-3.5">
                <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
                      Definir Valor do Orçamento (R$)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={valorOrcamentoInput}
                      onChange={(e) => setValorOrcamentoInput(e.target.value)}
                      placeholder="Ex: 450.00"
                      className="w-full p-2.5 bg-gray-50 border border-gray-300 rounded-xl text-base font-bold text-gray-900 outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={salvandoOrcamento}
                    onClick={salvarValorOrcamento}
                    className="px-5 py-3 bg-amber-600 text-white font-bold text-sm rounded-xl hover:bg-amber-700 shadow-xs transition-colors disabled:opacity-50 shrink-0"
                  >
                    {salvandoOrcamento ? 'Salvando...' : 'Salvar Valor'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-gray-100">
                  <div>
                    <p className="text-xs font-bold text-gray-800">
                      Incluir sinal de 30% na mensagem
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {incluirSinalMsg
                        ? valorDigitadoNum > 0
                          ? `Sinal calculado: R$ ${(valorDigitadoNum * 0.3).toFixed(2)}`
                          : 'A mensagem vai incluir o pedido de sinal (30%)'
                        : 'Desligado (ideal para Flash / pagamento na hora)'}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={incluirSinalMsg}
                    onClick={() => setIncluirSinalMsg((prev) => !prev)}
                    className={`relative inline-flex items-center w-16 h-8 rounded-full transition-colors duration-300 focus:outline-none shrink-0 ${
                      incluirSinalMsg ? 'bg-amber-500' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`absolute left-2 text-[10px] font-bold tracking-wider transition-opacity ${
                        incluirSinalMsg ? 'text-white/80 opacity-100' : 'opacity-0'
                      }`}
                    >
                      ON
                    </span>
                    <span
                      className={`absolute right-2 text-[10px] font-bold tracking-wider transition-opacity ${
                        !incluirSinalMsg ? 'text-gray-600/80 opacity-100' : 'opacity-0'
                      }`}
                    >
                      OFF
                    </span>
                    <span
                      className={`inline-block w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                        incluirSinalMsg ? 'translate-x-9' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={enviarOrcamentoWhatsApp}
                  className="w-full py-3 px-4 bg-green-600 text-white font-bold text-sm rounded-xl hover:bg-green-700 shadow-xs flex items-center justify-center gap-2 transition-transform active:scale-95"
                >
                  <Icone tipo="whatsapp" className="w-4 h-4" />
                  <span>Enviar Orçamento no WhatsApp</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setAbaPerfil('anamnese')}
              className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 relative ${
                abaPerfil === 'anamnese'
                  ? fichaAtivaPendente
                    ? 'border-red-500 bg-red-50/70 shadow-sm'
                    : 'border-blue-600 bg-blue-50/70 shadow-sm'
                  : fichaAtivaPendente
                  ? 'border-red-300 bg-red-50/30 hover:border-red-400'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              {fichaAtivaPendente && (
                <span
                  className="absolute top-2.5 right-2.5 w-3 h-3 bg-red-500 rounded-full animate-ping"
                  title="Ficha pendente"
                />
              )}
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  fichaAtivaPendente
                    ? 'bg-red-600 text-white'
                    : abaPerfil === 'anamnese'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                <Icone tipo="ficha" className="w-5 h-5" />
              </div>
              <div>
                <p
                  className={`font-bold text-sm ${
                    fichaAtivaPendente
                      ? 'text-red-800'
                      : abaPerfil === 'anamnese'
                      ? 'text-blue-900'
                      : 'text-gray-800'
                  }`}
                >
                  Ficha Anamnese
                </p>
                <p
                  className={`text-[11px] ${
                    fichaAtivaPendente ? 'text-red-600 font-bold' : 'text-gray-500'
                  }`}
                >
                  {fichaAtivaPendente ? 'Pendente! Preencher' : 'Saúde, dados e assinatura'}
                </p>
              </div>
            </button>

            <button
              onClick={() => setAbaPerfil('sessoes')}
              className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 ${
                abaPerfil === 'sessoes'
                  ? 'border-purple-600 bg-purple-50/70 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  abaPerfil === 'sessoes' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                <Icone tipo="sessoes" className="w-5 h-5" />
              </div>
              <div>
                <p
                  className={`font-bold text-sm ${
                    abaPerfil === 'sessoes' ? 'text-purple-900' : 'text-gray-800'
                  }`}
                >
                  Sessões ({clienteAtivo.sessoes.length})
                </p>
                <p className="text-[11px] text-gray-500">Fotos, valores e sinais</p>
              </div>
            </button>
          </div>

          {abaPerfil === 'anamnese' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5 animate-in fade-in">
              <div className="flex justify-between items-center border-b border-gray-100 pb-3 flex-wrap gap-2">
                <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                  <Icone tipo="ficha" className="w-5 h-5 text-blue-600" />
                  <span>Ficha de Anamnese</span>
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  {!fichaAtivaPendente && (
                    <button
                      type="button"
                      disabled={importandoPdf}
                      onClick={() => abrirSeletorImportarPdf('existente')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors disabled:opacity-50"
                      title="Importar ficha em PDF para este cliente"
                    >
                      <Icone tipo="importar" className="w-3.5 h-3.5" />
                      <span>{importandoPdf ? 'Lendo PDF...' : 'Importar Ficha'}</span>
                    </button>
                  )}

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                      fichaAtivaPendente
                        ? 'bg-red-100 text-red-700 border border-red-200'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {fichaAtivaPendente && <Icone tipo="alerta" className="w-3.5 h-3.5" />}
                    {fichaAtivaPendente ? 'Pendente de preenchimento' : clienteAtivo.assinaturaTipo}
                  </span>
                </div>
              </div>

              {fichaAtivaPendente && (
                <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                    <Icone tipo="alerta" className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-red-900">
                      Ficha de Anamnese ainda não preenchida!
                    </p>
                    <p className="text-xs text-red-700 mt-1">
                      Preencha agora ou importe o PDF da ficha já assinada pelo cliente.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDadosPdfImportado(null);
                        setModo('preencher_existente');
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-red-600 text-white font-bold text-sm rounded-xl hover:bg-red-700 shadow-md transition-transform active:scale-95"
                    >
                      <Icone tipo="editar" className="w-4 h-4" />
                      <span>Preencher Ficha Agora</span>
                    </button>

                    <button
                      type="button"
                      disabled={importandoPdf}
                      onClick={() => abrirSeletorImportarPdf('existente')}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white text-indigo-700 border-2 border-indigo-200 font-bold text-sm rounded-xl hover:bg-indigo-50 shadow-xs transition-colors disabled:opacity-50"
                    >
                      <Icone tipo="importar" className="w-4 h-4" />
                      <span>{importandoPdf ? 'Lendo PDF...' : 'Importar Ficha'}</span>
                    </button>
                  </div>
                </div>
              )}

              {clienteAtivo.alertasSaude.length > 0 && (
                <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-start gap-3">
                  <Icone tipo="alerta" className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-red-800 text-sm">
                      Atenção Médica / Alergia Declarada:
                    </p>
                    {clienteAtivo.alertasSaude.map((alerta, i) => (
                      <p key={i} className="text-xs text-red-700 font-medium mt-0.5">
                        • {alerta}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100 text-xs">
                <div>
                  <span className="text-gray-400 block">CPF</span>
                  <strong className="text-gray-800 text-sm">{clienteAtivo.cpf}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block">RG</span>
                  <strong className="text-gray-800 text-sm">
                    {clienteAtivo.rg || 'Não informado'}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-400 block">Nascimento</span>
                  <strong className="text-gray-800 text-sm">{clienteAtivo.nascimento}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block">Sexo</span>
                  <strong className="text-gray-800 text-sm">{clienteAtivo.sexo || '-'}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block">Tipo Sanguíneo</span>
                  <strong className="text-gray-800 text-sm">{clienteAtivo.tipoSanguineo}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block">Como conheceu</span>
                  <strong className="text-gray-800 text-sm">
                    {clienteAtivo.comoConheceu || '-'}
                  </strong>
                </div>
                <div className="col-span-2 sm:col-span-3 pt-1 border-t border-gray-200/60">
                  <span className="text-gray-400 block">Endereço Completo</span>
                  <strong className="text-gray-800 text-sm">
                    {clienteAtivo.endereco
                      ? `${clienteAtivo.endereco}, ${clienteAtivo.bairro || ''} - ${clienteAtivo.cidade} (CEP: ${clienteAtivo.cep || '-'})`
                      : clienteAtivo.cidade}
                  </strong>
                </div>
                {clienteAtivo.servico && (
                  <div className="col-span-2 sm:col-span-3 pt-1 border-t border-gray-200/60">
                    <span className="text-gray-400 block">Procedimento Declarado na Ficha</span>
                    <strong className="text-gray-800 text-sm">
                      {clienteAtivo.servico}{' '}
                      {clienteAtivo.regiaoCorpo ? `• ${clienteAtivo.regiaoCorpo}` : ''}{' '}
                      {clienteAtivo.descricaoProcedimento
                        ? `(${clienteAtivo.descricaoProcedimento})`
                        : ''}
                    </strong>
                  </div>
                )}
              </div>

              {clienteAtivo.respostasResumo.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Avaliação de Saúde Completa
                  </p>
                  {clienteAtivo.respostasResumo.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 border border-gray-100 rounded-xl bg-gray-50/50 flex justify-between items-start gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-800">{item.pergunta}</p>
                        {item.obs && (
                          <p className="text-xs text-blue-700 font-medium mt-0.5">
                            Obs: {item.obs}
                          </p>
                        )}
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
                          item.resposta === 'Sim'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {item.resposta}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {clienteAtivo.assinaturaImg && (
                <div className="pt-3 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    Assinatura Registrada
                  </p>
                  <div className="border border-gray-200 rounded-xl p-3 bg-gray-50 inline-block">
                    <img
                      src={clienteAtivo.assinaturaImg}
                      alt="Assinatura"
                      loading="lazy"
                      decoding="async"
                      className="h-20 object-contain"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {abaPerfil === 'sessoes' && (
            <div className="space-y-4 animate-in fade-in">
              {clienteAtivo.sessoes.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Icone tipo="sessoes" className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-gray-800">Nenhuma sessão registrada ainda</p>
                  <p className="text-xs text-gray-500">
                    Quando você concluir um trabalho para {clienteAtivo.nome}, a foto e os valores
                    aparecerão aqui automaticamente.
                  </p>
                </div>
              ) : (
                clienteAtivo.sessoes.map((sessao) => (
                  <div
                    key={sessao.id}
                    className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
                  >
                    <div className="flex flex-col sm:flex-row">
                      <div className="sm:w-48 h-48 sm:h-auto bg-gray-100 relative shrink-0">
                        <img
                          src={sessao.foto}
                          alt={sessao.descricao}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-2.5 left-2.5 text-xs font-bold px-2.5 py-1 rounded-lg shadow ${
                            sessao.estudio === 'Baiersart'
                              ? 'bg-blue-600 text-white'
                              : 'bg-orange-600 text-white'
                          }`}
                        >
                          {sessao.estudio}
                        </span>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="flex justify-between items-start gap-2">
                            <h4 className="font-bold text-gray-800 text-lg leading-tight">
                              {sessao.descricao}
                            </h4>
                            <span className="inline-flex items-center gap-1 text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded shrink-0">
                              <Icone tipo="calendario" className="w-3.5 h-3.5" />
                              {sessao.data}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            <Icone tipo="local" className="w-3.5 h-3.5 text-gray-400" />
                            <span>
                              Região: <strong>{sessao.regiao}</strong>
                            </span>
                          </p>

                          <BarraCicatrizacao
                            dataSessao={sessao.data}
                            clienteNome={clienteAtivo.nome}
                            clienteTelefone={clienteAtivo.telefone}
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-100 text-center">
                          <div>
                            <span className="block text-[10px] uppercase font-bold text-gray-400">
                              Valor Total
                            </span>
                            <span className="font-bold text-gray-800 text-sm">
                              R$ {sessao.valorTotal.toFixed(2)}
                            </span>
                          </div>
                          <div className="border-x border-gray-200">
                            <span className="block text-[10px] uppercase font-bold text-amber-600">
                              Sinal Pago
                            </span>
                            <span className="font-bold text-amber-700 text-sm">
                              R$ {sessao.valorSinal.toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase font-bold text-green-600">
                              Pago na Sessão
                            </span>
                            <span className="font-bold text-green-700 text-sm">
                              R$ {sessao.valorRestante.toFixed(2)}
                            </span>
                          </div>
                        </div>

                        {sessao.materiais && (
                          <p className="text-[11px] text-gray-500 bg-blue-50/50 border border-blue-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                            <Icone tipo="caixa" className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>
                              <strong>Rastreabilidade:</strong> {sessao.materiais}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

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

      {verDocumento && clienteAtivo && (
        <ModalDocumentoFicha
          dados={clienteParaDocumento(clienteAtivo)}
          onFechar={() => setVerDocumento(false)}
        />
      )}
    </div>
  );
}