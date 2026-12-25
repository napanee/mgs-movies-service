import supertest from 'supertest';

import {sequelizeConnection} from '@db/connection';
import {User} from '@db/models';
import app from '@src/app';
import {createSessionToken} from '@src/auth/session';
import {fetchImages} from '@src/utils/themoviedb';


jest.mock('@src/utils/themoviedb', () => ({
	...jest.requireActual('@src/utils/themoviedb'),
	fetchImages: jest.fn(),
}));

describe('The tmdb routes', () => {
	beforeAll(async () => {
		process.env.JWT_SECRET = 'a-test-secret-with-at-least-32-characters';
		await sequelizeConnection.sync({alter: true, force: true});
	});

	afterAll(async () => {
		await sequelizeConnection.close();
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
});
