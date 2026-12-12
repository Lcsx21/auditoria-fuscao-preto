import type { NextConfig } from "next";

/**
 * Build estático (HTML/JS/CSS) para hospedagem no GitHub Pages.
 * NEXT_PUBLIC_BASE_PATH = subcaminho do site (ex.: "/auditoria-fuscao-preto").
 * Em desenvolvimento local fica vazio.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
