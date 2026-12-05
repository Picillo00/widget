const sportConfigs = {
  "0": {
    name: "CALCIO",
    leagues: [
      { slug: "uefa.champions", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard" },
      { slug: "fifa.world", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard" },
      { slug: "uefa.euro", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.euro/scoreboard" },
      { slug: "ita.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard" },
      { slug: "esp.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard" },
      { slug: "eng.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard" },
      { slug: "ger.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard" },
      { slug: "fra.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard" },
      { slug: "uefa.europa", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.europa/scoreboard" },
      { slug: "uefa.conference", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.conference/scoreboard" },
      { slug: "uefa.nations", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.nations/scoreboard" },
      { slug: "ned.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/ned.1/scoreboard" },
      { slug: "por.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard" },
      { slug: "bra.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard" },
      { slug: "arg.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/arg.1/scoreboard" },
      { slug: "usa.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard" },
      { slug: "ksa.1", url: "https://site.api.espn.com/apis/site/v2/sports/soccer/ksa.1/scoreboard" }
    ]
  },
  "1": {
    name: "BASKET",
    leagues: [
      { slug: "nba", url: "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard" },
      { slug: "wnba", url: "https://site.api.espn.com/apis/site/v2/sports/basketball/wnba/scoreboard" }
    ]
  },
  "2": {
    name: "TENNIS",
    leagues: [
      { slug: "atp", url: "https://site.api.espn.com/apis/site/v2/sports/tennis/atp/scoreboard" },
      { slug: "wta", url: "https://site.api.espn.com/apis/site/v2/sports/tennis/wta/scoreboard" }
    ]
  },
  "3": {
    name: "VOLLEY",
    leagues: [
      { slug: "womens.nations.league", url: "https://site.api.espn.com/apis/site/v2/sports/volleyball/womens.nations.league/scoreboard" },
      { slug: "womens.world.championship", url: "https://site.api.espn.com/apis/site/v2/sports/volleyball/womens.world.championship/scoreboard" }
    ]
  }
};

function formatDateApi(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function getScore(competitor) {
  if (!competitor) return 0;
  if (typeof competitor.score === "number") return competitor.score;
  if (typeof competitor.score === "string") {
    const cleaned = competitor.score.replace(/[^0-9]/g, "");
    if (cleaned.length > 0) return parseInt(cleaned, 10) || 0;
  }
  return 0;
}

async function fetchRealData(sportId, dateStr) {
  const config = sportConfigs[sportId] || sportConfigs["0"];
  let all = [];

  const promises = config.leagues.map(async (league) => {
    try {
      const res = await fetch(`${league.url}?dates=${dateStr}`);
      if (!res.ok) return [];
      const data = await res.json();
      if (!data.events) return [];

      return data.events
        .map((ev) => {
          const comp = ev.competitions?.[0];
          const competitors = comp?.competitors || [];
          if (competitors.length < 2) return null;

          let homeIdx = competitors.findIndex((c) => c.homeAway === "home");
          let awayIdx = competitors.findIndex((c) => c.homeAway === "away");
          if (homeIdx === -1 || awayIdx === -1 || homeIdx === awayIdx) {
            homeIdx = 0;
            awayIdx = 1;
          }

          const home = competitors[homeIdx];
          const away = competitors[awayIdx];
          const scheduledTime = new Date(ev.date).toLocaleTimeString("it-IT", {
            hour: "2-digit",
            minute: "2-digit",
          });

          return {
            league: data.leagues?.[0]?.abbreviation || league.slug.toUpperCase(),
            home: (home?.team?.shortDisplayName || home?.team?.name || "???").trim(),
            away: (away?.team?.shortDisplayName || away?.team?.name || "???").trim(),
            scoreH: getScore(home),
            scoreA: getScore(away),
            status: ev.status?.type?.shortDetail || "Scheduled",
            scheduledTime,
          };
        })
        .filter((m) => m !== null);
    } catch {
      return [];
    }
  });

  const results = await Promise.all(promises);
  results.forEach((r) => {
    all = all.concat(r);
  });
  return all;
}

export default async function handler(req, res) {
  try {
    const sportId = String(req.query?.sport || "0");
    const todayStr = formatDateApi(new Date());
    const matches = await fetchRealData(sportId, todayStr);
    const sportName = sportConfigs[sportId]?.name || "CALCIO";

    const header = `${sportName} OGGI (${matches.length})`;
    const matchesText =
      matches.length === 0
        ? "Nessuna partita trovata."
        : matches
            .slice(0, 8)
            .map((m) => {
              const timing = m.status || m.scheduledTime || "";
              return `${m.home}(${m.scoreH}) ${timing} (${m.scoreA})${m.away}`;
            })
            .join("\n");

    res.status(200).json({
      header,
      matches: matchesText,
    });
  } catch (err) {
    res.status(500).json({
      header: "ERRORE",
      matches: "Impossibile caricare le partite",
    });
  }
}