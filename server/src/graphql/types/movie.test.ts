import {graphql} from 'graphql';
import {Sequelize} from 'sequelize';

import Movie from '@models/Movie';
import MoviePeople from '@models/MoviePeople';
import Person from '@models/Person';
import {sequelizeConnection} from '@src/db/connection';
import schema from '@src/graphql';


jest.mock('@utils/save-image');

const personDefaults = {biography: null, birthday: null, deathday: null, image: null, placeOfBirth: null};

const runQuery = (source: string) => graphql({schema, source, contextValue: {user: null}});

describe('The movie people fields', () => {
	const db: Sequelize = sequelizeConnection;
	let movie: Movie;
	let actor: Person;
	let director: Person;

	beforeAll(async () => {
		await db.sync({alter: true, force: true});

		movie = await Movie.create({
			imdb: 'tt1',
			releaseDate: '2022-01-01',
			title: 'Foo',
			titleOriginal: 'Foo',
			tmdb: 1,
		});
		actor = await Person.create({...personDefaults, imdb: 'nm1', name: 'Second Actor', tmdb: 1});
		const firstActor = await Person.create({...personDefaults, imdb: 'nm2', name: 'First Actor', tmdb: 2});

		director = await Person.create({...personDefaults, imdb: 'nm3', name: 'Director', tmdb: 3});
		await MoviePeople.bulkCreate([
			{
				movieId: movie.id,
				personId: actor.id,
				department: 'actor',
				character: '',
				creditId: 'c1',
				order: 1,
			},
			{
				movieId: movie.id,
				personId: firstActor.id,
				department: 'actor',
				character: 'Hero',
				creditId: 'c2',
				order: 0,
			},
			{
				movieId: movie.id,
				personId: director.id,
				department: 'director',
				character: 'Cameo',
				creditId: 'c3',
				order: null,
			},
		] as never);
	});

	afterAll(async () => {
		await db.close();
	});

	test('should list the cast ordered with characters', async () => {
		const result = await runQuery(`{ movie(id: ${movie.id}) { cast { name character } directors { name } } }`);

		expect(result.errors).toBeUndefined();
		expect(result.data).toEqual({
			movie: {
				cast: [
					{name: 'First Actor', character: 'Hero'},
					{name: 'Second Actor', character: ''},
				],
				directors: [{name: 'Director'}],
			},
		});
	});

	// Empty character for an actor and a character on a director row both exist in the data.
	test.each([
		['actor', () => actor, 'filmographyActorNode'],
		['director', () => director, 'filmographyDirectorNode'],
	])('should resolve the filmography type by department (%s)', async (_name, getPerson, typeName) => {
		const result = await runQuery(`{ person(id: ${getPerson().id}) { filmography { __typename } } }`);

		expect(result.errors).toBeUndefined();
		expect(result.data).toEqual({person: {filmography: [{__typename: typeName}]}});
	});
});
