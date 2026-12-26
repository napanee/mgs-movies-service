import {ReactNode} from 'react';

import Icon from '@components/ui/Icon/Icon';

import styles from './AuthCard.module.scss';


type AuthCardProps = {
	title: string;
	description: string;
	children: ReactNode;
};

const AuthCard = ({title, description, children}: AuthCardProps) => {
	return (
		<div className={styles.page}>
			<div className={styles.card}>
				<div className={styles.icon}><Icon name="key" size={28} /></div>
				<h1 className={styles.title}>{title}</h1>
				<p className={styles.description}>{description}</p>
				{children}
			</div>
		</div>
	);
};

export default AuthCard;
