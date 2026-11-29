'use strict';
// Masque les articles de démonstration sur le site (désactivés, pas supprimés : les commandes passées restent intactes).
// Lancement depuis backend/ :  node demo-catalogue/retirer.js
const { pool } = require('../src/config/db');
const ARTICLES = require('./articles');

(async () => {
  const names = ARTICLES.map((a) => a.name);
  const [res] = await pool.query('UPDATE products SET is_active = 0 WHERE name IN (?)', [names]);
  console.log(`${res.affectedRows} article(s) de démonstration masqué(s).`);
  await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
