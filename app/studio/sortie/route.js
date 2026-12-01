import { memeOrigine, COOKIE, ENTETES } from "../_lib/acces";

export const dynamic = "force-dynamic";

export async function POST(request) {
  if (!memeOrigine(request)) return new Response(null, { status: 403, headers: ENTETES });
  return new Response(null, { status: 303, headers: { ...ENTETES, Location: "/studio", "Set-Cookie": `${COOKIE}=; Path=/studio; Max-Age=0; HttpOnly; SameSite=Lax` } });
}
