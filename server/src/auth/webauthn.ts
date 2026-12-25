// The key is the only login factor, so user verification (PIN) is required everywhere.

import {
	AuthenticationResponseJSON,
	RegistrationResponseJSON,
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
} from '@simplewebauthn/server';

import Credential from '@models/Credential';
import User from '@models/User';

import {RP_NAME, getClientOrigin, getRpId} from './config';


export const buildRegistrationOptions = async (user: User) => {
	const existing = await Credential.findAll({where: {userId: user.id}});

	return generateRegistrationOptions({
		rpName: RP_NAME,
		rpID: getRpId(),
		userName: user.email,
		userDisplayName: user.email,
		userID: new TextEncoder().encode(`user-${user.id}`),
		excludeCredentials: existing.map(({credentialId, transports}) => ({id: credentialId, transports})),
		// EdDSA, ES256, RS256. The defaults start with ML-DSA and ES384, which YubiKeys don't support.
		supportedAlgorithmIDs: [-8, -7, -257],
		authenticatorSelection: {
			residentKey: 'required',
			userVerification: 'required',
		},
	});
};

export const verifyRegistration = (response: RegistrationResponseJSON, expectedChallenge: string) => {
	return verifyRegistrationResponse({
		response,
		expectedChallenge,
		expectedOrigin: getClientOrigin(),
		expectedRPID: getRpId(),
		requireUserVerification: true,
	});
};

export const buildAuthenticationOptions = () => {
	return generateAuthenticationOptions({rpID: getRpId(), userVerification: 'required'});
};

export const verifyAuthentication = (
	response: AuthenticationResponseJSON,
	expectedChallenge: string,
	credential: Credential
) => {
	return verifyAuthenticationResponse({
		response,
		expectedChallenge,
		expectedOrigin: getClientOrigin(),
		expectedRPID: getRpId(),
		requireUserVerification: true,
		credential: {
			id: credential.credentialId,
			publicKey: new Uint8Array(Buffer.from(credential.publicKey, 'base64url')),
			counter: Number(credential.counter),
			transports: credential.transports as never,
		},
	});
};
