import {existsSync, mkdirSync, readdirSync, rmSync} from 'fs';
import path from 'path';

import sharp from 'sharp';

import {createImageVariant} from './image-variant';

import {MEDIA_ROOT} from '../config';


jest.mock('../config', () => ({
	...jest.requireActual('../config'),
	MEDIA_ROOT: `${jest.requireActual('os').tmpdir()}/mgs-image-variant-test`,
}));

const directory = '28/1f36c';
const baseName = 'f071c02ce09f8edffb6452c4862acb79';

describe('The image variant creator', () => {
	beforeEach(async () => {
		rmSync(MEDIA_ROOT, {force: true, recursive: true});
		mkdirSync(path.join(MEDIA_ROOT, directory), {recursive: true});
		await sharp({create: {width: 1600, height: 800, channels: 3, background: '#336699'}})
			.jpeg()
			.toFile(path.join(MEDIA_ROOT, directory, `${baseName}.jpg`));
	});

	afterAll(() => {
		rmSync(MEDIA_ROOT, {force: true, recursive: true});
	});

	test('should create a resized webp', async () => {
		const result = await createImageVariant(`${directory}/${baseName}_w500.webp`);
		const metadata = await sharp(result!).metadata();

		expect(result).toBe(path.join(MEDIA_ROOT, directory, `${baseName}_w500.webp`));
		expect(metadata.format).toBe('webp');
		expect(metadata.width).toBe(500);
		expect(metadata.height).toBe(250);
	});

	test('should create a portrait crop', async () => {
		const result = await createImageVariant(`${directory}/${baseName}_480x720.webp`);
		const metadata = await sharp(result!).metadata();

		expect(metadata.format).toBe('webp');
		expect(metadata.width).toBe(480);
		expect(metadata.height).toBe(720);
	});

	test('should not enlarge the original', async () => {
		const result = await createImageVariant(`${directory}/${baseName}_w1920.webp`);
		const metadata = await sharp(result!).metadata();

		expect(metadata.width).toBe(1600);
	});

	test('should create a variant only once for parallel requests', async () => {
		const variantPath = `${directory}/${baseName}_w342.webp`;
		const [first, second] = [createImageVariant(variantPath), createImageVariant(variantPath)];

		expect(first).toBe(second);
		await first;
		expect(readdirSync(path.join(MEDIA_ROOT, directory)).sort()).toEqual([
			`${baseName}.jpg`,
			`${baseName}_w342.webp`,
		]);
	});

	test.each([
		['a width that is not allowed', `${directory}/${baseName}_w501.webp`],
		['a crop that is not allowed', `${directory}/${baseName}_480x721.webp`],
		['another format', `${directory}/${baseName}_w500.png`],
		['a path outside the media folder', `../${directory}/${baseName}_w500.webp`],
		['a missing original', `${directory}/00000000000000000000000000000000_w500.webp`],
		['a missing folder', `00/00000/${baseName}_w500.webp`],
	])('should return null for %s', async (_name, variantPath) => {
		expect(await createImageVariant(variantPath)).toBeNull();
		expect(existsSync(path.join(MEDIA_ROOT, variantPath))).toBe(false);
	});
});
