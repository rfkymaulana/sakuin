import mysql from "mysql2/promise";

function buildPoolConfig() {
  const useSsl = process.env.DB_SSL === "true";

  if (process.env.DATABASE_URL) {
    const parsed = new URL(process.env.DATABASE_URL);
    return {
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ""),
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      decimalNumbers: true,
      dateStrings: true,
      ssl: useSsl || parsed.searchParams.get("ssl") ? { rejectUnauthorized: true } : undefined,
    };
  }

  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "sakuin",
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    decimalNumbers: true,
    dateStrings: true,
    ssl: useSsl ? { rejectUnauthorized: true } : undefined,
  };
}

export function getPool() {
  if (!globalThis.__sakuinMysqlPool) {
    globalThis.__sakuinMysqlPool = mysql.createPool(buildPoolConfig());
  }
  return globalThis.__sakuinMysqlPool;
}

export async function query(sql, params = []) {
  const pool = getPool();
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function withTransaction(callback) {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
