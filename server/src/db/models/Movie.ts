import dayjs from 'dayjs';
import {
	Association,
	BelongsToManyAddAssociationMixin,
	BelongsToManyAddAssociationsMixin,
	BelongsToManyCountAssociationsMixin,
	BelongsToManyCreateAssociationMixin,
	BelongsToManyGetAssociationsMixin,
	BelongsToManyHasAssociationMixin,
	BelongsToManyHasAssociationsMixin,
	BelongsToManyRemoveAssociationMixin,
	BelongsToManyRemoveAssociationsMixin,
	BelongsToManySetAssociationsMixin,
	DataTypes,
	Model,
	ModelAttributes,
	Optional,
} from 'sequelize';

import {MEDIA_URL} from '@src/config';
import {saveImage} from '@utils/index';
import {md5} from '@utils/md5';

import Genre from './Genre';
import Person from './Person';

import {sequelizeConnection} from '../connection';


export interface MovieAttributes {
	backdrop: string | null;
	id: number;
	imdb: string;
	isStaged: boolean;
	logo: string | null;
	logoBackdrop: string | null;
	overview: string | null;
	poster: string | null;
	releaseDate: string;
	runtime: number | null;
	title: string;
	titleOriginal: string;
	tmdb: number;
}

type OptionalAttributes = 'backdrop'|'id'|'isStaged'|'logo'|'logoBackdrop'|'overview'|'poster'|'runtime';

export type MovieInput = Optional<MovieAttributes, OptionalAttributes>;

const attributes: ModelAttributes = {
	title: {
		allowNull: false,
		type: DataTypes.STRING,
		validate: {
			notEmpty: {
				msg: 'This field cannot be empty.',
			},
		},
	},
	titleOriginal: {
		allowNull: false,
		type: DataTypes.STRING,
		validate: {
			notEmpty: {
				msg: 'This field cannot be empty.',
			},
		},
	},
	runtime: {
		type: DataTypes.INTEGER,
		validate: {
			notEmpty: {
				msg: 'This field cannot be empty.',
			},
		},
	},
	releaseDate: {
		allowNull: false,
		type: DataTypes.DATEONLY,
		validate: {
			notEmpty: {
				msg: 'This field cannot be empty.',
			},
		},
	},
	overview: {
		type: DataTypes.TEXT,
	},
	backdrop: {
		type: DataTypes.STRING,
	},
	poster: {
		type: DataTypes.STRING,
	},
	logo: {
		type: DataTypes.STRING,
	},
	logoBackdrop: {
		type: DataTypes.STRING,
	},
	imdb: {
		allowNull: false,
		type: DataTypes.STRING,
		validate: {
			notEmpty: {
				msg: 'This field cannot be empty.',
			},
		},
	},
	isStaged: {
		allowNull: false,
		defaultValue: false,
		type: DataTypes.BOOLEAN,
	},
	tmdb: {
		allowNull: false,
		type: DataTypes.INTEGER,
		validate: {
			notEmpty: {
				msg: 'This field cannot be empty.',
			},
		},
	},
	character: {
		type: DataTypes.VIRTUAL,
		get(this: Movie): string | undefined {
			// Filled when a query includes MoviePeople (hasMany, so an array).
			return this.MoviePeople?.[0]?.character ?? undefined;
		},
	},
	department: {
		type: DataTypes.VIRTUAL,
		get(this: Movie): string | undefined {
			return this.MoviePeople?.[0]?.department;
		},
	},
	backdropUrl: {
		type: DataTypes.VIRTUAL,
		get(this: Movie): string | null {
			return this.backdrop ? `${MEDIA_URL}${this.backdrop}` : null;
		},
	},
	logoBackdropUrl: {
		type: DataTypes.VIRTUAL,
		get(this: Movie): string | null {
			return this.logoBackdrop ? `${MEDIA_URL}${this.logoBackdrop}` : null;
		},
	},
	logoUrl: {
		type: DataTypes.VIRTUAL,
		get(this: Movie): string | null {
			return this.logo ? `${MEDIA_URL}${this.logo}` : null;
		},
	},
	posterUrl: {
		type: DataTypes.VIRTUAL,
		get(this: Movie): string | null {
			return this.poster ? `${MEDIA_URL}${this.poster}` : null;
		},
	},
};

const loadImages = async (movie: Movie) => {
	const year = dayjs(movie.releaseDate, {format: 'YYYY-MM-DD'}).year();
	const hash = md5(year.toString()).substring(0, 5);

	if (movie.changed('backdrop') && movie.backdrop) {
		const prefix = md5('movie/backdrop').substring(0, 2);
		const backdrop = await saveImage(movie.backdrop, `${prefix}/${hash}`);

		movie.set('backdrop', backdrop);
	}

	if (movie.changed('logo') && movie.logo) {
		const prefix = md5('movie/logo').substring(0, 2);
		const logo = await saveImage(movie.logo, `${prefix}/${hash}`);

		movie.set('logo', logo);
	}

	if (movie.changed('logoBackdrop') && movie.logoBackdrop) {
		const prefix = md5('movie/logo-backdrop').substring(0, 2);
		const logoBackdrop = await saveImage(movie.logoBackdrop, `${prefix}/${hash}`);

		movie.set('logoBackdrop', logoBackdrop);
	}

	if (movie.changed('poster') && movie.poster) {
		const prefix = md5('movie/poster').substring(0, 2);
		const poster = await saveImage(movie.poster, `${prefix}/${hash}`);

		movie.set('poster', poster);
	}
};

class Movie extends Model<MovieAttributes, MovieInput> implements MovieAttributes {
	declare backdrop: string | null;
	declare id: number;
	declare imdb: string;
	declare isStaged: boolean;
	declare logo: string | null;
	declare logoBackdrop: string | null;
	declare overview: string | null;
	declare poster: string | null;
	declare releaseDate: string;
	declare runtime: number | null;
	declare title: string;
	declare titleOriginal: string;
	declare tmdb: number;

	declare readonly createdAt: Date;
	declare readonly updatedAt: Date;

	declare getGenres: BelongsToManyGetAssociationsMixin<Genre>;
	declare setGenres: BelongsToManySetAssociationsMixin<Genre, string>;
	declare addGenres: BelongsToManyAddAssociationsMixin<Genre, string>;
	declare addGenre: BelongsToManyAddAssociationMixin<Genre, string>;
	declare createGenre: BelongsToManyCreateAssociationMixin<Genre>;
	declare removeGenre: BelongsToManyRemoveAssociationMixin<Genre, string>;
	declare removeGenres: BelongsToManyRemoveAssociationsMixin<Genre, string>;
	declare hasGenre: BelongsToManyHasAssociationMixin<Genre, string>;
	declare hasGenres: BelongsToManyHasAssociationsMixin<Genre, string>;
	declare countGenres: BelongsToManyCountAssociationsMixin;

	declare getPeople: BelongsToManyGetAssociationsMixin<Person>;
	declare setPeople: BelongsToManySetAssociationsMixin<Person, string>;
	declare addPeople: BelongsToManyAddAssociationsMixin<Person, string>;
	declare addPerson: BelongsToManyAddAssociationMixin<Person, string>;
	declare createPerson: BelongsToManyCreateAssociationMixin<Person>;
	declare removePerson: BelongsToManyRemoveAssociationMixin<Person, string>;
	declare removePeople: BelongsToManyRemoveAssociationsMixin<Person, string>;
	declare hasPerson: BelongsToManyHasAssociationMixin<Person, string>;
	declare hasPeople: BelongsToManyHasAssociationsMixin<Person, string>;
	declare countPeople: BelongsToManyCountAssociationsMixin;

	declare readonly Genres?: Array<Genre>;
	declare readonly MoviePeople?: Array<{
		character?: string | null;
		department?: string;
	}>;
	declare readonly People?: Array<Person>;
	declare readonly character: string;
	declare readonly department: string | undefined;
	declare readonly backdropUrl: string | null;
	declare readonly logoBackdropUrl: string | null;
	declare readonly logoUrl: string | null;
	declare readonly posterUrl: string | null;

	declare static associations: {
		Genres: Association<Movie, Genre>;
		People: Association<Movie, Person>;
	};
}

Movie.init(attributes, {hooks: {beforeSave: loadImages}, sequelize: sequelizeConnection, modelName: 'Movie'});

export default Movie;
