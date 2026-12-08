import { jsPDF } from 'jspdf';
import type { ClientePerfil, SessaoHistorico } from './types';

export const TERMOS_TEXTO =
  'Eu abaixo assinado, autorizo e concordo com o serviço prestado, estando ciente dos cuidados recomendados pelo Técnico aplicador. Concordo e autorizo o uso dos equipamentos e produtos utilizados nas tatuagens ou piercings por mim contratados. Estou ciente que devo acompanhar o processo de cicatrização, mantendo higiene e cuidados diários. Retoque de tatuagem, sem ônus, até o prazo máximo de 90 dias corridos, contados a partir da realização do serviço, inclusive e somente na região onde o serviço tenha sido realizado e que não tenha sido submetido a exposição ao sol e nem se encontre em estado de bronzeamento. Quaisquer retoques não descritos no item acima, apenas serão realizados mediante pagamento do valor mínimo de serviço de tatuagem, conforme tabela em vigor na data do serviço a ser realizado. Estou ciente de que a tatuagem é um processo de pigmentação permanente da pele e que sua retirada requer métodos cirúrgicos ou abrasivos. Declaro para todos os fins que as informações contidas neste documento são verdadeiras e assumo na total responsabilidade do que divergências nestas declarações possam causar. No caso de menor, eu responsável, estou ciente e autorizo a aplicação de piercing ou tatuagem, assinando abaixo.';

export type DadosDocumento = {
  estudio: string;
  nome: string;
  cpf: string;
  rg: string;
  nascimento: string;
  sexo: string;
  whatsapp: string;
  email: string;
  enderecoCompleto: string;
  tipoSanguineo: string;
  comoConheceu?: string;
  profissional?: string;
  servico?: string;
  regiaoCorpo?: string;
  descricaoProcedimento?: string;
  respostas: { id?: number; texto: string; resposta: string; obs?: string }[];
  assinaturaTipo: string;
  assinaturaImg?: string | null;
  sessoes?: SessaoHistorico[];
};

export const clienteParaDocumento = (cli: ClientePerfil, estudio = 'Baiersart'): DadosDocumento => ({
  estudio,
  nome: cli.nome,
  cpf: cli.cpf || '-',
  rg: cli.rg || '-',
  nascimento: cli.nascimento || '-',
  sexo: cli.sexo || '-',
  whatsapp: cli.telefone || '-',
  email: cli.email || '-',
  enderecoCompleto: cli.endereco
    ? `${cli.endereco}, ${cli.bairro || '-'} - ${cli.cidade} (CEP: ${cli.cep || '-'})`
    : cli.cidade || '-',
  tipoSanguineo: cli.tipoSanguineo || 'Não informado',
  comoConheceu: cli.comoConheceu,
  servico: cli.servico,
  regiaoCorpo: cli.regiaoCorpo,
  descricaoProcedimento: cli.descricaoProcedimento,
  respostas: cli.respostasResumo.map((r) => ({
    texto: r.pergunta,
    resposta: r.resposta,
    obs: r.obs,
  })),
  assinaturaTipo: cli.assinaturaTipo,
  assinaturaImg: cli.assinaturaImg || null,
  sessoes: cli.sessoes,
});

const detectarFormatoDataUrl = (dataUrl: string): 'JPEG' | 'PNG' =>
  dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg') ? 'JPEG' : 'PNG';

export const gerarPDFDocumento = (docDados: DadosDocumento) => {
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
  doc.text('FICHA DE ANAMNESE, TERMO DE CONSENTIMENTO (LGPD) E DOSSIÊ', 14, 20);
  doc.setFontSize(8);
  doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, 14, 26);

  let y = 38;

  const garantirEspaco = (altura: number) => {
    if (y + altura > 280) {
      doc.addPage();
      y = 18;
    }
  };

  const tituloSecao = (titulo: string) => {
    garantirEspaco(14);
    doc.setFillColor(243, 244, 246);
    doc.roundedRect(14, y - 5, 182, 8, 1.5, 1.5, 'F');
    doc.setTextColor(...corPrimaria);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(titulo, 17, y + 0.5);
    doc.setTextColor(31, 41, 55);
    y += 8;
  };

  const linhaDupla = (l1: string, v1: string, l2: string, v2: string) => {
    garantirEspaco(6);
    doc.setFontSize(9);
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

  tituloSecao('1. IDENTIFICAÇÃO DO CLIENTE');
  linhaDupla('Nome:', docDados.nome, 'CPF:', docDados.cpf);
  linhaDupla('Nascimento:', docDados.nascimento, 'RG:', docDados.rg);
  linhaDupla('WhatsApp:', docDados.whatsapp, 'Sexo:', docDados.sexo);
  linhaDupla('E-mail:', docDados.email, 'Tipo Sang.:', docDados.tipoSanguineo);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Endereço:', 16, y);
  doc.setFont('helvetica', 'normal');
  const endLinhas = doc.splitTextToSize(docDados.enderecoCompleto || '-', 150);
  doc.text(endLinhas, 42, y);
  y += endLinhas.length * 4.5 + 4;

  if (docDados.servico || docDados.profissional || docDados.descricaoProcedimento) {
    tituloSecao('2. DADOS DO PROCEDIMENTO');
    linhaDupla('Profissional:', docDados.profissional || 'Baiers', 'Serviço:', docDados.servico || '-');
    linhaDupla('Região:', docDados.regiaoCorpo || '-', 'Descrição:', docDados.descricaoProcedimento || '-');
    y += 2;
  }

  tituloSecao('3. AVALIAÇÃO DE SAÚDE (ANAMNESE)');
  if (docDados.respostas.length > 0) {
    docDados.respostas.forEach((item, idx) => {
      const prefixo = item.id && !item.texto.startsWith(`${item.id}.`) ? `${item.id}. ` : '';
      const obsTexto = item.obs ? ` — Obs: ${item.obs}` : '';
      const linhas = doc.splitTextToSize(`${prefixo}${item.texto}${obsTexto}`, 152);
      const alturaLinha = Math.max(6.5, linhas.length * 4.2 + 2);

      garantirEspaco(alturaLinha);
      if (idx % 2 === 0) {
        doc.setFillColor(249, 250, 251);
        doc.rect(14, y - 4, 182, alturaLinha, 'F');
      }

      doc.setTextColor(31, 41, 55);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(linhas, 16, y);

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
  } else {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(107, 114, 128);
    doc.text('Ficha de anamnese aguardando preenchimento pelo cliente.', 16, y);
    y += 7;
  }

  y += 4;
  tituloSecao('4. TERMO DE RESPONSABILIDADE E ASSINATURA');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(75, 85, 99);
  const termosLinhas = doc.splitTextToSize(TERMOS_TEXTO, 178);
  garantirEspaco(termosLinhas.length * 3.5 + 34);
  doc.text(termosLinhas, 16, y);
  y += termosLinhas.length * 3.4 + 5;

  doc.setDrawColor(209, 213, 219);
  doc.roundedRect(14, y, 182, 26, 2, 2);

  if (docDados.assinaturaImg) {
    try {
      doc.addImage(
        docDados.assinaturaImg,
        detectarFormatoDataUrl(docDados.assinaturaImg),
        72,
        y + 2,
        66,
        15
      );
    } catch {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(107, 114, 128);
      doc.text(docDados.assinaturaTipo, 105, y + 11, { align: 'center' });
    }
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text(docDados.assinaturaTipo, 105, y + 11, { align: 'center' });
  }

  doc.setDrawColor(156, 163, 175);
  doc.line(55, y + 18.5, 155, y + 18.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(31, 41, 55);
  doc.text(docDados.nome || 'Assinatura do Cliente', 105, y + 23, { align: 'center' });
  y += 34;

  if (docDados.sessoes && docDados.sessoes.length > 0) {
    tituloSecao(`5. HISTÓRICO DE PROCEDIMENTOS E PAGAMENTOS (${docDados.sessoes.length})`);
    docDados.sessoes.forEach((s, idx) => {
      const matLinhas = s.materiais
        ? doc.splitTextToSize(`Rastreabilidade: ${s.materiais}`, 172)
        : [];
      const alturaCard = 18 + (matLinhas.length > 0 ? matLinhas.length * 4 + 2 : 0);

      garantirEspaco(alturaCard + 4);
      doc.setFillColor(249, 250, 251);
      doc.setDrawColor(229, 231, 235);
      doc.roundedRect(14, y - 4, 182, alturaCard, 2, 2, 'FD');

      doc.setTextColor(31, 41, 55);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text(`${idx + 1}. ${s.descricao} — ${s.regiao}`, 18, y + 1);

      const corSessao: [number, number, number] =
        s.estudio === 'Red Fox' ? [234, 88, 12] : [30, 58, 138];
      doc.setFontSize(8);
      doc.setTextColor(...corSessao);
      doc.text(`${s.estudio} • ${s.data}`, 192, y + 1, { align: 'right' });

      doc.setTextColor(55, 65, 81);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(
        `Valor Total: R$ ${s.valorTotal.toFixed(2)}   |   Sinal Pago: R$ ${s.valorSinal.toFixed(2)}   |   Restante: R$ ${s.valorRestante.toFixed(2)}`,
        18,
        y + 7.5
      );

      if (matLinhas.length > 0) {
        doc.setTextColor(107, 114, 128);
        doc.setFontSize(8);
        doc.text(matLinhas, 18, y + 13);
      }

      y += alturaCard + 4;
    });
  }

  const nomeArquivo = (docDados.nome || 'Cliente').trim().replace(/\s+/g, '_');
  doc.save(`Ficha_${nomeArquivo}.pdf`);
};

export function ModalDocumentoFicha({
  dados,
  onFechar,
}: {
  dados: DadosDocumento;
  onFechar: () => void;
}) {
  return (
    <div
      onClick={onFechar}
      className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-gray-100 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
      >
        <div className="bg-white px-5 py-3.5 border-b border-gray-200 flex justify-between items-center shrink-0">
          <span className="text-sm font-bold text-gray-800">Documento Oficial da Ficha</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => gerarPDFDocumento(dados)}
              className="bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-blue-700 shadow-xs"
            >
              Baixar PDF Estilizado
            </button>
            <button
              type="button"
              onClick={onFechar}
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
                dados.estudio === 'Red Fox' ? 'bg-orange-600' : 'bg-blue-900'
              }`}
            >
              <p className="text-[10px] font-bold tracking-widest uppercase opacity-80">
                Documento Oficial • LGPD
              </p>
              <h3 className="text-xl font-extrabold tracking-tight mt-0.5">
                {dados.estudio === 'Red Fox' ? 'THE RED FOX TATTOO' : 'BAIERSART TATTOO STUDIO'}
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
                    <strong className="text-sm text-gray-900">{dados.nome || '-'}</strong>
                  </div>
                  {[
                    ['CPF', dados.cpf],
                    ['Nascimento', dados.nascimento],
                    ['WhatsApp', dados.whatsapp],
                    ['Sexo', dados.sexo],
                    ['Tipo Sanguíneo', dados.tipoSanguineo],
                    ['E-mail', dados.email],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <span className="text-[10px] text-gray-400 block">{label}</span>
                      <strong className="truncate block">{val || '-'}</strong>
                    </div>
                  ))}
                  <div className="col-span-2 sm:col-span-3 pt-1 border-t border-gray-200/70">
                    <span className="text-[10px] text-gray-400 block">Endereço</span>
                    <strong>{dados.enderecoCompleto}</strong>
                  </div>
                </div>
              </div>

              {(dados.profissional || dados.servico || dados.regiaoCorpo || dados.descricaoProcedimento) && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5 mb-3">
                    2. Dados do Procedimento
                  </h4>
                  <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-[10px] text-gray-400 block">Profissional</span>
                      <strong>{dados.profissional || 'Baiers'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Serviço</span>
                      <strong>{dados.servico || '-'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Região do Corpo</span>
                      <strong>{dados.regiaoCorpo || '-'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Descrição</span>
                      <strong>{dados.descricaoProcedimento || '-'}</strong>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5 mb-3">
                  3. Avaliação de Saúde
                </h4>
                {dados.respostas.length > 0 ? (
                  <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                    {dados.respostas.map((item, idx) => {
                      const prefixo =
                        item.id && !item.texto.startsWith(`${item.id}.`) ? `${item.id}. ` : '';
                      return (
                        <div
                          key={item.id ?? idx}
                          className="px-3.5 py-2.5 flex justify-between items-start gap-3 odd:bg-gray-50/50"
                        >
                          <div>
                            <p className="text-gray-800 font-medium">
                              {prefixo}
                              {item.texto}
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
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-400 italic">Ficha aguardando preenchimento.</p>
                )}
              </div>

              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b pb-1.5 mb-2">
                  4. Termo e Assinatura
                </h4>
                <p className="text-[11px] text-gray-500 leading-relaxed mb-4">{TERMOS_TEXTO}</p>
                <div className="border border-gray-200 rounded-xl p-4 text-center bg-gray-50/50">
                  {dados.assinaturaImg ? (
                    <img
                      src={dados.assinaturaImg}
                      alt="Assinatura"
                      className="h-16 mx-auto object-contain mb-2"
                    />
                  ) : (
                    <p className="text-xs italic text-gray-500 py-4">{dados.assinaturaTipo}</p>
                  )}
                  <div className="w-56 mx-auto border-t border-gray-400 pt-1.5">
                    <p className="font-bold text-gray-800">
                      {dados.nome || 'Assinatura do Cliente'}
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
  );
}