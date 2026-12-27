import {join} from 'path';

import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, {Application, NextFunction, Request, Response} from 'express';

import {getClientOrigin} from './auth/config';
import {MEDIA_ROOT, MEDIA_URL, STATIC_ROOT, STATIC_URL} from './config';
import dbInit from './db/init';
import routerAuth from './routes/auth';
import routerGraphql from './routes/graphql';
import routerMedia, {MEDIA_CACHE_OPTIONS} from './routes/media';
import routerTmdb from './routes/tmdb';


const isDev = process.env.NODE_ENV === 'development';
const contentSecurityPolicy = [
	'default-src \'self\'',
	'script-src \'self\' \'unsafe-inline\' \'unsafe-eval\'',
	'style-src \'self\' \'unsafe-inline\'',
	'connect-src \'self\'',
	'font-src \'self\'',
	'frame-src \'none\'',
	'img-src \'self\' https://image.tmdb.org',
].join('; ');

if (isDev) {
	dbInit();
}

const app: Application = express();
// Only CLIENT_ORIGIN may call the API from a browser, with credentials.
const corsOptions: cors.CorsOptions = {
	origin: (origin, callback) => callback(null, !origin || origin === getClientOrigin()),
	credentials: true,
	optionsSuccessStatus: 200,
};

app.use((_req, res, next) => {
	res.set('Content-Security-Policy', contentSecurityPolicy);
	res.set('X-Content-Type-Options', 'nosniff');

	if (!isDev) {
		res.set('Strict-Transport-Security', 'max-age=31536000');
	}

	next();
});
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(MEDIA_URL, express.static(MEDIA_ROOT, MEDIA_CACHE_OPTIONS), routerMedia);
app.use(STATIC_URL, express.static(STATIC_ROOT));
app.get('/health', (_req, res) => {
	res.json({status: 'ok'});
});
app.use('/auth', routerAuth);
app.use('/graphql', routerGraphql);
app.use('/tmdb', routerTmdb);
app.get('/admin{/*splat}', (_req, res) => {
	res.sendFile(join(STATIC_ROOT, 'index.html'));
});
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
	// oxlint-disable-next-line no-console
	console.error(err.stack);
	res.status(500).send('<h1>Internal Server Error (500)</h1>');
});

export default app;
