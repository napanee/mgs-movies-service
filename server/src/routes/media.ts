import express, {NextFunction, Request, Response} from 'express';

import {createImageVariant} from '../utils/image-variant';


export const MEDIA_CACHE_OPTIONS = {immutable: true, maxAge: '1y'};

const router = express.Router();

// Only reached when the file does not exist yet (express.static or nginx serve existing files).
router.get('/{*path}', (req: Request, res: Response, next: NextFunction) => {
	createImageVariant(req.path.slice(1))
		.then((variantFile) => {
			if (!variantFile) {
				res.sendStatus(404);

				return;
			}

			res.sendFile(variantFile, MEDIA_CACHE_OPTIONS);
		})
		.catch(next);
});

export default router;
