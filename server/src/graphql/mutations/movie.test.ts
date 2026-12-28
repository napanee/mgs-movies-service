import supertest from 'supertest';

import User from '@models/User';
import app from '@src/app';
import {createSessionToken} from '@src/auth/session';

import MovieResolver from '../resolvers/Movie';


describe('The movie mutation', () => {
	const request = supertest(app);
	const cookie = `mgs_session=${createSessionToken(1)}`;

	beforeEach(() => {
		jest.spyOn(User, 'findByPk').mockResolvedValue({id: 1, isActive: true} as User);
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	test('should create movie', async () => {
		jest.spyOn(MovieResolver.prototype, 'create').mockResolvedValue({
			ok: true,
			movie: expect.anything(),
		});
		const expectedResponse = {
			movieCreate: {
				ok: true,
				errors: null,
			},
		};

		const query = `mutation {
			movieCreate(tmdb: 1) {
				ok
				errors {
					field
					message
				}
			}
		}`;

		const response = await request.post('/graphql').set('Cookie', cookie).send({query});

		expect(MovieResolver.prototype.create).toHaveBeenCalledTimes(1);
		expect(response.body.data).toEqual(expectedResponse);
	});

	test('should pass the selected images to create', async () => {
		jest.spyOn(MovieResolver.prototype, 'create').mockResolvedValue({
			ok: true,
			movie: expect.anything(),
		});

		const query = `mutation {
			movieCreate(
				tmdb: 1
				input: {backdrop: "/b.jpg", logo: "/l.png", logoBackdrop: "/lb.jpg", poster: "/p.jpg"}
			) {
				ok
			}
		}`;

		await request.post('/graphql').set('Cookie', cookie).send({query});

		expect(MovieResolver.prototype.create).toHaveBeenCalledWith(
			{tmdb: 1, input: {backdrop: '/b.jpg', logo: '/l.png', logoBackdrop: '/lb.jpg', poster: '/p.jpg'}}
		);
	});

	test('should update movie', async () => {
		jest.spyOn(MovieResolver.prototype, 'update').mockResolvedValue({
			ok: true,
			movie: expect.anything(),
		});
		const expectedResponse = {
			movieUpdate: {
				ok: true,
				errors: null,
			},
		};

		const query = `mutation {
			movieUpdate(id: 1, input: {backdrop: "backdrop"}) {
				ok
				errors {
					field
					message
				}
			}
		}`;

		const response = await request.post('/graphql').set('Cookie', cookie).send({query});

		expect(MovieResolver.prototype.update).toHaveBeenCalledTimes(1);
		expect(response.body.data).toEqual(expectedResponse);
	});

	test('should refetch movie', async () => {
		jest.spyOn(MovieResolver.prototype, 'refetch').mockResolvedValue({
			ok: true,
			movie: expect.anything(),
		});
		const expectedResponse = {
			movieRefetch: {
				ok: true,
				errors: null,
			},
		};

		const query = `mutation {
			movieRefetch(id: 1) {
				ok
				errors {
					field
					message
				}
			}
		}`;

		const response = await request.post('/graphql').set('Cookie', cookie).send({query});

		expect(MovieResolver.prototype.refetch).toHaveBeenCalledTimes(1);
		expect(response.body.data).toEqual(expectedResponse);
	});

	test('should delete movie', async () => {
		jest.spyOn(MovieResolver.prototype, 'delete').mockResolvedValue({
			ok: true,
		});
		const expectedResponse = {
			movieDelete: {
				ok: true,
				errors: null,
			},
		};

		const query = `mutation {
			movieDelete(id: 1) {
				ok
				errors {
					field
					message
				}
			}
		}`;

		const response = await request.post('/graphql').set('Cookie', cookie).send({query});

		expect(MovieResolver.prototype.delete).toHaveBeenCalledTimes(1);
		expect(response.body.data).toEqual(expectedResponse);
	});

	describe('without a valid session', () => {
		const mutations = [
			'movieCreate(tmdb: 1) {ok}',
			'movieUpdate(id: 1, input: {backdrop: "backdrop"}) {ok}',
			'movieRefetch(id: 1) {ok}',
			'movieDelete(id: 1) {ok}',
		];
		const methods = ['create', 'update', 'refetch', 'delete'] as const;

		test.each(mutations)('should reject %s without a cookie', async (mutation) => {
			methods.forEach((method) => jest.spyOn(MovieResolver.prototype, method).mockResolvedValue({ok: true}));

			const response = await request.post('/graphql').send({query: `mutation {${mutation}}`});

			expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
			methods.forEach((method) => expect(MovieResolver.prototype[method]).not.toHaveBeenCalled());
		});

		test('should reject a tampered token', async () => {
			const token = createSessionToken(1).slice(0, -2) + 'xx';
			const response = await request
				.post('/graphql')
				.set('Cookie', `mgs_session=${token}`)
				.send({query: 'mutation {movieDelete(id: 1) {ok}}'});

			expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
		});

		test('should reject a deactivated user', async () => {
			jest.spyOn(User, 'findByPk').mockResolvedValue({id: 1, isActive: false} as User);

			const response = await request
				.post('/graphql')
				.set('Cookie', cookie)
				.send({query: 'mutation {movieDelete(id: 1) {ok}}'});

			expect(response.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
		});
	});
});
