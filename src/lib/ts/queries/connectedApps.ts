import { apiUrl, getApiUrl } from '$ts/constants/main';

// Connected apps are the MCP clients an admin authorized through OAuth. These
// calls serve the consent page and the list on the account page.

export type TConnectedAppAccess = 'read' | 'write';
export type TConnectedAppKind = 'dynamic' | 'metadata_document';
export type TConnectedAppBrand = 'claude' | 'chatgpt';

export interface TConnectedAppClient {
	name: string;
	kind: TConnectedAppKind;
	client_host: string;
	redirect_host: string;
	loopback_only: boolean;
	verified_brand?: TConnectedAppBrand;
}

export interface TConnectedApp {
	id: string;
	client_name: string;
	client_id: string;
	kind: TConnectedAppKind;
	client_host: string;
	redirect_host: string;
	verified_brand?: TConnectedAppBrand;
	access: TConnectedAppAccess;
	created_at: string;
	last_used_at?: string;
}

export interface TConnectedAppRequest {
	client_id: string;
	redirect_uri: string;
	state?: string;
	code_challenge: string;
	resource?: string;
	scope?: string;
}

export class ConnectedAppError extends Error {
	status: number;
	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

const baseUrl = () => `${getApiUrl().origin}/v1/user/connected-apps`;

async function call<T>(
	url: string,
	access_token: string,
	init: { method: string; body?: unknown }
): Promise<T> {
	const res = await fetch(url, {
		method: init.method,
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${access_token}`
		},
		body: init.body === undefined ? undefined : JSON.stringify(init.body)
	});
	if (!res.ok) {
		let message = res.statusText || 'Response not ok';
		try {
			const data: { error?: string; description?: string } = await res.json();
			message = data.description || data.error || message;
		} catch {
			// Not JSON; keep the status text.
		}
		throw new ConnectedAppError(res.status, message);
	}
	return res.json();
}

export async function getConnectedApps({ access_token }: { access_token: string }) {
	const data = await call<{ connected_apps: TConnectedApp[] | null }>(baseUrl(), access_token, {
		method: 'GET'
	});
	return data.connected_apps || [];
}

export async function revokeConnectedApp({
	access_token,
	id
}: {
	access_token: string;
	id: string;
}) {
	return call<{ revoked: boolean }>(baseUrl(), access_token, { method: 'DELETE', body: { id } });
}

export async function getConnectedAppClient({
	access_token,
	client_id,
	redirect_uri
}: {
	access_token: string;
	client_id: string;
	redirect_uri: string;
}) {
	const url = new URL(`${baseUrl()}/client`);
	url.searchParams.set('client_id', client_id);
	url.searchParams.set('redirect_uri', redirect_uri);
	return call<TConnectedAppClient>(url.toString(), access_token, { method: 'GET' });
}

export async function approveConnectedApp({
	access_token,
	request,
	access
}: {
	access_token: string;
	request: TConnectedAppRequest;
	access: TConnectedAppAccess;
}) {
	return call<{ redirect_url: string }>(`${baseUrl()}/approve`, access_token, {
		method: 'POST',
		body: { ...request, access }
	});
}

export async function denyConnectedApp({
	access_token,
	request
}: {
	access_token: string;
	request: TConnectedAppRequest;
}) {
	return call<{ redirect_url: string }>(`${baseUrl()}/deny`, access_token, {
		method: 'POST',
		body: {
			client_id: request.client_id,
			redirect_uri: request.redirect_uri,
			state: request.state
		}
	});
}

// The MCP server is served by the API at /mcp. apiUrl is the public address
// even during server rendering, where getApiUrl may answer an internal one.
export function getMcpServerUrl() {
	return `${apiUrl.origin}/mcp`;
}

const onDeviceHosts = ['localhost', '127.0.0.1', '[::1]'];

// Loopback addresses and native app schemes such as cursor:// both land in an
// application on this device.
export function isOnDeviceUri(uri: string) {
	try {
		const { protocol, hostname } = new URL(uri);
		if (protocol !== 'http:' && protocol !== 'https:') return true;
		return onDeviceHosts.includes(hostname);
	} catch {
		return false;
	}
}
