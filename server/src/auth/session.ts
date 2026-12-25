import {CookieOptions, Request, Response} from 'express';
import jwt from 'jsonwebtoken';

import User from '@models/User';

import {
	SESSION_COOKIE_NAME,
	SESSION_MAX_AGE_SECONDS,
	SETUP_TOKEN_MAX_AGE_SECONDS,
	getJwtSecret,
	isCookieSecure,
} from './config';


type Audience = 'session' | 'setup';

const cookieOptions = (): CookieOptions => ({
	httpOnly: true,
	secure: isCookieSecure(),
	sameSite: 'lax',
	path: '/',
});

const signToken = (userId: number, audience: Audience, expiresIn: number) => {
	return jwt.sign({}, getJwtSecret(), {algorithm: 'HS256', audience, expiresIn, subject: String(userId)});
};

const findUser = async (token: unknown, audience: Audience): Promise<User | null> => {
	if (typeof token !== 'string' || !token) {
		return null;
	}

	try {
		const payload = jwt.verify(token, getJwtSecret(), {algorithms: ['HS256'], audience});
		const user = typeof payload === 'string' ? null : await User.findByPk(Number(payload.sub));

		return user?.isActive ? user : null;
	} catch {
		return null;
	}
};

export const createSessionToken = (userId: number) => signToken(userId, 'session', SESSION_MAX_AGE_SECONDS);

export const createSetupToken = (userId: number) => signToken(userId, 'setup', SETUP_TOKEN_MAX_AGE_SECONDS);

export const findUserBySetupToken = (token: unknown) => findUser(token, 'setup');

export const resolveUser = (req: Request) => findUser(req.cookies?.[SESSION_COOKIE_NAME], 'session');

export const issueSessionCookie = (res: Response, userId: number) => {
	res.cookie(SESSION_COOKIE_NAME, createSessionToken(userId), {
		...cookieOptions(),
		maxAge: SESSION_MAX_AGE_SECONDS * 1000,
	});
};

export const clearSessionCookie = (res: Response) => {
	res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
};
