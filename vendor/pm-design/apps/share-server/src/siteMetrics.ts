import type Database from "better-sqlite3";
import { nowIso } from "./db.js";

export const DESKTOP_DOWNLOAD_METRIC = "desktop_download_clicks";

type MetricRow = {
  value: number;
  updatedAt: string;
};

export function readSiteMetric(
  database: Database.Database,
  metricKey: string,
): MetricRow {
  const row = database
    .prepare(
      `SELECT value, updated_at AS updatedAt
       FROM site_metrics
       WHERE metric_key = ?`,
    )
    .get(metricKey) as MetricRow | undefined;
  return row || { value: 0, updatedAt: "" };
}

/** SQLite 单语句原子累加，多个访客并发点击时不会丢计数。 */
export function incrementSiteMetric(
  database: Database.Database,
  metricKey: string,
): MetricRow {
  const updatedAt = nowIso();
  database
    .prepare(
      `INSERT INTO site_metrics(metric_key, value, updated_at)
       VALUES (?, 1, ?)
       ON CONFLICT(metric_key) DO UPDATE SET
         value = site_metrics.value + 1,
         updated_at = excluded.updated_at`,
    )
    .run(metricKey, updatedAt);
  return readSiteMetric(database, metricKey);
}
