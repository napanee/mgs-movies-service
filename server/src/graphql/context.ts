import {Request as ExpressRequest} from 'express';
import {GraphQLError} from 'graphql';
import {Request} from 'graphql-http';
import {RequestContext} from 'graphql-http/lib/use/express';

import User from '@models/User';

import {resolveUser} from '../auth/session';


export type Context = {
	user: User | null;
};

export const createContext = async (req: Request<ExpressRequest, RequestContext>): Promise<Context> => {
	return {user: await resolveUser(req.raw)};
};

export const requireUser = (context: Context): User => {
	if (!context?.user) {
		throw new GraphQLError('Authentication required.', {extensions: {code: 'UNAUTHENTICATED'}});
	}

	return context.user;
};
