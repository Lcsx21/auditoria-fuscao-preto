// Pós-build do export estático.
// O Next 16 grava os arquivos de navegação em subpastas
//   out/lojas/__next.!KGFwcCk/lojas/__PAGE__.txt
// mas o navegador os pede com nome "achatado"
//   out/lojas/__next.!KGFwcCk.lojas.__PAGE__.txt
// Sem a cópia, cada navegação gera 404 e o Next recarrega a página inteira.
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("out");
let copiados = 0;

function arquivos(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? arquivos(p) : [p];
  });
}

function visitar(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const p = path.join(dir, e.name);
    if (e.name.startsWith("__next.")) {
      for (const f of arquivos(p)) {
        const relativo = path.relative(p, f).split(path.sep).join(".");
        const destino = path.join(dir, `${e.name}.${relativo}`);
        if (!fs.existsSync(destino)) {
          fs.copyFileSync(f, destino);
          copiados++;
        }
      }
    } else if (e.name !== "_next") {
      visitar(p);
    }
  }
}

if (fs.existsSync(OUT)) {
  visitar(OUT);
  console.log(`corrigir-export: ${copiados} arquivo(s) de navegação ajustados.`);
}
