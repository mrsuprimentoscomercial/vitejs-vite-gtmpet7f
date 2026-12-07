import React, { useState, useRef, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import type { DadosFichaImportada } from './importarFichaPdf';

interface FichaProps {
  nomeInicial?: string;
  telefoneInicial?: string;
  estudioPadrao?: 'Baiersart' | 'Red Fox';
  dadosImportados?: DadosFichaImportada | null;
  onSalvarConcluir?: (dadosCliente: any) => void | Promise<void>;
  onCancelar?: () => void;
}

// Sempre que remover ou adicionar uma pergunta aqui, o importador de PDF acompanha automaticamente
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
  { id: 12, texto: 'Como soube do evento? (Participação em Flash Day / Evento)' }
];

const OPCOES_COMO_CONHECEU = [
  'Instagram',
  'Indicação de amigo',
  'Google / Maps',
  'Passando na frente',
  'Evento / Flash Day'
];

const OPCOES_PROFISSIONAL = ['Baiers (Artista Principal)', 'Convidado / Guest'];

const OPCOES_REGIAO = [
  'Braço / Antebraço',
  'Perna / Coxa / Panturrilha',
  'Costas / Ombro',
  'Peito / Costela',
  'Mão / Pescoço / Rosto',
  'Outra região'
];

const TERMOS_TEXTO =
  'Eu abaixo assinado, autorizo e concordo com o serviço prestado, estando ciente dos cuidados recomendados pelo Técnico aplicador. Concordo e autorizo o uso dos equipamentos e produtos utilizados nas tatuagens ou piercings por mim contratados. Estou ciente que devo acompanhar o processo de cicatrização, mantendo higiene e cuidados diários. Retoque de tatuagem, sem ônus, até o prazo máximo de 90 dias corridos, contados a partir da realização do serviço, inclusive e somente na região onde o serviço tenha sido realizado e que não tenha sido submetido a exposição ao sol e nem se encontre em estado de bronzeamento. Quaisquer retoques não descritos no item acima, apenas serão realizados mediante pagamento do valor mínimo de serviço de tatuagem, conforme tabela em vigor na data do serviço a ser realizado. Estou ciente de que a tatuagem é um processo de pigmentação permanente da pele e que sua retirada requer métodos cirúrgicos ou abrasivos. Declaro para todos os fins que as informações contidas neste documento são verdadeiras e assumo na total responsabilidade do que divergências nestas declarações possam causar. No caso de menor, eu responsável, estou ciente e autorizo a aplicação de piercing ou tatuagem, assinando abaixo.';

const INPUT_CLASS =
  'w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm';

type DadosDocumento = {
  estudio: 'Baiersart' | 'Red Fox';
  nome: string;
  cpf: string;
  rg: string;
  nascimento: string;
  sexo: string;
  whatsapp: string;
  email: string;
  enderecoCompleto: string;
  tipoSanguineo: string;
  comoConheceu: string;
  profissional: string;
  servico: string;
  regiaoCorpo: string;
  descricaoProcedimento: string;
  respostas: { id: number; texto: string; resposta: string; obs: string }[];
  assinaturaTipo: string;
  assinaturaImg: string | null;
};

const gerarPDFEstilizado = (docDados: DadosDocumento) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const isRedFox = docDados.estudio === 'Red Fox';
  const corPrimaria: [number, number, number] = isRedFox ? [234, 88, 12] : [30, 58, 138];
  const nomeEstudio = isRedFox ? 'THE RED FOX TATTOO' : 'BAIERSART TATTOO STUDIO';

  doc.setFillColor(...corPrimaria);
  doc.rect(0, 0, 210, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(nomeEstudio, 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('FICHA DE ANAMNESE E TERMO DE CONSENTIMENTO (LGPD)', 14, 20);

  doc.setFontSize(8);
  doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, 14, 26);

  let y = 38;

  const tituloSecao = (titulo: string) => {
    if (y > 265) {
      doc.addPage();
      y = 18;
    }
    doc.setFillColor(243, 244, 246);
    doc.roundedRect(14, y - 5, 182, 8, 1.5, 1.5, 'F');
    doc.setTextColor(...corPrimaria);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(titulo, 17, y + 0.5);
    doc.setTextColor(31, 41, 55);
    y += 8;
  };

  tituloSecao('1. IDENTIFICAÇÃO DO CLIENTE');
  doc.setFontSize(9);

  const linhaDupla = (l1: string, v1: string, l2: string, v2: string) => {
    doc.setFont('helvetica', 'bold');
    doc.text(l1, 16, y);
    doc.setFont('helvetica', 'normal');
    doc.text(v1 || '-', 42, y);

    doc.setFont('helvetica', 'bold');
    doc.text(l2, 112, y);
    doc.setFont('helvetica', 'normal');
    doc.text(v2 || '-', 142, y);
    y += 5.5;
  };

  linhaDupla('Nome:', docDados.nome, 'CPF:', docDados.cpf);
  linhaDupla('Nascimento:', docDados.nascimento, 'RG:', docDados.rg);
  linhaDupla('WhatsApp:', docDados.whatsapp, 'Sexo:', docDados.sexo);
  linhaDupla('E-mail:', docDados.email, 'Tipo Sang.:', docDados.tipoSanguineo);

  doc.setFont('helvetica', 'bold');
  doc.text('Endereço:', 16, y);
  doc.setFont('helvetica', 'normal');
  const endLinhas = doc.splitTextToSize(docDados.enderecoCompleto || '-', 150);
  doc.text(endLinhas, 42, y);
  y += endLinhas.length * 4.5 + 4;

  tituloSecao('2. DADOS DO PROCEDIMENTO');
  linhaDupla('Profissional:', docDados.profissional, 'Serviço:', docDados.servico);
  linhaDupla('Região:', docDados.regiaoCorpo, 'Descrição:', docDados.descricaoProcedimento);
  y += 2;

  tituloSecao('3. AVALIAÇÃO DE SAÚDE');
  docDados.respostas.forEach((item, idx) => {
    const obsTexto = item.obs ? ` — Obs: ${item.obs}` : '';
    const linhasPergunta = doc.splitTextToSize(`${item.id}. ${item.texto}${obsTexto}`, 152);
    const alturaLinha = Math.max(6.5, linhasPergunta.length * 4.2 + 2);

    if (y + alturaLinha > 275) {
      doc.addPage();
      y = 18;
    }

    if (idx % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(14, y - 4, 182, alturaLinha, 'F');
    }

    doc.setTextColor(31, 41, 55);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(linhasPergunta, 16, y);

    const resp = (item.resposta || 'N/R').toUpperCase();
    const isSim = resp === 'SIM';
    doc.setFillColor(isSim ? 254 : 220, isSim ? 226 : 252, isSim ? 226 : 231);
    doc.roundedRect(174, y - 3.5, 20, 5.2, 1.5, 1.5, 'F');
    doc.setTextColor(isSim ? 185 : 21, isSim ? 28 : 128, isSim ? 28 : 61);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(resp, 184, y, { align: 'center' });

    y += alturaLinha;
  });

  y += 4;

  tituloSecao('4. TERMO DE RESPONSABILIDADE E ASSINATURA');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(75, 85, 99);
  const termosLinhas = doc.splitTextToSize(TERMOS_TEXTO, 178);
  if (y + termosLinhas.length * 3.5 + 32 > 282) {
    doc.addPage();
    y = 18;
  }
  doc.text(termosLinhas, 16, y);
  y += termosLinhas.length * 3.4 + 6;

  doc.setDrawColor(209, 213, 219);
  doc.roundedRect(14, y, 182, 28, 2, 2);

  if (docDados.assinaturaImg) {
    const formatoImg = docDados.assinaturaImg.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
    doc.addImage(docDados.assinaturaImg, formatoImg, 72, y + 2, 66, 17);
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text(docDados.assinaturaTipo, 105, y + 12, { align: 'center' });
  }

  doc.setDrawColor(156, 163, 175);
  doc.line(55, y + 20, 155, y + 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(31, 41, 55);
  doc.text(docDados.nome || 'Assinatura do Cliente', 105, y + 24.5, { align: 'center' });

  const nomeArquivo = (docDados.nome || 'Cliente').trim().replace(/\s+/g, '_');
  doc.save(`Ficha_Anamnese_${nomeArquivo}.pdf`);
};

export default function FichaAnamneseForm({
  nomeInicial = '',
  telefoneInicial = '',
  estudioPadrao = 'Baiersart',
  dadosImportados = null,
  onSalvarConcluir,
  onCancelar
}: FichaProps) {
  const [estudio, setEstudio] = useState<'Baiersart' | 'Red Fox'>(
    dadosImportados?.estudio || estudioPadrao
  );
  const [salvando, setSalvando] = useState(false);
  const [mostrarDocumento, setMostrarDocumento] = useState(false);

  const [nome, setNome] = useState(dadosImportados?.nome || nomeInicial);
  const [cpf, setCpf] = useState(dadosImportados?.cpf || '');
  const [rg, setRg] = useState(dadosImportados?.rg || '');
  const [nascimento, setNascimento] = useState(dadosImportados?.nascimento || '');
  const [sexo, setSexo] = useState(dadosImportados?.sexo || '');
  const [whatsapp, setWhatsapp] = useState(dadosImportados?.whatsapp || telefoneInicial);
  const [email, setEmail] = useState(dadosImportados?.email || '');
  const [cep, setCep] = useState(dadosImportados?.cep || '');
  const [endereco, setEndereco] = useState(dadosImportados?.endereco || '');
  const [bairro, setBairro] = useState(dadosImportados?.bairro || '');
  const [cidade, setCidade] = useState(dadosImportados?.cidade || '');
  const [uf, setUf] = useState(dadosImportados?.uf || '');
  const [tipoSanguineo, setTipoSanguineo] = useState(
    dadosImportados?.tipoSanguineo || 'Não sei / não informar'
  );
  const [comoConheceu, setComoConheceu] = useState(dadosImportados?.comoConheceu || '');
  const [fotoCliente, setFotoCliente] = useState<string | null>(null);

  const [profissional, setProfissional] = useState(
    dadosImportados?.profissional || 'Baiers (Artista Principal)'
  );
  const [servico, setServico] = useState(dadosImportados?.servico || 'Tatuagem');
  const [descricaoProcedimento, setDescricaoProcedimento] = useState(
    dadosImportados?.descricaoProcedimento || ''
  );
  const [regiaoCorpo, setRegiaoCorpo] = useState(dadosImportados?.regiaoCorpo || '');

  const [respostasSaude, setRespostasSaude] = useState<{
    [id: number]: { resposta: 'Sim' | 'Não' | ''; obs: string };
  }>(dadosImportados?.respostasSaude || {});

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

  const [docFrente, setDocFrente] = useState<string | null>(null);
  const [docVerso, setDocVerso] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Atualiza campos caso um PDF novo seja importado com o formulário já montado
  useEffect(() => {
    if (!dadosImportados) return;
    setEstudio(dadosImportados.estudio || estudioPadrao);
    if (dadosImportados.nome) setNome(dadosImportados.nome);
    if (dadosImportados.cpf) setCpf(dadosImportados.cpf);
    if (dadosImportados.rg) setRg(dadosImportados.rg);
    if (dadosImportados.nascimento) setNascimento(dadosImportados.nascimento);
    if (dadosImportados.sexo) setSexo(dadosImportados.sexo);
    if (dadosImportados.whatsapp) setWhatsapp(dadosImportados.whatsapp);
    if (dadosImportados.email) setEmail(dadosImportados.email);
    if (dadosImportados.cep) setCep(dadosImportados.cep);
    if (dadosImportados.endereco) setEndereco(dadosImportados.endereco);
    if (dadosImportados.bairro) setBairro(dadosImportados.bairro);
    if (dadosImportados.cidade) setCidade(dadosImportados.cidade);
    if (dadosImportados.uf) setUf(dadosImportados.uf);
    if (dadosImportados.tipoSanguineo) setTipoSanguineo(dadosImportados.tipoSanguineo);
    if (dadosImportados.comoConheceu) setComoConheceu(dadosImportados.comoConheceu);
    if (dadosImportados.profissional) setProfissional(dadosImportados.profissional);
    if (dadosImportados.servico) setServico(dadosImportados.servico);
    if (dadosImportados.regiaoCorpo) setRegiaoCorpo(dadosImportados.regiaoCorpo);
    if (dadosImportados.descricaoProcedimento) {
      setDescricaoProcedimento(dadosImportados.descricaoProcedimento);
    }
    setRespostasSaude(dadosImportados.respostasSaude || {});
    setAceiteVerdadeiro(true);
    setAceiteLGPD(true);
    setUsarAssinaturaManual(false);
    setAssinaturaDataUrl(dadosImportados.assinaturaImg || null);
    setAssinaturaTipoImportada(dadosImportados.assinaturaTipo || null);
  }, [dadosImportados, estudioPadrao]);

  const buscarCep = async (valorCep: string) => {
    const limpo = valorCep.replace(/\D/g, '');
    setCep(valorCep);
    if (limpo.length === 8) {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
        const data = await res.json();
        if (!data.erro) {
          setEndereco(data.logradouro || '');
          setBairro(data.bairro || '');
          setCidade(data.localidade || '');
          setUf(data.uf || '');
        }
      } catch {}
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
    const width = 500;
    const height = 160;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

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
    const scaleX = 500 / rect.width;
    const scaleY = 160 / rect.height;
    const ponto = 'touches' in e ? e.touches[0] : e;
    return {
      x: (ponto.clientX - rect.left) * scaleX,
      y: (ponto.clientY - rect.top) * scaleY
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
    if (!desenhando) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = obterPosicao(e, canvas);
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
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, 500, 160);
    }
    setAssinaturaDataUrl(null);
  };

  const resolverTipoAssinatura = () => {
    if (usarAssinaturaManual && assinaturaDataUrl) {
      return 'Assinado à mão digitalmente';
    }
    if (assinaturaTipoImportada) {
      return assinaturaTipoImportada;
    }
    return 'Aceite Eletrônico Validado';
  };

  const montarDadosDocumento = (): DadosDocumento => {
    const cidadeUf = cidade && uf ? `${cidade}/${uf}` : cidade || 'Não informada';
    const enderecoCompleto = endereco
      ? `${endereco}, ${bairro || '-'} - ${cidadeUf} (CEP: ${cep || '-'})`
      : cidadeUf;

    return {
      estudio,
      nome: nome.trim(),
      cpf: cpf.trim(),
      rg: rg.trim(),
      nascimento,
      sexo,
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      enderecoCompleto,
      tipoSanguineo,
      comoConheceu,
      profissional,
      servico,
      regiaoCorpo,
      descricaoProcedimento: descricaoProcedimento.trim(),
      respostas: PERGUNTAS_SAUDE.map((p) => ({
        id: p.id,
        texto: p.texto,
        resposta: respostasSaude[p.id]?.resposta || 'Não respondida',
        obs: respostasSaude[p.id]?.obs || ''
      })),
      assinaturaTipo: resolverTipoAssinatura(),
      assinaturaImg: assinaturaDataUrl
    };
  };

  const validarEConcluir = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !nome.trim() ||
      !cpf.trim() ||
      !nascimento ||
      !sexo ||
      !whatsapp.trim() ||
      !profissional ||
      !servico
    ) {
      alert('Por favor, preencha todos os campos pessoais e de procedimento marcados com *.');
      return;
    }

    const faltouPergunta = PERGUNTAS_SAUDE.some((p) => !respostasSaude[p.id]?.resposta);
    if (faltouPergunta) {
      alert('Responda SIM ou NÃO para todas as perguntas da Avaliação de Saúde antes de concluir.');
      return;
    }

    if (!aceiteVerdadeiro || !aceiteLGPD) {
      alert('Você precisa marcar as duas caixas de Consentimento obrigatório.');
      return;
    }

    if (onSalvarConcluir) {
      setSalvando(true);

      const listaRespostasCompletas = PERGUNTAS_SAUDE.map((p) => ({
        pergunta: `${p.id}. ${p.texto}`,
        resposta: (respostasSaude[p.id]?.resposta || 'Não') as 'Sim' | 'Não',
        obs: respostasSaude[p.id]?.obs || ''
      }));

      const alertasDetectados = PERGUNTAS_SAUDE.filter(
        (p) => p.id <= 8 && respostasSaude[p.id]?.resposta === 'Sim'
      ).map((p) => {
        const obs = respostasSaude[p.id]?.obs;
        return obs ? `${p.texto} (${obs})` : p.texto;
      });

      await onSalvarConcluir({
        id: Date.now(),
        nome: nome.trim(),
        cpf: cpf.trim(),
        rg: rg.trim(),
        nascimento,
        sexo,
        telefone: whatsapp.trim(),
        email: email.trim(),
        instagram: '',
        cep: cep.trim(),
        endereco: endereco.trim(),
        bairro: bairro.trim(),
        cidade: cidade && uf ? `${cidade}/${uf}` : cidade || 'Não informada',
        tipoSanguineo,
        comoConheceu,
        estudio,
        profissional,
        servico,
        regiaoCorpo,
        descricaoProcedimento: descricaoProcedimento.trim(),
        alertasSaude: alertasDetectados,
        respostasResumo: listaRespostasCompletas,
        assinaturaTipo: resolverTipoAssinatura(),
        assinaturaImg: assinaturaDataUrl
      });

      setSalvando(false);
    }
  };

  const docAtual = mostrarDocumento ? montarDadosDocumento() : null;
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
              Os dados encontrados no PDF foram preenchidos automaticamente abaixo. Confira se está
              tudo certo
              {perguntasFaltantes > 0
                ? ` e complete as ${perguntasFaltantes} pergunta(s) de saúde em aberto`
                : ''}{' '}
              antes de clicar em <strong>Salvar Ficha de Anamnese</strong>.
            </p>
          </div>
        )}

        <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-blue-900 uppercase">
              Estúdio Responsável pelo Termo
            </p>
            <p className="text-xs text-blue-700">Define o nome jurídico no documento LGPD</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEstudio('Baiersart')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors ${
                estudio === 'Baiersart'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-600 border-gray-300'
              }`}
            >
              Baiersart
            </button>
            <button
              type="button"
              onClick={() => setEstudio('Red Fox')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors ${
                estudio === 'Red Fox'
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-white text-gray-600 border-gray-300'
              }`}
            >
              Red Fox
            </button>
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
                value={nome}
                onChange={(e) => setNome(e.target.value)}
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
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                className={INPUT_CLASS}
                placeholder="000.000.000-00"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">RG (opcional)</label>
              <input
                type="text"
                value={rg}
                onChange={(e) => setRg(e.target.value)}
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
                value={nascimento}
                onChange={(e) => setNascimento(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Sexo <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={sexo}
                onChange={(e) => setSexo(e.target.value)}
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
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className={INPUT_CLASS}
                placeholder="DDD + número"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT_CLASS}
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">CEP</label>
              <input
                type="text"
                value={cep}
                onChange={(e) => buscarCep(e.target.value)}
                className={INPUT_CLASS}
                placeholder="00000-000"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Endereço</label>
              <input
                type="text"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                className={INPUT_CLASS}
                placeholder="Rua, número"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Bairro</label>
              <input
                type="text"
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                className={INPUT_CLASS}
                placeholder="Bairro"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Cidade</label>
                <input
                  type="text"
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="Cidade"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">UF</label>
                <input
                  type="text"
                  maxLength={2}
                  value={uf}
                  onChange={(e) => setUf(e.target.value.toUpperCase())}
                  className={`${INPUT_CLASS} text-center`}
                  placeholder="PR"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Tipo sanguíneo</label>
              <select
                value={tipoSanguineo}
                onChange={(e) => setTipoSanguineo(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="Não sei / não informar">Não sei / não informar</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Como nos conheceu?
              </label>
              <select
                value={comoConheceu}
                onChange={(e) => setComoConheceu(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Selecione</option>
                {OPCOES_COMO_CONHECEU.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
                {comoConheceu && !OPCOES_COMO_CONHECEU.includes(comoConheceu) && (
                  <option value={comoConheceu}>{comoConheceu}</option>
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
                value={profissional}
                onChange={(e) => setProfissional(e.target.value)}
                className={INPUT_CLASS}
              >
                {OPCOES_PROFISSIONAL.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
                {profissional && !OPCOES_PROFISSIONAL.includes(profissional) && (
                  <option value={profissional}>{profissional}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Serviço <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={servico}
                onChange={(e) => setServico(e.target.value)}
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
                value={regiaoCorpo}
                onChange={(e) => setRegiaoCorpo(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Selecione</option>
                {OPCOES_REGIAO.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
                {regiaoCorpo && !OPCOES_REGIAO.includes(regiaoCorpo) && (
                  <option value={regiaoCorpo}>{regiaoCorpo}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Descrição do procedimento
              </label>
              <input
                type="text"
                value={descricaoProcedimento}
                onChange={(e) => setDescricaoProcedimento(e.target.value)}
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
                    <label
                      className={`flex-1 flex items-center justify-center gap-2 p-2.5 rounded-lg border-2 cursor-pointer font-bold text-sm transition-all ${
                        atual.resposta === 'Sim'
                          ? 'border-red-500 bg-red-50 text-red-700'
                          : 'border-gray-200 bg-white text-gray-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`pergunta_${pergunta.id}`}
                        checked={atual.resposta === 'Sim'}
                        onChange={() =>
                          setRespostasSaude((prev) => ({
                            ...prev,
                            [pergunta.id]: { ...atual, resposta: 'Sim' }
                          }))
                        }
                        className="accent-red-600"
                      />
                      Sim
                    </label>

                    <label
                      className={`flex-1 flex items-center justify-center gap-2 p-2.5 rounded-lg border-2 cursor-pointer font-bold text-sm transition-all ${
                        atual.resposta === 'Não'
                          ? 'border-green-600 bg-green-50 text-green-700'
                          : 'border-gray-200 bg-white text-gray-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`pergunta_${pergunta.id}`}
                        checked={atual.resposta === 'Não'}
                        onChange={() =>
                          setRespostasSaude((prev) => ({
                            ...prev,
                            [pergunta.id]: { ...atual, resposta: 'Não' }
                          }))
                        }
                        className="accent-green-600"
                      />
                      Não
                    </label>
                  </div>

                  <input
                    type="text"
                    value={atual.obs}
                    onChange={(e) =>
                      setRespostasSaude((prev) => ({
                        ...prev,
                        [pergunta.id]: { ...atual, obs: e.target.value }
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
                Declaro que as informações acima são verdadeiras{' '}
                <span className="text-red-500">*</span>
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
                  {estudio === 'Red Fox' ? 'The Red Fox Tattoo' : 'BaiersArt Tattoo Studio'}
                </strong>{' '}
                vai usar as respostas desta ficha apenas para avaliar riscos do procedimento,
                executá-lo com segurança e cumprir obrigações sanitárias e legais. Os dados ficam
                guardados enquanto durar essa obrigação e não são vendidos nem usados para
                publicidade. Você pode pedir acesso, correção ou exclusão a qualquer momento pelos
                contatos do estúdio.
              </p>
            </div>
          </label>

          {/* PRÉVIA DA ASSINATURA EXTRAÍDA DO PDF */}
          {assinaturaDataUrl && !usarAssinaturaManual && (
            <div className="p-4 border border-emerald-200 rounded-xl bg-emerald-50/60 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-sm text-emerald-900">
                    Assinatura extraída do PDF
                  </p>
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
                  Sem a assinatura o documento é gerado como aceite eletrônico e sai marcado assim.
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
                  <span className="text-gray-400">
                    Desenhe sua assinatura acima com o dedo ou mouse
                  </span>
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
              <p className="text-xs text-gray-500">
                Não é obrigatório. Envie a foto do documento só se o estúdio pedir. Você pode
                concluir a ficha sem ela.
              </p>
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
                {docFrente && (
                  <span className="text-[11px] text-green-600 font-bold">✓ Frente anexada</span>
                )}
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
                {docVerso && (
                  <span className="text-[11px] text-green-600 font-bold">✓ Verso anexado</span>
                )}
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

      {mostrarDocumento && docAtual && (
        <div
          onClick={() => setMostrarDocumento(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-gray-100 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
          >
            <div className="bg-white px-5 py-3.5 border-b border-gray-200 flex justify-between items-center shrink-0">
              <span className="text-sm font-bold text-gray-800">
                Prévia do Documento Oficial
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => gerarPDFEstilizado(docAtual)}
                  className="bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-blue-700 shadow-xs"
                >
                  Baixar PDF Estilizado
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarDocumento(false)}
                  className="text-gray-400 hover:text-gray-700 font-bold px-2 py-1"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto">
              <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden text-left">
                <div
                  className={`px-6 py-5 text-white ${
                    docAtual.estudio === 'Red Fox' ? 'bg-orange-600' : 'bg-blue-900'
                  }`}
                >
                  <p className="text-[10px] font-bold tracking-widest uppercase opacity-80">
                    Documento Oficial • LGPD
                  </p>
                  <h3 className="text-xl font-extrabold tracking-tight mt-0.5">
                    {docAtual.estudio === 'Red Fox'
                      ? 'THE RED FOX TATTOO'
                      : 'BAIERSART TATTOO STUDIO'}
                  </h3>
                  <p className="text-xs opacity-90 mt-1">
                    Ficha de Anamnese e Termo de Consentimento Livre e Esclarecido
                  </p>
                </div>

                <div className="p-6 space-y-6 text-xs text-gray-700">
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5 mb-3">
                      1. Identificação do Cliente
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                      <div className="col-span-2 sm:col-span-3">
                        <span className="text-[10px] text-gray-400 block">Nome Completo</span>
                        <strong className="text-sm text-gray-900">{docAtual.nome || '-'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">CPF</span>
                        <strong>{docAtual.cpf || '-'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">Nascimento</span>
                        <strong>{docAtual.nascimento || '-'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">WhatsApp</span>
                        <strong>{docAtual.whatsapp || '-'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">Sexo</span>
                        <strong>{docAtual.sexo || '-'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">Tipo Sanguíneo</span>
                        <strong>{docAtual.tipoSanguineo}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">E-mail</span>
                        <strong className="truncate block">{docAtual.email || '-'}</strong>
                      </div>
                      <div className="col-span-2 sm:col-span-3 pt-1 border-t border-gray-200/70">
                        <span className="text-[10px] text-gray-400 block">Endereço</span>
                        <strong>{docAtual.enderecoCompleto}</strong>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5 mb-3">
                      2. Dados do Procedimento
                    </h4>
                    <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                      <div>
                        <span className="text-[10px] text-gray-400 block">Profissional</span>
                        <strong>{docAtual.profissional}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">Serviço</span>
                        <strong>{docAtual.servico}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">Região do Corpo</span>
                        <strong>{docAtual.regiaoCorpo || '-'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">Descrição</span>
                        <strong>{docAtual.descricaoProcedimento || '-'}</strong>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5 mb-3">
                      3. Avaliação de Saúde
                    </h4>
                    <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                      {docAtual.respostas.map((item) => (
                        <div
                          key={item.id}
                          className="px-3.5 py-2.5 flex justify-between items-start gap-3 odd:bg-gray-50/50"
                        >
                          <div>
                            <p className="text-gray-800 font-medium">
                              {item.id}. {item.texto}
                            </p>
                            {item.obs && (
                              <p className="text-[11px] text-blue-700 mt-0.5">Obs: {item.obs}</p>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                              item.resposta === 'Sim'
                                ? 'bg-red-100 text-red-700'
                                : item.resposta === 'Não'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-200 text-gray-600'
                            }`}
                          >
                            {item.resposta}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5 mb-2">
                      4. Termo e Assinatura
                    </h4>
                    <p className="text-[11px] text-gray-500 leading-relaxed mb-4">
                      {TERMOS_TEXTO}
                    </p>
                    <div className="border border-gray-200 rounded-xl p-4 text-center bg-gray-50/50">
                      {docAtual.assinaturaImg ? (
                        <img
                          src={docAtual.assinaturaImg}
                          alt="Assinatura"
                          className="h-16 mx-auto object-contain mb-2"
                        />
                      ) : (
                        <p className="text-xs italic text-gray-500 py-4">
                          {docAtual.assinaturaTipo}
                        </p>
                      )}
                      <div className="w-56 mx-auto border-t border-gray-400 pt-1.5">
                        <p className="font-bold text-gray-800">
                          {docAtual.nome || 'Assinatura do Cliente'}
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {new Date().toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}