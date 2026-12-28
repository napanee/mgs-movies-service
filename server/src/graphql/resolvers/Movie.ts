import {FindAndCountOptions, FindOptions, Op} from 'sequelize';

import Genre from '@models/Genre';
import Movie, {MovieAttributes} from '@models/Movie';
import MoviePeople from '@models/MoviePeople';
import Person from '@models/Person';
import {
	MovieConnection,
	MovieNode,
	MutationMovieCreateArgs,
	MutationMovieDeleteArgs,
	MutationMovieRefetchArgs,
	MutationMovieUpdateArgs,
	QueryMovieArgs,
} from '@src/graphql-types';
import {fetchImages, fetchMovieCredits, fetchMovieData, fetchPerson} from '@utils/index';


const PERSON_FETCH_CONCURRENCY = 10;

class MovieController {
	private model = Movie;

	async get({id, title}: QueryMovieArgs) {
		if (id && title) {
			throw new Error('You can only search by one attribute.');
		}

		if (!id && !title) {
			throw new Error('You must enter at least one attribute.');
		}

		const options: FindOptions<MovieAttributes> = {
			where: {},
		};

		if (id) {
			options.where = {id};
		}

		if (title) {
			options.where = {title};
		}

		return this.model.findOne(options);
	}

	async list(options: FindAndCountOptions<MovieAttributes>): Promise<MovieConnection>;
	async list(options: FindAndCountOptions<MovieAttributes>, plain: boolean): Promise<MovieNode[]>;
	async list(options: FindAndCountOptions<MovieAttributes>, plain = false): Promise<MovieConnection | MovieNode[]> {
		const {rows, count} = await this.model.findAndCountAll(options);

		if (plain) {
			return rows;
		}

		return {
			edges: rows.map((node) => ({node})),
			pageInfo: {
				hasNextPage: count > (options.offset || 0) + rows.length,
				hasPreviousPage: !!options.offset && options.offset > 0,
			},
			totalCount: count,
		};
	}

	async create({tmdb: id, input}: MutationMovieCreateArgs) {
		let movieModel = await Movie.findOne({where: {tmdb: id}});

		if (movieModel) {
			return {
				ok: false,
				movie: movieModel,
				errors: [{
					field: 'id',
					message: 'This Movie already exists.',
				}],
			};
		}

		const {genres, tmdb, ...defaults} = await fetchMovieData(id);

		[movieModel] = await Movie.findOrCreate({where: {tmdb}, defaults: {...defaults, tmdb}});

		const people = await fetchMovieCredits(id);
		const images = await fetchImages(id);

		await movieModel.update({
			backdrop: input?.backdrop || images.backdrops[0]?.filePath,
			logo: input?.logo || images.logos[0]?.filePath,
			logoBackdrop: input?.logoBackdrop || images.logoBackdrops[0]?.filePath,
			poster: input?.poster || images.posters[0]?.filePath,
		});

		await Promise.all(genres.map(async ({id, ...data}) => {
			const [genreModel] = await Genre.findOrCreate({where: {tmdb: id}, defaults: {...data, tmdb: id}});

			return movieModel.addGenre(genreModel);
		}));
		await this.addPeople(movieModel, people);

		return {
			movie: movieModel,
			ok: !!movieModel,
		};
	}

	// Inserts one row per credit. addPerson would overwrite the actor row of someone who also directs.
	async addPeople(movieModel: Movie, people: Awaited<ReturnType<typeof fetchMovieCredits>>) {
		// A person can be in cast and crew, so fetch each one only once.
		const personIds = [...new Set(people.map(({tmdb}) => tmdb))];
		const existingPeople = await Person.findAll({where: {tmdb: {[Op.in]: personIds}}});
		const peopleByTmdb = new Map(existingPeople.map((person) => [person.tmdb, person]));
		const missingPersonIds = personIds.filter((personId) => !peopleByTmdb.has(personId));

		for (let index = 0; index < missingPersonIds.length; index += PERSON_FETCH_CONCURRENCY) {
			await Promise.all(missingPersonIds.slice(index, index + PERSON_FETCH_CONCURRENCY).map(async (personId) => {
				const {tmdb, ...defaults} = await fetchPerson(personId);
				const [personModel] = await Person.findOrCreate({where: {tmdb}, defaults: {...defaults, tmdb}});

				peopleByTmdb.set(personId, personModel);
			}));
		}

		await MoviePeople.bulkCreate(people.map(({tmdb, ...data}) => ({
			...data,
			movieId: movieModel.id,
			personId: peopleByTmdb.get(tmdb)!.id,
		})));
	}

	async update({id, input: {backdrop, isStaged, logo, logoBackdrop, poster}}: MutationMovieUpdateArgs) {
		const movieModel = await Movie.findByPk(id);

		if (!movieModel) {
			return {
				ok: false,
				errors: [{
					field: 'id',
					message: 'Movie not found.',
				}],
			};
		}

		if (backdrop) {
			movieModel.backdrop = backdrop;
		}

		if (logo) {
			movieModel.logo = logo;
		}

		if (logoBackdrop) {
			movieModel.logoBackdrop = logoBackdrop;
		}

		if (poster) {
			movieModel.poster = poster;
		}

		if (typeof isStaged === 'boolean') {
			movieModel.isStaged = isStaged;
		}

		const newMovieModel = await movieModel.save();

		return {
			movie: newMovieModel,
			ok: !!newMovieModel,
		};
	}

	async refetch({id, input}: MutationMovieRefetchArgs) {
		const movieModel = await Movie.findByPk(id);

		if (!movieModel) {
			return {
				ok: false,
				errors: [{
					field: 'id',
					message: 'Movie not found.',
				}],
			};
		}

		// removeGenres()/removePeople() without arguments delete nothing (`IN (NULL)`).
		await movieModel.setGenres([]);
		await MoviePeople.destroy({where: {movieId: movieModel.id}});

		const {genres, ...movieData} = await fetchMovieData(movieModel.tmdb);
		const genreModels = await Genre.findAll({where: {tmdb: {[Op.in]: genres.map((genre) => genre.id)}}});
		const people = await fetchMovieCredits(movieModel.tmdb);

		await movieModel.update(movieData, {hooks: !!input?.withImages});
		await movieModel.addGenres(genreModels);
		await this.addPeople(movieModel, people);

		return {
			movie: movieModel,
			ok: !!movieModel,
		};
	}

	async delete({id}: MutationMovieDeleteArgs) {
		const deleted = await Movie.destroy({where: {id}, cascade: true});

		if (deleted === 1) {
			return {
				ok: true,
			};
		}

		return {
			ok: false,
			errors: [{
				field: 'id',
				message: 'Error during movie delete.',
			}],
		};
	}
}

export default MovieController;
