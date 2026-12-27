import {DataTypes, Model, ModelAttributes, Optional} from 'sequelize';

import Movie from './Movie';
import Person from './Person';

import {sequelizeConnection} from '../connection';


export interface MoviePeopleAttributes {
	creditId: string;
	department: string;
	movieId: number;
	personId: number;
	character?: string | null;
	order?: number | null;
}

export type MoviePeopleInput = Optional<MoviePeopleAttributes, 'character' | 'order'>;

const attributes: ModelAttributes = {
	// Same primary key as the migration: one person can be actor and director of a movie.
	movieId: {
		allowNull: false,
		primaryKey: true,
		type: DataTypes.INTEGER,
	},
	personId: {
		allowNull: false,
		primaryKey: true,
		type: DataTypes.INTEGER,
	},
	character: {
		type: DataTypes.STRING,
	},
	creditId: {
		allowNull: false,
		primaryKey: true,
		type: DataTypes.STRING,
	},
	department: {
		allowNull: false,
		primaryKey: true,
		type: DataTypes.STRING,
	},
	order: {
		type: DataTypes.INTEGER,
	},
};

class MoviePeople extends Model<MoviePeopleAttributes, MoviePeopleInput> implements MoviePeopleAttributes {
	declare movieId: number;
	declare personId: number;
	declare character?: string | null;
	declare creditId: string;
	declare department: string;
	declare order?: number | null;

	declare readonly createdAt: Date;
	declare readonly updatedAt: Date;
}

MoviePeople.init(attributes, {sequelize: sequelizeConnection, modelName: 'MoviePeople'});

// unique: false, otherwise Sequelize adds a unique key on (movieId, personId).
const through = {model: MoviePeople, unique: false};

Movie.belongsToMany(Person, {through, foreignKey: 'movieId', otherKey: 'personId'});
Person.belongsToMany(Movie, {through, foreignKey: 'personId', otherKey: 'movieId'});

Movie.hasMany(MoviePeople, {foreignKey: 'movieId'});
Person.hasMany(MoviePeople, {foreignKey: 'personId'});

export default MoviePeople;
