// Used by sequelize-cli inside the app image (copied to /app/.sequelizerc), paths are relative to /app.
module.exports = {
	'config': '.sequelize-config.js',
	'migrations-path': 'dist/src/db/migrations',
};
