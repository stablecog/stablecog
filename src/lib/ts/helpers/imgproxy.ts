import { env } from '$env/dynamic/public';
import { Base64 } from 'js-base64';

// Every image URL on the site uses one of these sizes, each always with the same quality, so
// visitors (and bots) share a few cached URLs per image instead of 20+ variants. Cloudflare
// rewrites requests for older sizes to the nearest of these. Changing this list changes every
// image URL: keep it in sync with the Cloudflare rewrite rules for img.stablecog.com.
type TImgProxyPreset = '128w' | '256w' | '512w' | '1024w' | '1920w' | 'full';

type TExtension = 'jpeg' | 'webp' | 'png';

const presetQuality: Record<TImgProxyPreset, string | undefined> = {
	'128w': 'q70',
	'256w': 'q70',
	'512w': 'q70',
	'1024w': 'q70',
	'1920w': undefined,
	full: undefined
};

const srcsetEntriesSmall: TImgProxyPreset[] = ['128w', '256w'];
const srcsetEntries: TImgProxyPreset[] = ['128w', '256w', '512w', '1024w', '1920w'];
const srcDefault: TImgProxyPreset = '1920w';
const extensionDefault: TExtension = 'webp';

export function getImgProxySrc({
	src,
	preset,
	extension = extensionDefault
}: {
	src: string;
	preset: TImgProxyPreset;
	extension?: TExtension;
}) {
	const quality = presetQuality[preset];
	const presets = quality === undefined ? preset : `${preset}:${quality}`;
	return `${env.PUBLIC_IMGPROXY_URL}/insecure/${presets}/${Base64.encodeURL(src)}.${extension}`;
}

export function getImgProxySrcFull({
	src,
	extension = extensionDefault
}: {
	src: string;
	extension?: TExtension;
}) {
	return getImgProxySrc({ src, preset: 'full', extension });
}

function buildSrcSet(src: string, entries: TImgProxyPreset[], extension: TExtension) {
	return entries
		.map((preset) => `${getImgProxySrc({ src, preset, extension })} ${preset}`)
		.join(',');
}

export function getImgProxySrcSet({
	src,
	extension = extensionDefault
}: {
	src: string;
	extension?: TExtension;
}) {
	return buildSrcSet(src, srcsetEntries, extension);
}

export function getImgProxySrcSetSmall({
	src,
	extension = extensionDefault
}: {
	src: string;
	extension?: TExtension;
}) {
	return buildSrcSet(src, srcsetEntriesSmall, extension);
}

export function getImgProxySrcDefault(src: string) {
	return getImgProxySrc({ src, preset: srcDefault, extension: extensionDefault });
}
