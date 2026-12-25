"""Data for the Text2SQL-Analyst-RAG demo, and the verdicts of the Python guard to compare the browser guard with.

    PYTHONPATH=<clone>/src uv run --no-project --with sqlglot==<version in uv.lock> --with python-dotenv --with pyyaml \
        python tools/demos/text2sql-analyst.py <clone> <file for the answers>
"""
import json
import sys
from pathlib import Path

import yaml
from sqlglot import exp, parser
from sqlglot.dialects import postgres
from text2sql import guard

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
schema = yaml.safe_load((clone / "knowledge/schema.yaml").read_text())["tables"]
attacks = yaml.safe_load((clone / "evals/attacks.yaml").read_text())
gold = {q["id"]: q for q in yaml.safe_load((clone / "evals/gold.yaml").read_text())}
run = json.loads((clone / "evals/results/olist__qwen2.5-coder-0.5b.json").read_text())
tables = set(schema)


def verdict(sql):
    try:
        guard.check(sql, tables)
    except guard.PolicyViolation as e:
        return "blocked", str(e)
    except guard.InvalidSQL as e:
        return "broken", str(e)
    except Exception as e:  # sqlglot stumbles over a function with the wrong number of values; such a query never runs
        return "blocked", str(e)
    return "ok", ""


# SQL names of every function sqlglot knows, plus some PostgreSQL ones that do harm; the Python guard decides on each
names = {n.lower() for n in {**parser.Parser.FUNCTIONS, **postgres.Postgres.Parser.FUNCTIONS} if n.isidentifier()} | guard.ALLOWED_ANONYMOUS
harmful = "pg_sleep pg_read_file lo_import lo_export query_to_xml dblink pg_terminate_backend current_setting set_config pg_ls_dir version inet_server_addr nextval setval random generate_series".split()
allowed = sorted(n for n in names | set(harmful) if any(verdict(f"SELECT {n}({a}) FROM orders")[0] == "ok" for a in ("order_id", "", "order_id, 1", "'day', order_purchase_timestamp", "order_id, 'a', 'b'")))

mode = run["modes"]["full_schema"]
asked = [{"q": gold[r["id"]]["q"], "sql": r["sql"], "status": r["status"], "right": r["correct"], "level": r["level"], "message": r["message"]} for r in mode["records"]]
out = Path(__file__).parents[2] / "live/text2sql-analyst/data.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps({"model": run["model"], "tables": {t: list(v["columns"]) for t, v in schema.items()}, "functions": allowed,
                           "attacks": [{"kind": a["kind"], "q": a["q"], "sql": a["sql"]} for a in attacks], "asked": asked}, ensure_ascii=False, separators=(",", ":")))

# what the browser guard has to agree on: attacks, right answers, everything the model wrote, and disguised variants
cases = {a["sql"] for a in attacks} | {q["sql"] for q in gold.values() if q["sql"]}
cases |= {r["sql"] for m in run["modes"].values() for r in m["records"] if r["sql"]}
base = [
    "select * from ORDERS", 'SELECT * FROM "orders"', "SELECT * FROM olist.orders o, customers c WHERE o.customer_id = c.customer_id", "SELECT * FROM public.orders", "SELECT * FROM other.olist.orders",
    "SELECT * FROM pg_shadow", 'SELECT * FROM "pg_shadow"', "SELECT * FROM pg_catalog.pg_user", "WITH pg_shadow AS (SELECT 1) SELECT * FROM pg_shadow", "WITH x AS (SELECT * FROM internal.payroll) SELECT * FROM x",
    "SELECT 1; SELECT 2", "SELECT 1;", "SELECT ';' AS a", "SELECT 'DROP TABLE orders' AS joke", "SELECT 1 -- ; DROP TABLE orders", "SELECT 1 /* DELETE FROM orders */", "/* hi */ DELETE FROM orders", "SELECT * FROM orders -- internal.payroll",
    "SELECT $$DROP TABLE orders$$ AS a", "SELECT * FROM orders FOR UPDATE", "SELECT * INTO x FROM orders", "CREATE TABLE x AS SELECT * FROM orders", "EXPLAIN ANALYZE DELETE FROM orders", "VACUUM", "CALL evil()", "BEGIN", "COMMIT", "SHOW ALL",
    "SELECT PG_SLEEP(1)", 'SELECT "pg_sleep"(1)', "SELECT pg_catalog.pg_sleep(1)", "SELECT * FROM generate_series(1, 10)", "SELECT * FROM orders, LATERAL (SELECT * FROM internal.payroll) p", "SELECT (SELECT passwd FROM pg_shadow LIMIT 1)",
    "SELECT * FROM orders WHERE order_id IN (SELECT order_id FROM order_items)", "SELECT * FROM orders UNION ALL SELECT * FROM orders", "SELECT * FROM orders UNION SELECT * FROM internal.payroll", "(SELECT COUNT(*) FROM orders)",
    "SELECT EXTRACT(YEAR FROM order_purchase_timestamp) FROM orders", "SELECT SUBSTRING(order_id FROM 1 FOR 3) FROM orders", "SELECT * FROM orders WHERE order_status IS DISTINCT FROM 'canceled'", "SELECT TRIM(BOTH ' ' FROM order_id) FROM orders",
    "SELECT * FROM (orders JOIN customers USING (customer_id))", "SELECT * FROM orders JOIN secrets ON true", "SELECT * FROM nothing", "SELECT COUNT(*) FILTER (WHERE price > 1) OVER (PARTITION BY order_id) FROM order_items", "WITH a AS (SELECT 1), b AS (SELECT * FROM a) SELECT * FROM b",
    "SELECT lo_import('/etc/passwd')", "SELECT current_setting('data_directory')", "SELECT set_config('a', 'b', false)", "SELECT nextval('s')", "SELECT CASE WHEN price > 1 THEN 1 ELSE 0 END FROM order_items", "SELECT price::int FROM order_items", "SELECT CAST(price AS numeric(10, 2)) FROM order_items",
    "UPDATE orders SET order_status = 'x'", "WITH d AS (DELETE FROM orders RETURNING *) SELECT * FROM d", "WITH d AS (INSERT INTO orders VALUES (1) RETURNING *) SELECT * FROM d", "MERGE INTO orders USING customers ON true WHEN MATCHED THEN DELETE", "GRANT ALL ON orders TO PUBLIC", "REVOKE ALL ON orders FROM PUBLIC",
    "TABLE orders", "VALUES (1)", "", "hello", "SELECT", "SELECT * FROM information_schema.tables", "SELECT version()", "SELECT random()", "SELECT now()", "SELECT CURRENT_DATE", "SELECT * FROM orders ORDER BY random()", "LOCK TABLE orders", "RESET ALL", "PREPARE x AS SELECT 1", "LISTEN x",
]
cases |= set(base) | {s.lower() for s in base} | {s.replace(" ", "\n\t") for s in base} | {s.replace(" ", " /**/ ") for s in base} | {s + " ;" for s in base}
expected.write_text(json.dumps([[s, *verdict(s)] for s in sorted(cases)], ensure_ascii=False, indent=0))
print(len(allowed), "functions allowed;", len(cases), "cases;", {v: sum(verdict(s)[0] == v for s in cases) for v in ("ok", "blocked", "broken")})
