import type { Borders, Cell, Fill, Worksheet } from "exceljs";
import { SISTEMA } from "@/lib/config";
import { calcTotal, dataHora, toNumber } from "@/lib/format";
import { agruparPorSetor, baixarBlob, nomeArquivo, type DadosRelatorio } from "./dados";

const PRETO = "FF0B0B0C";
const AMARELO = "FFF5C400";
const AMARELO_CLARO = "FFFFF4C2";
const CINZA = "FFF2F2F2";
const FMT_MOEDA = '"R$" #,##0.00';
const FMT_QTD = "#,##0.###";

const fill = (argb: string): Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const bordaFina: Partial<Borders> = {
  top: { style: "thin", color: { argb: "FFBFBFBF" } },
  left: { style: "thin", color: { argb: "FFBFBFBF" } },
  bottom: { style: "thin", color: { argb: "FFBFBFBF" } },
  right: { style: "thin", color: { argb: "FFBFBFBF" } },
};

function estilizarLinha(ws: Worksheet, linha: number, ate: number, fn: (c: Cell) => void) {
  for (let col = 1; col <= ate; col++) fn(ws.getCell(linha, col));
}

export async function exportarExcel(d: DadosRelatorio) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = SISTEMA;
  wb.created = new Date();

  // ------------------------------------------------------------------ Minuciosos
  const ws = wb.addWorksheet("Minuciosos", {
    pageSetup: {
      orientation: "landscape",
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
    },
    headerFooter: { oddFooter: "&LAuditoria nº " + d.auditoria.numero + "&RPágina &P de &N" },
  });
  const COLS = 8;
  ws.columns = [
    { key: "setor", width: 20 },
    { key: "chefe", width: 22 },
    { key: "codigo", width: 14 },
    { key: "descricao", width: 44 },
    { key: "fabricante", width: 20 },
    { key: "custo", width: 15 },
    { key: "qtd", width: 13 },
    { key: "total", width: 16 },
  ];

  ws.mergeCells(1, 1, 1, COLS);
  const titulo = ws.getCell(1, 1);
  titulo.value = `${SISTEMA} — RELATÓRIO DE MINUCIOSOS`;
  titulo.font = { bold: true, size: 14, color: { argb: AMARELO } };
  titulo.fill = fill(PRETO);
  titulo.alignment = { vertical: "middle", horizontal: "center" };
  ws.getRow(1).height = 26;

  const info: [string, string][] = [
    ["Auditoria", `nº ${d.auditoria.numero} — ${d.auditoria.status === "finalizada" ? "Finalizada" : "Em andamento"}`],
    ["Loja", `${d.loja.codigo} — ${d.loja.nome}`],
    ["Endereço", d.loja.endereco || "—"],
    ["Responsável da loja", d.loja.responsavel || "—"],
    ["Auditor", d.auditoria.auditor_nome],
    ["Início / Fim", `${dataHora(d.auditoria.data_inicio)}  /  ${dataHora(d.auditoria.data_fim)}`],
    ["Gerado em", dataHora(new Date().toISOString())],
  ];
  info.forEach(([k, v], i) => {
    const r = 2 + i;
    ws.mergeCells(r, 2, r, COLS);
    ws.getCell(r, 1).value = k;
    ws.getCell(r, 1).font = { bold: true };
    ws.getCell(r, 1).fill = fill(CINZA);
    ws.getCell(r, 2).value = v;
  });

  const linhaCab = 2 + info.length + 1;
  const cab = ["Setor", "Chefe do setor", "Código", "Descrição", "Fabricante", "Custo unitário", "Qtd. faltante", "Total"];
  ws.getRow(linhaCab).values = cab;
  ws.getRow(linhaCab).height = 20;
  estilizarLinha(ws, linhaCab, COLS, (c) => {
    c.font = { bold: true, color: { argb: AMARELO } };
    c.fill = fill(PRETO);
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    c.border = bordaFina;
  });
  ws.views = [{ state: "frozen", ySplit: linhaCab }];

  const grupos = agruparPorSetor(d.minuciosos);
  let r = linhaCab + 1;
  const primeiraLinhaDados = r;
  const linhasSubtotal: number[] = [];
  let somaGeral = 0;
  let qtdGeral = 0;

  for (const g of grupos) {
    const ini = r;
    for (const m of g.itens) {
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
      estilizarLinha(ws, r, COLS, (c) => (c.border = bordaFina));
      row.getCell(3).alignment = { horizontal: "left" };
      row.getCell(4).alignment = { wrapText: true, vertical: "top" };
      row.getCell(6).numFmt = FMT_MOEDA;
      row.getCell(7).numFmt = FMT_QTD;
      row.getCell(8).numFmt = FMT_MOEDA;
      r++;
    }
    const fim = r - 1;
    const sub = ws.getRow(r);
    sub.getCell(1).value = `Subtotal — ${g.setor}`;
    ws.mergeCells(r, 1, r, 6);
    sub.getCell(7).value = { formula: `SUBTOTAL(9,G${ini}:G${fim})`, result: g.quantidade };
    sub.getCell(8).value = { formula: `SUBTOTAL(9,H${ini}:H${fim})`, result: round2(g.total) };
    estilizarLinha(ws, r, COLS, (c) => {
      c.font = { bold: true };
      c.fill = fill(AMARELO_CLARO);
      c.border = bordaFina;
    });
    sub.getCell(1).alignment = { horizontal: "right" };
    sub.getCell(7).numFmt = FMT_QTD;
    sub.getCell(8).numFmt = FMT_MOEDA;
    linhasSubtotal.push(r);
    somaGeral += g.total;
    qtdGeral += g.quantidade;
    r++;
  }

  const ultimaLinhaDados = Math.max(r - 1, primeiraLinhaDados);
  const tot = ws.getRow(r);
  tot.getCell(1).value = "TOTAL GERAL";
  ws.mergeCells(r, 1, r, 6);
  tot.getCell(7).value = { formula: `SUBTOTAL(9,G${primeiraLinhaDados}:G${ultimaLinhaDados})`, result: qtdGeral };
  tot.getCell(8).value = { formula: `SUBTOTAL(9,H${primeiraLinhaDados}:H${ultimaLinhaDados})`, result: round2(somaGeral) };
  tot.height = 22;
  estilizarLinha(ws, r, COLS, (c) => {
    c.font = { bold: true, size: 12, color: { argb: PRETO } };
    c.fill = fill(AMARELO);
    c.border = bordaFina;
    c.alignment = { vertical: "middle" };
  });
  tot.getCell(1).alignment = { horizontal: "right", vertical: "middle" };
  tot.getCell(7).numFmt = FMT_QTD;
  tot.getCell(8).numFmt = FMT_MOEDA;
  ws.pageSetup.printTitlesRow = `${linhaCab}:${linhaCab}`;

  // ------------------------------------------------------------- Resumo por setor
  const rs = wb.addWorksheet("Resumo por setor", {
    pageSetup: { orientation: "portrait", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  rs.columns = [{ width: 24 }, { width: 30 }, { width: 10 }, { width: 14 }, { width: 18 }];
  rs.mergeCells(1, 1, 1, 5);
  const t2 = rs.getCell(1, 1);
  t2.value = `RESUMO POR SETOR — Auditoria nº ${d.auditoria.numero} — Loja ${d.loja.codigo}`;
  t2.font = { bold: true, size: 13, color: { argb: AMARELO } };
  t2.fill = fill(PRETO);
  t2.alignment = { horizontal: "center", vertical: "middle" };
  rs.getRow(1).height = 24;
  rs.getRow(3).values = ["Setor", "Chefe(s) do setor", "Itens", "Qtd. faltante", "Total"];
  estilizarLinha(rs, 3, 5, (c) => {
    c.font = { bold: true, color: { argb: AMARELO } };
    c.fill = fill(PRETO);
    c.border = bordaFina;
    c.alignment = { horizontal: "center" };
  });
  const faixaA = `Minuciosos!$A$${primeiraLinhaDados}:$A$${ultimaLinhaDados}`;
  const faixaG = `Minuciosos!$G$${primeiraLinhaDados}:$G$${ultimaLinhaDados}`;
  const faixaH = `Minuciosos!$H$${primeiraLinhaDados}:$H$${ultimaLinhaDados}`;
  let rr = 4;
  for (const g of grupos) {
    const row = rs.getRow(rr);
    row.getCell(1).value = g.setor;
    row.getCell(2).value = g.chefes.join(", ");
    row.getCell(3).value = { formula: `COUNTIF(${faixaA},A${rr})`, result: g.itens.length };
    row.getCell(4).value = { formula: `SUMIF(${faixaA},A${rr},${faixaG})`, result: g.quantidade };
    row.getCell(5).value = { formula: `SUMIF(${faixaA},A${rr},${faixaH})`, result: round2(g.total) };
    estilizarLinha(rs, rr, 5, (c) => (c.border = bordaFina));
    row.getCell(4).numFmt = FMT_QTD;
    row.getCell(5).numFmt = FMT_MOEDA;
    rr++;
  }
  const totRow = rs.getRow(rr);
  totRow.getCell(1).value = "TOTAL GERAL";
  totRow.getCell(3).value = { formula: `SUM(C4:C${Math.max(rr - 1, 4)})`, result: d.minuciosos.length };
  totRow.getCell(4).value = { formula: `SUM(D4:D${Math.max(rr - 1, 4)})`, result: qtdGeral };
  totRow.getCell(5).value = { formula: `SUM(E4:E${Math.max(rr - 1, 4)})`, result: round2(somaGeral) };
  estilizarLinha(rs, rr, 5, (c) => {
    c.font = { bold: true };
    c.fill = fill(AMARELO);
    c.border = bordaFina;
  });
  totRow.getCell(4).numFmt = FMT_QTD;
  totRow.getCell(5).numFmt = FMT_MOEDA;

  const buffer = await wb.xlsx.writeBuffer();
  baixarBlob(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    nomeArquivo(d, "minuciosos", "xlsx"),
  );
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
