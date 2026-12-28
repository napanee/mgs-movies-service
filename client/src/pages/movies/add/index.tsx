import {useMutation} from '@apollo/client/react';
import {FormEvent, useState} from 'react';
import {useNavigate} from 'react-router-dom';

import ImagePicker, {ImageType, SelectedImages} from '@components/movies/ImagePicker/ImagePicker';
import Alert from '@components/ui/Alert/Alert';
import Button from '@components/ui/Button/Button';

// eslint-disable-next-line import-x/order
import type {MovieImagesResultType, MovieSearchResultType} from '@utils/themoviedb';

import {MovieCreateDocument} from './mutation.helper';
import styles from './styles.module.scss';


const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

const getYear = (releaseDate: string) => releaseDate ? releaseDate.substring(0, 4) : '';

const fetchJson = async <T,>(url: string): Promise<T> => {
	const response = await fetch(url, {credentials: 'include'});

	if (!response.ok) {
		throw new Error(response.statusText || `Request failed with status ${response.status}`);
	}

	return response.json();
};

const MovieAdd = () => {
	const navigate = useNavigate();
	const [query, setQuery] = useState('');
	const [results, setResults] = useState<MovieSearchResultType[]>();
	const [isSearching, setIsSearching] = useState(false);
	const [selectedMovie, setSelectedMovie] = useState<MovieSearchResultType>();
	const [images, setImages] = useState<MovieImagesResultType>();
	const [selectedImages, setSelectedImages] = useState<SelectedImages>({});
	const [error, setError] = useState<string>();
	const [movieCreate, {loading: isSaving}] = useMutation(MovieCreateDocument);

	const handleSearch = async (event: FormEvent) => {
		event.preventDefault();

		if (!query.trim()) {
			return;
		}

		setIsSearching(true);
		setError(undefined);

		try {
			const searchUrl = `/tmdb/search?query=${encodeURIComponent(query.trim())}`;

			setResults(await fetchJson<MovieSearchResultType[]>(searchUrl));
		} catch (searchError) {
			setError(`Search failed: ${(searchError as Error).message}`);
		} finally {
			setIsSearching(false);
		}
	};

	const handleSelect = async (movie: MovieSearchResultType) => {
		setSelectedMovie(movie);
		setImages(undefined);
		setSelectedImages({});
		setError(undefined);

		try {
			const movieImages = await fetchJson<MovieImagesResultType>(`/tmdb/movies/${movie.id}/images`);

			setImages(movieImages);
			setSelectedImages({
				[ImageType.Backdrop]: movieImages.backdrops[0]?.filePath,
				[ImageType.Logo]: movieImages.logos[0]?.filePath,
				[ImageType.LogoBackdrop]: movieImages.logoBackdrops[0]?.filePath,
				[ImageType.Poster]: movieImages.posters[0]?.filePath,
			});
		} catch (imagesError) {
			setError(`Loading images failed: ${(imagesError as Error).message}`);
		}
	};

	const handleImageChange = (type: ImageType, filePath: string) => {
		setSelectedImages({...selectedImages, [type]: filePath});
	};

	const handleBack = () => {
		setSelectedMovie(undefined);
		setError(undefined);
	};

	const handleSave = async () => {
		if (!selectedMovie) {
			return;
		}

		setError(undefined);

		try {
			const {data} = await movieCreate({
				variables: {tmdb: selectedMovie.id, input: selectedImages},
				// Lists and dashboard counts are stale after a create.
				update(cache) {
					['movies', 'actors', 'directors', 'genres'].forEach((fieldName) => cache.evict({fieldName}));
					cache.gc();
				},
			});

			if (data?.movieCreate?.ok) {
				navigate('/movies');

				return;
			}

			setError(data?.movieCreate?.errors?.map(({message}) => message).join(' ') || 'Saving failed.');
		} catch (saveError) {
			setError(`Saving failed: ${(saveError as Error).message}`);
		}
	};

	return (
		<>
			<h1>Add movie</h1>

			{error && <div className={styles.alert}><Alert>{error}</Alert></div>}

			{!selectedMovie && (
				<>
					<form className={styles.search} onSubmit={handleSearch}>
						<input
							className={styles.input}
							type="search"
							placeholder="Title or IMDb id (tt...)"
							value={query}
							autoFocus={true}
							onChange={(event) => setQuery(event.target.value)}
						/>
						<Button type="submit" disabled={isSearching || !query.trim()}>Search</Button>
					</form>

					{results?.length === 0 && <p className={styles.empty}>No movies found.</p>}

					<div className={styles.results}>
						{results?.map((movie) => (
							<button
								key={movie.id}
								type="button"
								className={styles.result}
								onClick={() => handleSelect(movie)}
							>
								<div className={styles.resultPoster}>
									{movie.posterPath && (
										<img
											src={`${IMAGE_BASE_URL}/w185${movie.posterPath}`}
											alt={movie.title}
											loading="lazy"
										/>
									)}
								</div>
								<div className={styles.resultTitle}>{movie.title}</div>
								<div className={styles.resultYear}>{getYear(movie.releaseDate)}</div>
							</button>
						))}
					</div>
				</>
			)}

			{selectedMovie && (
				<>
					<div className={styles.summary}>
						<h2 className={styles.summaryTitle}>
							{selectedMovie.title}
							{selectedMovie.releaseDate && ` (${getYear(selectedMovie.releaseDate)})`}
						</h2>
						<p className={styles.summaryOverview}>{selectedMovie.overview}</p>
					</div>

					<ImagePicker images={images} selected={selectedImages} onChange={handleImageChange} />

					<div className={styles.actions}>
						<Button variant="secondary" disabled={isSaving} onClick={handleBack}>Back</Button>
						<Button disabled={isSaving || !images} onClick={handleSave}>Save</Button>
					</div>
				</>
			)}
		</>
	);
};

export default MovieAdd;
