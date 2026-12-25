import {Alert as MuiAlert, Button as MuiButton} from '@mui/material';
import {PublicKeyCredentialCreationOptionsJSON, startRegistration} from '@simplewebauthn/browser';
import {useState} from 'react';
import {useNavigate} from 'react-router-dom';

import {getErrorMessage} from '@auth/getErrorMessage';
import {post} from '@auth/post';
import AuthCard from '@components/auth/AuthCard';


// The setup link carries the token in the fragment, so it never reaches server logs.
const getToken = () => new URLSearchParams(window.location.hash.slice(1)).get('token');

const Setup = () => {
	const navigate = useNavigate();
	const [token] = useState(getToken);
	const [isPending, setIsPending] = useState(false);
	const [error, setError] = useState<string>();

	const handleClick = async () => {
		setIsPending(true);
		setError(undefined);

		try {
			const options = await post<PublicKeyCredentialCreationOptionsJSON>('/auth/setup/options', {token});
			const response = await startRegistration({optionsJSON: options});

			await post('/auth/setup/verify', {token, response});
			navigate('/', {replace: true});
		} catch (error) {
			setError(getErrorMessage(error));
			setIsPending(false);
		}
	};

	return (
		<AuthCard
			title="Set up YubiKey"
			description="Insert your YubiKey, choose a PIN if asked, and touch the key to register it."
		>
			{(!token || error) && (
				<MuiAlert severity="error" sx={{width: '100%'}}>{error ?? 'The setup link is incomplete.'}</MuiAlert>
			)}
			<MuiButton variant="contained" size="large" fullWidth disabled={!token || isPending} onClick={handleClick}>
				{isPending ? 'Waiting for YubiKey…' : 'Register YubiKey'}
			</MuiButton>
		</AuthCard>
	);
};

export default Setup;
