// KOHPITIAM — Endless Mode Scoreboard API Client (SQLite Database + LocalStorage Fallback)

const LOCAL_SCORES_KEY = 'kohpitiam_endless_scores_v2';
const LEGACY_SCORES_KEY = 'kohpitiam_endless_scores_v1';
const LAST_PLAYER_NAME_KEY = 'kohpitiam_last_player_name';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getLastPlayerName() {
  try {
    return localStorage.getItem(LAST_PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveLastPlayerName(name) {
  try {
    const clean = String(name || '').trim().slice(0, 24);
    if (clean) localStorage.setItem(LAST_PLAYER_NAME_KEY, clean);
  } catch {
    // ignore storage errors
  }
}

function readLocalScores() {
  try {
    const raw = localStorage.getItem(LOCAL_SCORES_KEY);
    let list = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(list)) {
      const legacyRaw = localStorage.getItem(LEGACY_SCORES_KEY);
      const legacy = legacyRaw ? JSON.parse(legacyRaw) : [];
      list = Array.isArray(legacy)
        ? legacy.map((r, i) => ({
            id: `local_${i}_${r.score || 0}`,
            playerName: r.playerName || 'Pemain Lokal',
            score: Number(r.score) || 0,
            rank: r.rank || 'D',
            rankTitle: r.rankTitle || '',
            days: Number(r.days) || 1,
            served: Number(r.served) || 0,
            netProfit: Number(r.netProfit) || 0,
            mgWins: Number(r.mgWins) || 0,
            mgPlayed: Number(r.mgPlayed) || 0,
            branches: Number(r.branches) || 0,
            reason: r.reason || 'bankrupt',
            date: r.date || ''
          }))
        : [];
    }
    list.sort((a, b) => (b.score - a.score) || (b.days - a.days));
    return list.map((row, idx) => ({ ...row, position: idx + 1 }));
  } catch {
    return [];
  }
}

function writeLocalScores(list) {
  try {
    const clean = (Array.isArray(list) ? list : []).slice(0, 200);
    localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(clean));
  } catch {
    // ignore quota errors
  }
}

export function getCachedTopScore() {
  const list = readLocalScores();
  return list[0] || null;
}

export async function fetchScoreboard(limit = 100, queryText = '') {
  const params = new URLSearchParams({ limit: String(limit) });
  if (queryText && queryText.trim()) {
    params.set('q', queryText.trim());
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(`/api/scores?${params.toString()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: ctrl.signal
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.scores)) {
        if (!queryText) {
          writeLocalScores(data.scores);
        }
        return {
          ok: true,
          source: 'sqlite',
          totalCount: Number(data.totalCount) || data.scores.length,
          scores: data.scores
        };
      }
    }
  } catch {
    // Fallback cleanly to local storage when opened without server.py
  }

  const allLocal = readLocalScores();
  const q = (queryText || '').trim().toLowerCase();
  const filtered = q
    ? allLocal.filter((r) => (r.playerName || '').toLowerCase().includes(q))
    : allLocal;
  return {
    ok: true,
    source: 'local',
    totalCount: allLocal.length,
    scores: filtered.slice(0, limit)
  };
}

export async function submitEndlessScore({ playerName, scoreData, failReason }) {
  const cleanName = String(playerName || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  if (!cleanName) {
    return { ok: false, error: 'Mohon masukkan namamu terlebih dahulu!' };
  }
  saveLastPlayerName(cleanName);

  const payload = {
    playerName: cleanName,
    score: scoreData.total,
    rank: scoreData.rank,
    rankTitle: scoreData.rankTitle || '',
    days: scoreData.daysSurvived,
    served: scoreData.totalServed,
    netProfit: scoreData.netProfit || 0,
    mgWins: scoreData.mgWins || 0,
    mgPlayed: scoreData.mgPlayed || 0,
    branches: scoreData.branches || 0,
    reason: failReason || 'bankrupt'
  };

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    clearTimeout(timer);

    const data = await res.json().catch(() => null);
    if (res.ok && data && data.ok) {
      if (Array.isArray(data.scores)) {
        writeLocalScores(data.scores);
      }
      return data;
    }
    if (data && data.error) {
      return { ok: false, error: data.error };
    }
  } catch {
    // Fall back to local persistence if backend is unreachable
  }

  const list = readLocalScores();
  const entry = {
    id: `local_${Date.now()}`,
    ...payload,
    date: new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  };
  list.push(entry);
  list.sort((a, b) => (b.score - a.score) || (b.days - a.days));
  const ranked = list.map((row, idx) => ({ ...row, position: idx + 1 }));
  writeLocalScores(ranked);
  const savedRow = ranked.find((r) => r.id === entry.id) || ranked[0];
  return {
    ok: true,
    source: 'local',
    entry: savedRow,
    position: savedRow.position,
    totalCount: ranked.length,
    isNewBest: savedRow.position === 1,
    scores: ranked
  };
}

export function formatFailReasonBadge(reason) {
  if (reason === 'reputation') return '<span class="sb-reason sb-reason-rep">💔 Diboikot</span>';
  if (reason === 'retired') return '<span class="sb-reason sb-reason-ret">🏳️ Pensiun</span>';
  return '<span class="sb-reason sb-reason-bank">💸 Bangkrut</span>';
}
