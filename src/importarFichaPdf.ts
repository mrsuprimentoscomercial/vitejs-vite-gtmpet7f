export interface PerguntaSaudeConfig {
    id: number;
    texto: string;
  }
  
  export interface DadosFichaImportada {
    arquivoNome: string;
    estudio: 'Baiersart' | 'Red Fox';
    nome: string;
    cpf: string;
    rg: string;
    nascimento: string; // formato yyyy-mm-dd para <input type="date">
    sexo: string;
    whatsapp: string;
    email: string;
    cep: string;
    endereco: string;
    bairro: string;
    cidade: string;
    uf: string;
    tipoSanguineo: string;
    comoConheceu: string;
    profissional: string;
    servico: string;
    regiaoCorpo: string;
    descricaoProcedimento: string;
    respostasSaude: {
      [id: number]: { resposta: 'Sim' | 'Não' | ''; obs: string };
    };
    assinaturaTipo: string;
    assinaturaImg: string | null;
    camposPreenchidos: number;
    perguntasPreenchidas: number;
  }
  
  const PLACEHOLDERS_IGNORAR = [
    '000.000.000-00',
    '00000-000',
    'dd/mm/aaaa',
    'selecione',
    'so se tiver',
    'ddd + numero',
    'rua, numero',
    'observacoes (opcional)',
    'nenhum arquivo escolhido',
    'nao informado',
    '-'
  ];
  
  const ROTULOS_CONHECIDOS = [
    'nome completo',
    'nome',
    'cpf',
    'rg',
    'data de nascimento',
    'nascimento',
    'sexo',
    'whatsapp',
    'telefone',
    'celular',
    'e-mail',
    'email',
    'cep',
    'endereco',
    'bairro',
    'cidade',
    'uf',
    'estado',
    'tipo sanguineo',
    'tipo sang',
    'como nos conheceu',
    'como conheceu',
    'profissional',
    'servico',
    'regiao do corpo',
    'regiao',
    'descricao do procedimento',
    'descricao',
    'avaliacao de saude',
    'procedimento',
    'seus dados',
    'identificacao do cliente',
    'termos e condicoes',
    'consentimento'
  ];
  
  const normalizar = (str: string) =>
    (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  
  const ehPlaceholderOuVazio = (val: string) => {
    const n = normalizar(val);
    if (!n) return true;
    return PLACEHOLDERS_IGNORAR.some((p) => n === p);
  };
  
  const ehOutroRotulo = (linha: string) => {
    const n = normalizar(linha).replace(/[:*]/g, '').trim();
    if (!n) return false;
    return ROTULOS_CONHECIDOS.some((r) => n === r || n.startsWith(`${r} (`));
  };
  
  const converterDataParaISO = (texto: string): string => {
    const mIso = texto.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (mIso) return `${mIso[1]}-${mIso[2]}-${mIso[3]}`;
  
    const mBr = texto.match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
    if (mBr) return `${mBr[3]}-${mBr[2]}-${mBr[1]}`;
  
    return '';
  };
  
  const normalizarSexo = (valor: string): string => {
    const n = normalizar(valor);
    if (!n) return '';
    if (n.includes('fem')) return 'Feminino';
    if (n.includes('masc')) return 'Masculino';
    if (n.includes('outro') || n.includes('prefiro') || n.includes('nao informar')) {
      return 'Outro / Prefiro não dizer';
    }
    return '';
  };
  
  const normalizarTipoSanguineo = (valor: string): string => {
    const m = valor.toUpperCase().match(/\b(AB|A|B|O)\s*([+-])\b/);
    if (m) return `${m[1]}${m[2]}`;
    return 'Não sei / não informar';
  };
  
  const normalizarComoConheceu = (valor: string): string => {
    const n = normalizar(valor);
    if (!n) return '';
    if (n.includes('insta')) return 'Instagram';
    if (n.includes('indic') || n.includes('amigo')) return 'Indicação de amigo';
    if (n.includes('google') || n.includes('maps')) return 'Google / Maps';
    if (n.includes('frente') || n.includes('passando')) return 'Passando na frente';
    if (n.includes('evento') || n.includes('flash')) return 'Evento / Flash Day';
    return valor.trim();
  };
  
  const normalizarServico = (valor: string): string => {
    const n = normalizar(valor);
    if (!n) return 'Tatuagem';
    if (n.includes('pierc')) return 'Piercing';
    if (n.includes('retoq')) return 'Retoque';
    return 'Tatuagem';
  };
  
  const normalizarRegiao = (valor: string): string => {
    const n = normalizar(valor);
    if (!n) return '';
    if (n.includes('braco') || n.includes('antebraco') || n.includes('pulso')) {
      return 'Braço / Antebraço';
    }
    if (
      n.includes('perna') ||
      n.includes('coxa') ||
      n.includes('panturrilha') ||
      n.includes('tornozelo')
    ) {
      return 'Perna / Coxa / Panturrilha';
    }
    if (n.includes('costas') || n.includes('ombro') || n.includes('nuca')) {
      return 'Costas / Ombro';
    }
    if (n.includes('peito') || n.includes('costela') || n.includes('abdom') || n.includes('barriga')) {
      return 'Peito / Costela';
    }
    if (n.includes('mao') || n.includes('pescoco') || n.includes('rosto') || n.includes('dedo')) {
      return 'Mão / Pescoço / Rosto';
    }
    return valor.trim();
  };
  
  const extrairValorPorRotulo = (linhas: string[], rotulos: string[]): string => {
    for (let i = 0; i < linhas.length; i++) {
      const linhaOriginal = linhas[i];
      const linhaNorm = normalizar(linhaOriginal);
  
      for (const rotulo of rotulos) {
        const rNorm = normalizar(rotulo);
        const regexMesmaLinha = new RegExp(
          `(?:^|\\s)${rNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:\\([^)]*\\))?\\s*\\*?\\s*:?\\s*(.*)$`,
          'i'
        );
  
        if (linhaNorm.includes(rNorm)) {
          // Caso tenha dois campos na mesma linha (ex: "Nome: João CPF: 123...")
          const idx = linhaNorm.indexOf(rNorm);
          const restoOriginal = linhaOriginal.slice(idx + rotulo.length).replace(/^[\s*:–-]+/, '');
          let candidato = restoOriginal;
  
          // Corta se houver outro rótulo conhecido na mesma linha
          const restoNorm = normalizar(candidato);
          for (const outro of ROTULOS_CONHECIDOS) {
            if (outro === rNorm) continue;
            const matchOutro = restoNorm.match(
              new RegExp(`\\s+${outro.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`)
            );
            if (matchOutro && matchOutro.index !== undefined && matchOutro.index > 0) {
              candidato = candidato.slice(0, matchOutro.index).trim();
              break;
            }
          }
  
          if (candidato && !ehPlaceholderOuVazio(candidato) && !ehOutroRotulo(candidato)) {
            return candidato.trim();
          }
  
          // Caso o valor esteja na linha de baixo (layout em bloco)
          const matchExato = linhaNorm.match(regexMesmaLinha);
          if (matchExato && i + 1 < linhas.length) {
            const prox = linhas[i + 1].trim();
            if (prox && !ehPlaceholderOuVazio(prox) && !ehOutroRotulo(prox)) {
              return prox;
            }
          }
        }
      }
    }
    return '';
  };
  
  const extrairPalavrasChavePergunta = (texto: string): string[] => {
    const n = normalizar(texto);
    const dicionario: Array<[string, string[]]> = [
      ['diabetes', ['diabetes']],
      ['medicamentos', ['medicamentos', 'cirurgia']],
      ['pressao arterial', ['pressao arterial', 'epiletico']],
      ['hepatite', ['hepatite', 'anemia', 'hemofilico']],
      ['alergia', ['possui alergia', 'alergia']],
      ['transmissiveis', ['doencas transmissiveis', 'transmissiveis']],
      ['hemograma completo', ['hemograma completo']],
      ['queloide', ['queloide']],
      ['divulgacao', ['divulgacao da imagem', 'rede social']],
      ['evento', ['soube do evento', 'flash day']]
    ];
  
    for (const [gatilho, chaves] of dicionario) {
      if (n.includes(gatilho)) return chaves;
    }
  
    // Fallback genérico para novas perguntas criadas no futuro
    const palavras = n
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 5);
    return palavras.slice(0, 2);
  };
  
  const extrairRespostasSaude = (
    textoCompleto: string,
    perguntasAtivas: PerguntaSaudeConfig[]
  ): { [id: number]: { resposta: 'Sim' | 'Não' | ''; obs: string } } => {
    const resultado: { [id: number]: { resposta: 'Sim' | 'Não' | ''; obs: string } } = {};
    const textoNorm = normalizar(textoCompleto);
  
    // Localiza posições aproximadas de cada pergunta ativa no texto
    const posicoes: Array<{ pergunta: PerguntaSaudeConfig; idx: number }> = [];
  
    for (const p of perguntasAtivas) {
      const chaves = extrairPalavrasChavePergunta(p.texto);
      let encontradoIdx = -1;
  
      for (const chave of chaves) {
        const idx = textoNorm.indexOf(chave);
        if (idx !== -1) {
          encontradoIdx = idx;
          break;
        }
      }
  
      if (encontradoIdx === -1) {
        const mNum = textoNorm.match(new RegExp(`(?:^|\\s)${p.id}\\.\\s+`));
        if (mNum && mNum.index !== undefined) {
          encontradoIdx = mNum.index;
        }
      }
  
      if (encontradoIdx !== -1) {
        posicoes.push({ pergunta: p, idx: encontradoIdx });
      }
    }
  
    posicoes.sort((a, b) => a.idx - b.idx);
  
    const fimAvaliacaoIdx = (() => {
      const marcadores = ['termos e condicoes', 'termo de responsabilidade', 'consentimento'];
      let menor = textoNorm.length;
      for (const m of marcadores) {
        const i = textoNorm.indexOf(m);
        if (i !== -1 && i < menor) menor = i;
      }
      return menor;
    })();
  
    for (let i = 0; i < posicoes.length; i++) {
      const atual = posicoes[i];
      const proximoIdx =
        i + 1 < posicoes.length
          ? Math.min(posicoes[i + 1].idx, fimAvaliacaoIdx)
          : Math.min(atual.idx + 320, fimAvaliacaoIdx);
  
      const trechoNorm = textoNorm.slice(atual.idx, Math.max(atual.idx, proximoIdx));
      const trechoOrig = textoCompleto.slice(atual.idx, Math.max(atual.idx, proximoIdx));
  
      // Remove o próprio texto da pergunta antes de procurar "Sim" / "Não"
      const pNormLimpa = normalizar(atual.pergunta.texto).replace(/[?]/g, '');
      const semPergunta = trechoNorm.replace(pNormLimpa, ' ').trim();
  
      let resposta: 'Sim' | 'Não' | '' = '';
  
      // 1. Procura marcação explícita tipo "[x] sim", "(x) nao", "resposta: sim"
      const mMarcado = semPergunta.match(
        /(?:\[x\]|\(x\)|✓|✔|resposta\s*:?)\s*(sim|nao)\b/
      );
      if (mMarcado) {
        resposta = mMarcado[1] === 'sim' ? 'Sim' : 'Não';
      } else {
        // 2. Procura ocorrência isolada de "sim" ou "nao" após a pergunta
        const temSim = /\bsim\b/.test(semPergunta);
        const temNao = /\bnao\b/.test(semPergunta);
  
        if (temSim && !temNao) resposta = 'Sim';
        else if (temNao && !temSim) resposta = 'Não';
        else if (temSim && temNao) {
          // Se ambos existem, prioriza o primeiro token após ":" ou fim de frase
          const mDepois = semPergunta.match(/(?:\?|:|\s-\s)\s*(sim|nao)\b/);
          if (mDepois) resposta = mDepois[1] === 'sim' ? 'Sim' : 'Não';
        }
      }
  
      // Extrai observação opcional (Obs: ... / Observações: ...)
      let obs = '';
      const mObs = trechoOrig.match(/(?:observa[çc][õo]es[^:\n]*|obs\.?)\s*:\s*([^\n]+)/i);
      if (mObs && mObs[1]) {
        const obsLimpa = mObs[1].trim();
        if (!ehPlaceholderOuVazio(obsLimpa) && !/^nenhum[a]?$/i.test(obsLimpa)) {
          obs = obsLimpa;
        }
      }
  
      if (resposta || obs) {
        resultado[atual.pergunta.id] = { resposta, obs };
      }
    }
  
    return resultado;
  };
  
  const recortarAssinaturaUltimaPagina = async (
    ultimaPagina: any,
    yAssinaturaPdf: number | null
  ): Promise<string | null> => {
    try {
      const scale = 1.5;
      const viewport = ultimaPagina.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
  
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
  
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
  
      await ultimaPagina.render({
        canvasContext: ctx,
        viewport,
        canvas
      } as any).promise;
  
      // Define faixa provável onde a assinatura desenhada costuma aparecer
      let cropTop = Math.floor(canvas.height * 0.62);
      let cropBottom = Math.floor(canvas.height * 0.92);
  
      if (yAssinaturaPdf !== null) {
        const yCanvas = canvas.height - yAssinaturaPdf * scale;
        cropTop = Math.max(0, Math.floor(yCanvas - canvas.height * 0.16));
        cropBottom = Math.min(canvas.height, Math.floor(yCanvas + canvas.height * 0.12));
      }
  
      const cropLeft = Math.floor(canvas.width * 0.14);
      const cropRight = Math.floor(canvas.width * 0.86);
      const cropW = cropRight - cropLeft;
      const cropH = cropBottom - cropTop;
  
      if (cropW <= 40 || cropH <= 30) return null;
  
      const imgData = ctx.getImageData(cropLeft, cropTop, cropW, cropH);
      const pixels = imgData.data;
  
      let minX = cropW;
      let minY = cropH;
      let maxX = 0;
      let maxY = 0;
      let pixelsEscuros = 0;
  
      for (let y = 0; y < cropH; y++) {
        for (let x = 0; x < cropW; x++) {
          const idx = (y * cropW + x) * 4;
          const r = pixels[idx];
          const g = pixels[idx + 1];
          const b = pixels[idx + 2];
          // Ignora fundo branco / cinza bem claro de caixas
          if (r < 190 || g < 190 || b < 190) {
            pixelsEscuros++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
  
      // Se quase não há tinta desenhada, não salva imagem em branco
      const densidade = pixelsEscuros / (cropW * cropH);
      if (pixelsEscuros < 120 || densidade > 0.45) return null;
  
      const margem = 10;
      const sx = cropLeft + Math.max(0, minX - margem);
      const sy = cropTop + Math.max(0, minY - margem);
      const sw = Math.min(cropW - Math.max(0, minX - margem), maxX - minX + margem * 2);
      const sh = Math.min(cropH - Math.max(0, minY - margem), maxY - minY + margem * 2);
  
      if (sw <= 20 || sh <= 15) return null;
  
      // Reduz para no máximo 420px de largura (~15-25 KB em JPEG)
      const maxLargura = 420;
      const fator = Math.min(1, maxLargura / sw);
      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = Math.max(1, Math.round(sw * fator));
      finalCanvas.height = Math.max(1, Math.round(sh * fator));
  
      const fCtx = finalCanvas.getContext('2d');
      if (!fCtx) return null;
      fCtx.fillStyle = '#ffffff';
      fCtx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
      fCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, finalCanvas.width, finalCanvas.height);
  
      return finalCanvas.toDataURL('image/jpeg', 0.78);
    } catch {
      return null;
    }
  };
  
  export async function extrairDadosFichaPdf(
    file: File,
    perguntasAtivas: PerguntaSaudeConfig[]
  ): Promise<DadosFichaImportada> {
    // Carregamento sob demanda para não pesar a abertura inicial do app
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  
    const todasLinhas: string[] = [];
    let yAssinaturaUltimaPagina: number | null = null;
    let ultimaPaginaRef: any = null;
  
    for (let num = 1; num <= pdf.numPages; num++) {
      const page = await pdf.getPage(num);
      if (num === pdf.numPages) ultimaPaginaRef = page;
  
      const textContent = await page.getTextContent();
      const gruposLinha = new Map<number, Array<{ x: number; str: string }>>();
  
      for (const item of textContent.items) {
        if (!('str' in item) || typeof item.str !== 'string') continue;
        const texto = item.str.trim();
        if (!texto) continue;
  
        const transform = 'transform' in item && Array.isArray(item.transform) ? item.transform : [0, 0, 0, 0, 0, 0];
        const x = Number(transform[4]) || 0;
        const y = Number(transform[5]) || 0;
  
        if (num === pdf.numPages) {
          const nTxt = normalizar(texto);
          if (nTxt.includes('assinatura') || nTxt.includes('assinado')) {
            yAssinaturaUltimaPagina = y;
          }
        }
  
        const chaveY = Math.round(y / 4);
        const lista = gruposLinha.get(chaveY) || [];
        lista.push({ x, str: texto });
        gruposLinha.set(chaveY, lista);
      }
  
      // Ordena do topo para a base (no PDF, Y cresce de baixo para cima)
      const linhasPagina = Array.from(gruposLinha.entries())
        .sort((a, b) => b[0] - a[0])
        .map(([, partes]) =>
          partes
            .sort((a, b) => a.x - b.x)
            .map((p) => p.str)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
        )
        .filter(Boolean);
  
      todasLinhas.push(...linhasPagina);
    }
  
    const textoCompleto = todasLinhas.join('\n');
    const textoNorm = normalizar(textoCompleto);
  
    // Detecta o estúdio
    const estudio: 'Baiersart' | 'Red Fox' = textoNorm.includes('red fox')
      ? 'Red Fox'
      : 'Baiersart';
  
    // Extrai dados pessoais
    const nome = extrairValorPorRotulo(todasLinhas, ['Nome completo', 'Nome']);
  
    let cpf = extrairValorPorRotulo(todasLinhas, ['CPF']);
    if (!cpf || !/\d{3}/.test(cpf)) {
      const mCpf = textoCompleto.match(/\b(?!000\.000\.000-00)\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/);
      cpf = mCpf ? mCpf[0] : '';
    }
  
    const rg = extrairValorPorRotulo(todasLinhas, ['RG']);
  
    const nascBruto = extrairValorPorRotulo(todasLinhas, ['Data de nascimento', 'Nascimento']);
    const nascimento = converterDataParaISO(nascBruto);
  
    const sexo = normalizarSexo(extrairValorPorRotulo(todasLinhas, ['Sexo']));
  
    let whatsapp = extrairValorPorRotulo(todasLinhas, ['WhatsApp', 'Telefone', 'Celular']);
    if (!whatsapp) {
      const mFone = textoCompleto.match(/(?:\(\d{2}\)\s*|\b\d{2}\s+)9?\d{4}-?\d{4}\b/);
      whatsapp = mFone ? mFone[0] : '';
    }
  
    let email = extrairValorPorRotulo(todasLinhas, ['E-mail', 'Email']);
    if (!email || !email.includes('@')) {
      const mEmail = textoCompleto.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      email = mEmail ? mEmail[0] : '';
    }
  
    let cep = extrairValorPorRotulo(todasLinhas, ['CEP']);
    if (!cep || !/\d{5}/.test(cep)) {
      const mCep = textoCompleto.match(/\b(?!00000-000)\d{5}-?\d{3}\b/);
      cep = mCep ? mCep[0] : '';
    }
  
    const endereco = extrairValorPorRotulo(todasLinhas, ['Endereço', 'Endereco']);
    const bairro = extrairValorPorRotulo(todasLinhas, ['Bairro']);
    let cidade = extrairValorPorRotulo(todasLinhas, ['Cidade']);
    let uf = extrairValorPorRotulo(todasLinhas, ['UF', 'Estado']).replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase();
  
    if (cidade.includes('/')) {
      const [cidParte, ufParte] = cidade.split('/');
      cidade = cidParte.trim();
      if (!uf && ufParte) uf = ufParte.trim().slice(0, 2).toUpperCase();
    }
  
    const tipoSangBruto = extrairValorPorRotulo(todasLinhas, ['Tipo sanguíneo', 'Tipo sanguineo', 'Tipo Sang.']);
    const tipoSanguineo = normalizarTipoSanguineo(tipoSangBruto);
  
    const comoConheceu = normalizarComoConheceu(
      extrairValorPorRotulo(todasLinhas, ['Como nos conheceu?', 'Como nos conheceu', 'Como conheceu'])
    );
  
    // Extrai procedimento
    const profissionalExtraido = extrairValorPorRotulo(todasLinhas, ['Profissional']);
    const servico = normalizarServico(extrairValorPorRotulo(todasLinhas, ['Serviço', 'Servico']));
    const regiaoCorpo = normalizarRegiao(
      extrairValorPorRotulo(todasLinhas, ['Região do corpo', 'Regiao do corpo', 'Região', 'Regiao'])
    );
    const descricaoProcedimento = extrairValorPorRotulo(todasLinhas, [
      'Descrição do procedimento',
      'Descricao do procedimento',
      'Descrição',
      'Descricao'
    ]);
  
    // Extrai apenas as perguntas que existem atualmente em PERGUNTAS_SAUDE
    const respostasSaude = extrairRespostasSaude(textoCompleto, perguntasAtivas);
  
    // Detecta tipo de assinatura / hash e tenta recortar assinatura desenhada se não for apenas aceite eletrônico
    const ehAceiteEletronico =
      textoNorm.includes('aceite eletronico') || textoNorm.includes('assinatura eletronica');
    const mHash = textoCompleto.match(/(?:hash|c[óo]digo(?:\s+de\s+valida[çc][ãa]o)?)\s*:?\s*([A-Za-z0-9_-]{6,})/i);
    const sufixoHash = mHash ? ` • Hash: ${mHash[1].slice(0, 12)}` : '';
  
    let assinaturaImg: string | null = null;
    if (!ehAceiteEletronico && ultimaPaginaRef) {
      assinaturaImg = await recortarAssinaturaUltimaPagina(
        ultimaPaginaRef,
        yAssinaturaUltimaPagina
      );
    }
  
    const assinaturaTipo = ehAceiteEletronico
      ? `Importado PDF • Aceite Eletrônico${sufixoHash}`
      : assinaturaImg
      ? `Importado PDF • Assinatura Extraída${sufixoHash}`
      : `Importado PDF • Validado${sufixoHash}`;
  
    const camposPreenchidos = [
      nome,
      cpf,
      rg,
      nascimento,
      sexo,
      whatsapp,
      email,
      cep,
      endereco,
      bairro,
      cidade,
      regiaoCorpo,
      descricaoProcedimento
    ].filter(Boolean).length;
  
    const perguntasPreenchidas = Object.values(respostasSaude).filter((r) => Boolean(r.resposta)).length;
  
    return {
      arquivoNome: file.name,
      estudio,
      nome,
      cpf,
      rg,
      nascimento,
      sexo,
      whatsapp,
      email,
      cep,
      endereco,
      bairro,
      cidade,
      uf,
      tipoSanguineo,
      comoConheceu,
      profissional: profissionalExtraido || 'Baiers (Artista Principal)',
      servico,
      regiaoCorpo,
      descricaoProcedimento,
      respostasSaude,
      assinaturaTipo,
      assinaturaImg,
      camposPreenchidos,
      perguntasPreenchidas
    };
  }