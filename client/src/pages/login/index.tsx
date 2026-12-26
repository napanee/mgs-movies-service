import {PublicKeyCredentialRequestOptionsJSON, startAuthentication} from '@simplewebauthn/browser';
import {useState} from 'react';
import {useNavigate} from 'react-router-dom';

import {getErrorMessage} from '@auth/getErrorMessage';
import {post} from '@auth/post';
import AuthCard from '@components/auth/AuthCard';
import Alert from '@components/ui/Alert/Alert';
import Button from '@components/ui/Button/Button';


const Login = () => {
	const navigate = useNavigate();
	const [isPending, setIsPending] = useState(false);
	const [error, setError] = useState<string>();

	const handleClick = async () => {
		setIsPending(true);
		setError(undefined);

		try {
			const {handle, options} = await post<{handle: string; options: PublicKeyCredentialRequestOptionsJSON}>(
				'/auth/login/options'
			);
			const response = await startAuthentication({optionsJSON: options});

			await post('/auth/login/verify', {handle, response});
			navigate('/', {replace: true});
		} catch (error) {
			setError(getErrorMessage(error));
			setIsPending(false);
		}
	};

	return (
		<AuthCard title="Movie Database" description="Sign in with your YubiKey. You will be asked for its PIN.">
			{error && <Alert>{error}</Alert>}
			<Button size="large" fullWidth disabled={isPending} onClick={handleClick}>
				{isPending ? 'Waiting for YubiKey…' : 'Sign in with YubiKey'}
			</Button>
		</AuthCard>
	);
};

export default Login;
