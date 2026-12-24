const isProduction = () => process.env.NODE_ENV === 'production';

export const SESSION_COOKIE_NAME = 'mgs_session';
export const SESSION_MAX_AGE_SECONDS = 14 * 24 * 60 * 60;
export const SETUP_TOKEN_MAX_AGE_SECONDS = 15 * 60;
export const CHALLENGE_TTL_SECONDS = 5 * 60;
export const RP_NAME = 'MGS Movies';

export const getJwtSecret = (): string => {
	const secret = process.env.JWT_SECRET;

	if (secret && secret.length >= 32) {
		return secret;
	}

	if (isProduction()) {
		throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
	}

	return 'insecure-development-secret-do-not-use-in-production';
};

export const isCookieSecure = isProduction;

// The origin of the client. Used for CORS and as the expected origin of WebAuthn responses.
export const getClientOrigin = () => process.env.CLIENT_ORIGIN || (isProduction() ? '' : 'http://localhost:5173');

// Keys are bound to this domain, it must not change once a key is registered.
export const getRpId = () => process.env.RP_ID || 'localhost';
