import {useState} from 'react';
// eslint-disable-next-line import-x/order
import type {MovieImagesResultType} from '@utils/themoviedb';

import styles from './ImagePicker.module.scss';


export enum ImageType {
	Backdrop = 'backdrop',
	Logo = 'logo',
	Poster = 'poster'
}

export type SelectedImages = {[key in ImageType]?: string};

type ImagePickerProps = {
	onChange: (type: ImageType, filePath: string) => void;
	selected: SelectedImages;
	images?: MovieImagesResultType;
};

const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

const tabs = [
	{type: ImageType.Backdrop, label: 'Backdrop', key: 'backdrops'},
	{type: ImageType.Logo, label: 'Logo', key: 'logos'},
	{type: ImageType.Poster, label: 'Poster', key: 'posters'},
] as const;

const ImagePicker = ({images, selected, onChange}: ImagePickerProps) => {
	const [activeType, setActiveType] = useState(ImageType.Backdrop);
	const activeTab = tabs.find(({type}) => type === activeType)!;
	const list = images?.[activeTab.key] ?? [];

	return (
		<div>
			<div className={styles.preview}>
				<div className={styles.poster}>
					{selected[ImageType.Poster] && (
						<img src={`${IMAGE_BASE_URL}/w342${selected[ImageType.Poster]}`} alt="Poster" />
					)}
				</div>
				<div className={styles.backdrop}>
					{selected[ImageType.Backdrop] && (
						<img src={`${IMAGE_BASE_URL}/w780${selected[ImageType.Backdrop]}`} alt="Backdrop" />
					)}
					{selected[ImageType.Logo] && (
						<img
							className={styles.logo}
							src={`${IMAGE_BASE_URL}/w500${selected[ImageType.Logo]}`}
							alt="Logo"
						/>
					)}
				</div>
			</div>

			<div className={styles.tabs} role="tablist">
				{tabs.map(({type, label}) => (
					<button
						key={type}
						type="button"
						role="tab"
						aria-selected={type === activeType}
						className={`${styles.tab} ${type === activeType ? styles.activeTab : ''}`}
						onClick={() => setActiveType(type)}
					>
						{label}
					</button>
				))}
			</div>

			<div className={styles.list} data-type={activeType} role="tabpanel">
				{list.map(({filePath}) => (
					<button
						key={filePath}
						type="button"
						className={`${styles.item} ${selected[activeType] === filePath ? styles.selected : ''}`}
						onClick={() => onChange(activeType, filePath)}
					>
						<img src={`${IMAGE_BASE_URL}/w500${filePath}`} alt="" loading="lazy" />
					</button>
				))}
			</div>
		</div>
	);
};

export default ImagePicker;
