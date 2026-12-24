'use strict';

module.exports = {
	up: async (queryInterface, Sequelize) => {
		await queryInterface.sequelize.transaction(async (transaction) => {
			await queryInterface.removeColumn('users', 'password', {transaction});
			await queryInterface.removeColumn('users', 'token', {transaction});
			await queryInterface.addConstraint('users', {
				fields: ['email'],
				type: 'unique',
				name: 'users_email_unique',
				transaction,
			});

			await queryInterface.createTable('credentials', {
				id: {
					allowNull: false,
					autoIncrement: true,
					primaryKey: true,
					type: Sequelize.INTEGER,
				},
				userId: {
					allowNull: false,
					field: 'user_id',
					type: Sequelize.INTEGER,
					onDelete: 'CASCADE',
					references: {
						model: 'users',
						key: 'id',
					},
				},
				credentialId: {
					allowNull: false,
					field: 'credential_id',
					type: Sequelize.STRING,
					unique: true,
				},
				publicKey: {
					allowNull: false,
					field: 'public_key',
					type: Sequelize.TEXT,
				},
				counter: {
					allowNull: false,
					defaultValue: 0,
					type: Sequelize.BIGINT,
				},
				transports: {
					allowNull: false,
					defaultValue: [],
					type: Sequelize.ARRAY(Sequelize.STRING),
				},
				createdAt: {
					allowNull: false,
					field: 'created_at',
					type: Sequelize.DATE,
				},
				updatedAt: {
					allowNull: false,
					field: 'updated_at',
					type: Sequelize.DATE,
				},
			}, {transaction});
			await queryInterface.addIndex('credentials', ['user_id'], {transaction});
		});
	},

	down: async (queryInterface, Sequelize) => {
		await queryInterface.sequelize.transaction(async (transaction) => {
			await queryInterface.dropTable('credentials', {transaction});
			await queryInterface.removeConstraint('users', 'users_email_unique', {transaction});
			await queryInterface.addColumn('users', 'password', {type: Sequelize.STRING}, {transaction});
			await queryInterface.addColumn('users', 'token', {type: Sequelize.STRING}, {transaction});
		});
	},
};
