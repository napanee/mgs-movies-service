/* oxlint-disable no-console */

// Reloads cast and directors of all movies from TMDB. Before the fix, someone who acted in and directed a movie
// only kept the director row, so they were missing in the cast.
//   development:  pnpm run repair-movie-people
//   production:   docker compose exec app node dist/src/scripts/repair-movie-people.js

import {sequelizeConnection} from '../db/connection';
import {Movie, MoviePeople} from '../db/models';
import MovieResolver from '../graphql/resolvers/Movie';
import {fetchMovieCredits} from '../utils/themoviedb';


const main = async () => {
	const resolver = new MovieResolver();
	const movies = await Movie.findAll({attributes: ['id', 'title', 'tmdb'], order: [['id', 'ASC']]});
	const failed: string[] = [];

	for (const [index, movie] of movies.entries()) {
		try {
			// Load first, so a TMDB error leaves the existing rows untouched.
			const people = await fetchMovieCredits(movie.tmdb);

			await MoviePeople.destroy({where: {movieId: movie.id}});
			await resolver.addPeople(movie, people);
		} catch (error) {
			failed.push(`${movie.title} (tmdb ${movie.tmdb}): ${(error as Error).message}`);
		}

		console.log(`${index + 1}/${movies.length} ${movie.title}`);
	}

	console.log(`Repaired: ${movies.length - failed.length}, failed: ${failed.length}`);
	failed.forEach((message) => console.log(`  ${message}`));
};

main()
	.then(() => sequelizeConnection.close())
	.catch(async (error: Error) => {
		console.error(error.message);
		await sequelizeConnection.close();
		process.exit(1);
	});
