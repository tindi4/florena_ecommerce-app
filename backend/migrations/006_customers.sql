-- Comptes clients (séparés des comptes de l'équipe : un client ne peut jamais devenir administrateur par erreur).
-- Connexion par téléphone OU nom d'utilisateur + mot de passe.
--
-- Compatible TiDB et MySQL 8 :
--   * une seule modification par ALTER TABLE (TiDB refuse d'indexer une colonne ajoutée dans le même ALTER) ;
--   * idempotente : chaque étape vérifie information_schema et ne fait rien si elle est déjà appliquée,
--     ce qui permet de rejouer le fichier après un échec partiel.
CREATE TABLE IF NOT EXISTS customers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NULL,
  username VARCHAR(30) NULL,
  phone VARCHAR(30) NOT NULL,
  phone_key VARCHAR(30) NOT NULL,             -- chiffres sans indicatif pays : « +228 90 12 34 56 » = « 90123456 »
  password_hash VARCHAR(255) NOT NULL,
  theme ENUM('light','dark') NOT NULL DEFAULT 'light',
  session_version INT UNSIGNED NOT NULL DEFAULT 1,  -- +1 au changement de mot de passe : les autres sessions sont fermées
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_username (username),
  UNIQUE KEY uq_customers_phone (phone_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- customer_id : compte client propriétaire (NULL = commande passée en invité).
SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'customer_id') = 0,
  'ALTER TABLE orders ADD COLUMN customer_id INT UNSIGNED NULL',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- tracking_code : code complet, long et aléatoire, qui suffit seul pour suivre la commande.
--   Les anciennes commandes reçoivent leur code à la première consultation (générateur cryptographique côté Node).
SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'tracking_code') = 0,
  'ALTER TABLE orders ADD COLUMN tracking_code VARCHAR(40) NULL',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND INDEX_NAME = 'uq_orders_tracking') = 0,
  'ALTER TABLE orders ADD UNIQUE KEY uq_orders_tracking (tracking_code)',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND INDEX_NAME = 'idx_orders_customer') = 0,
  'ALTER TABLE orders ADD KEY idx_orders_customer (customer_id, created_at)',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Clé étrangère en dernier : l'index idx_orders_customer (qui commence par customer_id) existe déjà.
SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
      AND CONSTRAINT_NAME = 'fk_orders_customer_account') = 0,
  'ALTER TABLE orders ADD CONSTRAINT fk_orders_customer_account FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
