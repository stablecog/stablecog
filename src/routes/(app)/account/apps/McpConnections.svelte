<script lang="ts">
	import { browser } from '$app/environment';
	import AccountPageCard from '$approutes/account/AccountPageCard.svelte';
	import ConnectedAppBadge from '$components/connectedApps/ConnectedAppBadge.svelte';
	import IconAnimatedSpinner from '$components/icons/IconAnimatedSpinner.svelte';
	import IconRobot from '$components/icons/IconRobot.svelte';
	import IconSadFaceOutline from '$components/icons/IconSadFaceOutline.svelte';
	import IconTrashcan from '$components/icons/IconTrashcan.svelte';
	import ModalWrapper from '$components/modals/ModalWrapper.svelte';
	import Button from '$components/primitives/buttons/Button.svelte';
	import CopyButton from '$components/primitives/buttons/CopyButton.svelte';
	import IconButton from '$components/primitives/buttons/IconButton.svelte';
	import ErrorChip from '$components/error/ErrorChip.svelte';
	import LL, { locale } from '$i18n/i18n-svelte';
	import { clickoutside } from '$ts/actions/clickoutside';
	import { expandCollapse } from '$ts/animation/transitions';
	import { sessionStore } from '$ts/constants/supabase';
	import { getRelativeDate } from '$ts/helpers/getRelativeDate';
	import {
		getConnectedApps,
		getMcpServerUrl,
		revokeConnectedApp,
		type TConnectedApp
	} from '$ts/queries/connectedApps';
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import { quadOut } from 'svelte/easing';

	const serverUrl = getMcpServerUrl();

	let appToRevoke: TConnectedApp | undefined = undefined;

	$: connectedAppsQuery = browser
		? createQuery({
				queryKey: ['user_connected_apps'],
				queryFn: () => getConnectedApps({ access_token: $sessionStore?.access_token || '' })
			})
		: undefined;

	$: revokeMutation = browser
		? createMutation({
				mutationKey: ['user_revoke_connected_app'],
				mutationFn: ({ id }: { id: string }) =>
					revokeConnectedApp({ access_token: $sessionStore?.access_token || '', id }),
				onSuccess: () => {
					$connectedAppsQuery?.refetch();
					closeModal();
				}
			})
		: undefined;

	$: dateFormatter = new Intl.DateTimeFormat($locale, {
		year: 'numeric',
		month: 'short',
		day: 'numeric'
	});

	function closeModal() {
		appToRevoke = undefined;
		$revokeMutation?.reset();
	}
</script>

<div class="w-full px-3">
	<AccountPageCard overflowXScroll={false}>
		<div class="flex w-full flex-col px-5 py-4 md:px-6 md:py-5">
			<h2 class="text-lg font-bold md:text-xl">{$LL.Account.ConnectedApps.Mcp.Title()}</h2>
			<p class="mt-1.5 leading-relaxed text-c-on-bg/75">
				{$LL.Account.ConnectedApps.Mcp.Paragraph()}
			</p>
			<p class="mt-4 text-sm font-semibold text-c-on-bg/60">
				{$LL.Account.ConnectedApps.Mcp.ServerUrlTitle()}
			</p>
			<div
				class="mt-1.5 flex w-full items-center gap-2 rounded-xl bg-c-bg-secondary py-1 pl-4 pr-1 ring-2 ring-c-bg-tertiary"
			>
				<code
					class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-2 font-mono text-sm md:text-base"
				>
					{serverUrl}
				</code>
				<CopyButton class="flex-shrink-0" stringToCopy={serverUrl} />
			</div>
		</div>
	</AccountPageCard>
</div>

<p class="mb-3 mt-6 px-5 font-semibold md:mt-8">
	{$LL.Account.ConnectedApps.Mcp.ConnectionsTitle()}
</p>
<div class="w-full px-3">
	<AccountPageCard>
		{#if $connectedAppsQuery?.isError}
			<div class="flex w-full flex-col items-center justify-center px-5 py-8 md:px-12">
				<IconSadFaceOutline class="h-10 w-10 text-c-on-bg/50" />
				<p class="mt-2 text-center text-c-on-bg/50">
					{$LL.Error.SomethingWentWrong()}
				</p>
			</div>
		{:else if $connectedAppsQuery === undefined || $connectedAppsQuery.data === undefined || $connectedAppsQuery.isLoading}
			<div class="flex w-full flex-col items-center justify-center px-5 py-8 md:px-12">
				<IconAnimatedSpinner class="h-10 w-10 text-c-on-bg/50" />
				<p class="mt-2 text-center text-c-on-bg/50">
					{$LL.Shared.LoadingTitle()}
				</p>
			</div>
		{:else if $connectedAppsQuery.data.length === 0}
			<div class="flex w-full flex-col items-center justify-center px-5 py-8 md:px-12">
				<IconRobot class="h-10 w-10 text-c-on-bg/50" />
				<p class="mt-2 text-center text-c-on-bg/50">
					{$LL.Account.ConnectedApps.Mcp.NoConnections()}
				</p>
			</div>
		{:else}
			<div class="flex w-full min-w-[40rem] flex-col text-sm md:text-base">
				<div class="flex w-full items-center border-b-2 border-c-bg-secondary font-semibold">
					<div class="flex min-w-0 flex-1 items-center">
						<p class="w-[34%] px-4 py-3.5">{$LL.Account.APIKeys.KeyTable.NameTitle()}</p>
						<p class="w-[22%] px-4 py-3.5">{$LL.Account.ConnectedApps.AccessTitle()}</p>
						<p class="w-[22%] px-4 py-3.5">{$LL.Account.Apps.KeyTable.ConnectedAtTitle()}</p>
						<p class="w-[22%] px-4 py-3.5">{$LL.Account.APIKeys.KeyTable.LastUsedTitle()}</p>
					</div>
					<div class="h-10 w-12 flex-shrink-0" />
				</div>
				{#each $connectedAppsQuery.data as app, index (app.id)}
					<div
						transition:expandCollapse={{ duration: 200, easing: quadOut }}
						class="flex w-full flex-col items-start justify-start overflow-hidden"
					>
						<div
							class="flex w-full items-center text-c-on-bg/75 {index !==
							$connectedAppsQuery.data.length - 1
								? 'border-b-2'
								: ''} border-c-bg-secondary"
						>
							<div class="flex min-w-0 flex-1 items-center">
								<div class="flex w-[34%] min-w-0 flex-col items-start gap-1 px-4 py-3.5">
									<div class="flex max-w-full items-center gap-1.5">
										<IconRobot class="h-5 w-5 flex-shrink-0" />
										<p class="min-w-0 flex-shrink break-words font-medium text-c-on-bg">
											{app.client_name}
										</p>
									</div>
									<div class="flex max-w-full flex-wrap items-center gap-1.5">
										<ConnectedAppBadge verified={Boolean(app.verified_brand)} />
										<p class="min-w-0 truncate text-xs text-c-on-bg/50">
											{app.kind === 'metadata_document' ? app.client_host : app.redirect_host}
										</p>
									</div>
								</div>
								<p class="w-[22%] px-4 py-3.5 {app.access === 'write' ? 'text-c-secondary' : ''}">
									{app.access === 'write'
										? $LL.Account.ConnectedApps.Access.WriteTitle()
										: $LL.Account.ConnectedApps.Access.ReadTitle()}
								</p>
								<p class="w-[22%] px-4 py-3.5 text-c-on-bg/50">
									{dateFormatter.format(new Date(app.created_at))}
								</p>
								<p class="w-[22%] px-4 py-3.5 text-c-on-bg/50">
									{app.last_used_at
										? getRelativeDate({ date: app.last_used_at, locale: $locale })
										: $LL.Account.APIKeys.KeyTable.LastUsedNeverDescription()}
								</p>
							</div>
							<div class="flex items-center justify-center px-1">
								<IconButton
									name={$LL.Account.Apps.AppModal.Delete.RevokeAccessButton()}
									onClick={() => (appToRevoke = app)}
								>
									<IconTrashcan
										class="h-6 w-6 text-c-on-bg/75 transition group-hover/iconbutton:text-c-primary"
									/>
								</IconButton>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</AccountPageCard>
</div>

{#if appToRevoke}
	<ModalWrapper>
		<div
			use:clickoutside={{
				callback: () => ($revokeMutation?.isPending ? null : closeModal())
			}}
			class="my-auto max-w-full"
		>
			<div
				class="w-full max-w-lg rounded-xl bg-c-bg p-5 shadow-2xl shadow-c-shadow/[var(--o-shadow-stronger)] ring-2
				ring-c-bg-secondary md:p-6"
			>
				<div class="flex w-full flex-row flex-wrap items-center gap-3">
					<h1 class="-mt-1 text-xl font-bold text-c-danger">
						{$LL.Account.Apps.AppModal.Delete.Title()}
					</h1>
					<div
						class="-mt-1 flex max-w-full items-center justify-start gap-1.5 rounded-md bg-c-danger/15
						px-2.5 py-1 text-sm font-medium text-c-danger"
					>
						<IconRobot class="-ml-0.5 h-4 w-4 flex-shrink-0" />
						<p class="min-w-0 flex-shrink overflow-hidden overflow-ellipsis">
							{appToRevoke.client_name}
						</p>
					</div>
				</div>
				<p class="mt-3 leading-relaxed text-c-on-bg/75">
					{$LL.Account.ConnectedApps.RevokeParagraph({ name: appToRevoke.client_name })}
				</p>
				{#if $revokeMutation?.isError}
					<div class="mt-4 flex w-full justify-center">
						<ErrorChip size="sm" error={$LL.Error.SomethingWentWrong()} />
					</div>
				{/if}
				<form
					class="min-w-0 flex-1"
					on:submit|preventDefault={() => {
						if (appToRevoke) $revokeMutation?.mutate({ id: appToRevoke.id });
					}}
				>
					<div class="mt-6 flex w-full flex-wrap items-stretch justify-end gap-2">
						<Button
							disabled={$revokeMutation?.isPending}
							onClick={closeModal}
							size="sm"
							type="bg-secondary"
							buttonType="button"
						>
							{$LL.Shared.CancelButton()}
						</Button>
						<Button
							withSpinner
							loading={$revokeMutation?.isPending}
							size="sm"
							type="danger"
							buttonType="submit"
						>
							{$LL.Account.Apps.AppModal.Delete.RevokeAccessButton()}
						</Button>
					</div>
				</form>
			</div>
			<div class="pointer-events-none h-[5vh] w-full" />
		</div>
	</ModalWrapper>
{/if}
