const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const DIAS_BIMESTRES = [1, 2, 3, 4];
const encoder = new TextEncoder();

function textoXml(valor) {
  return String(valor)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function numeroOuTexto(valor) {
  if (valor === '' || valor == null) return '';
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : String(valor);
  const numero = Number(String(valor).replace(',', '.'));
  return Number.isFinite(numero) ? numero : String(valor);
}

function formatarData(valor) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor ?? '');
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '';
}

function metadados(titulo, estado, turma, bim) {
  return [
    ['', estado.escola],
    ['', `Diário de classe | ${titulo}`],
    [turma.tipoEtapa, turma.rotulo, 'Turma', estado.turma, 'Turno', estado.turno],
    ['Disciplina', estado.disciplina, 'Professor(a)', estado.professor],
    ['Bimestre', `${bim}º`],
    [],
  ];
}

function colunaExcel(numero) {
  let nome = '';
  while (numero > 0) {
    const resto = (numero - 1) % 26;
    nome = String.fromCharCode(65 + resto) + nome;
    numero = Math.floor((numero - 1) / 26);
  }
  return nome;
}

function estiloCelula(planilha, indiceLinha, indiceColuna) {
  if (indiceLinha === 0) return indiceColuna === 1 ? 1 : 0;
  if (indiceLinha === 1) return indiceColuna === 1 ? 2 : 0;
  if (indiceLinha >= 2 && indiceLinha <= 4) {
    return indiceColuna < 6 && indiceColuna % 2 === 0 ? 3 : indiceColuna < 6 ? 8 : 0;
  }
  if (indiceLinha === 6) return 4;
  if (planilha.nome === 'Frequência' && (indiceLinha === 7 || indiceLinha === 8)) {
    return indiceColuna === 1 ? 3 : 5;
  }

  const inicioDados = planilha.nome === 'Frequência' ? 9 : 7;
  if (indiceLinha < inicioDados) return 5;
  if (planilha.colunasCalculadas.includes(indiceColuna)) return 7;
  if (planilha.colunasTexto.includes(indiceColuna)) return 6;
  return 5;
}

function celulaXml(valor, referencia, estilo) {
  const atributoEstilo = estilo ? ` s="${estilo}"` : '';
  if (valor === '' || valor == null) {
    return atributoEstilo ? `<c r="${referencia}"${atributoEstilo}/>` : '';
  }
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return `<c r="${referencia}"${atributoEstilo}><v>${valor}</v></c>`;
  }
  return `<c r="${referencia}" t="inlineStr"${atributoEstilo}><is><t xml:space="preserve">${textoXml(valor)}</t></is></c>`;
}

function planilhaXml(planilha) {
  const linhas = planilha.linhas;
  const maxColuna = Math.max(...linhas.map(linha => linha.length));
  const ultimaColuna = colunaExcel(maxColuna);
  const dados = linhas.map((linha, indiceLinha) => {
    const celulas = linha.map((valor, indiceColuna) =>
      celulaXml(valor, `${colunaExcel(indiceColuna + 1)}${indiceLinha + 1}`,
        estiloCelula(planilha, indiceLinha, indiceColuna))).join('');
    const altura = indiceLinha === 0 ? 32 : indiceLinha === 1 ? 22 : indiceLinha === 6 ? 34 : 20;
    return `<row r="${indiceLinha + 1}" ht="${altura}" customHeight="1">${celulas}</row>`;
  }).join('');
  const colunas = planilha.larguras.map((largura, indice) =>
    `<col min="${indice + 1}" max="${indice + 1}" width="${largura}" customWidth="1"/>`).join('');
  const orientacao = planilha.orientacao;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols>${colunas}</cols><sheetData>${dados}</sheetData><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="${orientacao}" fitToWidth="1" fitToHeight="0"/><mergeCells count="2"><mergeCell ref="B1:${ultimaColuna}1"/><mergeCell ref="B2:${ultimaColuna}2"/></mergeCells><drawing r:id="rId1"/></worksheet>`;
}

function estilosXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
    <fonts count="4">
      <font><sz val="10"/><color rgb="FF20372A"/><name val="Arial"/><family val="2"/></font>
      <font><b/><sz val="14"/><color rgb="FF11663A"/><name val="Georgia"/><family val="3"/></font>
      <font><b/><sz val="10"/><color rgb="FF11663A"/><name val="Arial"/><family val="2"/></font>
      <font><b/><sz val="9"/><color rgb="FF11663A"/><name val="Arial"/><family val="2"/></font>
    </fonts>
    <fills count="4">
      <fill><patternFill patternType="none"/></fill>
      <fill><patternFill patternType="gray125"/></fill>
      <fill><patternFill patternType="solid"><fgColor rgb="FFE8F3EB"/><bgColor indexed="64"/></patternFill></fill>
      <fill><patternFill patternType="solid"><fgColor rgb="FFEDF6EF"/><bgColor indexed="64"/></patternFill></fill>
    </fills>
    <borders count="3">
      <border><left/><right/><top/><bottom/><diagonal/></border>
      <border><left style="thin"><color rgb="FFCBD9CF"/></left><right style="thin"><color rgb="FFCBD9CF"/></right><top style="thin"><color rgb="FFCBD9CF"/></top><bottom style="thin"><color rgb="FFCBD9CF"/></bottom><diagonal/></border>
      <border><left/><right/><top/><bottom style="medium"><color rgb="FF16834A"/></bottom><diagonal/></border>
    </borders>
      <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="9">
      <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
      <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
      <xf numFmtId="0" fontId="2" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
      <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
      <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
      <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
      <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
      <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
      <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    </cellXfs>
    <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  </styleSheet>`;
}

function desenhoLogoXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>40000</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>30000</xdr:rowOff></xdr:from><xdr:ext cx="600000" cy="381000"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Logo Colégio Cristo Redentor"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="600000" cy="381000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;
}

function bytesLogo() {
  const imagem = document.querySelector('.marca img');
  if (!imagem?.complete || !imagem.naturalWidth) throw new Error('A logo da escola ainda não está disponível.');
  const canvas = document.createElement('canvas');
  canvas.width = imagem.naturalWidth;
  canvas.height = imagem.naturalHeight;
  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('Não foi possível preparar a logo para a planilha.');
  contexto.drawImage(imagem, 0, 0);
  const base64 = canvas.toDataURL('image/png').split(',')[1];
  const binario = atob(base64);
  return Uint8Array.from(binario, caractere => caractere.charCodeAt(0));
}

function u16(valor) {
  const bytes = new Uint8Array(2);
  new DataView(bytes.buffer).setUint16(0, valor, true);
  return bytes;
}

function u32(valor) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, valor >>> 0, true);
  return bytes;
}

function juntar(partes) {
  const total = partes.reduce((soma, parte) => soma + parte.length, 0);
  const resultado = new Uint8Array(total);
  let deslocamento = 0;
  for (const parte of partes) {
    resultado.set(parte, deslocamento);
    deslocamento += parte.length;
  }
  return resultado;
}

const tabelaCrc = (() => {
  const tabela = new Uint32Array(256);
  for (let indice = 0; indice < tabela.length; indice++) {
    let crc = indice;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xEDB88320 ^ (crc >>> 1) : crc >>> 1;
    tabela[indice] = crc >>> 0;
  }
  return tabela;
})();

function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (const byte of bytes) crc = tabelaCrc[(crc ^ byte) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function criarZip(arquivos) {
  const locais = [];
  const centrais = [];
  let deslocamento = 0;

  for (const arquivo of arquivos) {
    const nome = encoder.encode(arquivo.nome);
    const conteudo = typeof arquivo.conteudo === 'string'
      ? encoder.encode(arquivo.conteudo)
      : arquivo.conteudo;
    const crc = crc32(conteudo);
    const cabecalhoLocal = juntar([
      u32(0x04034B50), u16(20), u16(0), u16(0), u16(0), u16(0x21),
      u32(crc), u32(conteudo.length), u32(conteudo.length), u16(nome.length), u16(0), nome,
    ]);
    locais.push(cabecalhoLocal, conteudo);

    centrais.push(juntar([
      u32(0x02014B50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(0x21),
      u32(crc), u32(conteudo.length), u32(conteudo.length), u16(nome.length),
      u16(0), u16(0), u16(0), u16(0), u32(0), u32(deslocamento), nome,
    ]));
    deslocamento += cabecalhoLocal.length + conteudo.length;
  }

  const diretorio = juntar(centrais);
  const fim = juntar([
    u32(0x06054B50), u16(0), u16(0), u16(arquivos.length), u16(arquivos.length),
    u32(diretorio.length), u32(deslocamento), u16(0),
  ]);
  return juntar([...locais, diretorio, fim]);
}

function nomeArquivo(turma, bim) {
  const etapa = turma.rotulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const seguro = etapa.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `diario-${seguro}-bim-${bim}.xlsx`;
}

export class ExportadorPlanilha {
  exportar(estado, turma, bim, calc) {
    const alunos = turma.alunos;
    const bimestre = turma.bimestres[bim];
    const temFrequencia = DIAS_BIMESTRES.some(numero => turma.aulasDadas(numero) > 0);
    const logo = bytesLogo();

    const planilhas = [
      {
        nome: 'Lançamento',
        orientacao: 'portrait',
        larguras: [9, 28, 15, 15, 16, 14, 12, 12, 13, 10, 15],
        colunasTexto: [1],
        colunasCalculadas: [5, 8, 10],
        linhas: [
          ...metadados('Lançamento de notas', estado, turma, bim),
          ['Nº', 'Aluno', 'Freq. atividade contínua', 'Sala atividade contínua', 'Participação atividade contínua',
            'Média contínua', 'Projeto', 'Individual', 'Média extra', 'Prova', 'Média do bimestre'],
          ...alunos.map(aluno => {
            const nota = aluno.notas[bim] ?? {};
            const resultado = calc.bimestre(aluno, bim);
            return [
              aluno.numero, aluno.nome, numeroOuTexto(nota.freq), numeroOuTexto(nota.sala),
              numeroOuTexto(nota.part), resultado.continua ?? '', numeroOuTexto(nota.proj),
              numeroOuTexto(nota.indiv), resultado.extra ?? '', numeroOuTexto(nota.prova),
              resultado.media ?? '',
            ];
          }),
        ],
      },
      {
        nome: 'Rendimento',
        orientacao: 'landscape',
        larguras: [9, 28, 16, 14, 18, 15, 16],
        colunasTexto: [1],
        colunasCalculadas: [2, 3, 4, 5, 6],
        linhas: [
          ...metadados('Quadro de rendimento', estado, turma, bim),
          ['Nº', 'Aluno', 'Faltas no bimestre', 'Faltas anuais', 'Frequência anual (%)', 'Média do bimestre', 'Resultado'],
          ...alunos.map(aluno => {
            const faltasAno = DIAS_BIMESTRES.reduce((total, numero) => total + turma.faltas(aluno, numero), 0);
            const media = calc.bimestre(aluno, bim).media;
            return [
              aluno.numero, aluno.nome, turma.faltas(aluno, bim), faltasAno,
              temFrequencia ? calc.frequencia(faltasAno) : '',
              media ?? '', media == null ? '' : media >= 7 ? 'Aprovado' : 'Pendente',
            ];
          }),
        ],
      },
      {
        nome: 'Conteúdo',
        orientacao: 'landscape',
        larguras: [14, 20, 70],
        colunasTexto: [2],
        colunasCalculadas: [],
        linhas: [
          ...metadados('Conteúdo ministrado', estado, turma, bim),
          ['Data', 'Quantidade de aulas', 'Conteúdo ministrado'],
          ...bimestre.aulas.map(aula => [formatarData(aula.data), numeroOuTexto(aula.qtd), aula.conteudo]),
        ],
      },
      {
        nome: 'Frequência',
        orientacao: 'landscape',
        larguras: [9, 28, ...Array(bimestre.aulas.length).fill(10), 15],
        colunasTexto: [1],
        colunasCalculadas: [bimestre.aulas.length + 2],
        linhas: [
          ...metadados('Registro de frequência', estado, turma, bim),
          ['Nº', 'Aluno', ...bimestre.aulas.map((_, indice) => `Aula ${indice + 1}`), 'Total de faltas'],
          ['', 'Data', ...bimestre.aulas.map(aula => formatarData(aula.data)), ''],
          ['', 'Aulas no dia', ...bimestre.aulas.map(aula => numeroOuTexto(aula.qtd)), ''],
          ...alunos.map(aluno => [
            aluno.numero, aluno.nome,
            ...bimestre.aulas.map((_, indice) => aluno.ausencias[`${bim}-${indice}-0`] ? 'F' : ''),
            turma.faltas(aluno, bim),
          ]),
        ],
      },
      {
        nome: 'Aproveitamento',
        orientacao: 'landscape',
        larguras: [9, 28, 15, 14, 10, 16, 13, 13],
        colunasTexto: [1],
        colunasCalculadas: [2, 3, 5, 6, 7],
        linhas: [
          ...metadados('Aproveitamento bimestral', estado, turma, bim),
          ['Nº', 'Aluno', 'Média contínua', 'Média extra', 'Prova', 'Média do bimestre', 'Total anual', 'Média anual'],
          ...alunos.map(aluno => {
            const resultado = calc.bimestre(aluno, bim);
            const anual = calc.anual(aluno);
            return [
              aluno.numero, aluno.nome, resultado.continua ?? '', resultado.extra ?? '',
              numeroOuTexto(aluno.notas[bim]?.prova), resultado.media ?? '',
              anual.total ?? '', anual.media ?? '',
            ];
          }),
        ],
      },
      {
        nome: 'Canhoto',
        orientacao: 'landscape',
        larguras: [9, 28, 12, 12, 12, 12, 13, 13],
        colunasTexto: [1],
        colunasCalculadas: [2, 3, 4, 5, 6, 7],
        linhas: [
          ...metadados('Canhoto / resumo final', estado, turma, bim),
          ['Nº', 'Aluno', '1º bimestre', '2º bimestre', '3º bimestre', '4º bimestre', 'Total anual', 'Média anual'],
          ...alunos.map(aluno => {
            const anual = calc.anual(aluno);
            return [aluno.numero, aluno.nome, ...anual.notas.map(nota => nota ?? ''), anual.total ?? '', anual.media ?? ''];
          }),
        ],
      },
    ];

    const arquivos = [
      {
        nome: '[Content_Types].xml',
        conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${planilhas.map((_, indice) => `<Override PartName="/xl/worksheets/sheet${indice + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/drawings/drawing${indice + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join('')}</Types>`,
      },
      {
        nome: '_rels/.rels',
        conteudo: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      },
      {
        nome: 'xl/workbook.xml',
        conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${planilhas.map((planilha, indice) => `<sheet name="${textoXml(planilha.nome)}" sheetId="${indice + 1}" r:id="rId${indice + 1}"/>`).join('')}</sheets></workbook>`,
      },
      {
        nome: 'xl/_rels/workbook.xml.rels',
        conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${planilhas.map((_, indice) => `<Relationship Id="rId${indice + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${indice + 1}.xml"/>`).join('')}<Relationship Id="rId${planilhas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
      },
      { nome: 'xl/styles.xml', conteudo: estilosXml() },
      ...planilhas.map((planilha, indice) => ({
        nome: `xl/worksheets/sheet${indice + 1}.xml`,
        conteudo: planilhaXml(planilha),
      })),
      ...planilhas.flatMap((_, indice) => [
        {
          nome: `xl/worksheets/_rels/sheet${indice + 1}.xml.rels`,
          conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${indice + 1}.xml"/></Relationships>`,
        },
        {
          nome: `xl/drawings/drawing${indice + 1}.xml`,
          conteudo: desenhoLogoXml(),
        },
        {
          nome: `xl/drawings/_rels/drawing${indice + 1}.xml.rels`,
          conteudo: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo-ccr.png"/></Relationships>',
        },
      ]),
      {
        nome: 'xl/media/logo-ccr.png',
        conteudo: logo,
      },
    ];

    const blob = new Blob([criarZip(arquivos)], { type: MIME_XLSX });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo(turma, bim);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
