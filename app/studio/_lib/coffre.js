// Données du studio : magasin Vercel Blob privé. Jamais dans le dépôt (il est public) ni dans R2 (le bucket est public).
// En local, STUDIO_DIR désigne un dossier qui joue le même rôle.

import { promises as fs } from "node:fs";
import path from "node:path";

const enLocal = () => !process.env.VERCEL && process.env.STUDIO_DIR;
export const coffrePret = () => Boolean(enLocal() || process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export async function lire(nom) {
  if (enLocal()) {
    try { return JSON.parse(await fs.readFile(path.join(enLocal(), `${nom}.json`), "utf8")); } catch (e) { if (e.code === "ENOENT") return null; throw e; }
  }
  const { get } = await import("@vercel/blob");
  const r = await get(`studio/${nom}.json`, { access: "private", useCache: false });
  return r?.statusCode === 200 ? new Response(r.stream).json() : null;
}

export async function ecrire(nom, valeur) {
  const texte = JSON.stringify(valeur);
  if (enLocal()) return fs.writeFile(path.join(enLocal(), `${nom}.json`), texte);
  const { put } = await import("@vercel/blob");
  await put(`studio/${nom}.json`, texte, { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json" });
}
