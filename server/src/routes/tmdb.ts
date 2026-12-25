import express, {NextFunction, Request, Response} from 'express';

import {resolveUser} from '../auth/session';
import {fetchImages, searchWithImdb, searchWithQuery} from '../utils/themoviedb';


const router = express.Router();

const IMDB_ID_PATTERN = /^tt\d+$/;
const MAX_QUERY_LENGTH = 200;

// Searches TMDB by title or IMDb id (tt...). Nothing is stored.
router.get('/search', (req: Request, res: Response, next: NextFunction) => {
	const query = typeof req.query.query === 'string' ? req.query.query.trim() : '';

	if (!query || query.length > MAX_QUERY_LENGTH) {
		res.status(400).json({error: 'Invalid search query.'});

		return;
	}

	resolveUser(req)
		.then(async (user) => {
			if (!user) {
				res.status(401).json({error: 'Not authenticated.'});

				return;
			}

			const results = IMDB_ID_PATTERN.test(query) ? await searchWithImdb(query) : await searchWithQuery(query);

			res.json(results);
		})
		.catch(next);
});

// Keeps the TMDB token on the server. Only signed-in admins may call it.
router.get('/movies/:id/images', (req: Request, res: Response, next: NextFunction) => {
	const id = Number(req.params.id);

	if (!Number.isInteger(id) || id <= 0) {
		res.status(400).json({error: 'Invalid movie id.'});

		return;
	}

	resolveUser(req)
		.then(async (user) => {
			if (!user) {
				res.status(401).json({error: 'Not authenticated.'});

				return;
			}

			res.json(await fetchImages(id));
		})
		.catch(next);
});

export default router;
