'use strict';

module.exports = {
	up: (queryInterface, Sequelize) => {
		return queryInterface.addColumn('movies', 'is_staged', {
			allowNull: false,
			defaultValue: false,
			type: Sequelize.BOOLEAN,
		});
	},

	down: (queryInterface) => {
		return queryInterface.removeColumn('movies', 'is_staged');
	},
};
