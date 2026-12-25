import {useMutation} from '@apollo/client/react';
import {
	Alert,
	Box,
	Button,
	Card,
	CardActionArea,
	CardContent,
	CardMedia,
	Grid,
	Paper,
	Tab,
	Tabs,
	TextField,
	Typography,
} from '@mui/material';
import {FormEvent, useState} from 'react';
import {useNavigate} from 'react-router-dom';

import {ImagesList} from '@components/movies/editor/tabs';
import {Type} from '@components/movies/editor/tabs/ImagesList';

// eslint-disable-next-line import-x/order
import type {MovieImagesResultType, MovieSearchResultType} from '@utils/themoviedb';

import {MovieCreateDocument} from './mutation.helper';
import * as S from './styles';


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
	const [selectedImages, setSelectedImages] = useState<{[key in Type]?: string}>({});
	const [activeTab, setActiveTab] = useState(Type.Backdrop);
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
		setActiveTab(Type.Backdrop);
		setError(undefined);

		try {
			const movieImages = await fetchJson<MovieImagesResultType>(`/tmdb/movies/${movie.id}/images`);

			setImages(movieImages);
			setSelectedImages({
				[Type.Backdrop]: movieImages.backdrops[0]?.filePath,
				[Type.Logo]: movieImages.logos[0]?.filePath,
				[Type.Poster]: movieImages.posters[0]?.filePath,
			});
		} catch (imagesError) {
			setError(`Loading images failed: ${(imagesError as Error).message}`);
		}
	};

	const handleImageChange = (type: Type, image: string) => {
		setSelectedImages({
			...selectedImages,
			[type]: image,
		});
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
				// Lists and dashboard counts are stale after a create, the pages are not mounted to refetch.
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

			{error && <Alert severity="error" sx={{mb: 2}}>{error}</Alert>}

			{!selectedMovie && (
				<>
					<Box component="form" onSubmit={handleSearch} sx={{display: 'flex', gap: 1, mb: 2}}>
						<TextField
							label="Title or IMDb id (tt...)"
							value={query}
							size="small"
							sx={{flex: 1}}
							autoFocus={true}
							onChange={(event) => setQuery(event.target.value)}
						/>
						<Button type="submit" variant="contained" disabled={isSearching || !query.trim()}>
							Search
						</Button>
					</Box>

					{results?.length === 0 && <Typography>No movies found.</Typography>}

					<Grid container spacing={2}>
						{results?.map((movie) => (
							<Grid key={movie.id} size={{xs: 6, sm: 4, md: 3, lg: 2}}>
								<Card sx={{height: '100%'}}>
									<CardActionArea sx={{height: '100%'}} onClick={() => handleSelect(movie)}>
										{movie.posterPath ? (
											<CardMedia
												component="img"
												image={`${IMAGE_BASE_URL}/w185${movie.posterPath}`}
												alt={movie.title}
											/>
										) : (
											<Paper elevation={0} sx={{aspectRatio: '2 / 3'}} />
										)}
										<CardContent>
											<Typography variant="body1">{movie.title}</Typography>
											<Typography variant="body2" color="text.secondary">
												{getYear(movie.releaseDate)}
											</Typography>
										</CardContent>
									</CardActionArea>
								</Card>
							</Grid>
						))}
					</Grid>
				</>
			)}

			{selectedMovie && (
				<>
					<Box sx={{mb: 2}}>
						<Typography variant="h5">
							{selectedMovie.title}
							{selectedMovie.releaseDate && ` (${getYear(selectedMovie.releaseDate)})`}
						</Typography>
						<Typography variant="body2" color="text.secondary">{selectedMovie.overview}</Typography>
					</Box>

					<S.Preview>
						<S.Poster>
							{selectedImages[Type.Poster] && (
								<img src={`${IMAGE_BASE_URL}/w342${selectedImages[Type.Poster]}`} alt="Poster" />
							)}
						</S.Poster>
						<S.Backdrop>
							{selectedImages[Type.Backdrop] && (
								<img src={`${IMAGE_BASE_URL}/w780${selectedImages[Type.Backdrop]}`} alt="Backdrop" />
							)}
							{selectedImages[Type.Logo] && (
								<img
									className="logo"
									src={`${IMAGE_BASE_URL}/w500${selectedImages[Type.Logo]}`}
									alt="Logo"
								/>
							)}
						</S.Backdrop>
					</S.Preview>

					<Tabs value={activeTab} onChange={(_, tab: Type) => setActiveTab(tab)}>
						<Tab value={Type.Backdrop} label="Backdrop" />
						<Tab value={Type.Logo} label="Logo" />
						<Tab value={Type.Poster} label="Poster" />
					</Tabs>
					<ImagesList
						isHidden={activeTab !== Type.Backdrop}
						images={images?.backdrops}
						selectedItem={selectedImages[Type.Backdrop]}
						type={Type.Backdrop}
						onChange={handleImageChange}
					/>
					<ImagesList
						isHidden={activeTab !== Type.Logo}
						images={images?.logos}
						selectedItem={selectedImages[Type.Logo]}
						type={Type.Logo}
						onChange={handleImageChange}
					/>
					<ImagesList
						isHidden={activeTab !== Type.Poster}
						images={images?.posters}
						selectedItem={selectedImages[Type.Poster]}
						type={Type.Poster}
						onChange={handleImageChange}
					/>

					<Box sx={{display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2}}>
						<Button variant="contained" color="warning" disabled={isSaving} onClick={handleBack}>
							Back
						</Button>
						<Button variant="contained" color="info" disabled={isSaving || !images} onClick={handleSave}>
							Save
						</Button>
					</Box>
				</>
			)}
		</>
	);
};

export default MovieAdd;
