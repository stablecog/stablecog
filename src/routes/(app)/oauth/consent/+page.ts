// The API's /oauth/authorize validates the request and redirects here with it.
export const load = async ({ url }) => {
	const get = (key: string) => url.searchParams.get(key) || undefined;
	return {
		client_id: get('client_id'),
		redirect_uri: get('redirect_uri'),
		state: get('state'),
		code_challenge: get('code_challenge'),
		resource: get('resource'),
		scope: get('scope')
	};
};
