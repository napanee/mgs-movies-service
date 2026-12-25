// In-memory store, only valid for a single app instance. Use a shared store (e.g. Redis) for more.

import {randomUUID} from 'crypto';

import {CHALLENGE_TTL_SECONDS} from './config';


const MAX_ENTRIES = 1000;

const store = new Map<string, {challenge: string; expiresAt: number}>();

const sweep = () => {
	const now = Date.now();

	store.forEach((entry, key) => {
		if (entry.expiresAt <= now) {
			store.delete(key);
		}
	});
};

const put = (key: string, challenge: string) => {
	sweep();

	// Public endpoints create entries, so the size is capped. Maps iterate in insertion order.
	while (store.size >= MAX_ENTRIES) {
		store.delete(store.keys().next().value as string);
	}

	store.set(key, {challenge, expiresAt: Date.now() + CHALLENGE_TTL_SECONDS * 1000});
};

const take = (key: string): string | null => {
	const entry = store.get(key);

	store.delete(key);

	if (!entry || entry.expiresAt <= Date.now()) {
		return null;
	}

	return entry.challenge;
};

export const storeRegistrationChallenge = (userId: number, challenge: string) => {
	put(`reg:${userId}`, challenge);
};

export const takeRegistrationChallenge = (userId: number) => take(`reg:${userId}`);

export const storeAuthenticationChallenge = (challenge: string): string => {
	const handle = randomUUID();

	put(`auth:${handle}`, challenge);

	return handle;
};

export const takeAuthenticationChallenge = (handle: string) => take(`auth:${handle}`);

export const clearChallenges = () => store.clear();
