import {mkdirSync, rmSync} from 'fs';
import path from 'path';

import sharp from 'sharp';
import request from 'supertest';

import app from '../app';
import {MEDIA_ROOT} from '../config';


jest.mock('../config', () => ({
	...jest.requireActual('../config'),
	MEDIA_ROOT: `${jest.requireActual('os').tmpdir()}/mgs-media-route-test`,
}));

const imagePath = '28/1f36c/f071c02ce09f8edffb6452c4862acb79';

describe('The media route', () => {
	beforeAll(async () => {
		rmSync(MEDIA_ROOT, {force: true, recursive: true});
		mkdirSync(path.join(MEDIA_ROOT, path.dirname(imagePath)), {recursive: true});
		await sharp({create: {width: 800, height: 400, channels: 3, background: '#336699'}})
			.jpeg()
			.toFile(path.join(MEDIA_ROOT, `${imagePath}.jpg`));
	});

	afterAll(() => {
		rmSync(MEDIA_ROOT, {force: true, recursive: true});
	});

	test('should serve the original with a long cache lifetime', async () => {
		const response = await request(app).get(`/media/${imagePath}.jpg`);

		expect(response.statusCode).toBe(200);
		expect(response.headers['content-type']).toBe('image/jpeg');
		expect(response.headers['cache-control']).toBe('public, max-age=31536000, immutable');
	});

	test('should create and serve a webp variant', async () => {
		const response = await request(app).get(`/media/${imagePath}_w342.webp`);

		expect(response.statusCode).toBe(200);
		expect(response.headers['content-type']).toBe('image/webp');
		expect(response.headers['cache-control']).toBe('public, max-age=31536000, immutable');
	});

	test('should return 404 for a width that is not allowed', async () => {
		const response = await request(app).get(`/media/${imagePath}_w343.webp`);

		expect(response.statusCode).toBe(404);
	});
});
