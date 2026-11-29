'use strict';
const fs = require('fs');
const path = require('path');
const app = require('./app');
const config = require('./config/env');
const { pool } = require('./config/db');
const logger = require('./utils/logger');

const server = app.listen(config.port, () => logger.info(`API démarrée sur le port ${config.port}`));

// Catalogue de démonstration : ajouté une seule fois si le dossier backend/demo-catalogue/ existe.
// Supprimer ce dossier suffit à le désactiver (voir demo-catalogue/README.md).
const demoDir = path.resolve(__dirname, '../demo-catalogue');
if (!config.isTest && fs.existsSync(demoDir)) {
  require(demoDir).seed().catch((err) => logger.error('Catalogue de démonstration non ajouté', { message: err.message }));
}

const shutdown = async () => {
  server.close(async () => { await pool.end(); process.exit(0); });
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('unhandledRejection', (err) => logger.error('unhandledRejection', { message: err && err.message }));
