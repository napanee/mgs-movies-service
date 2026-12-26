import {useQuery} from '@apollo/client/react';
import {Link, useSearchParams} from 'react-router-dom';

import Button from '@components/ui/Button/Button';
import Icon from '@components/ui/Icon/Icon';
import Pagination from '@components/ui/Pagination/Pagination';

import {GetMoviesDocument} from './query.helper';
import styles from './styles.module.scss';


const PAGE_SIZE = 48;

const Movies = () => {
	const [searchParams] = useSearchParams();
	const page = Math.max(parseInt(searchParams.get('page') ?? '1', 10) || 1, 1);
	const {data} = useQuery(GetMoviesDocument, {
		variables: {limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE},
	});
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

			<div className={styles.grid}>
				{data?.movies.edges.map(({node}) => (
					<Link key={node.id} className={styles.card} to={`/movies/${node.id}/edit`}>
						<div className={styles.image}>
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

			<Pagination page={page} pageCount={pageCount} path="/movies" />
		</>
	);
};

export default Movies;
