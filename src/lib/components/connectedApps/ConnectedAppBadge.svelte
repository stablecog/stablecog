<script lang="ts">
	import IconTickOnly from '$components/icons/IconTickOnly.svelte';
	import IconWarning from '$components/icons/IconWarning.svelte';
	import LL from '$i18n/i18n-svelte';

	export let verified: boolean;
	// Holds the badge's size while the client loads.
	export let placeholder = false;
	export { classes as class };
	let classes = '';
</script>

<div
	class="flex flex-shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold {placeholder
		? 'animate-pulse bg-c-on-bg/15 text-transparent'
		: verified
			? 'bg-c-success/15 text-c-success'
			: 'bg-c-secondary/15 text-c-secondary'} {classes}"
>
	{#if verified}
		<IconTickOnly class="-ml-0.5 h-3.5 w-3.5 flex-shrink-0" />
		<p>{$LL.Account.ConnectedApps.Badge.Verified()}</p>
	{:else}
		<IconWarning class="-ml-0.5 h-3.5 w-3.5 flex-shrink-0" />
		<p>{$LL.Account.ConnectedApps.Badge.Unverified()}</p>
	{/if}
</div>
