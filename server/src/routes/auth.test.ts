import supertest from 'supertest';

import {sequelizeConnection} from '@db/connection';
import {Credential, User} from '@db/models';
import VirtualAuthenticator from '@src/__setup__/virtual-authenticator';
import app from '@src/app';
import {clearChallenges} from '@src/auth/challenges';
import {createSessionToken, createSetupToken} from '@src/auth/session';


type Agent = ReturnType<typeof supertest.agent>;

const createAdmin = () => User.create({email: 'admin@bar.de', firstName: 'Admin', lastName: 'User', isActive: true});

const setup = async (
	agent: Agent,
	token: string,
	authenticator: VirtualAuthenticator,
	overrides: Parameters<VirtualAuthenticator['register']>[1] = {}
) => {
	const options = await agent.post('/auth/setup/options').send({token});

	return agent.post('/auth/setup/verify').send({token, response: authenticator.register(options.body, overrides)});
};

const login = async (
	agent: Agent,
	authenticator: VirtualAuthenticator,
	overrides: Parameters<VirtualAuthenticator['authenticate']>[1] = {}
) => {
	const {body} = await agent.post('/auth/login/options');

	return agent.post('/auth/login/verify').send({
		handle: body.handle,
		response: authenticator.authenticate(body.options, overrides),
	});
};

const adminWithKey = async () => {
	const user = await createAdmin();
	const authenticator = new VirtualAuthenticator();

	expect((await setup(supertest.agent(app), createSetupToken(user.id), authenticator)).status).toBe(201);

	return {user, authenticator};
};

describe('The auth routes', () => {
	beforeAll(async () => {
		process.env.JWT_SECRET = 'a-test-secret-with-at-least-32-characters';
		await sequelizeConnection.sync({alter: true, force: true});
	});

	afterAll(async () => {
		await sequelizeConnection.close();
	});

	beforeEach(() => {
		clearChallenges();
	});

	afterEach(async () => {
		await User.destroy({where: {}});
	});

	describe('setup', () => {
		test('should register a key and sign in', async () => {
			const user = await createAdmin();
			const authenticator = new VirtualAuthenticator();
			const agent = supertest.agent(app);

			const response = await setup(agent, createSetupToken(user.id), authenticator);

			expect(response.status).toBe(201);
			expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Lax/);
			expect((await Credential.findOne())?.credentialId).toBe(authenticator.id);
			expect((await agent.get('/auth/me')).body.user).toEqual({id: user.id, email: 'admin@bar.de'});
		});

		test('should register another key with a new link', async () => {
			const {user} = await adminWithKey();

			expect((await setup(supertest.agent(app), createSetupToken(user.id), new VirtualAuthenticator())).status)
				.toBe(201);
			expect(await Credential.count()).toBe(2);
		});

		test('should reject invalid tokens', async () => {
			const user = await createAdmin();
			const sessionToken = createSessionToken(user.id);

			for (const token of [undefined, 'nope', sessionToken]) {
				expect((await supertest(app).post('/auth/setup/options').send({token})).status).toBe(400);
			}
		});

		test('should reject an expired token', async () => {
			const user = await createAdmin();
			const token = createSetupToken(user.id);

			jest.useFakeTimers({now: Date.now() + 16 * 60 * 1000, doNotFake: ['nextTick', 'setImmediate']});

			try {
				expect((await supertest(app).post('/auth/setup/options').send({token})).status).toBe(400);
			} finally {
				jest.useRealTimers();
			}
		});

		test('should reject a key from another origin or without PIN', async () => {
			const user = await createAdmin();
			const token = createSetupToken(user.id);

			const attempts = [{origin: 'https://evil.example'}, {rpId: 'evil.example'}, {isUserVerified: false}];

			for (const overrides of attempts) {
				const response = await setup(supertest.agent(app), token, new VirtualAuthenticator(), overrides);

				expect(response.status).toBe(400);
			}

			expect(await Credential.count()).toBe(0);
		});

		test('should not accept a registration response twice', async () => {
			const user = await createAdmin();
			const token = createSetupToken(user.id);
			const options = await supertest(app).post('/auth/setup/options').send({token});
			const payload = {token, response: new VirtualAuthenticator().register(options.body)};

			expect((await supertest(app).post('/auth/setup/verify').send(payload)).status).toBe(201);
			expect((await supertest(app).post('/auth/setup/verify').send(payload)).status).toBe(400);
		});
	});

	describe('login', () => {
		test('should sign in with a registered key', async () => {
			const {user, authenticator} = await adminWithKey();
			const agent = supertest.agent(app);

			expect((await login(agent, authenticator)).status).toBe(200);
			expect((await agent.get('/auth/me')).body.user.id).toBe(user.id);
			expect(Number((await Credential.findOne())?.counter)).toBe(authenticator.counter);
		});

		test('should reject an unknown key, another origin or a missing PIN', async () => {
			const {authenticator} = await adminWithKey();
			const attempts = [
				login(supertest.agent(app), new VirtualAuthenticator()),
				login(supertest.agent(app), authenticator, {origin: 'https://evil.example'}),
				login(supertest.agent(app), authenticator, {isUserVerified: false}),
			];

			for (const response of await Promise.all(attempts)) {
				expect(response.status).toBe(401);
				expect(response.body).toEqual({error: 'Sign-in failed.'});
				expect(response.headers['set-cookie']).toBeUndefined();
			}
		});

		test('should reject a replayed counter (cloned key)', async () => {
			const {authenticator} = await adminWithKey();
			const agent = supertest.agent(app);

			expect((await login(agent, authenticator, {counter: 5})).status).toBe(200);
			expect((await login(agent, authenticator, {counter: 5})).status).toBe(401);
		});

		test('should accept an assertion only once', async () => {
			const {authenticator} = await adminWithKey();
			const {body} = await supertest(app).post('/auth/login/options');
			const payload = {handle: body.handle, response: authenticator.authenticate(body.options)};

			expect((await supertest(app).post('/auth/login/verify').send(payload)).status).toBe(200);
			expect((await supertest(app).post('/auth/login/verify').send(payload)).status).toBe(401);
		});

		test('should not sign in a deactivated user', async () => {
			const {user, authenticator} = await adminWithKey();

			await user.update({isActive: false});

			expect((await login(supertest.agent(app), authenticator)).status).toBe(401);
		});
	});

	describe('session', () => {
		test('should end with logout or deactivation', async () => {
			const {user, authenticator} = await adminWithKey();
			const agent = supertest.agent(app);

			await login(agent, authenticator);
			await agent.post('/auth/logout');
			expect((await agent.get('/auth/me')).status).toBe(401);

			await login(agent, authenticator);
			await user.update({isActive: false});
			expect((await agent.get('/auth/me')).status).toBe(401);
		});

		test('should not accept a setup token or a foreign signature as session', async () => {
			const user = await createAdmin();
			const original = process.env.JWT_SECRET;

			process.env.JWT_SECRET = 'another-secret-with-at-least-32-characters!';

			const foreign = createSessionToken(user.id);

			process.env.JWT_SECRET = original;

			for (const token of [createSetupToken(user.id), foreign]) {
				expect((await supertest(app).get('/auth/me').set('Cookie', `mgs_session=${token}`)).status).toBe(401);
			}
		});
	});

	describe('CORS', () => {
		test('should only allow the client origin', async () => {
			const allowed = await supertest(app).get('/auth/me').set('Origin', 'http://localhost:5173');
			const other = await supertest(app).get('/auth/me').set('Origin', 'https://evil.example');

			expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
			expect(allowed.headers['access-control-allow-credentials']).toBe('true');
			expect(other.headers['access-control-allow-origin']).toBeUndefined();
		});
	});
});
