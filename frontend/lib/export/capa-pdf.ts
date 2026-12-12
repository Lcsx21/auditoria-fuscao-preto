import type { jsPDF as JsPDF } from "jspdf";
import { SISTEMA } from "@/lib/config";
import { dataHora, moeda, quantidade } from "@/lib/format";
import type { DadosRelatorio, GrupoSetor } from "./dados";

type RGB = [number, number, number];
const PRETO: RGB = [11, 11, 12];
const GRAFITE: RGB = [26, 26, 28];
const AMARELO: RGB = [245, 196, 0];
const CINZA_CLARO: RGB = [244, 244, 242];
const CINZA_TEXTO: RGB = [110, 110, 112];
const CINZA_LINHA: RGB = [222, 222, 220];

export interface OpcoesCapa {
  /** Duas linhas do título; a segunda sai em amarelo. */
  titulo: [string, string];
  subtitulo: string;
  grupos: GrupoSetor[];
}

/** Escreve o texto reduzindo a fonte até caber na largura. */
function textoAjustado(
  doc: JsPDF,
  texto: string,
  x: number,
  y: number,
  larguraMax: number,
  tamanho: number,
  opts: { align?: "left" | "right" | "center"; minimo?: number } = {},
) {
  let s = tamanho;
  doc.setFontSize(s);
  while (s > (opts.minimo ?? 7) && doc.getTextWidth(texto) > larguraMax) {
    s -= 0.5;
    doc.setFontSize(s);
  }
  let t = texto;
  if (doc.getTextWidth(t) > larguraMax) {
    while (t.length > 1 && doc.getTextWidth(t + "...") > larguraMax) t = t.slice(0, -1);
    t += "...";
  }
  doc.text(t, x, y, { align: opts.align ?? "left" });
}

/** Listras diagonais discretas, recortadas ao retângulo do painel. */
function listras(doc: JsPDF, px: number, py: number, pw: number, ph: number) {
  doc.setDrawColor(...GRAFITE);
  doc.setLineWidth(0.35);
  for (let x0 = 6; x0 < pw + ph; x0 += 7) {
    const ini = x0 > pw ? { x: pw, y: x0 - pw } : { x: x0, y: 0 };
    const fim = x0 - ph >= 0 ? { x: x0 - ph, y: ph } : { x: 0, y: x0 };
    doc.line(px + ini.x, py + ini.y, px + fim.x, py + fim.y);
  }
}

function marca(doc: JsPDF, x: number, y: number) {
  doc.setFillColor(...AMARELO);
  doc.roundedRect(x, y, 13, 13, 2, 2, "F");
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...PRETO);
  doc.setLineWidth(0.6);
  doc.roundedRect(x + 10.6, y + 10.6, 3.4, 3.4, 0.6, 0.6, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...PRETO);
  doc.text("MA", x + 6.5, y + 8.9, { align: "center" });
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.setCharSpace(1.2);
  doc.text("MINHA", x + 17, y + 5);
  doc.setCharSpace(0);
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text("AUDITORIA", x + 17, y + 11);
}

/** Bloco escuro: marca, título, loja e número da auditoria. */
function painel(doc: JsPDF, d: DadosRelatorio, o: OpcoesCapa, px: number, py: number, pw: number, ph: number, retrato: boolean) {
  const mx = 16;
  doc.setFillColor(...PRETO);
  doc.rect(px, py, pw, ph, "F");
  listras(doc, px, py, pw, ph);
  marca(doc, px + mx, py + 18);

  const largura = pw - mx * 2;
  let y = retrato ? py + 68 : py + 82;
  doc.setFillColor(...AMARELO);
  doc.rect(px + mx, y, 18, 1.6, "F");
  y += 15;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  textoAjustado(doc, o.titulo[0], px + mx, y, largura, retrato ? 34 : 30);
  y += retrato ? 13 : 12;
  doc.setTextColor(...AMARELO);
  textoAjustado(doc, o.titulo[1], px + mx, y, largura, retrato ? 34 : 30);
  y += 9;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(170, 170, 170);
  textoAjustado(doc, o.subtitulo, px + mx, y, largura, 11);

  // Loja e número da auditoria, ancorados embaixo do painel
  const base = py + ph - (retrato ? 16 : 22);
  const larguraLoja = retrato ? largura - 50 : largura;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(150, 150, 150);
  doc.setCharSpace(0.8);
  doc.text("LOJA", px + mx, base - (retrato ? 9 : 30));
  doc.setCharSpace(0);
  doc.setTextColor(255, 255, 255);
  textoAjustado(doc, `${d.loja.codigo} - ${d.loja.nome}`, px + mx, base - (retrato ? 1 : 22), larguraLoja, 17);

  const xNum = retrato ? px + pw - mx : px + mx;
  const alin = retrato ? "right" : "left";
  doc.setFontSize(7.5);
  doc.setTextColor(150, 150, 150);
  // Com espaçamento entre letras o alinhamento à direita escapa da margem: compensa a largura extra.
  const rotuloNum = "AUDITORIA Nº";
  const esp = 0.8;
  doc.setCharSpace(esp);
  const xRotulo = retrato ? xNum - doc.getTextWidth(rotuloNum) - esp * rotuloNum.length : xNum;
  doc.text(rotuloNum, xRotulo, base - (retrato ? 13 : 9));
  doc.setCharSpace(0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.setTextColor(...AMARELO);
  doc.text(String(d.auditoria.numero), xNum, base + (retrato ? 0 : 3), { align: alin });
}

/** Indicadores e dados da auditoria na parte clara. */
function conteudo(doc: JsPDF, d: DadosRelatorio, o: OpcoesCapa, cx: number, cy: number, cw: number, colunasKpi: number) {
  const qtd = o.grupos.reduce((s, g) => s + g.quantidade, 0);
  const valor = o.grupos.reduce((s, g) => s + g.total, 0);
  const itens = o.grupos.reduce((s, g) => s + g.itens.length, 0);
  const kpis: [string, string][] = [
    ["ITENS REGISTRADOS", String(itens)],
    ["SETORES", String(o.grupos.length)],
    ["QUANTIDADE FALTANTE", quantidade(qtd)],
    ["VALOR TOTAL DAS FALTAS", moeda(valor)],
  ];
  const gap = 4;
  const kw = (cw - gap * (colunasKpi - 1)) / colunasKpi;
  const kh = 23;
  kpis.forEach(([rotulo, v], i) => {
    const col = i % colunasKpi;
    const lin = Math.floor(i / colunasKpi);
    const x = cx + col * (kw + gap);
    const y = cy + lin * (kh + gap);
    const destaque = i === kpis.length - 1;
    doc.setFillColor(...(destaque ? AMARELO : CINZA_CLARO));
    doc.roundedRect(x, y, kw, kh, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(...(destaque ? PRETO : CINZA_TEXTO));
    textoAjustado(doc, rotulo, x + 4, y + 7, kw - 8, 6.8, { minimo: 5 });
    doc.setTextColor(...PRETO);
    textoAjustado(doc, v, x + 4, y + 17.5, kw - 8, 16);
  });
  let y = cy + Math.ceil(kpis.length / colunasKpi) * (kh + gap) + 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...PRETO);
  doc.setCharSpace(0.8);
  doc.text("DADOS DA AUDITORIA", cx, y);
  doc.setCharSpace(0);
  doc.setFillColor(...AMARELO);
  doc.rect(cx, y + 2, 12, 0.9, "F");
  y += 8;

  const status = d.auditoria.status === "finalizada" ? "Finalizada" : "Em andamento";
  const linhas: [string, string][] = [
    ["Endereço", d.loja.endereco || "-"],
    ["Responsável da loja", d.loja.responsavel || "-"],
    ["Auditor", d.auditoria.auditor_nome],
    ["Situação", status],
    ["Início", dataHora(d.auditoria.data_inicio)],
    ["Fim", dataHora(d.auditoria.data_fim)],
    ["Emitido em", dataHora(new Date().toISOString())],
  ];
  const rotuloW = 42;
  for (const [k, v] of linhas) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...CINZA_TEXTO);
    doc.text(k, cx, y + 4.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRETO);
    const partes: string[] = doc.splitTextToSize(v, cw - rotuloW).slice(0, 2);
    partes.forEach((p, i) => doc.text(p, cx + rotuloW, y + 4.5 + i * 4));
    const h = 7.5 + (partes.length - 1) * 4;
    doc.setDrawColor(...CINZA_LINHA);
    doc.setLineWidth(0.2);
    doc.line(cx, y + h, cx + cw, y + h);
    y += h;
  }
}

/** Capa do relatório: ocupa a página atual inteira. */
export function desenharCapa(doc: JsPDF, d: DadosRelatorio, o: OpcoesCapa) {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const retrato = H > W;
  const mx = 16;

  if (retrato) {
    const ph = 152;
    painel(doc, d, o, 0, 0, W, ph, true);
    doc.setFillColor(...AMARELO);
    doc.rect(0, ph, W, 2.5, "F");
    conteudo(doc, d, o, mx, ph + 14, W - mx * 2, 4);
  } else {
    const pw = 128;
    painel(doc, d, o, 0, 0, pw, H, false);
    doc.setFillColor(...AMARELO);
    doc.rect(pw, 0, 2.5, H, "F");
    conteudo(doc, d, o, pw + 16, 24, W - pw - 16 - mx, 2);
  }

  // Rodapé da capa
  doc.setDrawColor(...CINZA_LINHA);
  doc.setLineWidth(0.2);
  const rx = retrato ? mx : 128 + 16;
  doc.line(rx, H - 15, W - mx, H - 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...CINZA_TEXTO);
  doc.text(`${SISTEMA}  |  Sistema de auditoria`, rx, H - 9.5);
  doc.text("Documento de uso interno", W - mx, H - 9.5, { align: "right" });
}
