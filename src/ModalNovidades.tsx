import { useState } from 'react';

export interface ItemNovidade {
  id: string;
  titulo: string;
  resumo: string;
  detalhes?: string;
}

export interface VersaoSistema {
  versao: string;
  dataHora: string;
  destaque?: boolean;
  itens: ItemNovidade[];
}

// SEMPRE QUE LANÇAR UMA ATUALIZAÇÃO NOVA, ADICIONE UM NOVO BLOCO NO TOPO DESTA LISTA:
export const HISTORICO_VERSOES: VersaoSistema[] = [
  {
    versao: 'v1.4.0',
    dataHora: '08/12/2026 10:55',
    destaque: true,
    itens: [
      {
        id: 'v140-1',
        titulo: 'Agenda do Estúdio > Mapa Expansível em Grade (15 e 30 Dias)',
        resumo:
          'O botão Mapa ao lado da Visão Geral agora expande a própria fila de dias em linhas contínuas, eliminando a barra de rolagem lateral.',
        detalhes:
          'Ao expandir, você visualiza 15 ou 30 dias de uma vez no mesmo padrão compacto, com legenda dos estúdios (Baiersart e Red Fox), setas para avançar períodos e a lista de horários do dia logo abaixo.'
      },
      {
        id: 'v140-2',
        titulo: 'Agenda do Estúdio > Editar Agendamentos e Sincronizar Cadastro',
        resumo:
          'Novo botão "Editar Agendamento" ao tocar em um horário marcado para alterar data, hora, estúdio, procedimento ou telefone sem precisar recriar.',
        detalhes:
          'Qualquer correção feita no nome, WhatsApp ou descrição do procedimento já atualiza automaticamente a ficha vinculada na carteira de Clientes.'
      },
      {
        id: 'v140-3',
        titulo: 'Navegação Inferior > Novo Botão Central "Sessão"',
        resumo:
          'O botão central da barra inferior ganhou visual grafite com a legenda "Sessão", diferenciando claramente o início de um trabalho na bancada do botão azul de agendamento.'
      },
      {
        id: 'v140-4',
        titulo: 'Cabeçalho > Menu Rápido da Conta pelas Iniciais',
        resumo:
          'Toque no círculo com as iniciais do seu usuário no canto superior esquerdo para conferir os dados da conta conectada e acessar a opção de sair com rapidez.'
      }
    ]
  },
  {
    versao: 'v1.3.0',
    dataHora: '07/12/2026 15:40',
    itens: [
      {
        id: 'v130-1',
        titulo: 'Meus Clientes > Importar Ficha de Anamnese em PDF',
        resumo:
          'Novo botão "Importar Ficha" na tela de Clientes e dentro do perfil para ler PDFs de anamnese e preencher a ficha virtual automaticamente.',
        detalhes:
          'A leitura é feita localmente no navegador sem gastar espaço do Supabase. Dados pessoais, perguntas de saúde e um recorte leve da assinatura entram preenchidos para você apenas conferir e salvar.'
      },
      {
        id: 'v130-2',
        titulo: 'Meus Clientes > Marco de 20 Dias e Lembrete de Retoque',
        resumo:
          'A barra de cicatrização agora conta com a marcação de 20 dias e exibe um botão rápido de WhatsApp para lembrar o cliente antes do fim do prazo de 30 dias.',
        detalhes:
          'Entre o 20º e o 30º dia após a sessão, aparece o aviso de quantos dias restam junto ao botão "Lembrar Retoque", que já abre o WhatsApp com a mensagem pronta para agendar.'
      },
      {
        id: 'v130-3',
        titulo: 'Registrar Trabalho > Tempo de Sessão de 30 Minutos (30m)',
        resumo:
          'Adicionada a opção de 30m na etapa de Finalização para registrar flashes e trabalhos rápidos com cálculo exato de rendimento por hora.'
      },
      {
        id: 'v130-4',
        titulo: 'Gestão de Estoque > Calculadora de Custo por Pacote e Edição Unificada',
        resumo:
          'Informe a quantidade e o valor total pago no pacote para o custo unitário ser calculado sozinho — e use a mesma tela limpa para cadastrar ou editar produtos.',
        detalhes:
          'Por exemplo: digitando 10 unidades e R$ 18,65 no pacote, o sistema calcula R$ 1,87 por unidade automaticamente. Ao clicar em Admin/Editar em um produto, a mesma tela abre já preenchida.'
      },
      {
        id: 'v130-5',
        titulo: 'Estoque e Bancada > Tintas por mL, Batoques (P/M/G/GG) e tubo',
        resumo:
          'As tintas agora são descontadas por mL de acordo com o batoque usado na sessão, com marcador estilo tubo de tinta ao lado do nome no catálogo.',
        detalhes:
          'Na bancada, escolha P (0,5 mL), M (1 mL), G (2 mL) ou GG (4 mL) com custo calculado proporcionalmente por mL. O tubo de tinta muda de verde para amarelo e vermelho (até 5 mL) e vira o próximo frasco automaticamente ao zerar.'
      }
    ]
  },
  {
    versao: 'v1.2.0',
    dataHora: '07/12/2026 11:00',
    itens: [
      {
        id: 'v120-1',
        titulo: 'Orçamento Rápido > Preço Fixo Flash (R$ 250) e Digitação Livre',
        resumo:
          'O modo Preço Fixo agora inicia em R$ 250,00 (padrão Flash de até 50 min) e os campos numéricos permitem apagar o zero livremente sem travar o cursor.',
        detalhes:
          'Ao tocar em qualquer campo de valor ou horas, o número atual é selecionado automaticamente para você digitar por cima. Caso altere o valor fixo, há um botão rápido para restaurar os R$ 250.'
      },
      {
        id: 'v120-2',
        titulo: 'Orçamento Rápido > @ Fixo e Opção "Não tem" no Instagram',
        resumo:
          'O símbolo @ agora fica fixado na lateral esquerda do campo de Instagram, acompanhado do botão "Não tem" para clientes que não usam a rede social.',
        detalhes:
          'Quando a flag "Não tem" é marcada, o campo é bloqueado e o cadastro fica limpo no banco de dados, sem preencher "@lead" automaticamente.'
      },
      {
        id: 'v120-3',
        titulo: 'Orçamento Rápido > Botão "Aprovar e Agendar" Integrado à Agenda',
        resumo:
          'Clicar em "Aprovar e Agendar" salva o cliente na nuvem e já abre imediatamente a janela de Novo Agendamento na tela inicial.',
        detalhes:
          'O nome do cliente, WhatsApp, descrição da tattoo e estúdio escolhido (Baiersart ou Red Fox) já chegam preenchidos no calendário — basta definir data e horário.'
      },
      {
        id: 'v120-4',
        titulo: 'Agenda do Estúdio > Telefone e Vínculo Automático de Clientes',
        resumo:
          'A janela de Novo Agendamento agora conta com campo de WhatsApp/Telefone e vincula os dados diretamente à Carteira de Clientes.',
        detalhes:
          'Se você selecionar um cliente já cadastrado, o telefone é puxado sozinho. Se digitar o nome de um cliente novo direto na agenda, o cadastro dele é criado automaticamente na aba Clientes.'
      },
      {
        id: 'v120-5',
        titulo: 'Agenda do Estúdio > Clique em Dia Livre Abre Novo Agendamento',
        resumo:
          'Tocar em qualquer data sem horários marcados na barra do calendário abre na hora a janela de Novo Agendamento com o dia selecionado.'
      },
      {
        id: 'v120-6',
        titulo: 'Agenda do Estúdio > Anamnese Opcional para o Estúdio Red Fox',
        resumo:
          'Agendamentos marcados como Red Fox agora liberam o botão "Iniciar / Registrar Trabalho" mesmo sem ficha de anamnese preenchida no aplicativo.',
        detalhes:
          'Como os clientes do Red Fox assinam a ficha pelo link do GestãoInk, o cadeado de bloqueio foi removido para esse estúdio, mantendo a obrigatoriedade apenas para atendimentos Baiersart.'
      }
    ]
  },
  {
    versao: 'v1.1.0',
    dataHora: '01/12/2026 15:45',
    itens: [
      {
        id: 'v110-1',
        titulo: 'Meus Clientes > Barra de Cicatrização e Selo Estrelado',
        resumo:
          'Acompanhamento visual de 0 a 30 dias com transição de cores (vermelho ao verde), marco de 7 dias e selo especial de conclusão após 30 dias.'
      },
      {
        id: 'v110-2',
        titulo: 'Caixa de Entrada > Alertas Automáticos de 7 e 30 Dias + Tempo Real',
        resumo:
          'Notificações automáticas de pós-venda com mensagem pronta para WhatsApp e atualização instantânea (Realtime) ao receber novos orçamentos online.'
      }
    ]
  },
  {
    versao: 'v1.0.0',
    dataHora: '25/11/2026 10:00',
    itens: [
      {
        id: 'v100-1',
        titulo: 'BaiersArt Studio > Lançamento da Plataforma',
        resumo:
          'Agenda integrada ao Google Agenda, Dossiê de Clientes com Ficha de Anamnese em PDF, Controle de Estoque com baixa por sessão e Painel Financeiro.'
      }
    ]
  }
];

export const VERSAO_ATUAL_SISTEMA = HISTORICO_VERSOES[0].versao;

interface ModalNovidadesProps {
  aberto: boolean;
  jaConfirmado: boolean;
  onConfirmarLeitura: () => void;
  onLembrarDepois: () => void;
}

export default function ModalNovidades({
  aberto,
  jaConfirmado,
  onConfirmarLeitura,
  onLembrarDepois
}: ModalNovidadesProps) {
  const [versaoSelecionada, setVersaoSelecionada] = useState<string>(VERSAO_ATUAL_SISTEMA);
  const [cienteMarcado, setCienteMarcado] = useState<boolean>(jaConfirmado);
  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({});

  if (!aberto) return null;

  const dadosVersao =
    HISTORICO_VERSOES.find((v) => v.versao === versaoSelecionada) || HISTORICO_VERSOES[0];
  const vendoVersaoAtual = dadosVersao.versao === VERSAO_ATUAL_SISTEMA;

  const alternarDetalhe = (id: string) => {
    setExpandidos((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      onClick={onLembrarDepois}
      className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95"
      >
        {/* CABEÇALHO DO MODAL */}
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
              i
            </div>
            <h2 className="font-bold text-gray-800 text-base sm:text-lg">
              Novidades e informativos do sistema
            </h2>
          </div>

          <button
            type="button"
            onClick={onLembrarDepois}
            className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            title="Fechar"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* CORPO EM 2 COLUNAS (DESKTOP) / EMPILHADO (CELULAR) */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row min-h-0">
          {/* COLUNA ESQUERDA: LISTA DE VERSÕES */}
          <div className="md:w-72 lg:w-80 border-b md:border-b-0 md:border-r border-gray-200 bg-white p-4 overflow-y-auto shrink-0">
            <p className="text-xs font-bold text-gray-700 mb-3">
              Lista de novidades e informativos:
            </p>

            <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
              {HISTORICO_VERSOES.map((v) => {
                const selecionada = v.versao === dadosVersao.versao;
                return (
                  <button
                    key={v.versao}
                    type="button"
                    onClick={() => setVersaoSelecionada(v.versao)}
                    className={`text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2.5 shrink-0 md:shrink min-w-[210px] md:min-w-0 ${
                      selecionada
                        ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                          selecionada
                            ? 'bg-white text-orange-600'
                            : 'bg-orange-100 text-orange-600'
                        }`}
                      >
                        BA
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p
                            className={`text-xs font-bold truncate ${
                              selecionada ? 'text-white' : 'text-gray-800'
                            }`}
                          >
                            Nova versão lançada!
                          </p>
                          {v.destaque && (
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                selecionada ? 'bg-emerald-400' : 'bg-blue-600'
                              }`}
                            />
                          )}
                        </div>
                        <p
                          className={`text-[11px] truncate ${
                            selecionada ? 'text-gray-300' : 'text-gray-500'
                          }`}
                        >
                          Versão: {v.versao}
                        </p>
                        <p className="text-[10px] mt-0.5 text-gray-400">{v.dataHora}</p>
                      </div>
                    </div>

                    <svg
                      className="w-4 h-4 shrink-0 text-gray-300"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                );
              })}
            </div>
          </div>

          {/* COLUNA DIREITA: DETALHES DO QUE MUDOU */}
          <div className="flex-1 bg-gray-50/70 p-4 sm:p-6 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-bold text-gray-900 text-base">
                  O que há de novo por aqui?
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Novas funcionalidades e melhorias da versão{' '}
                  <strong>{dadosVersao.versao}</strong>:
                </p>
              </div>
              <span className="text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full">
                {dadosVersao.itens.length}{' '}
                {dadosVersao.itens.length === 1 ? 'atualização' : 'atualizações'}
              </span>
            </div>

            <div className="space-y-3">
              {dadosVersao.itens.map((item) => {
                const abertoDetalhe = Boolean(expandidos[item.id]);
                return (
                  <div
                    key={item.id}
                    className="bg-white p-4 rounded-xl border border-gray-200/90 shadow-2xs space-y-2 transition-colors hover:border-gray-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2 min-w-0">
                        <svg
                          className="w-4 h-4 text-blue-600 shrink-0 mt-0.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <h4 className="font-bold text-gray-800 text-xs sm:text-sm leading-snug">
                          {item.titulo}
                        </h4>
                      </div>

                      {item.detalhes && (
                        <button
                          type="button"
                          onClick={() => alternarDetalhe(item.id)}
                          className="text-[11px] font-semibold text-gray-400 hover:text-blue-600 shrink-0 inline-flex items-center gap-1 transition-colors"
                        >
                          <span>{abertoDetalhe ? 'Ver menos' : 'Ver mais'}</span>
                          <svg
                            className={`w-3 h-3 transition-transform ${
                              abertoDetalhe ? 'rotate-180' : ''
                            }`}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-gray-600 leading-relaxed pl-6">
                      {item.resumo}
                    </p>

                    {item.detalhes && abertoDetalhe && (
                      <div className="ml-6 mt-2 p-3 bg-blue-50/60 border border-blue-100 rounded-lg text-xs text-blue-900 leading-relaxed animate-in fade-in">
                        {item.detalhes}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RODAPÉ COM "LI E CONCORDO" + BOTÕES */}
        <div className="px-5 py-3.5 border-t border-gray-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          {jaConfirmado && vendoVersaoAtual ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
              ✓ Leitura da versão {VERSAO_ATUAL_SISTEMA} já confirmada neste aparelho
            </span>
          ) : (
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={cienteMarcado}
                onChange={(e) => setCienteMarcado(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
              />
              <span className="text-xs font-semibold text-gray-700">
                Li e estou ciente das alterações da versão{' '}
                <strong>{VERSAO_ATUAL_SISTEMA}</strong>
              </span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onLembrarDepois}
              className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {jaConfirmado ? 'Fechar' : 'Lembrar depois'}
            </button>

            {!jaConfirmado && (
              <button
                type="button"
                disabled={!cienteMarcado}
                onClick={onConfirmarLeitura}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Confirmar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}