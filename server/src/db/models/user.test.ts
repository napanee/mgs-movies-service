import {Sequelize} from 'sequelize';

import Credential from './Credential';
import User from './User';

import {sequelizeConnection} from '../connection';


describe('The user model', () => {
	const db: Sequelize = sequelizeConnection;

	beforeAll(async () => {
		await db.sync({alter: true, force: true});
	});

	afterAll(async () => {
		await db.close();
	});

	afterEach(async () => {
		await User.destroy({where: {}});
	});

	test('should create an inactive user without credentials by default', async () => {
		const user = await User.create({email: 'foo@bar.de', firstName: 'Foo', lastName: 'Bar'});

		expect(user.isActive).toBe(false);
		expect(user.toJSON()).not.toHaveProperty('password');
	});

	test('should not allow the same email twice', async () => {
		await User.create({email: 'foo@bar.de', firstName: 'Foo', lastName: 'Bar'});

		await expect(User.create({email: 'foo@bar.de', firstName: 'Foo', lastName: 'Bar'})).rejects.toThrow();
	});

	test('should delete credentials together with the user', async () => {
		const user = await User.create({email: 'foo@bar.de', firstName: 'Foo', lastName: 'Bar'});

		await Credential.create({userId: user.id, credentialId: 'abc', publicKey: 'key'});
		await user.destroy();

		expect(await Credential.count()).toBe(0);
	});

	test('should store the signature counter as a number-like value', async () => {
		const user = await User.create({email: 'foo@bar.de', firstName: 'Foo', lastName: 'Bar'});
		const credential = await Credential.create({userId: user.id, credentialId: 'abc', publicKey: 'key'});

		await credential.update({counter: 4294967295});
		await credential.reload();

		expect(Number(credential.counter)).toBe(4294967295);
	});
});
