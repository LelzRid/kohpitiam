#!/usr/bin/env python3
"""
KOHPITIAM: The Business Analyst Tycoon
Local Web Server + Persistent SQLite Scoreboard Database API
Serves static game files and stores all Endless Mode player scores in data/kohpitiam_scores.db
"""

import json
import os
import re
import sqlite3
import sys
from datetime import datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
DB_PATH = os.environ.get("KOHPITIAM_DB_PATH") or os.path.join(DATA_DIR, "kohpitiam_scores.db")
DEFAULT_PORT = int(os.environ.get("KOHPITIAM_PORT", "8080"))
SCHEMA_VERSION = 1
MAX_SCORE_PAYLOAD_BYTES = 4096

# Score sanity validation bounds aligned with js/config/balanceConfig.js (ENDLESS_SCORE_BALANCE)
SCORE_MAX_DAYS = 3650
SCORE_MAX_BRANCHES = 3
SCORE_MAX_SERVED_PER_DAY = 500
SCORE_MAX_PROFIT_PER_DAY = 25000000
SCORE_MIN_PROFIT_PER_DAY = -50000000
SCORE_RANK_TIERS = (
    (60000, "S+", "TYCOON LEGENDA NUSANTARA"),
    (35000, "S", "MASTER BUSINESS ANALYST"),
    (20000, "A", "BOS KOPITIAM TANGGUH"),
    (10000, "B", "PEJUANG UMKM HANDAL"),
    (4500, "C", "PENGUSAHA PEMULA"),
    (0, "D", "NYARIS GULUNG TIKAR"),
)


def init_db():
    db_dir = os.path.dirname(os.path.abspath(DB_PATH))
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                applied_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS endless_scores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                player_name TEXT NOT NULL,
                score INTEGER NOT NULL,
                rank TEXT NOT NULL,
                rank_title TEXT NOT NULL DEFAULT '',
                days_survived INTEGER NOT NULL DEFAULT 1,
                total_served INTEGER NOT NULL DEFAULT 0,
                net_profit INTEGER NOT NULL DEFAULT 0,
                mg_wins INTEGER NOT NULL DEFAULT 0,
                mg_played INTEGER NOT NULL DEFAULT 0,
                branches INTEGER NOT NULL DEFAULT 0,
                fail_reason TEXT NOT NULL DEFAULT 'bankrupt',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_endless_scores_rank
            ON endless_scores (score DESC, days_survived DESC, id ASC)
            """
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO schema_migrations (version, name, applied_at)
            VALUES (?, ?, ?)
            """,
            (SCHEMA_VERSION, "initial_endless_scores_v1", datetime.now().isoformat(timespec="seconds")),
        )
        conn.commit()
    finally:
        conn.close()


def get_schema_version():
    conn = sqlite3.connect(DB_PATH)
    try:
        row = conn.execute("SELECT COALESCE(MAX(version), 0) FROM schema_migrations").fetchone()
        return int(row[0]) if row else 0
    finally:
        conn.close()


def derive_canonical_rank(score):
    for min_score, rank_code, title in SCORE_RANK_TIERS:
        if score >= min_score:
            return rank_code, title
    return "D", "NYARIS GULUNG TIKAR"


def format_date_id(iso_ts):
    try:
        dt = datetime.fromisoformat(iso_ts)
        return dt.strftime("%d/%m/%Y %H:%M")
    except Exception:
        return str(iso_ts)[:16]


def fetch_scores(limit=100, query_text=""):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        total_count = conn.execute("SELECT COUNT(*) FROM endless_scores").fetchone()[0]
        if query_text:
            like = f"%{query_text}%"
            rows = conn.execute(
                """
                SELECT * FROM (
                    SELECT
                        ROW_NUMBER() OVER (ORDER BY score DESC, days_survived DESC, id ASC) AS position,
                        id, player_name, score, rank, rank_title,
                        days_survived, total_served, net_profit,
                        mg_wins, mg_played, branches, fail_reason, created_at
                    FROM endless_scores
                ) ranked
                WHERE LOWER(player_name) LIKE LOWER(?)
                ORDER BY position ASC
                LIMIT ?
                """,
                (like, limit),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT
                    ROW_NUMBER() OVER (ORDER BY score DESC, days_survived DESC, id ASC) AS position,
                    id, player_name, score, rank, rank_title,
                    days_survived, total_served, net_profit,
                    mg_wins, mg_played, branches, fail_reason, created_at
                FROM endless_scores
                ORDER BY score DESC, days_survived DESC, id ASC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()

        scores = [
            {
                "id": r["id"],
                "position": r["position"],
                "playerName": r["player_name"],
                "score": r["score"],
                "rank": r["rank"],
                "rankTitle": r["rank_title"],
                "days": r["days_survived"],
                "served": r["total_served"],
                "netProfit": r["net_profit"],
                "mgWins": r["mg_wins"],
                "mgPlayed": r["mg_played"],
                "branches": r["branches"],
                "reason": r["fail_reason"],
                "createdAt": r["created_at"],
                "date": format_date_id(r["created_at"]),
            }
            for r in rows
        ]
        return total_count, scores
    finally:
        conn.close()


def insert_score(payload):
    if not isinstance(payload, dict):
        raise ValueError("Payload skor harus berupa objek JSON.")

    raw_name = str(payload.get("playerName", "")).strip()
    clean_name = re.sub(r"\s+", " ", raw_name)
    clean_name = re.sub(r"[\x00-\x1f\x7f<>]", "", clean_name)[:24].strip()
    if not clean_name:
        raise ValueError("Nama pemain tidak boleh kosong.")

    def parse_strict_int(field_name, default=0):
        val = payload.get(field_name, default)
        if val is None:
            val = default
        if isinstance(val, bool):
            raise ValueError(f"Field '{field_name}' tidak valid.")
        try:
            f = float(val)
        except Exception:
            raise ValueError(f"Field '{field_name}' harus berupa angka.")
        if f != f or f in (float("inf"), float("-inf")):
            raise ValueError(f"Field '{field_name}' tidak valid.")
        return int(round(f))

    score = parse_strict_int("score", 0)
    days = parse_strict_int("days", 1)
    served = parse_strict_int("served", 0)
    net_profit = parse_strict_int("netProfit", 0)
    mg_wins = parse_strict_int("mgWins", 0)
    mg_played = parse_strict_int("mgPlayed", 0)
    branches = parse_strict_int("branches", 0)

    # Sanity bounds aligned with game mechanics
    if days < 1 or days > SCORE_MAX_DAYS:
        raise ValueError(f"Jumlah hari bertahan di luar batas wajar (1–{SCORE_MAX_DAYS}).")
    if branches < 0 or branches > SCORE_MAX_BRANCHES:
        raise ValueError(f"Jumlah cabang di luar batas wajar (0–{SCORE_MAX_BRANCHES}).")
    if served < 0 or served > days * SCORE_MAX_SERVED_PER_DAY:
        raise ValueError("Jumlah porsi tersaji melebihi batas wajar per hari.")
    if mg_played < 0 or mg_played > days:
        raise ValueError("Jumlah minigame Endless tidak wajar terhadap jumlah hari.")
    if mg_wins < 0 or mg_wins > mg_played:
        raise ValueError("Jumlah kemenangan minigame tidak boleh melebihi jumlah minigame dimainkan.")
    if net_profit < days * SCORE_MIN_PROFIT_PER_DAY or net_profit > days * SCORE_MAX_PROFIT_PER_DAY:
        raise ValueError("Laba bersih kumulatif di luar batas wajar permainan.")
    if score < 0:
        raise ValueError("Skor tidak boleh bernilai negatif.")

    # Verify score matches ENDLESS_SCORE_BALANCE formula + generous reputation headroom
    base_score = (
        days * 1000
        + served * 100
        + max(0, int(round(net_profit / 1000.0)))
        + mg_wins * 750
        + branches * 2500
    )
    max_rep_pts = 10000 + days * 3000
    if score > base_score + max_rep_pts or score < max(0, base_score - 50):
        raise ValueError("Nilai skor tidak konsisten dengan statistik permainan.")

    # Derive canonical rank & title from verified score (prevents spoofed S+ rank on low scores)
    rank, rank_title = derive_canonical_rank(score)

    fail_reason = str(payload.get("reason", "bankrupt")).strip().lower()[:24]
    if fail_reason not in ("bankrupt", "reputation", "retired"):
        raise ValueError("Alasan selesai tidak valid.")

    created_at = datetime.now().isoformat(timespec="seconds")

    conn = sqlite3.connect(DB_PATH)
    try:
        cur = conn.execute(
            """
            INSERT INTO endless_scores (
                player_name, score, rank, rank_title,
                days_survived, total_served, net_profit,
                mg_wins, mg_played, branches, fail_reason, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                clean_name,
                score,
                rank,
                rank_title,
                days,
                served,
                net_profit,
                mg_wins,
                mg_played,
                branches,
                fail_reason,
                created_at,
            ),
        )
        new_id = cur.lastrowid
        conn.commit()

        # Compute exact global leaderboard rank for this entry
        better = conn.execute(
            """
            SELECT COUNT(*) FROM endless_scores
            WHERE score > ?
               OR (score = ? AND days_survived > ?)
               OR (score = ? AND days_survived = ? AND id < ?)
            """,
            (score, score, days, score, days, new_id),
        ).fetchone()[0]
        position = better + 1
    finally:
        conn.close()

    total_count, scores = fetch_scores(limit=100)
    entry = {
        "id": new_id,
        "position": position,
        "playerName": clean_name,
        "score": score,
        "rank": rank,
        "rankTitle": rank_title,
        "days": days,
        "served": served,
        "netProfit": net_profit,
        "mgWins": mg_wins,
        "mgPlayed": mg_played,
        "branches": branches,
        "reason": fail_reason,
        "createdAt": created_at,
        "date": format_date_id(created_at),
    }
    return {
        "ok": True,
        "source": "sqlite",
        "entry": entry,
        "position": position,
        "totalCount": total_count,
        "isNewBest": position == 1,
        "scores": scores,
    }


class KohpitiamHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def send_json(self, data, status=HTTPStatus.OK):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            total_count, _ = fetch_scores(limit=1)
            self.send_json(
                {
                    "ok": True,
                    "db": "sqlite",
                    "dbFile": "data/kohpitiam_scores.db",
                    "schemaVersion": get_schema_version(),
                    "totalScores": total_count,
                }
            )
            return

        if parsed.path == "/api/scores":
            qs = parse_qs(parsed.query)
            try:
                limit = max(1, min(500, int(qs.get("limit", ["100"])[0])))
            except Exception:
                limit = 100
            q_text = qs.get("q", [""])[0].strip()[:40]
            total_count, scores = fetch_scores(limit=limit, query_text=q_text)
            self.send_json(
                {
                    "ok": True,
                    "source": "sqlite",
                    "totalCount": total_count,
                    "scores": scores,
                }
            )
            return

        # Block direct static download of raw SQLite DB files for safety
        if parsed.path.startswith("/data/") and parsed.path.endswith((".db", ".db-wal", ".db-shm")):
            self.send_error(HTTPStatus.FORBIDDEN, "Database file is served via /api/scores")
            return

        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/scores":
            try:
                raw_len = self.headers.get("Content-Length", "")
                try:
                    length = int(raw_len)
                except ValueError:
                    self.send_json({"ok": False, "error": "Header Content-Length tidak valid."}, HTTPStatus.BAD_REQUEST)
                    return
                if length <= 0:
                    self.send_json({"ok": False, "error": "Payload tidak boleh kosong."}, HTTPStatus.BAD_REQUEST)
                    return
                if length > MAX_SCORE_PAYLOAD_BYTES:
                    self.send_json(
                        {"ok": False, "error": f"Payload melebihi batas maksimum {MAX_SCORE_PAYLOAD_BYTES} byte."},
                        HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
                    )
                    return
                raw = self.rfile.read(length)
                try:
                    payload = json.loads(raw.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError):
                    self.send_json({"ok": False, "error": "Format JSON payload tidak valid."}, HTTPStatus.BAD_REQUEST)
                    return
                result = insert_score(payload)
                self.send_json(result, HTTPStatus.CREATED)
            except ValueError as ve:
                self.send_json({"ok": False, "error": str(ve)}, HTTPStatus.BAD_REQUEST)
            except Exception as exc:
                self.send_json({"ok": False, "error": f"Server error: {exc}"}, HTTPStatus.INTERNAL_SERVER_ERROR)
            return

        self.send_json({"ok": False, "error": "Endpoint tidak ditemukan."}, HTTPStatus.NOT_FOUND)


def main():
    port = DEFAULT_PORT
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            pass
    init_db()
    server = ThreadingHTTPServer(("0.0.0.0", port), KohpitiamHandler)
    print(f"KOHPITIAM Server + SQLite Scoreboard DB running at http://localhost:{port}/")
    print(f"Database file: {DB_PATH}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down KOHPITIAM server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
