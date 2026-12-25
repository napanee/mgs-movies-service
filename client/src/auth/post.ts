export const post = async <T>(url: string, body?: unknown): Promise<T> => {
	const response = await fetch(url, {
		method: 'POST',
		credentials: 'include',
		headers: {'Content-Type': 'application/json'},
		body: JSON.stringify(body ?? {}),
	});

	if (!response.ok) {
		const {error} = await response.json().catch(() => ({})) as {error?: string};

		throw new Error(error ?? 'Request failed.');
	}

	return response.status === 204 ? undefined as T : response.json();
};
