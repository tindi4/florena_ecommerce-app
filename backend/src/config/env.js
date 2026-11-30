'use strict';
const path = require('path');
// Le fichier .env se trouve à la racine du projet (voir .env.example).
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const isProd = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement manquante : ${name} (voir .env.example)`);
  return value;
}

/** Valeur nettoyée : espaces et commentaire « # … » en fin de ligne retirés (fréquents quand on recopie .env.example). */
function clean(name) {
  const value = process.env[name];
  return value === undefined ? undefined : value.replace(/\s+#.*$/, '').trim();
}

/**
 * Nombre strictement positif. « 8h » ou « 30j » sont acceptés (seul le nombre compte).
 * Valeur illisible : valeur par défaut + avertissement au démarrage, plutôt qu'une erreur à chaque connexion.
 */
function positiveNumber(name, fallback) {
  const raw = clean(name);
  if (!raw) return fallback;
  const n = parseFloat(raw.replace(',', '.'));
  if (Number.isFinite(n) && n > 0) return n;
  console.warn(`${name}="${process.env[name]}" n'est pas un nombre valide : ${fallback} utilisé à la place.`);
  return fallback;
}

/** SameSite du cookie de session : lax, strict ou none (sinon lax + avertissement). */
function sameSite() {
  const v = (clean('COOKIE_SAMESITE') || 'lax').toLowerCase();
  if (['lax', 'strict', 'none'].includes(v)) return v;
  console.warn(`COOKIE_SAMESITE="${process.env.COOKIE_SAMESITE}" invalide (lax, strict ou none) : lax utilisé à la place.`);
  return 'lax';
}

const jwtSecret = required('JWT_SECRET');
if (!isTest && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET doit contenir au moins 32 caractères.');
}

module.exports = {
  isProd,
  isTest,
  port: Number(process.env.PORT || 3000),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD || '',
    database: required('DB_NAME'),
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
  },
  jwtSecret,
  jwtTtlHours: positiveNumber('JWT_TTL_HOURS', 8),
  customerTtlDays: positiveNumber('CUSTOMER_TTL_DAYS', 30),   // durée de la session d'un client
  // Origines autorisées (frontend), séparées par des virgules.
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:4200').split(',').map((s) => s.trim()).filter(Boolean),
  // SameSite=None est nécessaire si frontend et API sont sur des domaines différents (HTTPS obligatoire).
  cookieSameSite: sameSite(),
  cookieSecure: clean('COOKIE_SECURE') ? clean('COOKIE_SECURE').toLowerCase() === 'true' : isProd,
  trustProxy: (clean('TRUST_PROXY') || '').toLowerCase() === 'true',
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
  publicApiUrl: process.env.PUBLIC_API_URL || '',
  shop: {
    name: process.env.SHOP_NAME || 'Ma Boutique',
    currency: (process.env.SHOP_CURRENCY || 'EUR').toUpperCase(),
    address: process.env.SHOP_ADDRESS || '',
    phone: process.env.SHOP_PHONE || '',
    // Numéro WhatsApp de la boutique (format international sans +), pour « Continuer sur WhatsApp ».
    whatsapp: (process.env.SHOP_WHATSAPP || '').replace(/\D/g, ''),
  },
  // E-mails (mot de passe oublié). Sans SMTP_HOST, rien n'est envoyé : voir .env.example.
  mail: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',          // true pour le port 465
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASSWORD || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || '',
  },
  // Livraison : le client la demande ; l'administrateur fixe ensuite le montant (suggestion : 1000).
  delivery: { suggestedFee: Number(process.env.DELIVERY_FEE_SUGGESTED || 1000) },
  // Messages WhatsApp / SMS : indicatif pays ajouté aux numéros locaux (228 = Togo) et adresse publique du site.
  notify: {
    countryCode: (process.env.PHONE_COUNTRY_CODE || '228').replace(/\D/g, ''),
    siteUrl: (process.env.SITE_URL || '').replace(/\/$/, ''),
  },
};
