import express from 'express';
import {createHandler} from 'graphql-http/lib/use/express';

import GraphQLSchema from '@graphql/index';

import {createContext} from '../graphql/context';


const
	router = express.Router()
;

router.use('/', createHandler({schema: GraphQLSchema, context: createContext}));

export default router;
