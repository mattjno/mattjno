// Pages du studio : connexion et application. HTML servi tel quel, hors du site public (ni styles ni mesure d'audience).

const tete = (titre) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#000000"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="apple-mobile-web-app-title" content="Studio"><title>${titre}</title><link rel="manifest" href="/studio/app.webmanifest"><link rel="icon" href="/studio/icone-192.png"><link rel="apple-touch-icon" href="/studio/icone-180.png"><link rel="stylesheet" href="/studio/app.css"></head>`;

const ERREURS = {
  faux: "Mot de passe incorrect.",
  trop: "Trop d’essais. Réessaie dans un quart d’heure.",
};

export function pageConnexion({ erreur, pret }) {
  const texte = ERREURS[erreur];
  const corps = pret
    ? `<form method="post" action="/studio" class="cx-form"><label for="mdp">Mot de passe</label><input id="mdp" name="mdp" type="password" autocomplete="current-password" required autofocus><button>Entrer</button>${texte ? `<p role="alert">${texte}</p>` : ""}</form>`
    : `<p class="cx-note">Le studio est fermé : le mot de passe n’est pas encore réglé (STUDIO_PASSWORD, 14 caractères au moins).</p>`;
  return `${tete("MATTJNO Studio")}<body class="cx"><main><h1>MATTJNO Studio</h1>${corps}</main></body></html>`;
}

const CORPS = `<div class="mj">
  <header class="mj-top">
    <div class="mj-tete"><h1>MATTJNO Studio</h1><div class="mj-actions"><span class="mj-note" id="maj"></span><label class="mj-btn">Importer un relevé<input type="file" id="import" accept="application/json,.json" hidden></label><form method="post" action="/studio/sortie"><button class="mj-btn">Se déconnecter</button></form></div></div>
  </header>
  <p id="message" class="mj-msg" role="status" hidden></p>
  <nav class="mj-tabs" aria-label="Rubriques">
    <button class="mj-tab is-on" data-tab="apercu">Aperçu</button>
    <button class="mj-tab" data-tab="instagram">Instagram</button>
    <button class="mj-tab" data-tab="tendances">Tendances</button>
    <button class="mj-tab" data-tab="planning">Planning</button>
    <button class="mj-tab" data-tab="albums">Albums</button>
    <button class="mj-tab" data-tab="site">Site</button>
  </nav>
  <section class="mj-sec" id="apercu">
    <div class="mj-tiles">
      <div class="mj-card mj-tile" id="t-vues"><small>Vues Instagram, 30 jours</small><b data-draw="t-vues">—</b></div>
      <div class="mj-card mj-tile" id="t-abo"><small>Abonnés</small><b data-draw="t-abo">—</b></div>
      <div class="mj-card mj-tile" id="t-alb"><small>Vues des albums, 30 jours</small><b data-draw="t-alb">—</b></div>
    </div>
    <div class="mj-two">
      <div class="mj-card" id="prochains">
        <h2>Prochains matchs de tes clubs, à 3 heures ou moins</h2>
        <div class="mj-list" data-draw="prochains">—</div>
      </div>
      <div class="mj-card" id="a-retenir">
        <h2>À retenir</h2>
        <ul class="mj-facts">
          <li>Ton post le plus viral : <b data-draw="f-viral">—</b>.</li>
          <li>Le sport qui marche le mieux : <b data-draw="f-sport">—</b>, <b data-draw="f-sportv">—</b> vues pour une publication médiane.</li>
          <li><b data-draw="f-nf">—</b> de tes vues (90 jours) viennent de gens qui ne te suivent pas.</li>
          <li>Tes publications ont <b data-draw="f-sv">—</b> enregistrements au total pour <b data-draw="f-n">—</b> publications : le levier le moins exploité. Voir Tendances.</li>
          <li id="fait-heures">Tes abonnés sont le plus actifs vers <b data-draw="f-h">—</b> h.</li>
          <li>L’album le plus vu sur 30 jours : <b data-draw="f-al">—</b>, <b data-draw="f-alv">—</b> visiteurs uniques.</li>
        </ul>
      </div>
    </div>
  </section>

  <section class="mj-sec" id="instagram" hidden>
    <div class="mj-ig-tete"><div class="mj-seg" role="group" aria-label="Période">
      <button data-per="7">7 jours</button><button data-per="30" class="is-on">30 jours</button><button data-per="90">90 jours</button>
    </div><p class="mj-note" id="ig-etat"></p><button class="mj-btn" id="ig-frais" hidden>Actualiser</button></div>
    <div class="mj-tiles" data-draw="ig-tuiles">—</div>
    <div class="mj-card" id="ig-viraux">
      <h2>Tes posts viraux</h2>
      <div class="mj-list" data-draw="viraux">—</div>
      <p class="mj-note">Viral : au moins 3 fois les vues de ta publication médiane des 12 derniers mois, ou plus de personnes touchées que tu n’as d’abonnés. Le taux de partage (partages ÷ personnes touchées) montre ce qui a fait circuler le post.</p>
    </div>
    <div class="mj-card" id="ig-chrono">
      <h2>Vues de chaque publication, 12 derniers mois</h2>
      <div class="mj-legend" data-draw="legende">—</div>
      <div class="mj-chart" data-draw="ig-chrono"></div>
    </div>
    <div class="mj-two">
      <div class="mj-card" id="ig-sport">
        <h2>Ce que rapporte chaque sport</h2>
        <div class="mj-scroll"><table class="mj-table"><thead><tr><th>Sport</th><th>Posts</th><th>Vues méd.</th><th>Interact. méd.</th><th>Abonnés gagnés</th></tr></thead><tbody data-draw="tb-sport"></tbody></table></div>
      </div>
      <div class="mj-card" id="ig-format">
        <h2>Publications ou reels</h2>
        <div class="mj-scroll"><table class="mj-table"><thead><tr><th>Format</th><th>Posts</th><th>Vues méd.</th><th>Interact. méd.</th><th>Abonnés gagnés</th></tr></thead><tbody data-draw="tb-format"></tbody></table></div>
        <p class="mj-note">Médiane : la publication du milieu, pour qu’un succès isolé ne fausse pas la lecture. Peu de publications par ligne : à lire comme un indice.</p>
      </div>
    </div>
    <div class="mj-card" id="ig-heures">
      <h2>Quand tes abonnés sont connectés</h2>
      <div class="mj-chart" data-draw="ig-heures"></div>
      <p class="mj-note">Instagram affiche ces heures avec 9 heures de décalage (heure du Pacifique, d’après le creux de nuit) ; elles sont ici ramenées à l’heure de Paris.</p>
    </div>
    <div class="mj-card" id="ig-tous">
      <h2>Toutes les publications, par vues</h2>
      <div class="mj-scroll"><table class="mj-table"><thead><tr><th>Publication</th><th>Date</th><th>Vues</th><th>J’aime</th><th>Comm.</th><th>Partages</th><th>Enreg.</th><th>Abonnés</th></tr></thead><tbody data-draw="tb-posts"></tbody></table></div>
      <p class="mj-note">Une publication en collaboration publiée par un club n’apparaît pas ici : ses statistiques sont chez lui.</p>
    </div>
  </section>

  <section class="mj-sec" id="tendances" hidden>
    <div class="mj-two">
      <div class="mj-card" id="tend-formats">
        <h2>Formats mis en avant par Instagram dans ta niche</h2>
        <div class="mj-bars" data-draw="tend">—</div>
        <p class="mj-note">Premières vignettes de six recherches Instagram (photographe sportif, hockey, handball, basket, football…), classées à la main. La recherche football contenait le mot « edit », ce qui gonfle l’avant / après.</p>
      </div>
      <div class="mj-card" id="tend-regles">
        <h2>Règles du moment</h2>
        <ul class="mj-facts">
          <li>Le carrousel domine : presque toutes les vignettes relevées en sont. Plusieurs sources citent Mosseri en ce sens. <a target="_blank" rel="noopener noreferrer" href="https://www.zoomsphere.com/blog/instagram-algorithm-2026-what-actually-gets-reach-straight-from-adam-mosseri">Source</a></li>
          <li>Cinq hashtags au plus par publication depuis décembre 2025 ; les mots-clés de la légende comptent davantage. <a target="_blank" rel="noopener noreferrer" href="https://creatorlanehq.com/blog/instagram-5-hashtag-limit-2026">Source</a></li>
          <li>Le partage en message privé et le temps de vue pèsent plus que le j’aime pour toucher des non-abonnés. <a target="_blank" rel="noopener noreferrer" href="https://creatorlanehq.com/blog/instagram-algorithm-2026-mosseri-vs-measured">Source</a></li>
          <li>Titre lisible sur la première image : plus de la moitié des vignettes relevées en portent un.</li>
        </ul>
        <p class="mj-note">Sources secondaires (blogs spécialisés), à prendre comme des repères.</p>
      </div>
    </div>
    <div class="mj-card" id="tend-idees">
      <h2>Idées de posts, avec la prochaine occasion</h2>
      <div class="mj-ideas" data-draw="idees">—</div>
      <p class="mj-note">Idées proposées par Claude. L’occasion est le prochain match d’un de tes clubs dans ce sport, à 3 heures ou moins.</p>
    </div>
  </section>

  <section class="mj-sec" id="planning" hidden>
    <div class="mj-filters">
      <select class="mj-select" data-f="sport" aria-label="Sport"><option value="">Tous les sports</option><option>Football</option><option>Basket</option><option>Handball</option><option>Hockey</option><option>Football US</option></select>
      <select class="mj-select" data-draw="comp" aria-label="Compétition"></select>
      <select class="mj-select" data-f="trajet" aria-label="Temps de trajet"><option value="60">1 heure ou moins</option><option value="120">2 heures ou moins</option><option value="180" selected>3 heures ou moins</option><option value="9999">Toutes distances</option></select>
      <label class="mj-check"><input type="checkbox" data-f="clubs"> Mes clubs</label>
      <label class="mj-check"><input type="checkbox" data-f="miens"> Mes matchs retenus</label>
    </div>
    <div class="mj-two">
      <div class="mj-card" id="calendrier">
        <div class="mj-month"><button class="mj-btn" data-mois="-1" aria-label="Mois précédent">←</button><h2 data-draw="mois">—</h2><button class="mj-btn" data-mois="1" aria-label="Mois suivant">→</button></div>
        <div class="mj-cal" data-draw="cal"></div>
        <div class="mj-legend" data-draw="legende">—</div>
      </div>
      <div class="mj-card" id="liste">
        <h2 data-draw="liste-titre">—</h2>
        <div class="mj-list" data-draw="liste">—</div>
      </div>
    </div>
    <div class="mj-filters"><button class="mj-btn" data-export>Exporter mes matchs retenus pour Google Agenda (CSV)</button></div>
    <p class="mj-note">Trajet estimé depuis le centre de Paris, porte à porte, au plus court entre voiture et train direct : un ordre de grandeur, à vérifier. « À confirmer » : date ou heure provisoire. Un match sans ville connue n’apparaît qu’en « Toutes distances ».</p>
    <details class="mj-note"><summary>Compétitions absentes ou incomplètes</summary>
      <p>Pas encore publiés au 1 décembre 2026 : Ligue Élite de football américain (seule la finale est connue), European Football Alliance 2027 (Paris Musketeers), NFL à Paris, phases finales de coupes d’Europe, play-offs Betclic ÉLITE. NM1 s’arrête au 19 février. National 1 groupe B et National 2 hors Île-de-France ne sont pas suivis.</p></details>
  </section>

  <section class="mj-sec" id="albums" hidden>
    <div class="mj-tiles">
      <div class="mj-card mj-tile" id="k-30"><small>Vues des albums de match, 30 jours</small><b data-draw="k-30">—</b></div>
      <div class="mj-card mj-tile" id="k-90"><small>Vues des albums de match, 90 jours</small><b data-draw="k-90">—</b></div>
      <div class="mj-card mj-tile" id="k-180"><small>Vues des albums de match, 180 jours</small><b data-draw="k-180">—</b></div>
    </div>
    <div class="mj-card" id="k-stock">
      <h2>Espace de stockage</h2>
      <div data-draw="stock">—</div>
    </div>
    <div class="mj-card" id="k-liens">
      <h2>Vues par album partagé</h2>
      <div class="mj-scroll"><table class="mj-table"><thead><tr><th>Album</th><th>30 j</th><th>Uniques 30 j</th><th>90 j</th><th>Uniques 90 j</th><th>180 j</th></tr></thead><tbody data-draw="tb-liens"></tbody></table></div>
      <p class="mj-note">kDrive compte les vues des liens, pas les téléchargements, et ne garde que 180 jours. Les albums privés sont regroupés sans leur nom.</p>
    </div>
  </section>

  <section class="mj-sec" id="site" hidden>
    <div class="mj-card">
      <h2>Audience de mattjno.com</h2>
      <p>Les visites sont mesurées depuis le 1er décembre 2026. Elles se lisent en direct chez Vercel ; elles arriveront ici quand le studio y sera relié.</p>
      <p><a class="mj-btn" target="_blank" rel="noopener noreferrer" href="https://vercel.com/mattjnos-projects/mattjno/analytics">Ouvrir l’audience du site</a></p>
    </div>
  </section>
</div>`;

export const pageApp = () => `${tete("MATTJNO Studio")}<body>${CORPS}<script src="/studio/d3.min.js"></script><script src="/studio/app.js"></script></body></html>`;
