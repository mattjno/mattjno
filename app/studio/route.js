// MATTJNO Studio : l'espace privé de Matthieu (mattjno.com/studio)

import { configure, connecte, verifieMotDePasse, nouvelleSession, optionsCookie, memeOrigine, bloque, noteEchec, COOKIE, ENTETES } from "./_lib/acces";
import { pageConnexion, pageApp } from "./_lib/pages";

export const dynamic = "force-dynamic";

const html = (texte, status = 200) => new Response(texte, { status, headers: { ...ENTETES, "Content-Type": "text/html; charset=utf-8" } });

export async function GET(request) {
  if (connecte(request)) return html(pageApp());
  return html(pageConnexion({ pret: configure() }));
}

export async function POST(request) {
  if (!memeOrigine(request)) return html(pageConnexion({ pret: configure() }), 403);
  if (!configure()) return html(pageConnexion({ pret: false }), 503);
  if (bloque()) return html(pageConnexion({ pret: true, erreur: "trop" }), 429);
  let essai = "";
  try { essai = String((await request.formData()).get("mdp") || ""); } catch { /* formulaire illisible : refusé */ }
  if (!verifieMotDePasse(essai)) {
    noteEchec();
    return html(pageConnexion({ pret: true, erreur: "faux" }), 401);
  }
  const o = optionsCookie;
  const cookie = `${COOKIE}=${nouvelleSession()}; Path=${o.path}; Max-Age=${o.maxAge}; HttpOnly; SameSite=Lax${o.secure ? "; Secure" : ""}`;
  return new Response(null, { status: 303, headers: { ...ENTETES, Location: "/studio", "Set-Cookie": cookie } });
}
