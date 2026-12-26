import {useQuery} from '@apollo/client/react';

import Button from '@components/ui/Button/Button';
import Icon, {IconName} from '@components/ui/Icon/Icon';

import {DashboardDocument, DashboardQuery} from './query.helper';
import styles from './styles.module.scss';


type Item = {
	countData: (data: DashboardQuery) => number | null | undefined;
	icon: IconName;
	label: string;
	route?: string;
	type: 'actor' | 'director' | 'genre' | 'movie';
};

const items: Item[] = [
	{
		label: 'Movies',
		route: '/movies',
		icon: 'movies',
		type: 'movie',
		countData: (data) => data.movies?.totalCount,
	},
	{
		label: 'Genres',
		icon: 'genres',
		type: 'genre',
		countData: (data) => data.genres?.totalCount,
	},
	{
		label: 'Actors',
		icon: 'actors',
		type: 'actor',
		countData: (data) => data.actors?.totalCount,
	},
	{
		label: 'Directors',
		icon: 'directors',
		type: 'director',
		countData: (data) => data.directors?.totalCount,
	},
];

const Dashboard = () => {
	const {loading: isLoading, data} = useQuery(DashboardDocument);

	return (
		<>
			<h1>Dashboard</h1>

			<div className={styles.grid}>
				{items.map(({label, icon, route, type, countData}) => (
					<section key={type} className={`${styles.card} ${styles[type]}`}>
						<div className={styles.header}>
							<div className={styles.icon}><Icon name={icon} size={24} /></div>
							<div>
								<div className={styles.label}>{label}</div>
								<div className={styles.count}>{!isLoading && data ? countData(data) ?? 0 : '–'}</div>
							</div>
						</div>
						{route && (
							<div className={styles.actions}>
								<Button to={route} variant="secondary" size="small">List</Button>
							</div>
						)}
					</section>
				))}
			</div>
		</>
	);
};

export default Dashboard;
