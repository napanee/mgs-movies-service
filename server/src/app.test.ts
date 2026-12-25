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

	test('should respond to the health check', async () => {
		const response = await request(app).get('/health');

		expect(response.statusCode).toBe(200);
		expect(response.body).toEqual({status: 'ok'});
	});

	test('should send security headers', async () => {
		const response = await request(app).get('/health');

		expect(response.headers['content-security-policy']).toContain('default-src \'self\'');
		expect(response.headers['x-content-type-options']).toBe('nosniff');
		expect(response.headers['strict-transport-security']).toBe('max-age=31536000');
	});
});
