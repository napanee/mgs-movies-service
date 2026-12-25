jest.mock('@utils/md5', () => ({
	md5: jest.fn((value: string) => `${value}${value}${value}`),
}));
