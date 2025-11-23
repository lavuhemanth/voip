import { tenantQuery } from '../lib/tenant-db.js';

export const getDashboardMetrics = async (tenantId: string) => {
  const [{ rows: volume }, { rows: missed }, { rows: userPerformance }] = await Promise.all([
    tenantQuery(
      tenantId,
      `
        SELECT date_trunc('day', created_at) AS day, count(*)::int AS total_calls
        FROM core.call_logs
        GROUP BY day
        ORDER BY day DESC
        LIMIT 14
      `
    ),
    tenantQuery(
      tenantId,
      `
        SELECT count(*)::int AS missed_calls
        FROM core.call_logs
        WHERE status IN ('no_answer', 'failed', 'busy')
      `
    ),
    tenantQuery(
      tenantId,
      `
        SELECT users.display_name, count(call_logs.*)::int AS total,
               AVG(call_logs.duration_seconds)::float AS avg_duration
        FROM core.call_logs
        JOIN core.users ON users.id = call_logs.user_id
        GROUP BY users.display_name
        ORDER BY total DESC
        LIMIT 10
      `
    )
  ]);

  return {
    volume,
    missed: missed[0]?.missed_calls ?? 0,
    userPerformance
  };
};

