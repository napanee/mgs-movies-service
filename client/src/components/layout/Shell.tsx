import {NavLink, Outlet, useNavigate} from 'react-router-dom';

import {post} from '@auth/post';
import Icon, {IconName} from '@components/ui/Icon/Icon';

import styles from './Shell.module.scss';


const navItems: {end?: boolean; icon: IconName; label: string; to: string}[] = [
	{to: '/', label: 'Dashboard', icon: 'dashboard', end: true},
	{to: '/movies', label: 'Movies', icon: 'movies'},
];

const Shell = () => {
	const navigate = useNavigate();

	const handleLogout = async () => {
		await post('/auth/logout');
		navigate('/login', {replace: true});
	};

	return (
		<div className={styles.shell}>
			<aside className={styles.sidebar}>
				<div className={styles.brand}>Movie Database</div>
				<nav className={styles.nav}>
					{navItems.map(({to, label, icon, end}) => (
						<NavLink
							key={to}
							to={to}
							end={end}
							className={({isActive}) => `${styles.link} ${isActive ? styles.active : ''}`}
						>
							<Icon name={icon} />
							<span>{label}</span>
						</NavLink>
					))}
				</nav>
				<button type="button" className={`${styles.link} ${styles.logout}`} onClick={handleLogout}>
					<Icon name="logout" />
					<span>Log out</span>
				</button>
			</aside>
			<main className={styles.main}>
				<Outlet />
			</main>
		</div>
	);
};

export default Shell;
