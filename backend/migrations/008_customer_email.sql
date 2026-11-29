-- Adresse e-mail du compte client (facultative) : elle sert uniquement à réinitialiser un mot de passe oublié.
--
-- Compatible TiDB et MySQL 8 : une seule modification par ALTER TABLE (TiDB refuse d'indexer une colonne
-- ajoutée dans le même ALTER), et idempotente (chaque étape vérifie information_schema) pour pouvoir être rejouée.
SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customers' AND COLUMN_NAME = 'email') = 0,
  'ALTER TABLE customers ADD COLUMN email VARCHAR(190) NULL AFTER phone_key',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customers' AND INDEX_NAME = 'uq_customers_email') = 0,
  'ALTER TABLE customers ADD UNIQUE KEY uq_customers_email (email)',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Demandes de réinitialisation : on ne garde que l'empreinte (SHA-256) du jeton, jamais le jeton lui-même.
-- Un jeton sert une seule fois et expire au bout d'une heure.
CREATE TABLE IF NOT EXISTS customer_password_resets (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_resets_token (token_hash),
  KEY idx_resets_customer (customer_id),
  CONSTRAINT fk_resets_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
