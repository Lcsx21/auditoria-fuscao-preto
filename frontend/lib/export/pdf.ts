import type { jsPDF as JsPDF } from "jspdf";
import { PDF_CONSOLIDADO_ASSINATURAS, PDF_INDIVIDUAL_QUADROS, SISTEMA } from "@/lib/config";
import { dataHora, moeda, quantidade, toNumber } from "@/lib/format";
import type { Minucioso } from "@/lib/types";
import { agruparPorSetor, baixarBlob, nomeArquivo, type DadosRelatorio } from "./dados";

type RGB = [number, number, number];
const PRETO: RGB = [11, 11, 12];
const AMARELO: RGB = [255, 255, 0]; // amarelo da faixa do modelo
const AMARELO_MARCA: RGB = [245, 196, 0];
const AMARELO_CLARO: RGB = [255, 244, 194];
const CINZA: RGB = [238, 238, 238];
const VERMELHO: RGB = [204, 0, 0];

async function novoDoc(orientation: "portrait" | "landscape") {
  const { jsPDF } = await import("jspdf");
  return new jsPDF({ orientation, unit: "mm", format: "a4", compress: true });
}

/** Escreve texto centralizado na célula, reduzindo a fonte se não couber. */
function textoNaCelula(
  doc: JsPDF,
  texto: string,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { size?: number; bold?: boolean; color?: RGB; align?: "center" | "left" } = {},
) {
  const { size = 10, bold = true, color = PRETO, align = "center" } = opts;
  doc.setFont("helvetica", bold ? "bold" : "normal");
  doc.setTextColor(...color);
  let s = size;
  const larguraUtil = w - 3;
  doc.setFontSize(s);
  let linhas: string[] = doc.splitTextToSize(texto || "", larguraUtil);
  const alturaLinha = () => (s * 0.3528) * 1.15;
  while (s > 6 && linhas.length * alturaLinha() > h - 1) {
    s -= 0.5;
    doc.setFontSize(s);
    linhas = doc.splitTextToSize(texto || "", larguraUtil);
  }
  const maxLinhas = Math.max(1, Math.floor((h - 1) / alturaLinha()));
  if (linhas.length > maxLinhas) {
    linhas = linhas.slice(0, maxLinhas);
    linhas[maxLinhas - 1] = linhas[maxLinhas - 1].replace(/.{0,3}$/, "...");
  }
  const blocoH = linhas.length * alturaLinha();
  const yIni = y + (h - blocoH) / 2 + alturaLinha() * 0.78;
  linhas.forEach((ln, i) => {
    const yy = yIni + i * alturaLinha();
    if (align === "center") doc.text(ln, x + w / 2, yy, { align: "center" });
    else doc.text(ln, x + 1.5, yy);
  });
}

function desenharPaginaIndividual(doc: JsPDF, d: DadosRelatorio, m: Minucioso, idx: number, total: number) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const mx = 12;
  const w = pageW - mx * 2;
  const labelW = 34;
  doc.setLineWidth(0.3);
  doc.setDrawColor(...PRETO);

  // Cabeçalho da página
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(60, 60, 60);
  doc.text(dataHora(new Date().toISOString()), mx, 8);
  doc.text(SISTEMA, pageW / 2, 8, { align: "center" });
  doc.text(`Auditoria nº ${d.auditoria.numero}`, pageW - mx, 8, { align: "right" });

  // Título
  let y = 13;
  const hTit = 7;
  doc.rect(mx, y, w, hTit);
  textoNaCelula(doc, "RELATÓRIO MINUCIOSO", mx, y, w, hTit, { size: 13 });
  y += hTit;
  doc.rect(mx, y, w, hTit);
  textoNaCelula(doc, "DE FALTA DE PRODUTOS", mx, y, w, hTit, { size: 13 });
  y += hTit;
  doc.rect(mx, y, w, 2);
  y += 2;

  // Campos
  const custo = toNumber(m.custo_unitario);
  const linhas: { label: string; valor: string; cinza?: boolean; vermelho?: boolean }[] = [
    { label: "SETOR", valor: m.setor, cinza: true },
    { label: "CHEFE SETOR", valor: m.chefe_setor || "—" },
    { label: "PRODUTO", valor: m.codigo_produto },
    { label: "DESCRIÇÃO", valor: m.descricao || "—" },
    { label: "FABRICANTE", valor: m.fabricante || "—", cinza: true },
    { label: "CUSTO", valor: moeda(custo) },
    { label: "FALTA", valor: quantidade(m.quantidade_faltante), vermelho: true },
    { label: "TOTAL", valor: moeda(m.total) },
  ];
  const hLin = 6.5;
  for (const l of linhas) {
    if (l.cinza) {
      doc.setFillColor(...CINZA);
      doc.rect(mx + labelW, y, w - labelW, hLin, "F");
    }
    doc.rect(mx, y, labelW, hLin);
    doc.rect(mx + labelW, y, w - labelW, hLin);
    textoNaCelula(doc, l.label, mx, y, labelW, hLin, { size: 9.5 });
    textoNaCelula(doc, l.valor, mx + labelW, y, w - labelW, hLin, {
      size: 9.5,
      color: l.vermelho ? VERMELHO : PRETO,
    });
    y += hLin;
  }

  // Faixa amarela
  doc.setFillColor(...AMARELO);
  doc.rect(mx, y, w, 4, "FD");
  y += 4;

  // Quadros em branco para preenchimento manual
  const rodapeY = pageH - 10;
  const n = PDF_INDIVIDUAL_QUADROS.length;
  if (n > 0) {
    const hQuadro = (rodapeY - 3 - y) / n;
    for (const q of PDF_INDIVIDUAL_QUADROS) {
      doc.rect(mx, y, labelW, hQuadro);
      doc.rect(mx + labelW, y, w - labelW, hQuadro);
      textoNaCelula(doc, q, mx, y, labelW, hQuadro, { size: 8.5 });
      y += hQuadro;
    }
  }

  // Rodapé
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(60, 60, 60);
  doc.text(
    `Loja ${d.loja.codigo} — ${d.loja.nome}  ·  Auditor: ${d.auditoria.auditor_nome}  ·  Início: ${dataHora(d.auditoria.data_inicio)}`,
    mx,
    rodapeY + 4,
  );
  doc.text(`Item ${idx + 1} de ${total}`, pageW - mx, rodapeY + 4, { align: "right" });
}

/** PDF individual no layout do modelo: uma página por minucioso. */
export async function exportarPdfIndividual(d: DadosRelatorio, itens: Minucioso[]) {
  if (itens.length === 0) return;
  const doc = await novoDoc("portrait");
  const ordenados = agruparPorSetor(itens).flatMap((g) => g.itens);
  ordenados.forEach((m, i) => {
    if (i > 0) doc.addPage();
    desenharPaginaIndividual(doc, d, m, i, ordenados.length);
  });
  const sufixo = itens.length === 1 ? `minucioso-${itens[0].codigo_produto}` : "minuciosos-individuais";
  doc.setProperties({ title: `Relatório minucioso — Auditoria ${d.auditoria.numero}` });
  baixarBlob(doc.output("blob"), nomeArquivo(d, sufixo, "pdf"));
}

/** PDF consolidado da auditoria: todos os minuciosos agrupados por setor. */
export async function exportarPdfConsolidado(d: DadosRelatorio) {
  const doc = await novoDoc("landscape");
  const { autoTable } = await import("jspdf-autotable");
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const mx = 12;

  // Faixa de título
  doc.setFillColor(...PRETO);
  doc.rect(0, 0, pageW, 20, "F");
  doc.setFillColor(...AMARELO_MARCA);
  doc.rect(0, 20, pageW, 1.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...AMARELO_MARCA);
  doc.text(SISTEMA, mx, 12.5);
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text("RELATÓRIO CONSOLIDADO DE MINUCIOSOS", pageW - mx, 12.5, { align: "right" });

  // Informações
  const grupos = agruparPorSetor(d.minuciosos);
  const qtdTotal = grupos.reduce((s, g) => s + g.quantidade, 0);
  const valorTotal = grupos.reduce((s, g) => s + g.total, 0);
  const status = d.auditoria.status === "finalizada" ? "FINALIZADA" : "EM ANDAMENTO";

  const info: [string, string][] = [
    ["Auditoria", `nº ${d.auditoria.numero} — ${status}`],
    ["Loja", `${d.loja.codigo} — ${d.loja.nome}`],
    ["Endereço", d.loja.endereco || "—"],
    ["Responsável da loja", d.loja.responsavel || "—"],
    ["Auditor", d.auditoria.auditor_nome],
    ["Início", dataHora(d.auditoria.data_inicio)],
    ["Fim", dataHora(d.auditoria.data_fim)],
    ["Emitido em", dataHora(new Date().toISOString())],
  ];
  let y = 28;
  const colW = (pageW - mx * 2) / 2;
  info.forEach(([k, v], i) => {
    const col = i % 2;
    const lin = Math.floor(i / 2);
    const x = mx + col * colW;
    const yy = y + lin * 5.5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    doc.text(`${k}:`, x, yy);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PRETO);
    doc.text(doc.splitTextToSize(v, colW - 40)[0] ?? "", x + 36, yy);
  });
  y += Math.ceil(info.length / 2) * 5.5 + 2;

  // Indicadores
  const cards: [string, string][] = [
    ["Itens registrados", String(d.minuciosos.length)],
    ["Setores", String(grupos.length)],
    ["Quantidade faltante", quantidade(qtdTotal)],
    ["Valor total das faltas", moeda(valorTotal)],
  ];
  const cw = (pageW - mx * 2 - 3 * 4) / 4;
  cards.forEach(([k, v], i) => {
    const x = mx + i * (cw + 4);
    const destaque = i === 3;
    doc.setFillColor(...(destaque ? AMARELO_MARCA : CINZA));
    doc.rect(x, y, cw, 14, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(70, 70, 70);
    doc.text(k.toUpperCase(), x + 3, y + 5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...PRETO);
    doc.text(v, x + 3, y + 11.5);
  });
  y += 19;

  // Tabela agrupada por setor
  type Celula = string | { content: string; colSpan?: number; styles?: Record<string, unknown> };
  const body: Celula[][] = [];
  for (const g of grupos) {
    body.push([
      {
        content: `SETOR: ${g.setor}${g.chefes.length ? `   ·   CHEFE: ${g.chefes.join(", ")}` : ""}`,
        colSpan: 6,
        styles: { fillColor: PRETO, textColor: AMARELO_MARCA, fontStyle: "bold" },
      },
    ]);
    for (const m of g.itens) {
      body.push([
        m.codigo_produto,
        m.descricao,
        m.fabricante,
        moeda(m.custo_unitario),
        quantidade(m.quantidade_faltante),
        moeda(m.total),
      ]);
    }
    body.push([
      { content: `Subtotal — ${g.setor}`, colSpan: 4, styles: { halign: "right", fontStyle: "bold", fillColor: AMARELO_CLARO } },
      { content: quantidade(g.quantidade), styles: { halign: "right", fontStyle: "bold", fillColor: AMARELO_CLARO } },
      { content: moeda(g.total), styles: { halign: "right", fontStyle: "bold", fillColor: AMARELO_CLARO } },
    ]);
  }

  autoTable(doc, {
    startY: y,
    margin: { left: mx, right: mx, bottom: 14 },
    head: [["Código", "Descrição", "Fabricante", "Custo unitário", "Qtd. faltante", "Total"]],
    body: body as never,
    foot: [
      [
        { content: "TOTAL GERAL", colSpan: 4, styles: { halign: "right" } },
        { content: quantidade(qtdTotal), styles: { halign: "right" } },
        { content: moeda(valorTotal), styles: { halign: "right" } },
      ],
    ] as never,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 1.6, lineColor: [200, 200, 200], lineWidth: 0.2, textColor: PRETO },
    headStyles: { fillColor: [40, 40, 40], textColor: [255, 255, 255], fontStyle: "bold", halign: "center" },
    footStyles: { fillColor: AMARELO_MARCA, textColor: PRETO, fontStyle: "bold", fontSize: 10 },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: "auto" },
      2: { cellWidth: 42 },
      3: { cellWidth: 30, halign: "right" },
      4: { cellWidth: 26, halign: "right" },
      5: { cellWidth: 32, halign: "right" },
    },
    showFoot: "lastPage",
    rowPageBreak: "avoid",
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Resumo por setor
  if (grupos.length > 0) {
    if (y > pageH - 50) {
      doc.addPage();
      y = 16;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...PRETO);
    doc.text("RESUMO POR SETOR", mx, y);
    autoTable(doc, {
      startY: y + 2,
      margin: { left: mx, right: mx, bottom: 14 },
      tableWidth: 180,
      head: [["Setor", "Chefe(s)", "Itens", "Qtd. faltante", "Total"]],
      body: grupos.map((g) => [g.setor, g.chefes.join(", "), String(g.itens.length), quantidade(g.quantidade), moeda(g.total)]),
      theme: "grid",
      styles: { fontSize: 8.5, cellPadding: 1.5, lineColor: [200, 200, 200], lineWidth: 0.2, textColor: PRETO },
      headStyles: { fillColor: [40, 40, 40], textColor: [255, 255, 255], fontStyle: "bold" },
      columnStyles: { 2: { halign: "right", cellWidth: 16 }, 3: { halign: "right", cellWidth: 26 }, 4: { halign: "right", cellWidth: 30 } },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // Assinaturas
  if (PDF_CONSOLIDADO_ASSINATURAS.length) {
    if (y > pageH - 34) {
      doc.addPage();
      y = 20;
    }
    y += 14;
    const n = PDF_CONSOLIDADO_ASSINATURAS.length;
    const larg = 80;
    const gap = (pageW - mx * 2 - n * larg) / Math.max(n - 1, 1);
    PDF_CONSOLIDADO_ASSINATURAS.forEach((nome, i) => {
      const x = n === 1 ? (pageW - larg) / 2 : mx + i * (larg + gap);
      doc.setDrawColor(...PRETO);
      doc.setLineWidth(0.3);
      doc.line(x, y, x + larg, y);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...PRETO);
      doc.text(nome, x + larg / 2, y + 4.5, { align: "center" });
    });
  }

  // Rodapé com numeração
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(110, 110, 110);
    doc.text(`${SISTEMA}  ·  Auditoria nº ${d.auditoria.numero}  ·  Loja ${d.loja.codigo}`, mx, pageH - 6);
    doc.text(`Página ${p} de ${paginas}`, pageW - mx, pageH - 6, { align: "right" });
  }

  doc.setProperties({ title: `Relatório consolidado — Auditoria ${d.auditoria.numero}` });
  baixarBlob(doc.output("blob"), nomeArquivo(d, "consolidado", "pdf"));
}
