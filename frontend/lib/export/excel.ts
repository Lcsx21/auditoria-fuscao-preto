import type { Borders, Cell, Fill, Font, Worksheet } from "exceljs";
import { SISTEMA } from "@/lib/config";
import { SIMBOLO_PNG_BASE64 } from "./simbolo-png";
import { calcTotal, dataHora, toNumber } from "@/lib/format";
import { agruparPorSetor, baixarBlob, nomeArquivo, type DadosRelatorio } from "./dados";

// Paleta da marca
const PRETO = "FF0B0B0C";
const GRAFITE = "FF232326";
const AMARELO = "FFF5C400";
const AMARELO_CLARO = "FFFFF4C2";
const ZEBRA = "FFF8F8F6";
const CINZA_KPI = "FFF2F2F0";
const CINZA_TEXTO = "FF6E6E70";
const LINHA = "FFE2E2DF";
const BRANCO = "FFFFFFFF";

const FMT_MOEDA = '"R$" #,##0.00';
const FMT_QTD = "#,##0.###";
const FONTE = "Calibri";

const fill = (argb: string): Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const fonte = (f: Partial<Font> = {}): Partial<Font> => ({ name: FONTE, size: 10, color: { argb: PRETO }, ...f });
const bordaBaixo = (argb = LINHA, style: "thin" | "medium" = "thin"): Partial<Borders> => ({ bottom: { style, color: { argb } } });
const bordaGrade: Partial<Borders> = {
  top: { style: "thin", color: { argb: LINHA } },
  left: { style: "thin", color: { argb: LINHA } },
  bottom: { style: "thin", color: { argb: LINHA } },
  right: { style: "thin", color: { argb: LINHA } },
};

function faixa(ws: Worksheet, linha: number, de: number, ate: number, fn: (c: Cell) => void) {
  for (let col = de; col <= ate; col++) fn(ws.getCell(linha, col));
}

/** Escreve um valor em células mescladas e aplica o estilo em todas elas. */
function bloco(
  ws: Worksheet,
  linha: number,
  de: number,
  ate: number,
  valor: Cell["value"],
  estilo: { font?: Partial<Font>; fill?: string; align?: Partial<Cell["alignment"]>; numFmt?: string; border?: Partial<Borders> } = {},
) {
  if (ate > de) ws.mergeCells(linha, de, linha, ate);
  const c = ws.getCell(linha, de);
  c.value = valor;
  if (estilo.numFmt) c.numFmt = estilo.numFmt;
  faixa(ws, linha, de, ate, (x) => {
    x.font = fonte(estilo.font);
    if (estilo.fill) x.fill = fill(estilo.fill);
    if (estilo.border) x.border = estilo.border;
    x.alignment = { vertical: "middle", ...estilo.align };
  });
  return c;
}

export async function exportarExcel(d: DadosRelatorio) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = SISTEMA;
  wb.created = new Date();
  const simbolo = wb.addImage({ base64: SIMBOLO_PNG_BASE64, extension: "png" });

  const grupos = agruparPorSetor(d.minuciosos);
  const status = d.auditoria.status === "finalizada" ? "Finalizada" : "Em andamento";
  const emitido = dataHora(new Date().toISOString());
  const somaGeral = round2(grupos.reduce((s, g) => s + g.total, 0));
  const qtdGeral = grupos.reduce((s, g) => s + g.quantidade, 0);

  // A capa é criada primeiro para ser a primeira aba; é preenchida no fim,
  // quando já se sabe em que linhas ficaram os totais da aba de minuciosos.
  const capa = wb.addWorksheet("Capa", {
    properties: { tabColor: { argb: AMARELO } },
    views: [{ showGridLines: false }],
    pageSetup: {
      orientation: "portrait",
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      horizontalCentered: true,
      margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
    },
  });

  // ------------------------------------------------------------------ Minuciosos
  const ws = wb.addWorksheet("Minuciosos", {
    properties: { tabColor: { argb: PRETO } },
    pageSetup: {
      orientation: "landscape",
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
    },
    headerFooter: {
      oddFooter: `&L&8${SISTEMA} · Auditoria nº ${d.auditoria.numero} · Loja ${d.loja.codigo}&R&8Página &P de &N`,
    },
  });
  const COLS = 8;
  ws.columns = [
    { key: "setor", width: 18 },
    { key: "chefe", width: 20 },
    { key: "codigo", width: 14 },
    { key: "descricao", width: 46 },
    { key: "fabricante", width: 20 },
    { key: "custo", width: 15 },
    { key: "qtd", width: 13 },
    { key: "total", width: 17 },
  ];

  // Cabeçalho
  bloco(ws, 1, 1, COLS, "Minha Auditoria", { font: { bold: true, size: 10, color: { argb: BRANCO } }, fill: PRETO, align: { indent: 4 } });
  ws.getRow(1).height = 24;
  ws.addImage(simbolo, { tl: { col: 0.12, row: 0.12 }, ext: { width: 24, height: 24 }, editAs: "oneCell" });
  bloco(ws, 2, 1, COLS, "Relatório de minuciosos", {
    font: { bold: true, size: 18, color: { argb: BRANCO } },
    fill: PRETO,
    align: { indent: 1 },
  });
  ws.getRow(2).height = 30;
  bloco(ws, 3, 1, COLS, `Auditoria Nº ${String(d.auditoria.numero).padStart(4, "0")}  ·  Loja ${d.loja.codigo} - ${d.loja.nome}  ·  ${status}`, {
    font: { size: 10, color: { argb: "FFBDBDBD" } },
    fill: PRETO,
    align: { indent: 1 },
  });
  ws.getRow(3).height = 20;
  faixa(ws, 4, 1, COLS, (c) => (c.fill = fill(AMARELO)));
  ws.getRow(4).height = 4;
  ws.getRow(5).height = 8;

  // Dados em duas colunas: rótulo | valor (B:D)   rótulo | valor (F:H)
  const pares: [string, string][] = [
    ["Loja", `${d.loja.codigo} - ${d.loja.nome}`],
    ["Auditor", d.auditoria.auditor_nome],
    ["Endereço", d.loja.endereco || "-"],
    ["Início", dataHora(d.auditoria.data_inicio)],
    ["Responsável", d.loja.responsavel || "-"],
    ["Fim", dataHora(d.auditoria.data_fim)],
  ];
  for (let i = 0; i < pares.length; i += 2) {
    const r = 6 + i / 2;
    const [k1, v1] = pares[i];
    const [k2, v2] = pares[i + 1];
    const rotulo = { font: { bold: true, size: 9, color: { argb: CINZA_TEXTO } }, border: bordaBaixo() };
    const valor = { font: { size: 10 }, border: bordaBaixo(), align: { wrapText: true } };
    bloco(ws, r, 1, 1, k1, rotulo);
    bloco(ws, r, 2, 4, v1, valor);
    bloco(ws, r, 5, 5, k2, rotulo);
    bloco(ws, r, 6, 8, v2, valor);
    ws.getRow(r).height = 19;
  }

  const linhaCab = 6 + pares.length / 2 + 1;
  ws.getRow(linhaCab - 1).height = 10;
  const cab = ["Setor", "Chefe do setor", "Código", "Descrição", "Fabricante", "Custo unitário", "Qtd. faltante", "Total"];
  cab.forEach((t, i) => (ws.getCell(linhaCab, i + 1).value = t));
  ws.getRow(linhaCab).height = 24;
  faixa(ws, linhaCab, 1, COLS, (c) => {
    c.font = fonte({ bold: true, size: 10, color: { argb: BRANCO } });
    c.fill = fill(PRETO);
    c.alignment = { vertical: "middle", horizontal: "left", indent: 1, wrapText: true };
    c.border = { bottom: { style: "medium", color: { argb: AMARELO } } };
  });
  for (let col = 6; col <= 8; col++) ws.getCell(linhaCab, col).alignment = { vertical: "middle", horizontal: "right", wrapText: true };
  ws.views = [{ state: "frozen", ySplit: linhaCab, showGridLines: false }];

  let r = linhaCab + 1;
  const primeiraLinhaDados = r;

  for (const g of grupos) {
    // Faixa do setor
    bloco(ws, r, 1, COLS, `${g.setor}${g.chefes.length ? `   ·   Chefe: ${g.chefes.join(", ")}` : ""}   ·   ${g.itens.length} ${g.itens.length === 1 ? "item" : "itens"}`, {
      font: { bold: true, size: 10, color: { argb: AMARELO } },
      fill: GRAFITE,
      align: { indent: 1 },
    });
    ws.getRow(r).height = 20;
    r++;

    const ini = r;
    g.itens.forEach((m, i) => {
      const custo = toNumber(m.custo_unitario);
      const qtd = toNumber(m.quantidade_faltante);
      const row = ws.getRow(r);
      row.getCell(1).value = m.setor;
      row.getCell(2).value = m.chefe_setor;
      row.getCell(3).value = m.codigo_produto;
      row.getCell(4).value = m.descricao;
      row.getCell(5).value = m.fabricante;
      row.getCell(6).value = custo;
      row.getCell(7).value = qtd;
      row.getCell(8).value = { formula: `F${r}*G${r}`, result: calcTotal(custo, qtd) };
      faixa(ws, r, 1, COLS, (c) => {
        c.font = fonte();
        c.border = bordaBaixo();
        c.alignment = { vertical: "middle", indent: 1 };
        if (i % 2 === 1) c.fill = fill(ZEBRA);
      });
      row.getCell(4).alignment = { vertical: "middle", indent: 1, wrapText: true };
      row.getCell(1).font = fonte({ color: { argb: CINZA_TEXTO } });
      row.getCell(3).font = fonte({ bold: true });
      for (const col of [6, 7, 8]) row.getCell(col).alignment = { vertical: "middle", horizontal: "right" };
      row.getCell(6).numFmt = FMT_MOEDA;
      row.getCell(7).numFmt = FMT_QTD;
      row.getCell(8).numFmt = FMT_MOEDA;
      row.getCell(8).font = fonte({ bold: true });
      row.height = m.descricao.length > 48 ? 30 : 18;
      r++;
    });
    const fim = r - 1;

    // Subtotal do setor
    bloco(ws, r, 1, 6, `Subtotal ${g.setor}`, {
      font: { bold: true },
      fill: AMARELO_CLARO,
      align: { horizontal: "right", indent: 1 },
      border: { top: { style: "thin", color: { argb: AMARELO } } },
    });
    bloco(ws, r, 7, 7, { formula: `SUBTOTAL(9,G${ini}:G${fim})`, result: g.quantidade }, {
      font: { bold: true },
      fill: AMARELO_CLARO,
      numFmt: FMT_QTD,
      align: { horizontal: "right" },
      border: { top: { style: "thin", color: { argb: AMARELO } } },
    });
    bloco(ws, r, 8, 8, { formula: `SUBTOTAL(9,H${ini}:H${fim})`, result: round2(g.total) }, {
      font: { bold: true },
      fill: AMARELO_CLARO,
      numFmt: FMT_MOEDA,
      align: { horizontal: "right" },
      border: { top: { style: "thin", color: { argb: AMARELO } } },
    });
    ws.getRow(r).height = 20;
    r++;
    ws.getRow(r).height = 6; // respiro entre setores
    r++;
  }

  const ultimaLinhaDados = Math.max(r - 1, primeiraLinhaDados);
  const linhaTotal = r;
  bloco(ws, r, 1, 6, "Total geral", {
    font: { bold: true, size: 12, color: { argb: AMARELO } },
    fill: PRETO,
    align: { horizontal: "right", indent: 1 },
  });
  bloco(ws, r, 7, 7, { formula: `SUBTOTAL(9,G${primeiraLinhaDados}:G${ultimaLinhaDados})`, result: qtdGeral }, {
    font: { bold: true, size: 12, color: { argb: BRANCO } },
    fill: PRETO,
    numFmt: FMT_QTD,
    align: { horizontal: "right" },
  });
  bloco(ws, r, 8, 8, { formula: `SUBTOTAL(9,H${primeiraLinhaDados}:H${ultimaLinhaDados})`, result: somaGeral }, {
    font: { bold: true, size: 12, color: { argb: PRETO } },
    fill: AMARELO,
    numFmt: FMT_MOEDA,
    align: { horizontal: "right" },
  });
  ws.getRow(r).height = 26;
  r += 2;
  bloco(ws, r, 1, COLS, `Emitido em ${emitido} pelo sistema Minha Auditoria.`, {
    font: { italic: true, size: 8, color: { argb: CINZA_TEXTO } },
  });
  ws.pageSetup.printTitlesRow = `${linhaCab}:${linhaCab}`;

  // ------------------------------------------------------------------------ Capa
  // Colunas: A e H são margens; B..G recebem o conteúdo.
  capa.columns = [{ width: 3 }, { width: 22 }, { width: 18 }, { width: 14 }, { width: 14 }, { width: 16 }, { width: 18 }, { width: 3 }];
  const C1 = 2;
  const C6 = 7;
  const preto = (linha: number, h: number) => {
    faixa(capa, linha, 1, 8, (c) => (c.fill = fill(PRETO)));
    capa.getRow(linha).height = h;
  };

  preto(1, 14);
  preto(2, 24);
  bloco(capa, 2, C1, C6, "Minha Auditoria", { font: { bold: true, size: 11, color: { argb: BRANCO } }, fill: PRETO, align: { indent: 4 } });
  capa.addImage(simbolo, { tl: { col: 1, row: 1.05 }, ext: { width: 28, height: 28 }, editAs: "oneCell" });
  preto(3, 12);
  preto(4, 34);
  bloco(capa, 4, C1, C6, "Relatório de", { font: { bold: true, size: 26, color: { argb: BRANCO } }, fill: PRETO });
  preto(5, 34);
  bloco(capa, 5, C1, C6, "minuciosos", { font: { bold: true, size: 26, color: { argb: AMARELO } }, fill: PRETO });
  preto(6, 20);
  bloco(capa, 6, C1, C6, "Falta de produtos, agrupada por setor", {
    font: { size: 11, color: { argb: "FFBDBDBD" } },
    fill: PRETO,
  });
  preto(7, 16);
  preto(8, 14);
  bloco(capa, 8, C1, C1, "Loja", { font: { size: 9, color: { argb: "FF9A9A9A" } }, fill: PRETO });
  bloco(capa, 8, 6, C6, "Auditoria", {
    font: { size: 9, color: { argb: "FF9A9A9A" } },
    fill: PRETO,
    align: { horizontal: "right" },
  });
  preto(9, 30);
  bloco(capa, 9, C1, 5, `${d.loja.codigo} - ${d.loja.nome}`, {
    font: { bold: true, size: 17, color: { argb: BRANCO } },
    fill: PRETO,
  });
  bloco(capa, 9, 6, C6, `Nº ${String(d.auditoria.numero).padStart(4, "0")}`, {
    font: { bold: true, size: 22, color: { argb: AMARELO } },
    fill: PRETO,
    align: { horizontal: "right" },
  });
  preto(10, 14);
  faixa(capa, 11, 1, 8, (c) => (c.fill = fill(AMARELO)));
  capa.getRow(11).height = 5;
  capa.getRow(12).height = 16;

  // Indicadores (ligados às fórmulas da aba Minuciosos)
  const kpis: { rotulo: string; valor: Cell["value"]; fmt?: string; cols: [number, number]; destaque?: boolean }[] = [
    {
      rotulo: "Itens registrados",
      valor: d.minuciosos.length, // vira fórmula depois que o resumo é montado
      cols: [2, 2],
    },
    { rotulo: "Setores", valor: grupos.length, cols: [3, 3] },
    {
      rotulo: "Quantidade faltante",
      valor: { formula: `Minuciosos!G${linhaTotal}`, result: qtdGeral },
      fmt: FMT_QTD,
      cols: [4, 5],
    },
    {
      rotulo: "Valor total das faltas",
      valor: { formula: `Minuciosos!H${linhaTotal}`, result: somaGeral },
      fmt: FMT_MOEDA,
      cols: [6, 7],
      destaque: true,
    },
  ];
  for (const k of kpis) {
    const cor = k.destaque ? AMARELO : CINZA_KPI;
    bloco(capa, 13, k.cols[0], k.cols[1], k.rotulo, {
      font: { size: 9, color: { argb: k.destaque ? PRETO : CINZA_TEXTO } },
      fill: cor,
      align: { indent: 1, vertical: "bottom" },
    });
    bloco(capa, 14, k.cols[0], k.cols[1], k.valor, {
      font: { bold: true, size: 18 },
      fill: cor,
      numFmt: k.fmt,
      align: { indent: 1, horizontal: "left" },
    });
  }
  capa.getRow(13).height = 20;
  capa.getRow(14).height = 32;
  capa.getRow(15).height = 16;

  // Dados da auditoria
  const titulo = (linha: number, texto: string) => {
    bloco(capa, linha, C1, C6, texto, {
      font: { bold: true, size: 10 },
      border: { bottom: { style: "medium", color: { argb: AMARELO } } },
    });
    capa.getRow(linha).height = 20;
  };
  titulo(16, "Dados da auditoria");
  const dados: [string, string][] = [
    ["Endereço", d.loja.endereco || "-"],
    ["Responsável da loja", d.loja.responsavel || "-"],
    ["Auditor", d.auditoria.auditor_nome],
    ["Situação", status],
    ["Início / Fim", `${dataHora(d.auditoria.data_inicio)}  /  ${dataHora(d.auditoria.data_fim)}`],
    ["Emitido em", emitido],
  ];
  dados.forEach(([k, v], i) => {
    const linha = 17 + i;
    bloco(capa, linha, C1, C1, k, { font: { size: 9, color: { argb: CINZA_TEXTO } }, border: bordaBaixo() });
    bloco(capa, linha, 3, C6, v, { font: { bold: true, size: 10 }, border: bordaBaixo(), align: { wrapText: true } });
    capa.getRow(linha).height = k === "Endereço" && v.length > 60 ? 30 : 19;
  });
  capa.getRow(23).height = 14;

  // Resumo por setor (fórmulas sobre a aba Minuciosos)
  titulo(24, "Resumo por setor");
  const cabResumo: [number, number, string, "left" | "right"][] = [
    [2, 2, "Setor", "left"],
    [3, 4, "Chefe(s)", "left"],
    [5, 5, "Itens", "right"],
    [6, 6, "Qtd. faltante", "right"],
    [7, 7, "Total", "right"],
  ];
  const linhaCabResumo = 25;
  for (const [de, ate, t, h] of cabResumo) {
    bloco(capa, linhaCabResumo, de, ate, t, {
      font: { bold: true, size: 9, color: { argb: BRANCO } },
      fill: PRETO,
      align: { horizontal: h, indent: 1 },
    });
  }
  capa.getRow(linhaCabResumo).height = 20;

  const faixaA = `Minuciosos!$A$${primeiraLinhaDados}:$A$${ultimaLinhaDados}`;
  const faixaG = `Minuciosos!$G$${primeiraLinhaDados}:$G$${ultimaLinhaDados}`;
  const faixaH = `Minuciosos!$H$${primeiraLinhaDados}:$H$${ultimaLinhaDados}`;
  let rr = linhaCabResumo + 1;
  const iniResumo = rr;
  grupos.forEach((g, i) => {
    const z = i % 2 === 1 ? ZEBRA : undefined;
    const base = { border: bordaBaixo(), fill: z };
    bloco(capa, rr, 2, 2, g.setor, { ...base, font: { bold: true }, align: { indent: 1 } });
    bloco(capa, rr, 3, 4, g.chefes.join(", ") || "-", { ...base, align: { indent: 1, wrapText: true } });
    bloco(capa, rr, 5, 5, { formula: `COUNTIF(${faixaA},B${rr})`, result: g.itens.length }, { ...base, align: { horizontal: "right" } });
    bloco(capa, rr, 6, 6, { formula: `SUMIF(${faixaA},B${rr},${faixaG})`, result: g.quantidade }, {
      ...base,
      numFmt: FMT_QTD,
      align: { horizontal: "right" },
    });
    bloco(capa, rr, 7, 7, { formula: `SUMIF(${faixaA},B${rr},${faixaH})`, result: round2(g.total) }, {
      ...base,
      font: { bold: true },
      numFmt: FMT_MOEDA,
      align: { horizontal: "right" },
    });
    capa.getRow(rr).height = 19;
    rr++;
  });
  const fimResumo = Math.max(rr - 1, iniResumo);
  // Itens registrados = soma da coluna "Itens" do resumo
  capa.getCell(14, 2).value = { formula: `SUM(E${iniResumo}:E${fimResumo})`, result: d.minuciosos.length };

  bloco(capa, rr, 2, 4, "Total geral", { font: { bold: true, color: { argb: AMARELO } }, fill: PRETO, align: { indent: 1 } });
  bloco(capa, rr, 5, 5, { formula: `SUM(E${iniResumo}:E${fimResumo})`, result: d.minuciosos.length }, {
    font: { bold: true, color: { argb: BRANCO } },
    fill: PRETO,
    align: { horizontal: "right" },
  });
  bloco(capa, rr, 6, 6, { formula: `SUM(F${iniResumo}:F${fimResumo})`, result: qtdGeral }, {
    font: { bold: true, color: { argb: BRANCO } },
    fill: PRETO,
    numFmt: FMT_QTD,
    align: { horizontal: "right" },
  });
  bloco(capa, rr, 7, 7, { formula: `SUM(G${iniResumo}:G${fimResumo})`, result: somaGeral }, {
    font: { bold: true },
    fill: AMARELO,
    numFmt: FMT_MOEDA,
    align: { horizontal: "right" },
  });
  capa.getRow(rr).height = 22;
  rr += 2;
  bloco(capa, rr, C1, C6, "Os valores desta capa são calculados a partir da aba Minuciosos.", {
    font: { italic: true, size: 8, color: { argb: CINZA_TEXTO } },
  });

  const buffer = await wb.xlsx.writeBuffer();
  baixarBlob(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    nomeArquivo(d, "minuciosos", "xlsx"),
  );
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
