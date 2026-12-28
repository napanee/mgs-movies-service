import {useQuery} from '@apollo/client/react';
import {Link, useLocation, useSearchParams} from 'react-router-dom';

import {MoviesFilterEnum} from '@client/graphql-types';
import Button from '@components/ui/Button/Button';
import Icon from '@components/ui/Icon/Icon';
import Pagination from '@components/ui/Pagination/Pagination';

import {GetMoviesDocument} from './query.helper';
import styles from './styles.module.scss';


const PAGE_SIZE = 48;

const filters = [
	{label: 'All', value: undefined},
	{label: 'On stage', value: 'staged'},
] as const;

const Movies = () => {
	const [searchParams] = useSearchParams();
	const location = useLocation();
	const page = Math.max(parseInt(searchParams.get('page') ?? '1', 10) || 1, 1);
	const isStagedFilter = searchParams.get('filter') === 'staged';
	const {data} = useQuery(GetMoviesDocument, {
		variables: {
			limit: PAGE_SIZE,
			offset: (page - 1) * PAGE_SIZE,
			filter: isStagedFilter ? MoviesFilterEnum.Staged : undefined,
		},
	});
	const isActive = (value?: string) => (value === 'staged') === isStagedFilter;
	const getHref = (targetPage: number) => {
		const params = new URLSearchParams(isStagedFilter ? {filter: 'staged'} : {});

		params.set('page', String(targetPage));

		return `/movies?${params}`;
	};
	const pageCount = Math.max(Math.ceil((data?.movies.totalCount ?? 0) / PAGE_SIZE), 1);

	return (
		<>
			<div className={styles.header}>
				<h1>Movies</h1>
				<Button to="/movies/add">
					<Icon name="plus" size={16} />
					Add movie
				</Button>
			</div>

			<nav className={styles.filters} aria-label="Filter">
				{filters.map(({label, value}) => (
					<Link
						key={label}
						className={`${styles.filter} ${isActive(value) ? styles.activeFilter : ''}`}
						to={value ? `/movies?filter=${value}` : '/movies'}
					>
						{label}
					</Link>
				))}
			</nav>

			<div className={styles.grid}>
				{data?.movies.edges.map(({node}) => (
					<Link
						key={node.id}
						className={styles.card}
						to={`/movies/${node.id}/edit`}
						state={{from: `${location.pathname}${location.search}`}}
					>
						<div className={styles.image}>
							{node.isStaged && <span className={styles.badge}>On stage</span>}
							{node.backdropUrl && <img src={node.backdropUrl} alt={node.title} loading="lazy" />}
							{node.logoUrl && (
								<img
									className={styles.logo}
									src={node.logoUrl}
									alt={`${node.title} logo`}
									loading="lazy"
								/>
							)}
						</div>
						<h2 className={styles.title}>{node.title}</h2>
					</Link>
				))}
			</div>

			<Pagination getHref={getHref} page={page} pageCount={pageCount} />
		</>
	);
};

export default Movies;
