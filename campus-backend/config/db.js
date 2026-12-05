const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'test',
  port: process.env.DB_PORT || 4000, // Port par défaut de TiDB
  ssl: {
    rejectUnauthorized: false // Obligatoire pour TiDB
  },
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const promisePool = pool.promise();

promisePool.query('SELECT 1')
  .then(() => console.log('✅ Connecté à TiDB Cloud (MySQL)'))
  .catch((err) => console.error('❌ Erreur de connexion :', err.message));

module.exports = promisePool;