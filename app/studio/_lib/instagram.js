// Instagram en direct : l'API Instagram (connexion Instagram) lit les statistiques du compte pro de Matthieu.
// Clé d'accès : INSTAGRAM_TOKEN (variables Vercel), générée par Matthieu dans son app Meta ; valable 60 jours.
// Le studio la renouvelle lui-même chaque semaine et garde la nouvelle dans le stockage privé.
// La clé ne quitte jamais le serveur et n'est jamais écrite dans les journaux.

import { coffrePret, lire, ecrire } from "./coffre";

const API = (!process.env.VERCEL && process.env.INSTAGRAM_API_BASE) || "https://graph.instagram.com";
const V = "v27.0";
const FRAIS = 60 * 60e3; // relevé gardé une heure
const RENOUVELER = 7 * 864e5; // la clé est renouvelée au bout d'une semaine
const JOUR = 864e5;

export const instagramPret = () => Boolean(process.env.INSTAGRAM_TOKEN);

class ErreurInstagram extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

async function appel(jeton, chemin, params = {}) {
  const url = new URL(`${API}/${chemin.startsWith("refresh_") ? "" : V + "/"}${chemin}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  url.searchParams.set("access_token", jeton);
  let r;
  try { r = await fetch(url, { cache: "no-store" }); } catch { throw new ErreurInstagram("reseau", "Instagram ne répond pas"); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) {
    const e = d.error || {};
    // Clé expirée ou retirée : code 190
    throw new ErreurInstagram(e.code === 190 ? "cle" : String(e.code || r.status), String(e.message || "Erreur Instagram").slice(0, 200));
  }
  return d;
}

// Essaie plusieurs variantes d'une requête (noms de champs ou de découpes incertains selon la version de l'API)
async function premier(essais) {
  let derniere;
  for (const f of essais) {
    try { return await f(); } catch (e) { if (e.code === "cle" || e.code === "reseau") throw e; derniere = e; }
  }
  throw derniere;
}

async function jetonActif() {
  const env = process.env.INSTAGRAM_TOKEN;
  if (!coffrePret()) return env;
  const garde = (await lire("instagram-cle").catch(() => null)) || {};
  // Une nouvelle clé posée dans Vercel remplace celle gardée
  let jeton = garde.depart === empreinte(env) && garde.jeton ? garde.jeton : env;
  if (!garde.renouvele || garde.depart !== empreinte(env) || Date.now() - garde.renouvele > RENOUVELER) {
    try {
      const d = await appel(jeton, "refresh_access_token", { grant_type: "ig_refresh_token" });
      if (d.access_token) {
        jeton = d.access_token;
        await ecrire("instagram-cle", { jeton, depart: empreinte(env), renouvele: Date.now(), expire: Date.now() + (d.expires_in || 0) * 1e3 });
      }
    } catch (e) {
      if (e.code === "cle") throw e;
      // Clé trop récente (moins de 24 h) ou incident passager : on garde l'actuelle et on réessaiera
    }
  }
  return jeton;
}

function empreinte(s) {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return h;
}

/* --- Compte --- */

const total = (d, nom) => d.data?.find((m) => m.name === nom)?.total_value;
const valeur = (d, nom) => total(d, nom)?.value ?? null;

async function periode(jeton, jours) {
  const until = Math.floor(Date.now() / 1e3);
  const since = until - jours * 86400;
  const base = { period: "day", metric_type: "total_value", since, until };
  const bloc = async (since, until) => {
    const p = { ...base, since, until };
    const [a, v] = await Promise.all([
      appel(jeton, "me/insights", { ...p, metric: "reach,accounts_engaged,total_interactions,profile_links_taps" }),
      premier([
        () => appel(jeton, "me/insights", { ...p, metric: "views", breakdown: "follower_type" }),
        () => appel(jeton, "me/insights", { ...p, metric: "views", breakdown: "follow_type" }),
        () => appel(jeton, "me/insights", { ...p, metric: "views" }),
      ]),
    ]);
    const vues = valeur(v, "views");
    const parts = total(v, "views")?.breakdowns?.[0]?.results || [];
    const non = parts.filter((x) => /NON_FOLLOWER/i.test(x.dimension_values?.[0] || "")).reduce((s, x) => s + x.value, 0);
    const connu = parts.filter((x) => /^(NON_)?FOLLOWER$/i.test(x.dimension_values?.[0] || "")).reduce((s, x) => s + x.value, 0);
    return {
      vues,
      non,
      connu,
      spectateurs: valeur(a, "reach"),
      comptes_engages: valeur(a, "accounts_engaged"),
      interactions: valeur(a, "total_interactions"),
      clics_lien: valeur(a, "profile_links_taps"),
    };
  };
  let r;
  try {
    r = await bloc(since, until);
  } catch (e) {
    if (e.code === "cle" || e.code === "reseau" || jours <= 30) throw e;
    // Période trop longue pour une seule requête : additionne des tranches de 30 jours.
    // Les personnes touchées et les comptes engagés ne s'additionnent pas : laissés vides.
    const tranches = [];
    for (let a = since; a < until; a += 30 * 86400) tranches.push(bloc(a, Math.min(until, a + 30 * 86400)));
    const t = await Promise.all(tranches);
    const s = (k) => (t.every((x) => x[k] != null) ? t.reduce((n, x) => n + x[k], 0) : null);
    r = { vues: s("vues"), non: s("non"), connu: s("connu"), spectateurs: null, comptes_engages: null, interactions: s("interactions"), clics_lien: s("clics_lien") };
  }
  return {
    periode: jours,
    vues: r.vues,
    part_non_abonnes: r.connu ? Math.round((1000 * r.non) / r.connu) / 10 : null,
    spectateurs: r.spectateurs,
    interactions: r.interactions,
    comptes_engages: r.comptes_engages,
    clics_lien: r.clics_lien,
  };
}

// Abonnés connectés par heure. Instagram compte en heure du Pacifique : ramené à l'heure de Paris (+9 h).
async function heures(jeton) {
  const d = await appel(jeton, "me/insights", { metric: "online_followers", period: "lifetime" });
  const jours = d.data?.[0]?.values?.map((v) => v.value).filter((v) => v && Object.keys(v).length) || [];
  if (!jours.length) return null;
  const out = [];
  for (let h = 0; h < 24; h += 3) {
    const moy = jours.reduce((s, j) => s + (j[h] || 0), 0) / jours.length;
    out.push({ heure: (h + 9) % 24, abonnes_actifs: Math.round(moy), heure_instagram: h });
  }
  return out;
}

/* --- Publications --- */

const sans = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const SPORTS = [
  ["Football US", /football americain|footballamericain|american football|touchdown|\bnfl\b|musketeers|\bfoot us\b|footus|flag football|quarterback/],
  ["Hockey", /hockey|volants|briancon|dragons|\bglace\b|\bd1 hockey\b|magnus/],
  ["Handball", /handball|\bhand\b|starligue|proligue|liqui moly|\blnh\b|\blfh\b/],
  ["Basket", /basket|\bnba\b|betclic elite|elite 2|\bnm1\b|\blnb\b|metropolitans|paris basketball|euroleague|eurocup/],
  ["Football", /football|\bfoot\b|ligue 1|ligue 2|ligue 3|national 1|national 2|\bn2\b|coupe de france|\bpsg\b|paris fc|\bu19\b|\bu17\b|\bfc\b|soccer/],
];

export function sportDe(texte) {
  const t = sans(texte || "");
  return SPORTS.find(([, re]) => re.test(t))?.[0] || "Autre";
}

function titreDe(texte, date) {
  const l = (texte || "").split("\n").map((x) => x.replace(/#\S+/g, "").trim()).find((x) => x.length > 2) || "";
  if (!l) return `Publication du ${new Date(date).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" })}`;
  return l.length > 70 ? `${l.slice(0, 68).trimEnd()}…` : l;
}

const paris = (ts) => {
  const f = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", weekday: "long", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, heure: Number(p.hour), jour: p.weekday };
};

const FEED = "views,reach,likes,comments,saved,shares,total_interactions,follows";
const REEL = "views,reach,likes,comments,saved,shares,total_interactions";

async function publications(jeton) {
  const depuis = Date.now() - 365 * JOUR;
  const avec = "id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count";
  const sansLegende = "id,media_type,timestamp,permalink,like_count,comments_count";
  let champs = avec;
  const liste = [];
  let apres;
  for (let page = 0; page < 10; page++) {
    const p = { fields: champs, limit: 50, ...(apres ? { after: apres } : {}) };
    let d;
    try {
      d = await appel(jeton, "me/media", p);
    } catch (e) {
      // Légende ou type de produit refusés par cette version : on continue sans eux
      if (champs === avec && e.code !== "cle" && e.code !== "reseau") { champs = sansLegende; page--; continue; }
      throw e;
    }
    const items = d.data || [];
    liste.push(...items.filter((m) => new Date(m.timestamp).getTime() >= depuis));
    apres = d.paging?.cursors?.after;
    if (!d.paging?.next || !items.length || new Date(items[items.length - 1].timestamp).getTime() < depuis) break;
  }
  const lots = [];
  for (let i = 0; i < liste.length; i += 6) lots.push(liste.slice(i, i + 6));
  const out = [];
  for (const lot of lots) {
    out.push(...(await Promise.all(lot.map(async (m) => {
      const reel = m.media_product_type === "REELS" || (!m.media_product_type && m.media_type === "VIDEO");
      let ins = {};
      try {
        const d = await premier(reel ? [() => appel(jeton, `${m.id}/insights`, { metric: REEL })] : [() => appel(jeton, `${m.id}/insights`, { metric: FEED }), () => appel(jeton, `${m.id}/insights`, { metric: REEL })]);
        (d.data || []).forEach((x) => { ins[x.name] = x.values?.[0]?.value ?? x.total_value?.value ?? null; });
      } catch (e) {
        if (e.code === "cle") throw e;
      }
      const t = paris(m.timestamp);
      return {
        id: m.id,
        date: t.date,
        heure: t.heure,
        jour: t.jour,
        sport: sportDe(m.caption),
        titre: titreDe(m.caption, m.timestamp),
        lien: m.permalink && /^https:\/\/(www\.)?instagram\.com\//.test(m.permalink) ? m.permalink : "",
        format: reel ? "Reel" : m.media_type === "CAROUSEL_ALBUM" ? "Carrousel" : "Publication",
        vues: ins.views ?? null,
        non_abonnes: null,
        interactions: ins.total_interactions ?? null,
        jaime: ins.likes ?? m.like_count ?? null,
        commentaires: ins.comments ?? m.comments_count ?? null,
        enregistrements: ins.saved ?? null,
        partages: ins.shares ?? null,
        touches: ins.reach ?? null,
        abonnes_gagnes: ins.follows ?? null,
      };
    }))));
  }
  return out;
}

/* --- Relevé complet --- */

async function releve() {
  const jeton = await jetonActif();
  const [moi, p7, p30, p90, posts, h] = await Promise.all([
    appel(jeton, "me", { fields: "username,followers_count,media_count" }),
    periode(jeton, 7),
    periode(jeton, 30),
    periode(jeton, 90),
    publications(jeton),
    heures(jeton).catch((e) => { if (e.code === "cle") throw e; return null; }),
  ]);
  const compte = [p7, p30, p90].map((p) => ({ ...p, abonnes: moi.followers_count ?? null }));
  return {
    maj: new Date().toISOString(),
    compte: moi.username || "",
    jeux: { ig_compte: compte, ig_posts: posts, ...(h ? { ig_heures: h } : {}) },
  };
}

let memoire = null; // sans stockage (en local) : relevé gardé dans le serveur

export async function instagram({ frais = false } = {}) {
  const garde = coffrePret() ? await lire("instagram").catch(() => null) : memoire;
  if (!frais && garde && Date.now() - new Date(garde.maj).getTime() < FRAIS) return { ...garde, cache: true };
  try {
    const r = await releve();
    if (coffrePret()) await ecrire("instagram", r);
    else memoire = r;
    return r;
  } catch (e) {
    // Instagram indisponible : le dernier relevé reste affiché, avec la raison
    const raison = e.code === "cle" ? "La clé Instagram a expiré ou a été retirée : génère-en une nouvelle dans ton app Meta." : "Instagram n'a pas répondu, dernier relevé affiché.";
    console.error("Studio : relevé Instagram impossible.", e.code);
    if (garde) return { ...garde, cache: true, alerte: raison };
    throw new ErreurInstagram(e.code, raison);
  }
}
