import request from 'supertest';

import app from './app';


jest.mock('./config', () => ({
	...jest.requireActual('./config'),
	STATIC_ROOT: `${__dirname}/__fixtures__/static`,
}));

describe('The Server', () => {
	test('should respond with a 200 status code at root route', async () => {
		const response = await request(app).get('/admin');

		expect(response.statusCode).toBe(200);
		expect(response.text).toContain('<div id="root"></div>');
	});
});
