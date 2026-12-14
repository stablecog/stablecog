// Nomos2 is the default; AuraSR (e94a23f3-...) is retired and the API runs it on the default.
export const availableUpscaleModelIds = [
	'7104d15f-20d7-4ec3-a0f2-ae1d46c51f2e',
	'e94a23f3-d9a4-45e9-bb08-9c7e6bce7b72'
] as const;

export type TAvailableUpscaleModelId = (typeof availableUpscaleModelIds)[number];

export const upscaleModelIdDefault: TAvailableUpscaleModelId =
	'7104d15f-20d7-4ec3-a0f2-ae1d46c51f2e';
