import app from './app';


const port = process.env.PORT || 3000;

export const server = app.listen(port, () => {
	// oxlint-disable-next-line no-console
	console.log(`App starts on port ${port}`);
});
