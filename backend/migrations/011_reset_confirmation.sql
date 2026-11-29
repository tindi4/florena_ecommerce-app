-- Mot de passe oublié en 2 étapes :
-- 1. l'équipe écrit d'abord au client sur WhatsApp pour lui demander si la demande vient bien de lui (contacted_at/by) ;
-- 2. quand il répond oui, elle crée le lien (30 min) et le lui envoie : il peut l'utiliser tout de suite.
--
-- Compatible TiDB et MySQL 8 : une seule modification par ALTER TABLE, chacune ignorée si déjà appliquée.
SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customer_reset_requests' AND COLUMN_NAME = 'contacted_at') = 0,
  'ALTER TABLE customer_reset_requests ADD COLUMN contacted_at DATETIME NULL AFTER last_requested_at',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customer_reset_requests' AND COLUMN_NAME = 'contacted_by') = 0,
  'ALTER TABLE customer_reset_requests ADD COLUMN contacted_by INT UNSIGNED NULL AFTER contacted_at',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @ddl = IF(
  (SELECT COUNT(*) FROM information_schema.REFERENTIAL_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'customer_reset_requests' AND CONSTRAINT_NAME = 'fk_reset_req_contacted') = 0,
  'ALTER TABLE customer_reset_requests ADD CONSTRAINT fk_reset_req_contacted FOREIGN KEY (contacted_by) REFERENCES users (id) ON DELETE SET NULL',
  'DO 0');
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

ALTER TABLE customer_reset_log
  MODIFY action ENUM('DEMANDE','CLIENT_CONTACTE','LIEN_CREE','DEMANDE_IGNOREE','MOT_DE_PASSE_CHANGE') NOT NULL;
