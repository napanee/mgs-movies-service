/* oxlint-disable no-console */

// Creates the movies of TMDB_IDS via TMDB. Existing movies are skipped.
//   development:  pnpm run import-movies
//   production:   docker compose exec app node dist/src/scripts/import-movies.js

import {sequelizeConnection} from '../db/connection';
import {Movie, MoviePeople} from '../db/models';
import MovieResolver from '../graphql/resolvers/Movie';


const BAR_WIDTH = 30;

const TMDB_IDS = [
	8065, 2044, 19995, 1402, 6637, 46529, 620, 388, 782, 2832, 27205, 37834, 13811, 50546, 2024, 16869, 1417,
	9257, 1266, 26388, 19901, 77, 45612, 9282, 561, 5876, 4413, 1635, 9754, 22803, 8960, 18785, 1248, 8470,
	35791, 7485, 11324, 11321, 1637, 19959, 9030, 1491, 4108, 9335, 3021, 18487, 22, 53174, 285, 1865, 58,
	51497, 50544, 9836, 6076, 1830, 41733, 23168, 1124, 6687, 38317, 38365, 13279, 10048, 45243, 807, 51876,
	170759, 44833, 59967, 56292, 107846, 82992, 102382, 2503, 955, 106646, 64635, 157353, 1930, 5503, 210577,
	7326, 51540, 227159, 1272, 37799, 6145, 284427, 584, 686, 13150, 286217, 2501, 2502, 13027, 13804, 2978,
	425, 950, 8355, 57800, 85, 217, 87, 89, 954, 956, 9620, 10157, 12118, 10587, 11825, 11895, 11546, 9336,
	1576, 1577, 7737, 562, 1573, 1571, 36658, 36668, 2080, 1572, 1924, 8536, 9531, 11411, 1452, 9799, 9615,
	36657, 49538, 75656, 157336, 240832, 1813, 664, 1645, 24, 177677, 117263, 205596, 296098, 293660, 118340,
	415, 267860, 1701, 754, 9772, 73, 22881, 628, 377, 1372, 1954, 138843, 7350, 10201, 24420, 17654, 6479,
	8367, 241554, 155, 49026, 497, 291805, 1726, 251, 243688, 70981, 297761, 861, 72190, 393, 6171, 76170, 65,
	122906, 245698, 8358, 640, 1538, 50348, 68718, 296096, 321741, 926, 594, 238636, 158015, 137113, 146233,
	335, 1933, 46838, 77338, 10647, 377264, 116745, 13, 8923, 276907, 274870, 424, 316727, 1592, 365942, 7299,
	47933, 393569, 302401, 338970, 414, 13475, 54138, 745, 550, 186, 272, 296524, 282035, 329263, 119450,
	315635, 1422, 335983, 268, 364, 557, 558, 559, 260346, 102899, 36647, 197, 563, 8681, 82675, 76338,
	324857, 419430, 225574, 305470, 273248, 99861, 168259, 381284, 374720, 8247, 345887, 297802, 156022,
	369972, 339964, 353081, 284054, 9740, 353486, 9679, 44040, 256591, 602, 9737, 24428, 96721, 16995, 103,
	9802, 278, 603, 604, 299537, 363088, 605, 299534, 10138, 68721, 458156, 19908, 324552, 10195, 245891,
	299536, 429617, 284053, 423204, 284052, 297762, 1771, 100402, 271110, 566525, 615457, 324786, 512200,
	399579, 329865, 18, 881, 450465, 105, 75612, 165, 196, 14161, 359724, 577922, 329, 330, 497698, 242,
	524047, 587792, 524434, 646207, 581726, 634649, 399402, 406759, 414906, 763285, 453395, 335787, 331,
	135397, 351286, 22970, 559969, 507086, 818397, 75780, 616037, 264660, 238, 240, 361743, 680, 137, 572802,
	39538, 335977, 36557, 37724, 206647, 603692, 762504, 872585, 569094, 2164, 161, 298, 163, 2756,
];

const renderProgress = (done: number, total: number, label: string) => {
	const filled = Math.round((done / total) * BAR_WIDTH);
	const bar = `${'#'.repeat(filled)}${'-'.repeat(BAR_WIDTH - filled)}`;
	const percent = Math.round((done / total) * 100);
	const line = `[${bar}] ${done}/${total} ${percent}% ${label}`;

	if (process.stdout.isTTY) {
		process.stdout.write(`\r${line.slice(0, process.stdout.columns - 1).padEnd(process.stdout.columns - 1)}`);
	} else {
		console.log(line);
	}
};

const main = async () => {
	const resolver = new MovieResolver();
	const failed: string[] = [];
	let created = 0;
	let skipped = 0;

	for (const [index, tmdb] of TMDB_IDS.entries()) {
		renderProgress(index, TMDB_IDS.length, `tmdb ${tmdb}`);

		try {
			const {ok: isCreated, movie} = await resolver.create({tmdb});

			if (isCreated) {
				created++;
			} else {
				skipped++;
			}

			renderProgress(index + 1, TMDB_IDS.length, movie?.title ?? `tmdb ${tmdb}`);
		} catch (error) {
			failed.push(`tmdb ${tmdb}: ${(error as Error).message}`);
			// Remove a half created movie, so a rerun creates it again.
			const halfCreated = await Movie.findOne({where: {tmdb}});

			if (halfCreated) {
				// The join rows reference the movie and block the delete otherwise.
				await halfCreated.setGenres([]);
				await MoviePeople.destroy({where: {movieId: halfCreated.id}});
				await halfCreated.destroy();
			}
		}
	}

	if (process.stdout.isTTY) {
		process.stdout.write('\n');
	}

	console.log(`Created: ${created}, already existing: ${skipped}, failed: ${failed.length}`);
	failed.forEach((message) => console.log(`  ${message}`));
};

main()
	.then(() => sequelizeConnection.close())
	.catch(async (error: Error) => {
		console.error(error.message);
		await sequelizeConnection.close();
		process.exit(1);
	});
