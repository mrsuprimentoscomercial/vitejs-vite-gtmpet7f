import React, { useState, useRef, useEffect } from 'react';
import { useNotificacao } from './Notificacao';
import { ModalDocumentoFicha, TERMOS_TEXTO, type DadosDocumento } from './DocumentoFicha';
import type { DadosFichaImportada } from './importarFichaPdf';

interface FichaProps {
  nomeInicial?: string;
  telefoneInicial?: string;
  estudioPadrao?: string;
  dadosImportados?: DadosFichaImportada | null;
  onSalvarConcluir?: (dadosCliente: any) => void | Promise<void>;
  onCancelar?: () => void;
}

export const PERGUNTAS_SAUDE = [
  { id: 1, texto: 'É portador de Diabetes? Fez hemograma a menos de um ano?' },
  { id: 2, texto: 'Faz uso de medicamentos ou cirurgia a menos de 6 meses?' },
  { id: 3, texto: 'Pressão Arterial? É Epilético?' },
  { id: 4, texto: 'Teve hepatite, anemia ou é hemofílico?' },
  { id: 5, texto: 'Possui Alergia? Qual?' },
  { id: 6, texto: 'Portador de doenças transmissíveis?' },
  { id: 7, texto: 'Fez hemograma completo há menos de um ano?' },
  { id: 8, texto: 'Já teve cicatrização por quelóide?' },
  { id: 11, texto: 'Autoriza a divulgação da imagem em nossa rede social?' },
  { id: 12, texto: 'Como soube do evento? (Participação em Flash Day / Evento)' },
];

const OPCOES_COMO_CONHECEU = [
  'Instagram',
  'Indicação de amigo',
  'Google / Maps',
  'Passando na frente',
  'Evento / Flash Day',
];
const OPCOES_PROFISSIONAL = ['Baiers (Artista Principal)', 'Convidado / Guest'];
const OPCOES_REGIAO = [
  'Braço / Antebraço',
  'Perna / Coxa / Panturrilha',
  'Costas / Ombro',
  'Peito / Costela',
  'Mão / Pescoço / Rosto',
  'Outra região',
];

const INPUT_CLASS =
  'w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm';

const criarEstadoInicial = (
  imp: DadosFichaImportada | null,
  nomeInicial: string,
  telefoneInicial: string,
  estudioPadrao: string
) => ({
  estudio: imp?.estudio || estudioPadrao,
  nome: imp?.nome || nomeInicial,
  cpf: imp?.cpf || '',
  rg: imp?.rg || '',
  nascimento: imp?.nascimento || '',
  sexo: imp?.sexo || '',
  whatsapp: imp?.whatsapp || telefoneInicial,
  email: imp?.email || '',
  cep: imp?.cep || '',
  endereco: imp?.endereco || '',
  bairro: imp?.bairro || '',
  cidade: imp?.cidade || '',
  uf: imp?.uf || '',
  tipoSanguineo: imp?.tipoSanguineo || 'Não sei / não informar',
  comoConheceu: imp?.comoConheceu || '',
  profissional: imp?.profissional || 'Baiers (Artista Principal)',
  servico: imp?.servico || 'Tatuagem',
  descricaoProcedimento: imp?.descricaoProcedimento || '',
  regiaoCorpo: imp?.regiaoCorpo || '',
});

export default function FichaAnamneseForm({
  nomeInicial = '',
  telefoneInicial = '',
  estudioPadrao = 'Baiersart',
  dadosImportados = null,
  onSalvarConcluir,
  onCancelar,
}: FichaProps) {
  const { aviso } = useNotificacao();
  const [form, setForm] = useState(() =>
    criarEstadoInicial(dadosImportados, nomeInicial, telefoneInicial, estudioPadrao)
  );
  const atualizarCampo = <K extends keyof typeof form>(campo: K, valor: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [campo]: valor }));

  const [respostasSaude, setRespostasSaude] = useState<{
    [id: number]: { resposta: 'Sim' | 'Não' | ''; obs: string };
  }>(dadosImportados?.respostasSaude || {});

  const [salvando, setSalvando] = useState(false);
  const [mostrarDocumento, setMostrarDocumento] = useState(false);
  const [aceiteVerdadeiro, setAceiteVerdadeiro] = useState(Boolean(dadosImportados));
  const [aceiteLGPD, setAceiteLGPD] = useState(Boolean(dadosImportados));
  const [usarAssinaturaManual, setUsarAssinaturaManual] = useState(false);
  const [assinaturaDataUrl, setAssinaturaDataUrl] = useState<string | null>(
    dadosImportados?.assinaturaImg || null
  );
  const [assinaturaTipoImportada, setAssinaturaTipoImportada] = useState<string | null>(
    dadosImportados?.assinaturaTipo || null
  );
  const [desenhando, setDesenhando] = useState(false);
  const [fotoCliente, setFotoCliente] = useState<string | null>(null);
  const [docFrente, setDocFrente] = useState<string | null>(null);
  const [docVerso, setDocVerso] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!dadosImportados) return;
    setForm((prev) => ({
      ...prev,
      ...Object.fromEntries(
        Object.entries(criarEstadoInicial(dadosImportados, nomeInicial, telefoneInicial, estudioPadrao))
          .filter(([, v]) => Boolean(v))
      ),
    }));
    setRespostasSaude(dadosImportados.respostasSaude || {});
    setAceiteVerdadeiro(true);
    setAceiteLGPD(true);
    setUsarAssinaturaManual(false);
    setAssinaturaDataUrl(dadosImportados.assinaturaImg || null);
    setAssinaturaTipoImportada(dadosImportados.assinaturaTipo || null);
  }, [dadosImportados, estudioPadrao, nomeInicial, telefoneInicial]);

  const buscarCep = async (valorCep: string) => {
    const limpo = valorCep.replace(/\D/g, '');
    atualizarCampo('cep', valorCep);
    if (limpo.length !== 8) return;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setForm((prev) => ({
          ...prev,
          endereco: data.logradouro || prev.endereco,
          bairro: data.bairro || prev.bairro,
          cidade: data.localidade || prev.cidade,
          uf: data.uf || prev.uf,
        }));
      }
    } catch {
      // Falha silenciosa de rede no autopreenchimento de CEP
    }
  };

  const lerArquivo = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setter(reader.result as string);
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!usarAssinaturaManual || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 500 * dpr;
    canvas.height = 160 * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  }, [usarAssinaturaManual]);

  const obterPosicao = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const ponto = 'touches' in e ? e.touches[0] : e;
    return {
      x: (ponto.clientX - rect.left) * (500 / rect.width),
      y: (ponto.clientY - rect.top) * (160 / rect.height),
    };
  };

  const iniciarTraco = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = obterPosicao(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDesenhando(true);
  };

  const moverTraco = (e: React.MouseEvent | React.TouchEvent) => {
    if (!desenhando || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const { x, y } = obterPosicao(e, canvasRef.current);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finalizarTraco = () => {
    if (!desenhando) return;
    setDesenhando(false);
    if (canvasRef.current) {
      setAssinaturaDataUrl(canvasRef.current.toDataURL('image/png'));
      setAssinaturaTipoImportada(null);
    }
  };

  const limparAssinatura = () => {
    canvasRef.current?.getContext('2d')?.clearRect(0, 0, 500, 160);
    setAssinaturaDataUrl(null);
  };

  const resolverTipoAssinatura = () => {
    if (usarAssinaturaManual && assinaturaDataUrl) return 'Assinado à mão digitalmente';
    return assinaturaTipoImportada || 'Aceite Eletrônico Validado';
  };

  const cidadeFormatada =
    form.cidade && form.uf ? `${form.cidade}/${form.uf}` : form.cidade || 'Não informada';

  const montarDadosDocumento = (): DadosDocumento => ({
    estudio: form.estudio,
    nome: form.nome.trim(),
    cpf: form.cpf.trim(),
    rg: form.rg.trim(),
    nascimento: form.nascimento,
    sexo: form.sexo,
    whatsapp: form.whatsapp.trim(),
    email: form.email.trim(),
    enderecoCompleto: form.endereco
      ? `${form.endereco}, ${form.bairro || '-'} - ${cidadeFormatada} (CEP: ${form.cep || '-'})`
      : cidadeFormatada,
    tipoSanguineo: form.tipoSanguineo,
    comoConheceu: form.comoConheceu,
    profissional: form.profissional,
    servico: form.servico,
    regiaoCorpo: form.regiaoCorpo,
    descricaoProcedimento: form.descricaoProcedimento.trim(),
    respostas: PERGUNTAS_SAUDE.map((p) => ({
      id: p.id,
      texto: p.texto,
      resposta: respostasSaude[p.id]?.resposta || 'Não respondida',
      obs: respostasSaude[p.id]?.obs || '',
    })),
    assinaturaTipo: resolverTipoAssinatura(),
    assinaturaImg: assinaturaDataUrl,
  });

  const validarEConcluir = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !form.nome.trim() ||
      !form.cpf.trim() ||
      !form.nascimento ||
      !form.sexo ||
      !form.whatsapp.trim() ||
      !form.profissional ||
      !form.servico
    ) {
      aviso('Preencha todos os campos pessoais e de procedimento marcados com *.', 'aviso');
      return;
    }

    if (PERGUNTAS_SAUDE.some((p) => !respostasSaude[p.id]?.resposta)) {
      aviso('Responda SIM ou NÃO para todas as perguntas da Avaliação de Saúde.', 'aviso');
      return;
    }

    if (!aceiteVerdadeiro || !aceiteLGPD) {
      aviso('Marque as duas caixas de Consentimento obrigatório.', 'aviso');
      return;
    }

    if (!onSalvarConcluir) return;

    setSalvando(true);
    try {
      const respostasResumo = PERGUNTAS_SAUDE.map((p) => ({
        pergunta: `${p.id}. ${p.texto}`,
        resposta: (respostasSaude[p.id]?.resposta || 'Não') as 'Sim' | 'Não',
        obs: respostasSaude[p.id]?.obs || '',
      }));

      const alertasSaude = PERGUNTAS_SAUDE.filter(
        (p) => p.id <= 8 && respostasSaude[p.id]?.resposta === 'Sim'
      ).map((p) => {
        const obs = respostasSaude[p.id]?.obs;
        return obs ? `${p.texto} (${obs})` : p.texto;
      });

      await onSalvarConcluir({
        id: Date.now(),
        nome: form.nome.trim(),
        cpf: form.cpf.trim(),
        rg: form.rg.trim(),
        nascimento: form.nascimento,
        sexo: form.sexo,
        telefone: form.whatsapp.trim(),
        email: form.email.trim(),
        instagram: '',
        cep: form.cep.trim(),
        endereco: form.endereco.trim(),
        bairro: form.bairro.trim(),
        cidade: cidadeFormatada,
        tipoSanguineo: form.tipoSanguineo,
        comoConheceu: form.comoConheceu,
        estudio: form.estudio,
        profissional: form.profissional,
        servico: form.servico,
        regiaoCorpo: form.regiaoCorpo,
        descricaoProcedimento: form.descricaoProcedimento.trim(),
        alertasSaude,
        respostasResumo,
        assinaturaTipo: resolverTipoAssinatura(),
        assinaturaImg: assinaturaDataUrl,
        fotoCliente,
        docFrente,
        docVerso,
      });
    } finally {
      setSalvando(false);
    }
  };

  const perguntasFaltantes = PERGUNTAS_SAUDE.filter((p) => !respostasSaude[p.id]?.resposta).length;

  return (
    <>
      <form onSubmit={validarEConcluir} className="space-y-8 text-left">
        {dadosImportados && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 space-y-1.5 animate-in fade-in">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-sm font-bold text-indigo-900">
                Ficha importada: {dadosImportados.arquivoNome}
              </p>
              <span className="text-[11px] font-bold bg-white text-indigo-700 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                {dadosImportados.camposPreenchidos} campos • {dadosImportados.perguntasPreenchidas}/
                {PERGUNTAS_SAUDE.length} perguntas lidas
              </span>
            </div>
            <p className="text-xs text-indigo-700 leading-relaxed">
              Os dados encontrados no PDF foram preenchidos abaixo. Confira
              {perguntasFaltantes > 0
                ? ` e complete as ${perguntasFaltantes} pergunta(s) de saúde em aberto`
                : ''}{' '}
              antes de clicar em <strong>Salvar Ficha de Anamnese</strong>.
            </p>
          </div>
        )}

        <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-blue-900 uppercase">Estúdio Responsável pelo Termo</p>
            <p className="text-xs text-blue-700">Define o nome jurídico no documento LGPD</p>
          </div>
          <div className="flex gap-2">
            {(['Baiersart', 'Red Fox'] as const).map((est) => (
              <button
                key={est}
                type="button"
                onClick={() => atualizarCampo('estudio', est)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors ${
                  form.estudio === est
                    ? est === 'Red Fox'
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-600 border-gray-300'
                }`}
              >
                {est}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-lg font-bold text-gray-800 border-b pb-2">Seus dados</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Nome completo <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.nome}
                onChange={(e) => atualizarCampo('nome', e.target.value)}
                className={INPUT_CLASS}
                placeholder="Nome completo"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                CPF <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.cpf}
                onChange={(e) => atualizarCampo('cpf', e.target.value)}
                className={INPUT_CLASS}
                placeholder="000.000.000-00"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">RG (opcional)</label>
              <input
                type="text"
                value={form.rg}
                onChange={(e) => atualizarCampo('rg', e.target.value)}
                className={INPUT_CLASS}
                placeholder="Só se tiver"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Data de nascimento <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={form.nascimento}
                onChange={(e) => atualizarCampo('nascimento', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Sexo <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={form.sexo}
                onChange={(e) => atualizarCampo('sexo', e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Selecione</option>
                <option value="Feminino">Feminino</option>
                <option value="Masculino">Masculino</option>
                <option value="Outro / Prefiro não dizer">Outro / Prefiro não dizer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                WhatsApp <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={form.whatsapp}
                onChange={(e) => atualizarCampo('whatsapp', e.target.value)}
                className={INPUT_CLASS}
                placeholder="DDD + número"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">E-mail</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => atualizarCampo('email', e.target.value)}
                className={INPUT_CLASS}
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">CEP</label>
              <input
                type="text"
                value={form.cep}
                onChange={(e) => buscarCep(e.target.value)}
                className={INPUT_CLASS}
                placeholder="00000-000"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Endereço</label>
              <input
                type="text"
                value={form.endereco}
                onChange={(e) => atualizarCampo('endereco', e.target.value)}
                className={INPUT_CLASS}
                placeholder="Rua, número"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Bairro</label>
              <input
                type="text"
                value={form.bairro}
                onChange={(e) => atualizarCampo('bairro', e.target.value)}
                className={INPUT_CLASS}
                placeholder="Bairro"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Cidade</label>
                <input
                  type="text"
                  value={form.cidade}
                  onChange={(e) => atualizarCampo('cidade', e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="Cidade"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">UF</label>
                <input
                  type="text"
                  maxLength={2}
                  value={form.uf}
                  onChange={(e) => atualizarCampo('uf', e.target.value.toUpperCase())}
                  className={`${INPUT_CLASS} text-center`}
                  placeholder="PR"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Tipo sanguíneo</label>
              <select
                value={form.tipoSanguineo}
                onChange={(e) => atualizarCampo('tipoSanguineo', e.target.value)}
                className={INPUT_CLASS}
              >
                {['Não sei / não informar', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Como nos conheceu?</label>
              <select
                value={form.comoConheceu}
                onChange={(e) => atualizarCampo('comoConheceu', e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Selecione</option>
                {OPCOES_COMO_CONHECEU.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
                {form.comoConheceu && !OPCOES_COMO_CONHECEU.includes(form.comoConheceu) && (
                  <option value={form.comoConheceu}>{form.comoConheceu}</option>
                )}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Anexar sua foto (opcional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => lerArquivo(e, setFotoCliente)}
                className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {fotoCliente && (
                <img
                  src={fotoCliente}
                  alt="Cliente"
                  className="mt-2 w-16 h-16 rounded-full object-cover border"
                />
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-gray-200">
          <h4 className="text-lg font-bold text-gray-800 border-b pb-2">Procedimento</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Profissional <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={form.profissional}
                onChange={(e) => atualizarCampo('profissional', e.target.value)}
                className={INPUT_CLASS}
              >
                {OPCOES_PROFISSIONAL.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
                {form.profissional && !OPCOES_PROFISSIONAL.includes(form.profissional) && (
                  <option value={form.profissional}>{form.profissional}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Serviço <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={form.servico}
                onChange={(e) => atualizarCampo('servico', e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="Tatuagem">Tatuagem</option>
                <option value="Retoque">Retoque</option>
                <option value="Piercing">Piercing</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Região do corpo</label>
              <select
                value={form.regiaoCorpo}
                onChange={(e) => atualizarCampo('regiaoCorpo', e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Selecione</option>
                {OPCOES_REGIAO.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
                {form.regiaoCorpo && !OPCOES_REGIAO.includes(form.regiaoCorpo) && (
                  <option value={form.regiaoCorpo}>{form.regiaoCorpo}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Descrição do procedimento
              </label>
              <input
                type="text"
                value={form.descricaoProcedimento}
                onChange={(e) => atualizarCampo('descricaoProcedimento', e.target.value)}
                className={INPUT_CLASS}
                placeholder="Ex: Floral Fineline 12cm"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-gray-200">
          <div>
            <h4 className="text-lg font-bold text-gray-800">Avaliação de saúde</h4>
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-2.5 rounded-lg mt-1">
              Responda todas as perguntas. Nenhuma vem marcada de propósito: as respostas fazem
              parte de um documento que você vai assinar, e precisam ser suas.
            </p>
          </div>

          <div className="space-y-4">
            {PERGUNTAS_SAUDE.map((pergunta) => {
              const atual = respostasSaude[pergunta.id] || { resposta: '', obs: '' };
              return (
                <div
                  key={pergunta.id}
                  className="p-4 border border-gray-200 rounded-xl bg-gray-50/50 space-y-3"
                >
                  <p className="font-semibold text-sm text-gray-800">
                    <span className="text-blue-600 font-bold mr-1.5">{pergunta.id}.</span>
                    {pergunta.texto} <span className="text-red-500">*</span>
                  </p>

                  <div className="flex gap-4">
                    {(['Sim', 'Não'] as const).map((opcao) => {
                      const ativo = atual.resposta === opcao;
                      const corAtiva =
                        opcao === 'Sim'
                          ? 'border-red-500 bg-red-50 text-red-700'
                          : 'border-green-600 bg-green-50 text-green-700';
                      return (
                        <label
                          key={opcao}
                          className={`flex-1 flex items-center justify-center gap-2 p-2.5 rounded-lg border-2 cursor-pointer font-bold text-sm transition-all ${
                            ativo ? corAtiva : 'border-gray-200 bg-white text-gray-600'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`pergunta_${pergunta.id}`}
                            checked={ativo}
                            onChange={() =>
                              setRespostasSaude((prev) => ({
                                ...prev,
                                [pergunta.id]: { ...atual, resposta: opcao },
                              }))
                            }
                            className={opcao === 'Sim' ? 'accent-red-600' : 'accent-green-600'}
                          />
                          {opcao}
                        </label>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={atual.obs}
                    onChange={(e) =>
                      setRespostasSaude((prev) => ({
                        ...prev,
                        [pergunta.id]: { ...atual, obs: e.target.value },
                      }))
                    }
                    placeholder={`Observações sobre a pergunta ${pergunta.id} (opcional)`}
                    className="w-full p-2.5 text-xs bg-white border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-gray-200">
          <h4 className="text-lg font-bold text-gray-800">Termos e condições</h4>
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-600 leading-relaxed max-h-44 overflow-y-auto">
            {TERMOS_TEXTO}
          </div>

          <h4 className="text-base font-bold text-gray-800 pt-2">Consentimento</h4>

          <label className="flex items-start gap-3 p-3.5 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
            <input
              type="checkbox"
              required
              checked={aceiteVerdadeiro}
              onChange={(e) => setAceiteVerdadeiro(e.target.checked)}
              className="mt-1 w-5 h-5 accent-blue-600 rounded"
            />
            <div className="text-xs">
              <p className="font-bold text-gray-800">
                Declaro que as informações acima são verdadeiras <span className="text-red-500">*</span>
              </p>
              <p className="text-gray-500 mt-0.5">
                Li os termos e respondi a avaliação de saúde com sinceridade.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3.5 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
            <input
              type="checkbox"
              required
              checked={aceiteLGPD}
              onChange={(e) => setAceiteLGPD(e.target.checked)}
              className="mt-1 w-5 h-5 accent-blue-600 rounded"
            />
            <div className="text-xs">
              <p className="font-bold text-gray-800">
                Autorizo o uso dos meus dados de saúde para este procedimento{' '}
                <span className="text-red-500">*</span>
              </p>
              <p className="text-gray-500 mt-0.5 leading-relaxed">
                <strong>
                  {form.estudio === 'Red Fox' ? 'The Red Fox Tattoo' : 'BaiersArt Tattoo Studio'}
                </strong>{' '}
                usará as respostas apenas para avaliar riscos do procedimento, executá-lo com
                segurança e cumprir obrigações sanitárias e legais.
              </p>
            </div>
          </label>

          {assinaturaDataUrl && !usarAssinaturaManual && (
            <div className="p-4 border border-emerald-200 rounded-xl bg-emerald-50/60 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-sm text-emerald-900">Assinatura extraída do PDF</p>
                  <p className="text-xs text-emerald-700">
                    {assinaturaTipoImportada || 'Recorte leve salvo na ficha virtual'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAssinaturaDataUrl(null);
                    setAssinaturaTipoImportada('Importado PDF • Aceite Eletrônico');
                  }}
                  className="text-xs font-bold text-red-600 bg-white border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                >
                  Remover recorte
                </button>
              </div>
              <div className="bg-white border border-emerald-200 rounded-lg p-3 inline-block">
                <img
                  src={assinaturaDataUrl}
                  alt="Assinatura extraída do PDF"
                  className="max-h-24 object-contain"
                />
              </div>
            </div>
          )}

          <div className="p-4 border border-gray-200 rounded-xl bg-gray-50/70 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={usarAssinaturaManual}
                onChange={(e) => setUsarAssinaturaManual(e.target.checked)}
                className="w-5 h-5 accent-blue-600 rounded"
              />
              <div>
                <p className="font-bold text-sm text-gray-800">Quero assinar à mão nesta tela</p>
                <p className="text-xs text-gray-500">
                  Sem assinatura manual, o documento é gerado como aceite eletrônico.
                </p>
              </div>
            </label>

            {usarAssinaturaManual && (
              <div className="space-y-2 pt-2">
                <div className="border-2 border-dashed border-blue-300 bg-white rounded-xl overflow-hidden touch-none">
                  <canvas
                    ref={canvasRef}
                    onMouseDown={iniciarTraco}
                    onMouseMove={moverTraco}
                    onMouseUp={finalizarTraco}
                    onMouseLeave={finalizarTraco}
                    onTouchStart={iniciarTraco}
                    onTouchMove={moverTraco}
                    onTouchEnd={finalizarTraco}
                    className="w-full h-36 cursor-crosshair block"
                  />
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400">Desenhe sua assinatura acima com o dedo ou mouse</span>
                  <button
                    type="button"
                    onClick={limparAssinatura}
                    className="text-red-600 font-bold hover:underline"
                  >
                    Limpar assinatura
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border border-gray-200 rounded-xl space-y-3">
            <div>
              <p className="font-bold text-sm text-gray-800">Foto do documento (opcional)</p>
              <p className="text-xs text-gray-500">Envie somente se o estúdio solicitar.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Frente do documento
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => lerArquivo(e, setDocFrente)}
                  className="w-full text-xs text-gray-500"
                />
                {docFrente && <span className="text-[11px] text-green-600 font-bold">✓ Frente anexada</span>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Verso do documento
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => lerArquivo(e, setDocVerso)}
                  className="w-full text-xs text-gray-500"
                />
                {docVerso && <span className="text-[11px] text-green-600 font-bold">✓ Verso anexado</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          {onCancelar && (
            <button
              type="button"
              onClick={onCancelar}
              className="py-4 px-5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 text-sm"
            >
              Cancelar
            </button>
          )}
          <button
            type="button"
            onClick={() => setMostrarDocumento(true)}
            className="py-4 px-5 bg-blue-50 text-blue-700 border border-blue-200 font-bold rounded-xl hover:bg-blue-100 text-sm transition-colors"
          >
            Visualizar Documento
          </button>
          <button
            type="submit"
            disabled={salvando}
            className="flex-1 bg-green-600 text-white text-base font-bold py-4 rounded-xl hover:bg-green-700 shadow-md transition-transform active:scale-95 disabled:opacity-50"
          >
            {salvando ? 'Salvando na nuvem...' : 'Salvar Ficha de Anamnese'}
          </button>
        </div>
      </form>

      {mostrarDocumento && (
        <ModalDocumentoFicha
          dados={montarDadosDocumento()}
          onFechar={() => setMostrarDocumento(false)}
        />
      )}
    </>
  );
}