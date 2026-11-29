'use strict';
/*
 * Catalogue de démonstration, ajouté automatiquement au démarrage de l'API (voir src/server.js).
 * Tout est dans ce dossier : supprimez-le quand vous n'en avez plus besoin (voir README.md).
 *
 * - Il n'est ajouté qu'une seule fois : le réglage « demo_catalogue_seeded » le note en base.
 *   Un article de démonstration supprimé ou désactivé dans l'administration ne revient donc pas.
 * - Un article qui existe déjà (même nom) est laissé tel quel.
 */
const { pool } = require('../src/config/db');
const catalog = require('../src/services/adminCatalogService');
const s = require('../src/validators/schemas');
const logger = require('../src/utils/logger');
const ARTICLES = require('./articles');

const FLAG = 'demo_catalogue_seeded';

async function categoryId(name) {
  const [rows] = await pool.query('SELECT id FROM categories WHERE name = ?', [name]);
  if (rows.length) return rows[0].id;
  return (await catalog.saveCategory(s.category.parse({ name }))).id;
}

async function seed() {
  const [done] = await pool.query('SELECT 1 FROM settings WHERE setting_key = ?', [FLAG]);
  if (done.length) return { added: 0, skipped: ARTICLES.length, alreadyDone: true };

  let added = 0, skipped = 0;
  for (const a of ARTICLES) {
    const [exists] = await pool.query('SELECT id FROM products WHERE name = ?', [a.name]);
    if (exists.length) { skipped++; continue; }
    const input = s.product.parse({ name: a.name, categoryId: await categoryId(a.cat), description: a.desc, variants: a.variants });
    const { id } = await catalog.saveProduct(input, undefined, null);
    // Image par lien direct (pas de fichier dans uploads/ : le disque de Render est effacé à chaque déploiement).
    await pool.query('INSERT INTO product_images (product_id, image_url, alt_text, position) VALUES (?,?,?,1)', [id, a.imageUrl, a.name]);
    added++;
  }
  await pool.query('INSERT IGNORE INTO settings (setting_key, setting_value) VALUES (?, ?)', [FLAG, new Date().toISOString()]);
  logger.info(`Catalogue de démonstration : ${added} article(s) ajouté(s), ${skipped} déjà présent(s).`);
  return { added, skipped, alreadyDone: false };
}

module.exports = { seed, FLAG };
