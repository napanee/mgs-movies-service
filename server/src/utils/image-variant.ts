import {readdir, rename, rm} from 'fs/promises';
import path from 'path';

import sharp, {ResizeOptions} from 'sharp';

import {MEDIA_ROOT} from '../config';


export const IMAGE_WIDTHS = [342, 500, 780, 1280, 1920];
// Center crops in portrait format for backdrops on phones.
export const IMAGE_CROPS = ['480x720', '720x1080'];

// e.g. 28/1f36c/f071c02ce09f8edffb6452c4862acb79_w780.webp or ..._720x1080.webp
const VARIANT_PATTERN = /^([0-9a-f]{2}\/[0-9a-f]{5}\/[0-9a-f]{32})_(w\d+|\d+x\d+)\.webp$/;
const SOURCE_EXTENSIONS = ['.jpg', '.jpeg', '.png'];
const pendingVariants = new Map<string, Promise<string | null>>();

sharp.cache(false);

const findSource = async (basePath: string) => {
	const directory = path.join(MEDIA_ROOT, path.dirname(basePath));
	const baseName = path.basename(basePath);
	let fileNames: string[];

	try {
		fileNames = await readdir(directory);
	} catch {
		return null;
	}

	const sourceName = fileNames.find((fileName) => {
		const extension = path.extname(fileName);

		return SOURCE_EXTENSIONS.includes(extension) && path.basename(fileName, extension) === baseName;
	});

	return sourceName ? path.join(directory, sourceName) : null;
};

const getResizeOptions = (size: string): ResizeOptions | null => {
	if (size.startsWith('w')) {
		const width = Number(size.slice(1));

		return IMAGE_WIDTHS.includes(width) ? {width, withoutEnlargement: true} : null;
	}

	if (IMAGE_CROPS.includes(size)) {
		const [width, height] = size.split('x').map(Number);

		return {width, height, fit: 'cover', withoutEnlargement: true};
	}

	return null;
};

const renderVariant = async (variantPath: string, basePath: string, resizeOptions: ResizeOptions) => {
	const sourceFile = await findSource(basePath);

	if (!sourceFile) {
		return null;
	}

	const targetFile = path.join(MEDIA_ROOT, variantPath);
	// Write to a temp file first so nginx never serves a half-written image.
	const tempFile = `${targetFile}.${process.pid}.tmp`;

	try {
		await sharp(sourceFile)
			.resize(resizeOptions)
			.webp({quality: 70})
			.toFile(tempFile);
		await rename(tempFile, targetFile);
	} catch (error) {
		await rm(tempFile, {force: true});
		throw error;
	}

	return targetFile;
};

// Returns the absolute file path, or null for unknown paths, sizes or originals.
export const createImageVariant = (variantPath: string): Promise<string | null> => {
	const match = VARIANT_PATTERN.exec(variantPath);

	if (!match) {
		return Promise.resolve(null);
	}

	const [, basePath, size] = match;
	const resizeOptions = getResizeOptions(size);

	if (!resizeOptions) {
		return Promise.resolve(null);
	}

	let pendingVariant = pendingVariants.get(variantPath);

	if (!pendingVariant) {
		pendingVariant = renderVariant(variantPath, basePath, resizeOptions)
			.finally(() => pendingVariants.delete(variantPath));
		pendingVariants.set(variantPath, pendingVariant);
	}

	return pendingVariant;
};
