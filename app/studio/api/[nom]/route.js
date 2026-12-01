import { NextResponse } from "next/server";
import { connecte, memeOrigine, ENTETES } from "../../_lib/acces";
import { coffrePret, lire, ecrire } from "../../_lib/coffre";

export const dynamic = "force-dynamic";

const rep = (corps, status = 200) => NextResponse.json(corps, { status, headers: ENTETES });
const ETATS = ["repere", "couvre"];
const JEUX = ["matchs", "ig_compte", "ig_heures", "ig_posts", "kd_stockage", "kd_liens", "tend_formats", "idees"];

const garde = (request, nom) => {
  if (!["donnees", "choix"].includes(nom)) return rep({ erreur: "Inconnu" }, 404);
  if (!connecte(request)) return rep({ erreur: "Non connecté" }, 401);
  if (!coffrePret()) return rep({ erreur: "Le stockage n'est pas encore relié." }, 503);
  return null;
};

export async function GET(request, { params }) {
  const non = garde(request, params.nom);
  if (non) return non;
  try {
    return rep((await lire(params.nom)) || {});
  } catch (e) {
    console.error("Studio : lecture impossible.", e?.name, e?.message);
    return rep({ erreur: "Lecture impossible" }, 500);
  }
}

// donnees : remplace tous les relevés (fichier importé). choix : change l'état d'un seul match.
export async function PUT(request, { params }) {
  if (!memeOrigine(request)) return rep({ erreur: "Refusé" }, 403);
  const non = garde(request, params.nom);
  if (non) return non;
  let corps;
  try { corps = await request.json(); } catch { return rep({ erreur: "Fichier illisible" }, 400); }
  try {
    if (params.nom === "donnees") {
      const ok = corps && /^\d{4}-\d{2}-\d{2}/.test(corps.maj) && corps.jeux && JEUX.every((j) => Array.isArray(corps.jeux[j]));
      if (!ok) return rep({ erreur: "Ce fichier n'est pas un relevé du studio." }, 400);
      await ecrire("donnees", { maj: corps.maj, jeux: corps.jeux });
      return rep({ ok: true });
    }
    const { id, etat } = corps || {};
    if (!/^[a-z0-9]{6,20}$/.test(String(id)) || (etat && !ETATS.includes(etat))) return rep({ erreur: "Choix invalide" }, 400);
    const choix = (await lire("choix")) || {};
    if (etat) choix[id] = etat;
    else delete choix[id];
    await ecrire("choix", choix);
    return rep(choix);
  } catch (e) {
    console.error("Studio : écriture impossible.", e?.name, e?.message);
    return rep({ erreur: "Enregistrement impossible" }, 500);
  }
}
