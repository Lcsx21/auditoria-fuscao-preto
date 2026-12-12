/** Nome do sistema, usado nos cabeçalhos do Excel e dos PDFs. */
export const SISTEMA = "MINHA AUDITORIA";

/**
 * Quadros em branco do PDF individual, copiados do modelo em papel.
 * São espaços para preencher à mão depois da impressão; o sistema não guarda
 * motivos nem justificativas. Para tirar os quadros do PDF, deixe a lista vazia: [].
 */
export const PDF_INDIVIDUAL_QUADROS: string[] = [
  "MOTIVO CHEFE SETOR",
  "MOTIVO INVENTÁRIO",
  "MOTIVO ALLAN",
];

/** Linhas de assinatura no fim do PDF consolidado. */
export const PDF_CONSOLIDADO_ASSINATURAS: string[] = ["Auditor responsável", "Responsável pela loja"];
