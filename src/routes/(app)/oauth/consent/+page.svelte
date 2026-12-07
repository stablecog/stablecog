<script lang="ts">
	import { browser } from '$app/environment';
	import { page } from '$app/stores';
	import SignInCard from '$components/cards/SignInCard.svelte';
	import ConnectedAppBadge from '$components/connectedApps/ConnectedAppBadge.svelte';
	import ErrorChip from '$components/error/ErrorChip.svelte';
	import IconArrowRight from '$components/icons/IconArrowRight.svelte';
	import IconLink from '$components/icons/IconLink.svelte';
	import IconRobot from '$components/icons/IconRobot.svelte';
	import IconSadFaceOutline from '$components/icons/IconSadFaceOutline.svelte';
	import IconWarning from '$components/icons/IconWarning.svelte';
	import Button from '$components/primitives/buttons/Button.svelte';
	import MetaTag from '$components/utils/MetaTag.svelte';
	import PageWrapper from '$components/wrappers/PageWrapper.svelte';
	import LL from '$i18n/i18n-svelte';
	import { expandCollapse } from '$ts/animation/transitions';
	import { staticAssetBaseUrl } from '$ts/constants/main';
	import { previewImageVersion } from '$ts/constants/previewImageVersion';
	import { sessionStore } from '$ts/constants/supabase';
	import { isAdmin } from '$ts/helpers/admin/roles';
	import {
		approveConnectedApp,
		denyConnectedApp,
		getConnectedAppClient,
		isOnDeviceUri,
		type TConnectedAppAccess,
		type TConnectedAppRequest
	} from '$ts/queries/connectedApps';
	import { userSummary } from '$ts/stores/user/summary';
	import { createQuery } from '@tanstack/svelte-query';

	export let data;

	let access: TConnectedAppAccess = 'read';
	let status: 'idle' | 'approving' | 'denying' | 'success' | 'redirecting' = 'idle';
	let actionError: string | undefined = undefined;

	$: request =
		data.client_id && data.redirect_uri && data.code_challenge
			? ({
					client_id: data.client_id,
					redirect_uri: data.redirect_uri,
					state: data.state,
					code_challenge: data.code_challenge,
					resource: data.resource,
					scope: data.scope
				} satisfies TConnectedAppRequest)
			: undefined;

	$: accessToken = $sessionStore?.access_token;
	$: isSignedIn = Boolean(accessToken && $sessionStore?.user.email && $userSummary);
	$: isAdminUser = isAdmin($userSummary?.roles || []);

	$: clientQuery =
		browser && request && accessToken && isAdminUser
			? createQuery({
					queryKey: ['connected_app_client', request.client_id, request.redirect_uri],
					queryFn: () =>
						getConnectedAppClient({
							access_token: accessToken || '',
							client_id: request?.client_id || '',
							redirect_uri: request?.redirect_uri || ''
						}),
					retry: false,
					refetchOnWindowFocus: false
				})
			: undefined;

	$: client = $clientQuery?.data;
	$: isOnDevice = request ? isOnDeviceUri(request.redirect_uri) : false;
	$: isBusy = status !== 'idle';

	function leave(url: string) {
		window.location.assign(url);
	}

	async function approve() {
		if (!request || !accessToken || isBusy) return;
		status = 'approving';
		actionError = undefined;
		try {
			const res = await approveConnectedApp({ access_token: accessToken, request, access });
			status = 'success';
			setTimeout(() => leave(res.redirect_url), 300);
		} catch (e) {
			console.log(e);
			actionError = e instanceof Error ? e.message : $LL.Error.SomethingWentWrong();
			status = 'idle';
		}
	}

	async function deny() {
		if (!request || !accessToken || isBusy) return;
		status = 'denying';
		actionError = undefined;
		try {
			const res = await denyConnectedApp({ access_token: accessToken, request });
			status = 'redirecting';
			leave(res.redirect_url);
		} catch (e) {
			console.log(e);
			actionError = e instanceof Error ? e.message : $LL.Error.SomethingWentWrong();
			status = 'idle';
		}
	}

	const accessOptions: TConnectedAppAccess[] = ['read', 'write'];
	const skeletonClass = 'animate-pulse rounded-md bg-c-on-bg/15 text-transparent';
</script>

<MetaTag
	title="Connect an App | Stablecog"
	description="Connect an MCP client to Stablecog's admin tools."
	image_url="{staticAssetBaseUrl}/previews/home-{previewImageVersion}.png"
/>

<PageWrapper>
	<div class="my-auto flex w-full flex-col items-center justify-start">
		<section class="flex w-full max-w-lg flex-col items-center justify-start">
			{#if !request}
				<IconSadFaceOutline class="h-20 w-20 text-c-danger" />
				<h1 class="mt-3 w-full text-center text-3xl font-bold text-c-danger md:text-4xl">
					{$LL.Account.ConnectedApps.Consent.PageTitleFallback()}
				</h1>
				<p class="mt-2 w-full text-center text-base text-c-on-bg/75 md:mt-3 md:text-lg">
					{$LL.Account.ConnectedApps.Consent.IncompleteParagraph()}
				</p>
			{:else if !isSignedIn}
				<div class="mt-6 flex items-center justify-center">
					<SignInCard
						redirectTo={`${$page.url.pathname}?${$page.url.searchParams}`}
						title={$LL.Account.ConnectedApps.Consent.SignInTitle()}
						paragraph={$LL.Account.ConnectedApps.Consent.SignInParagraph()}
					/>
				</div>
			{:else if !isAdminUser}
				<IconSadFaceOutline class="h-20 w-20 text-c-danger" />
				<h1 class="mt-3 w-full text-center text-3xl font-bold text-c-danger md:text-4xl">
					{$LL.Account.ConnectedApps.Consent.PageTitleFallback()}
				</h1>
				<p class="mt-2 w-full text-center text-base text-c-on-bg/75 md:mt-3 md:text-lg">
					{$LL.Account.ConnectedApps.Consent.NotAdminParagraph()}
				</p>
				<Button
					class="mt-6 w-56 max-w-full"
					type="bg-secondary"
					withSpinner
					loading={status === 'denying' || status === 'redirecting'}
					onClick={deny}
				>
					{$LL.Account.ConnectedApps.Consent.DenyButton()}
				</Button>
			{:else if $clientQuery?.isError}
				<IconSadFaceOutline class="h-20 w-20 text-c-danger" />
				<h1 class="mt-3 w-full text-center text-3xl font-bold text-c-danger md:text-4xl">
					{$LL.Account.ConnectedApps.Consent.PageTitleFallback()}
				</h1>
				<p class="mt-2 w-full text-center text-base text-c-on-bg/75 md:mt-3 md:text-lg">
					{$clientQuery.error?.message || $LL.Error.SomethingWentWrong()}
				</p>
			{:else}
				<h1
					class="w-full text-center text-3xl font-bold md:text-4xl {status === 'success'
						? 'text-c-success'
						: 'text-c-on-bg'}"
				>
					{status === 'success'
						? $LL.Account.ConnectedApps.Consent.SuccessTitle()
						: client
							? $LL.Account.ConnectedApps.Consent.PageTitle({ name: client.name })
							: $LL.Account.ConnectedApps.Consent.PageTitleFallback()}
				</h1>
				<p class="mt-2 w-full text-center text-base text-c-on-bg/75 md:mt-3 md:text-lg">
					{status === 'success'
						? $LL.Account.ConnectedApps.Consent.SuccessParagraph({ name: client?.name || '' })
						: $LL.Account.ConnectedApps.Consent.PageParagraph()}
				</p>

				<!-- Who is asking -->
				<div
					class="mt-6 flex w-full flex-col gap-3 rounded-xl bg-c-bg-secondary p-4 shadow-lg
					shadow-c-shadow/[var(--o-shadow-normal)] ring-2 md:p-5 {status === 'success'
						? 'ring-c-success'
						: 'ring-c-bg-tertiary'} transition"
				>
					<!-- While the client loads, the same elements hold placeholder text,
					hidden behind a skeleton, so nothing moves when it arrives. -->
					<div class="flex w-full flex-wrap items-center gap-x-2.5 gap-y-1.5">
						<div class="flex min-w-0 flex-shrink items-center gap-2">
							<IconRobot class="h-6 w-6 flex-shrink-0 text-c-on-bg" />
							<p
								class="min-w-0 flex-shrink break-words text-lg font-semibold {client
									? ''
									: skeletonClass}"
							>
								{client ? client.name : 'Loading app'}
							</p>
						</div>
						<ConnectedAppBadge verified={Boolean(client?.verified_brand)} placeholder={!client} />
					</div>
					<div class="flex w-full flex-col gap-1.5 text-sm text-c-on-bg/60">
						<p class="flex items-start gap-1.5 break-all">
							<IconLink class="mt-0.5 h-4 w-4 flex-shrink-0" />
							<span class={client ? '' : skeletonClass}>
								{!client
									? $LL.Account.ConnectedApps.Consent.PublishedBy({ host: 'loading.example.com' })
									: client.kind === 'metadata_document'
										? $LL.Account.ConnectedApps.Consent.PublishedBy({ host: client.client_host })
										: $LL.Account.ConnectedApps.Consent.SelfRegistered()}
							</span>
						</p>
						<p class="flex items-start gap-1.5 break-all">
							<IconArrowRight class="mt-0.5 h-4 w-4 flex-shrink-0" />
							<span class={client ? '' : skeletonClass}>
								{$LL.Account.ConnectedApps.Consent.RedirectsTo({
									host: client ? client.redirect_host : 'loading.example'
								})}
							</span>
						</p>
						{#if isOnDevice}
							<p class="flex items-start gap-1.5 text-c-secondary">
								<IconWarning class="mt-0.5 h-4 w-4 flex-shrink-0" />
								{$LL.Account.ConnectedApps.Consent.OnDevice()}
							</p>
						{/if}
						<p class="flex items-start gap-1.5 text-c-secondary">
							<IconWarning class="mt-0.5 h-4 w-4 flex-shrink-0" />
							{$LL.Account.ConnectedApps.Consent.OnlyIfYouStarted()}
						</p>
					</div>
				</div>

				{#if status !== 'success'}
					<div
						out:expandCollapse={{ duration: 300 }}
						class="flex w-full flex-col items-stretch justify-start"
					>
						<!-- Access -->
						<p class="mt-6 px-1 font-semibold">{$LL.Account.ConnectedApps.AccessTitle()}</p>
						<div class="mt-2 flex w-full flex-col gap-2" role="radiogroup">
							{#each accessOptions as option}
								<button
									type="button"
									role="radio"
									aria-checked={access === option}
									disabled={isBusy}
									on:click={() => (access = option)}
									class="flex w-full items-start gap-3 rounded-xl px-4 py-3 text-left ring-2 transition {access ===
									option
										? 'bg-c-primary/10 ring-c-primary'
										: 'bg-c-bg ring-c-bg-secondary not-touch:hover:ring-c-on-bg/25'}"
								>
									<div
										class="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full ring-2 transition {access ===
										option
											? 'ring-c-primary'
											: 'ring-c-on-bg/30'}"
									>
										<div
											class="h-2.5 w-2.5 rounded-full bg-c-primary transition {access === option
												? 'scale-100'
												: 'scale-0'}"
										/>
									</div>
									<div class="flex min-w-0 flex-1 flex-col">
										<p class="font-semibold">
											{option === 'read'
												? $LL.Account.ConnectedApps.Access.ReadTitle()
												: $LL.Account.ConnectedApps.Access.WriteTitle()}
										</p>
										<p class="mt-0.5 text-sm leading-relaxed text-c-on-bg/60">
											{option === 'read'
												? $LL.Account.ConnectedApps.Access.ReadParagraph()
												: $LL.Account.ConnectedApps.Access.WriteParagraph()}
										</p>
									</div>
								</button>
							{/each}
						</div>

						{#if actionError}
							<div
								transition:expandCollapse={{ duration: 200 }}
								class="flex w-full flex-col items-center justify-start"
							>
								<div class="flex w-full flex-col items-center justify-start pt-5">
									<ErrorChip size="sm" error={actionError} />
								</div>
							</div>
						{/if}

						<div class="mt-6 flex w-full items-stretch gap-2">
							<Button
								class="flex-1"
								type="bg-secondary"
								withSpinner
								loading={status === 'denying' || status === 'redirecting'}
								disabled={isBusy || !client}
								onClick={deny}
							>
								{$LL.Account.ConnectedApps.Consent.DenyButton()}
							</Button>
							<Button
								class="flex-1"
								withSpinner
								loading={status === 'approving'}
								disabled={isBusy || !client}
								onClick={approve}
							>
								{$LL.Account.ConnectedApps.Consent.ApproveButton()}
							</Button>
						</div>
					</div>
				{/if}

				<p class="mt-5 w-full break-all px-2 text-center text-sm text-c-on-bg/60">
					{$LL.Account.ConnectedApps.Consent.SignedInAs()}
					<span class="font-medium text-c-on-bg">{$sessionStore?.user.email}</span>
				</p>
			{/if}
		</section>
	</div>
</PageWrapper>
