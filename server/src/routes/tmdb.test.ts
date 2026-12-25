import supertest from 'supertest';

import {sequelizeConnection} from '@db/connection';
import {User} from '@db/models';
import app from '@src/app';
import {createSessionToken} from '@src/auth/session';
import {fetchImages, searchWithImdb, searchWithQuery} from '@src/utils/themoviedb';


jest.mock('@src/utils/themoviedb', () => ({
	...jest.requireActual('@src/utils/themoviedb'),
	fetchImages: jest.fn(),
	searchWithImdb: jest.fn(),
	searchWithQuery: jest.fn(),
}));

describe('The tmdb routes', () => {
	beforeAll(async () => {
		process.env.JWT_SECRET = 'a-test-secret-with-at-least-32-characters';
		await sequelizeConnection.sync({alter: true, force: true});
	});

	afterAll(async () => {
		await sequelizeConnection.close();
	});

	afterEach(() => {
		jest.clearAllMocks();
	});

	test('should reject requests without a session', async () => {
		const response = await supertest(app).get('/tmdb/movies/1/images');

		expect(response.status).toBe(401);
		expect(fetchImages).not.toHaveBeenCalled();
	});

	test('should reject an invalid movie id', async () => {
		const response = await supertest(app).get('/tmdb/movies/abc/images');

		expect(response.status).toBe(400);
	});

	test('should return the images for a signed-in admin', async () => {
		const images = {backdrops: [], logos: [], posters: [{filePath: '/a.jpg'}]};
		const user = await User.create({email: 'admin@bar.de', firstName: 'Admin', lastName: 'User', isActive: true});

		(fetchImages as jest.Mock).mockResolvedValue(images);

		const response = await supertest(app)
			.get('/tmdb/movies/603/images')
			.set('Cookie', `mgs_session=${createSessionToken(user.id)}`);

		expect(response.status).toBe(200);
		expect(response.body).toEqual(images);
		expect(fetchImages).toHaveBeenCalledWith(603);
	});

	describe('search', () => {
		const results = [{id: 603, overview: 'Foo', posterPath: '/a.jpg', releaseDate: '1999-03-30', title: 'Matrix'}];
		let cookie: string;

		beforeAll(async () => {
			const user = await User.create({email: 'search@bar.de', firstName: 'A', lastName: 'U', isActive: true});

			cookie = `mgs_session=${createSessionToken(user.id)}`;
		});

		test('should reject requests without a session', async () => {
			const response = await supertest(app).get('/tmdb/search').query({query: 'Matrix'});

			expect(response.status).toBe(401);
			expect(searchWithQuery).not.toHaveBeenCalled();
		});

		test('should reject an empty query', async () => {
			const response = await supertest(app).get('/tmdb/search').query({query: '  '}).set('Cookie', cookie);

			expect(response.status).toBe(400);
		});

		test('should reject a too long query', async () => {
			const response = await supertest(app)
				.get('/tmdb/search')
				.query({query: 'a'.repeat(201)})
				.set('Cookie', cookie);

			expect(response.status).toBe(400);
		});

		test('should search by title', async () => {
			(searchWithQuery as jest.Mock).mockResolvedValue(results);

			const response = await supertest(app).get('/tmdb/search').query({query: ' Matrix '}).set('Cookie', cookie);

			expect(response.status).toBe(200);
			expect(response.body).toEqual(results);
			expect(searchWithQuery).toHaveBeenCalledWith('Matrix');
			expect(searchWithImdb).not.toHaveBeenCalled();
		});

		test('should search by imdb id', async () => {
			(searchWithImdb as jest.Mock).mockResolvedValue(results);

			const response = await supertest(app)
				.get('/tmdb/search')
				.query({query: 'tt0133093'})
				.set('Cookie', cookie);

			expect(response.status).toBe(200);
			expect(response.body).toEqual(results);
			expect(searchWithImdb).toHaveBeenCalledWith('tt0133093');
			expect(searchWithQuery).not.toHaveBeenCalled();
		});
	});
});
