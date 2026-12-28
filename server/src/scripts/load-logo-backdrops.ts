/* oxlint-disable no-console */

// Loads the backdrop with the title (logo backdrop) from TMDB for all movies that have none yet.
//   development:  pnpm run load-logo-backdrops
//   production:   docker compose exec app node dist/src/scripts/load-logo-backdrops.js

import {sequelizeConnection} from '../db/connection';
import {Movie} from '../db/models';
import {fetchImages} from '../utils/themoviedb';


const main = async () => {
	const movies = await Movie.findAll({where: {logoBackdrop: null}, order: [['id', 'ASC']]});
	const failed: string[] = [];
	let missing = 0;

	for (const [index, movie] of movies.entries()) {
		try {
			const {logoBackdrops} = await fetchImages(movie.tmdb);

			if (logoBackdrops[0]) {
				await movie.update({logoBackdrop: logoBackdrops[0].filePath});
			} else {
				missing++;
			}
		} catch (error) {
			failed.push(`${movie.title} (tmdb ${movie.tmdb}): ${(error as Error).message}`);
		}

		console.log(`${index + 1}/${movies.length} ${movie.title}`);
	}

	const loaded = movies.length - failed.length - missing;

	console.log(`Loaded: ${loaded}, without title backdrop: ${missing}, failed: ${failed.length}`);
	failed.forEach((message) => console.log(`  ${message}`));
};

main()
	.then(() => sequelizeConnection.close())
	.catch(async (error: Error) => {
		console.error(error.message);
		await sequelizeConnection.close();
		process.exit(1);
	});
