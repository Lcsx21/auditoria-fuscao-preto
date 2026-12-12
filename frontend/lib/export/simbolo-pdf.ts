import type { jsPDF as JsPDF } from "jspdf";

/**
 * Desenha o símbolo "Lista conferida" (o mesmo de components/logo.tsx) com as
 * formas do próprio PDF, sem imagem. Coordenadas em mm; `tam` = lado do quadrado.
 * `escuro`: para fundos pretos (quadrado grafite com contorno).
 */
export function desenharSimbolo(doc: JsPDF, x: number, y: number, tam: number, escuro = false) {
  const k = tam / 64;
  const X = (v: number) => x + v * k;
  const Y = (v: number) => y + v * k;

  if (escuro) {
    doc.setFillColor(23, 23, 23);
    doc.setDrawColor(63, 63, 70);
    doc.setLineWidth(2 * k);
    doc.roundedRect(X(1), Y(1), 62 * k, 62 * k, 13 * k, 13 * k, "FD");
  } else {
    doc.setFillColor(10, 10, 10);
    doc.roundedRect(x, y, tam, tam, 14 * k, 14 * k, "F");
  }

  // Item marcado
  doc.setFillColor(245, 196, 0);
  doc.roundedRect(X(13), Y(14), 11 * k, 11 * k, 3 * k, 3 * k, "F");
  doc.setDrawColor(10, 10, 10);
  doc.setLineWidth(2.4 * k);
  doc.setLineCap("round");
  doc.setLineJoin("round");
  doc.lines(
    [
      [2.2 * k, 2.2 * k],
      [3.4 * k, -4.4 * k],
    ],
    X(15.8),
    Y(19.8),
    [1, 1],
    "S",
  );

  // Itens em aberto
  doc.setDrawColor(161, 161, 170);
  doc.setLineWidth(2 * k);
  doc.roundedRect(X(14), Y(28.5), 9 * k, 9 * k, 2.5 * k, 2.5 * k, "S");
  doc.roundedRect(X(14), Y(41.5), 9 * k, 9 * k, 2.5 * k, 2.5 * k, "S");

  // Linhas da lista
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(X(30), Y(17.5), 21 * k, 4 * k, 2 * k, 2 * k, "F");
  doc.setFillColor(161, 161, 170);
  doc.roundedRect(X(30), Y(31), 15 * k, 4 * k, 2 * k, 2 * k, "F");
  doc.roundedRect(X(30), Y(44), 18 * k, 4 * k, 2 * k, 2 * k, "F");

  doc.setLineCap("butt");
  doc.setLineJoin("miter");
  doc.setLineWidth(0.2);
}

/**
 * Símbolo + "Minha Auditoria" (com "Auditoria" em negrito). `claro` = texto branco.
 * Devolve a linha de base do texto, para alinhar outros textos ao lado.
 */
export function desenharMarca(doc: JsPDF, x: number, y: number, tam: number, claro = true): number {
  desenharSimbolo(doc, x, y, tam, claro);
  const fonte = tam * 2.1;
  const base = y + tam / 2 + fonte * 0.13;
  doc.setFontSize(fonte);
  doc.setTextColor(...((claro ? [255, 255, 255] : [10, 10, 10]) as [number, number, number]));
  doc.setFont("helvetica", "normal");
  const tx = x + tam + tam * 0.45;
  doc.text("Minha ", tx, base);
  const w = doc.getTextWidth("Minha ");
  doc.setFont("helvetica", "bold");
  doc.text("Auditoria", tx + w, base);
  return base;
}
