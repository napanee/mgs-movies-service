import {join} from 'path';

import cors from 'cors';
import express, {Application, NextFunction, Request, Response} from 'express';

import {MEDIA_ROOT, MEDIA_URL, STATIC_ROOT, STATIC_URL} from './config';
import dbInit from './db/init';
import routerGraphql from './routes/graphql';


const isDev = process.env.NODE_ENV === 'development';

if (isDev) {
	dbInit();
}

const app: Application = express();
const corsOptions = {origin: '*', optionsSuccessStatus: 200};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(MEDIA_URL, express.static(MEDIA_ROOT));
app.use(STATIC_URL, express.static(STATIC_ROOT));
app.use('/graphql', routerGraphql);
app.get('/admin{/*splat}', (_req, res) => {
	res.sendFile(join(STATIC_ROOT, 'index.html'));
});
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
	// oxlint-disable-next-line no-console
	console.error(err.stack);
	res.status(500).send('<h1>Internal Server Error (500)</h1>');
});

export default app;
