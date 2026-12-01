// Accès au studio : un seul mot de passe (STUDIO_PASSWORD, variables Vercel), une session signée en cookie.
// La vérification se fait dans chaque route, jamais dans un middleware (contournable sur cette version de Next).

import { createHash, createHmac, scryptSync, timingSafeEqual, randomBytes } from "node:crypto";

export const COOKIE = "mj_studio";
const JOURS = 30;
const MIN = 14; // longueur minimale du mot de passe : plus court, le studio reste fermé

const empreinte = (s) => createHash("sha256").update(s).digest();
let cle; // clé de signature, tirée du mot de passe : le changer déconnecte tous les appareils

function secret() {
  const mdp = process.env.STUDIO_PASSWORD || "";
  if (mdp.length < MIN) return null;
  if (!cle || cle.mdp !== mdp) cle = { mdp, key: scryptSync(mdp, "mattjno-studio", 32) };
  return cle;
}

export const configure = () => Boolean(secret());

const signe = (key, corps) => createHmac("sha256", key).update(corps).digest("base64url");
const egal = (a, b) => timingSafeEqual(empreinte(String(a)), empreinte(String(b)));

export function verifieMotDePasse(essai) {
  const s = secret();
  return Boolean(s) && egal(essai, s.mdp);
}

export function nouvelleSession() {
  const corps = `${Date.now() + JOURS * 864e5}.${randomBytes(9).toString("base64url")}`;
  return `${corps}.${signe(secret().key, corps)}`;
}

export function connecte(request) {
  const s = secret();
  const jeton = request.cookies.get(COOKIE)?.value;
  if (!s || !jeton) return false;
  const i = jeton.lastIndexOf(".");
  const corps = jeton.slice(0, i);
  return i > 0 && egal(signe(s.key, corps), jeton.slice(i + 1)) && Number(corps.split(".")[0]) > Date.now();
}

export const optionsCookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production" && Boolean(process.env.VERCEL),
  path: "/studio",
  maxAge: JOURS * 86400,
};

// Une écriture ne vient que de nos propres pages
export function memeOrigine(request) {
  const o = request.headers.get("origin");
  try { return Boolean(o) && new URL(o).host === request.headers.get("host"); } catch { return false; }
}

// Frein aux essais : 8 échecs par quart d'heure et par instance. Le vrai rempart est la longueur du mot de passe.
let echecs = [];
export const bloque = () => (echecs = echecs.filter((t) => t > Date.now() - 9e5)).length >= 8;
export const noteEchec = () => { echecs.push(Date.now()); };

export const ENTETES = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};
