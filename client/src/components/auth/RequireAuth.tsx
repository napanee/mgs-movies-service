import {CircularProgress as MuiCircularProgress} from '@mui/material';
import {ReactNode, useEffect, useState} from 'react';
import {Navigate} from 'react-router-dom';

import * as S from './styles';


type Status = 'loading' | 'authenticated' | 'anonymous';

const RequireAuth = ({children}: {children: ReactNode}) => {
	const [status, setStatus] = useState<Status>('loading');

	useEffect(() => {
		fetch('/auth/me', {credentials: 'include'})
			.then(({ok}) => setStatus(ok ? 'authenticated' : 'anonymous'))
			.catch(() => setStatus('anonymous'));
	}, []);

	if (status === 'loading') {
		return <S.Page><MuiCircularProgress /></S.Page>;
	}

	return status === 'authenticated' ? children : <Navigate to="/login" replace />;
};

export default RequireAuth;
