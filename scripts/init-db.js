const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvFile(path.join(process.cwd(), ".env.local"));
  loadEnvFile(path.join(process.cwd(), ".env"));

  const useSsl = process.env.DB_SSL === "true";
  let config;
  let dbName;

  if (process.env.DATABASE_URL) {
    const parsed = new URL(process.env.DATABASE_URL);
    dbName = parsed.pathname.replace(/^\//, "") || "sakuin";
    config = {
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      multipleStatements: true,
      ssl: useSsl || parsed.searchParams.get("ssl") ? { rejectUnauthorized: true } : undefined,
    };
  } else {
    dbName = process.env.DB_NAME || "sakuin";
    config = {
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      multipleStatements: true,
      ssl: useSsl ? { rejectUnauthorized: true } : undefined,
    };
  }

  console.log(`Menghubungkan ke MySQL (${config.host}:${config.port})...`);
  const conn = await mysql.createConnection(config);

  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.query(`USE \`${dbName}\``);

    const schemaPath = path.join(process.cwd(), "database", "schema.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    await conn.query(schemaSql);

    const [tables] = await conn.query("SHOW TABLES");
    const tableNames = tables.map((row) => Object.values(row)[0]);
    console.log(`Database '${dbName}' siap. Tabel terpasang:`, tableNames.join(", "));
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Gagal inisialisasi database:", err.message);
  process.exit(1);
});
