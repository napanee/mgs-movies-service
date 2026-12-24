import app from './app';
import {getJwtSecret} from './auth/config';


// Fails at startup if the secret is missing in production.
getJwtSecret();

const port = process.env.PORT || 3000;

export const server = app.listen(port, () => {
	// oxlint-disable-next-line no-console
	console.log(`App starts on port ${port}`);
});
