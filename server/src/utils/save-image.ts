import {mkdirSync, writeFileSync} from 'fs';
import path from 'path';

import {md5} from './md5';

import {MEDIA_ROOT} from '../config';


export const saveImage = async (imagePath: string, detailPath: string) => {
	const destFolder = `${MEDIA_ROOT}/${detailPath}`;
	const md5FileName = md5(imagePath);
	const ext = path.extname(imagePath);
	const result = await fetch(`https://image.tmdb.org/t/p/original${imagePath}`);

	if (result.status !== 200) {
		return null;
	}

	mkdirSync(destFolder, {recursive: true});

	const data = await result.arrayBuffer();

	writeFileSync(`${destFolder}/${md5FileName}${ext}`, Buffer.from(data));

	return `${detailPath}/${md5FileName}${ext}`;
};
