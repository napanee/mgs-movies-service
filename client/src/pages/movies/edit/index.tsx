import {useMutation, useQuery} from '@apollo/client/react';
import {useEffect, useState} from 'react';
import {useLocation, useNavigate, useParams} from 'react-router-dom';

import ImagePicker, {ImageType, SelectedImages} from '@components/movies/ImagePicker/ImagePicker';
import Alert from '@components/ui/Alert/Alert';
import Button from '@components/ui/Button/Button';

// eslint-disable-next-line import-x/order
import type {MovieImagesResultType} from '@utils/themoviedb';

import {MovieUpdateDocument} from './mutation.helper';
import {GetMovieDocument} from './query.helper';
import styles from './styles.module.scss';


const MovieEdit = () => {
	const navigate = useNavigate();
	const returnTo: string = useLocation().state?.from ?? '/movies';
	const id = parseInt(useParams().id ?? '', 10);
	const {data, loading: isLoading} = useQuery(GetMovieDocument, {variables: {id}, skip: Number.isNaN(id)});
	const [images, setImages] = useState<MovieImagesResultType>();
	const [selectedImages, setSelectedImages] = useState<SelectedImages>({});
	const [isStaged, setIsStaged] = useState<boolean>();
	const [error, setError] = useState<string>();
	const [movieUpdate, {loading: isSaving}] = useMutation(MovieUpdateDocument);
	const movie = data?.movie;
	const tmdb = movie?.tmdb;
	const isStagedChecked = isStaged ?? movie?.isStaged ?? false;
	const hasStagedChange = isStaged !== undefined && isStaged !== movie?.isStaged;
	const hasChanges = Object.keys(selectedImages).length > 0 || hasStagedChange;

	useEffect(() => {
		if (!tmdb) {
			return;
		}

		fetch(`/tmdb/movies/${tmdb}/images`, {credentials: 'include'})
			.then((response) => response.ok ? response.json() : Promise.reject(new Error(response.statusText)))
			.then(setImages)
			.catch((imagesError: Error) => setError(`Loading images failed: ${imagesError.message}`));
	}, [tmdb]);

	const handleImageChange = (type: ImageType, filePath: string) => {
		setSelectedImages({...selectedImages, [type]: filePath});
	};

	const handleSave = async () => {
		setError(undefined);

		try {
			const {data: result} = await movieUpdate({
				variables: {id, input: {...selectedImages, isStaged}},
				// The staged list changes with the flag, so cached list pages are stale.
				update(cache) {
					cache.evict({fieldName: 'movies'});
					cache.gc();
				},
			});

			if (result?.movieUpdate?.ok) {
				navigate(returnTo);

				return;
			}

			setError(result?.movieUpdate?.errors?.map(({message}) => message).join(' ') || 'Saving failed.');
		} catch (saveError) {
			setError(`Saving failed: ${(saveError as Error).message}`);
		}
	};

	if (!isLoading && !movie) {
		return (
			<>
				<h1>Edit movie</h1>
				<Alert>Movie not found.</Alert>
			</>
		);
	}

	return (
		<>
			<h1>Edit movie</h1>

			{error && <div className={styles.alert}><Alert>{error}</Alert></div>}

			{movie && (
				<>
					<div className={styles.summary}>
						<h2 className={styles.summaryTitle}>
							{movie.title}
							{movie.releaseDate && ` (${movie.releaseDate.substring(0, 4)})`}
						</h2>
						<p className={styles.summaryOverview}>{movie.overview}</p>
					</div>

					<label className={styles.toggle}>
						<input
							type="checkbox"
							checked={isStagedChecked}
							onChange={(event) => setIsStaged(event.target.checked)}
						/>
						Show on stage
					</label>

					<ImagePicker
						images={images}
						selected={selectedImages}
						currentUrls={{
							[ImageType.Backdrop]: movie.backdropUrl ?? undefined,
							[ImageType.Logo]: movie.logoUrl ?? undefined,
							[ImageType.LogoBackdrop]: movie.logoBackdropUrl ?? undefined,
							[ImageType.Poster]: movie.posterUrl ?? undefined,
						}}
						onChange={handleImageChange}
					/>

					<div className={styles.actions}>
						<Button to={returnTo} variant="secondary">Cancel</Button>
						<Button disabled={isSaving || !hasChanges} onClick={handleSave}>
							Save
						</Button>
					</div>
				</>
			)}
		</>
	);
};

export default MovieEdit;
