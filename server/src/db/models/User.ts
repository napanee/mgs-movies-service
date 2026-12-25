import {DataTypes, Model, ModelAttributes, Optional} from 'sequelize';

import {sequelizeConnection} from '../connection';


export interface UserAttributes {
	email: string;
	firstName: string;
	id: number;
	isActive: boolean;
	lastName: string;
	createdAt?: Date;
	updatedAt?: Date;
}

type OptionalAttributes = 'id'|'isActive';

export type UserInput = Optional<UserAttributes, OptionalAttributes>;

const attributes: ModelAttributes = {
	firstName: {
		allowNull: false,
		type: DataTypes.STRING,
		validate: {
			len: {
				args: [1, 50],
				msg: 'Name zu kurz oder lang',
			},
			notEmpty: {
				msg: 'Field is required',
			},
			notNull: {
				msg: 'Field is required',
			},
		},
	},
	lastName: {
		allowNull: false,
		type: DataTypes.STRING,
	},
	email: {
		allowNull: false,
		type: DataTypes.STRING,
		unique: true,
	},
	isActive: {
		allowNull: true,
		type: DataTypes.BOOLEAN,
		defaultValue: false,
	},
};

class User extends Model<UserAttributes, UserInput> implements UserAttributes {
	declare email: string;
	declare firstName: string;
	declare id: number;
	declare isActive: boolean;
	declare lastName: string;

	declare readonly createdAt: Date;
	declare readonly updatedAt: Date;
}

User.init(attributes, {sequelize: sequelizeConnection, modelName: 'User'});

export default User;
