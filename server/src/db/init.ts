import {Credential, Genre, Movie, MovieGenres, MoviePeople, Person, User} from '@models/index';


const isDev = process.env.NODE_ENV === 'development';

// Credential references users (foreign key), so User has to be synced first.
const dbInit = async () => {
	await Promise.all([
		Genre.sync({alter: isDev}),
		Movie.sync({alter: isDev}),
		Person.sync({alter: isDev}),
		User.sync({alter: isDev}),
	]);
	await Promise.all([
		Credential.sync({alter: isDev}),
		MovieGenres.sync({alter: isDev}),
		MoviePeople.sync({alter: isDev}),
	]);
};

export default dbInit;
