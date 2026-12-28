'use strict';

module.exports = {
	up: (queryInterface, Sequelize) => {
		return queryInterface.addColumn('movies', 'logo_backdrop', {
			type: Sequelize.STRING,
		});
	},

	down: (queryInterface) => {
		return queryInterface.removeColumn('movies', 'logo_backdrop');
	},
};
