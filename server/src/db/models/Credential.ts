import {DataTypes, Model, ModelAttributes, Optional} from 'sequelize';

import {sequelizeConnection} from '../connection';


export interface CredentialAttributes {
	// BIGINT columns are returned as strings by the pg driver.
	counter: number | string;
	credentialId: string;
	id: number;
	publicKey: string;
	transports: string[];
	userId: number;
	createdAt?: Date;
	updatedAt?: Date;
}

type OptionalAttributes = 'counter'|'id'|'transports';

export type CredentialInput = Optional<CredentialAttributes, OptionalAttributes>;

const attributes: ModelAttributes = {
	userId: {
		allowNull: false,
		type: DataTypes.INTEGER,
		references: {
			model: 'users',
			key: 'id',
		},
		onDelete: 'CASCADE',
	},
	credentialId: {
		allowNull: false,
		type: DataTypes.STRING,
		unique: true,
	},
	publicKey: {
		allowNull: false,
		type: DataTypes.TEXT,
	},
	counter: {
		allowNull: false,
		defaultValue: 0,
		type: DataTypes.BIGINT,
	},
	transports: {
		allowNull: false,
		defaultValue: [],
		type: DataTypes.ARRAY(DataTypes.STRING),
	},
};

class Credential extends Model<CredentialAttributes, CredentialInput> implements CredentialAttributes {
	declare counter: number | string;
	declare credentialId: string;
	declare id: number;
	declare publicKey: string;
	declare transports: string[];
	declare userId: number;

	declare readonly createdAt: Date;
	declare readonly updatedAt: Date;
}

Credential.init(attributes, {sequelize: sequelizeConnection, modelName: 'Credential'});

export default Credential;
