import {AuthenticationResponseJSON, RegistrationResponseJSON} from '@simplewebauthn/server';
import express, {NextFunction, Request, Response} from 'express';

import Credential from '@models/Credential';
import User from '@models/User';

import {
	storeAuthenticationChallenge,
	storeRegistrationChallenge,
	takeAuthenticationChallenge,
	takeRegistrationChallenge,
} from '../auth/challenges';
import {clearSessionCookie, findUserBySetupToken, issueSessionCookie, resolveUser} from '../auth/session';
import {
	buildAuthenticationOptions,
	buildRegistrationOptions,
	verifyAuthentication,
	verifyRegistration,
} from '../auth/webauthn';


const router = express.Router();

const toUserDto = ({email, id}: User) => ({email, id});

const hasCredential = (body: unknown): body is {response: {id: string}; handle?: unknown; token?: unknown} => {
	const response = (body as {response?: {id?: unknown; response?: unknown}} | null)?.response;

	return typeof response?.id === 'string' && typeof response.response === 'object';
};

// Express 4 does not catch rejected promises of async handlers.
const handle = (fn: (req: Request, res: Response) => Promise<unknown>) => {
	return (req: Request, res: Response, next: NextFunction) => {
		fn(req, res).catch(next);
	};
};

router.get('/me', handle(async (req, res) => {
	const user = await resolveUser(req);

	if (!user) {
		res.status(401).json({error: 'Not authenticated.'});

		return;
	}

	issueSessionCookie(res, user.id);
	res.json({user: toUserDto(user)});
}));

router.post('/logout', (_req, res) => {
	clearSessionCookie(res);
	res.status(204).end();
});

router.post('/login/options', handle(async (_req, res) => {
	const options = await buildAuthenticationOptions();

	res.json({handle: storeAuthenticationChallenge(options.challenge), options});
}));

router.post('/login/verify', handle(async (req, res) => {
	const failed = () => res.status(401).json({error: 'Sign-in failed.'});
	const challenge = typeof req.body?.handle === 'string' ? takeAuthenticationChallenge(req.body.handle) : null;

	if (!challenge || !hasCredential(req.body)) {
		failed();

		return;
	}

	const response = req.body.response as unknown as AuthenticationResponseJSON;
	const credential = await Credential.findOne({where: {credentialId: response.id}});
	const user = credential && await User.findByPk(credential.userId);

	if (!credential || !user?.isActive) {
		failed();

		return;
	}

	try {
		const {authenticationInfo, verified: isVerified} = await verifyAuthentication(response, challenge, credential);

		if (!isVerified) {
			failed();

			return;
		}

		await credential.update({counter: authenticationInfo.newCounter});
	} catch {
		failed();

		return;
	}

	issueSessionCookie(res, user.id);
	res.json({user: toUserDto(user)});
}));

router.post('/setup/options', handle(async (req, res) => {
	const user = await findUserBySetupToken(req.body?.token);

	if (!user) {
		res.status(400).json({error: 'The setup link is invalid or has expired.'});

		return;
	}

	const options = await buildRegistrationOptions(user);

	storeRegistrationChallenge(user.id, options.challenge);
	res.json(options);
}));

router.post('/setup/verify', handle(async (req, res) => {
	const failed = () => res.status(400).json({error: 'The key could not be registered.'});
	const user = await findUserBySetupToken(req.body?.token);
	const challenge = user && takeRegistrationChallenge(user.id);

	if (!user || !challenge || !hasCredential(req.body)) {
		failed();

		return;
	}

	try {
		const response = req.body.response as unknown as RegistrationResponseJSON;
		const {registrationInfo, verified: isVerified} = await verifyRegistration(response, challenge);

		if (!isVerified) {
			failed();

			return;
		}

		const {counter, id, publicKey, transports} = registrationInfo.credential;

		await Credential.create({
			userId: user.id,
			credentialId: id,
			publicKey: Buffer.from(publicKey).toString('base64url'),
			counter,
			transports: transports ?? [],
		});
	} catch {
		failed();

		return;
	}

	issueSessionCookie(res, user.id);
	res.status(201).json({user: toUserDto(user)});
}));

export default router;
