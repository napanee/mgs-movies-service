import {
	clearChallenges,
	storeAuthenticationChallenge,
	storeRegistrationChallenge,
	takeAuthenticationChallenge,
	takeRegistrationChallenge,
} from './challenges';
import {CHALLENGE_TTL_SECONDS} from './config';


describe('The challenge store', () => {
	beforeEach(() => {
		jest.useFakeTimers();
		clearChallenges();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	test('should hand out a challenge only once', () => {
		storeRegistrationChallenge(1, 'abc');

		expect(takeRegistrationChallenge(1)).toBe('abc');
		expect(takeRegistrationChallenge(1)).toBeNull();
	});

	test('should keep challenges of different users apart', () => {
		storeRegistrationChallenge(1, 'one');
		storeRegistrationChallenge(2, 'two');

		expect(takeRegistrationChallenge(2)).toBe('two');
		expect(takeRegistrationChallenge(1)).toBe('one');
	});

	test('should not mix registration and authentication challenges', () => {
		const handle = storeAuthenticationChallenge('login');

		storeRegistrationChallenge(1, 'reg');

		expect(takeRegistrationChallenge(Number(handle))).toBeNull();
		expect(takeAuthenticationChallenge(handle)).toBe('login');
	});

	test('should forget a challenge after the time to live', () => {
		storeRegistrationChallenge(1, 'abc');
		jest.advanceTimersByTime(CHALLENGE_TTL_SECONDS * 1000 + 1);

		expect(takeRegistrationChallenge(1)).toBeNull();
	});

	test('should still know a challenge shortly before it expires', () => {
		storeRegistrationChallenge(1, 'abc');
		jest.advanceTimersByTime(CHALLENGE_TTL_SECONDS * 1000 - 1000);

		expect(takeRegistrationChallenge(1)).toBe('abc');
	});

	test('should not grow without bounds, the oldest entries give way', () => {
		const first = storeAuthenticationChallenge('first');

		[...Array(1000)].forEach((_, index) => storeAuthenticationChallenge(`challenge-${index}`));

		expect(takeAuthenticationChallenge(first)).toBeNull();
	});

	test('should return unknown handles as null', () => {
		expect(takeAuthenticationChallenge('unknown')).toBeNull();
	});
});
