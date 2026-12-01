/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { serverComponentsExternalPackages: ["@vercel/blob"] },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "pub-9350dce8a12e41c091a228ca7b1d7d48.r2.dev" },
    ],
    // R2 n'envoie pas de Cache-Control : sans ce réglage, chaque version redimensionnée n'est gardée que 60 s
    // et Vercel la refait (une « écriture » de plus sur le quota gratuit). Les exports ont des noms uniques : 31 jours sans risque.
    minimumCacheTTL: 2678400,
    // Moins de largeurs générées par photo (défauts : 8 + 8).
    deviceSizes: [640, 828, 1080, 1440, 1920, 2560, 3840],
    imageSizes: [256, 384],
  },
};

export default nextConfig;
