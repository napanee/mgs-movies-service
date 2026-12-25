export const getErrorMessage = (error: unknown) => {
	if (error instanceof Error && error.name === 'NotAllowedError') {
		return 'The request was cancelled or timed out. Please try again.';
	}

	return error instanceof Error ? error.message : 'Something went wrong.';
};
