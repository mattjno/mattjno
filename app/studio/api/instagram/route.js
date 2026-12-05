import { NextResponse } from "next/server";
import { connecte, ENTETES } from "../../_lib/acces";
import { instagram, instagramPret } from "../../_lib/instagram";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const rep = (corps, status = 200) => NextResponse.json(corps, { status, headers: ENTETES });

// Statistiques Instagram en direct (relevé d'une heure au plus ; ?frais=1 pour forcer)
export async function GET(request) {
  if (!connecte(request)) return rep({ erreur: "Non connecté" }, 401);
  if (!instagramPret()) return rep({ erreur: "Instagram n'est pas encore relié." }, 503);
  try {
    return rep(await instagram({ frais: request.nextUrl.searchParams.get("frais") === "1" }));
  } catch (e) {
    return rep({ erreur: e.message }, 502);
  }
}
