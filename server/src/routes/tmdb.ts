import express, {NextFunction, Request, Response} from 'express';

import {resolveUser} from '../auth/session';
import {fetchImages} from '../utils/themoviedb';


const router = express.Router();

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
