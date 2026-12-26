import {ReactNode, useEffect, useState} from 'react';
import {Navigate} from 'react-router-dom';

import Spinner from '@components/ui/Spinner/Spinner';

import styles from './RequireAuth.module.scss';


type Status = 'loading' | 'authenticated' | 'anonymous';

const RequireAuth = ({children}: {children: ReactNode}) => {
	const [status, setStatus] = useState<Status>('loading');

	useEffect(() => {
		fetch('/auth/me', {credentials: 'include'})
			.then(({ok}) => setStatus(ok ? 'authenticated' : 'anonymous'))
			.catch(() => setStatus('anonymous'));
	}, []);

	if (status === 'loading') {
		return <div className={styles.page}><Spinner /></div>;
	}

	return status === 'authenticated' ? children : <Navigate to="/login" replace />;
};

export default RequireAuth;
