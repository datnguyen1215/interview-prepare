<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import Call, { api } from '#lib/Call.svelte';
	import CheckRow from '#lib/CheckRow.svelte';
	import Studio from '#lib/Studio.svelte';
	import { useDevices } from '#lib/devices.svelte.js';
	import { startRecording } from '#lib/media.js';
	import type { Plan } from '#lib/server/interviewer.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const devices = useDevices();

	let phase = $state<'setup' | 'preparing' | 'call' | 'saving'>('setup');
	let status = $state('');
	let jobPost = $state('');
	let plan = $state.raw<Plan>();
	let startedAt = $state(0);
	let session = $state.raw<ReturnType<typeof startRecording>>();

	const log = (...args: unknown[]) => console.log('[interview]', ...args);

	async function saved() {
		log('call saved, back to setup');
		devices.releaseScreen();
		await invalidateAll();
		phase = 'setup';
		log('library reloaded', { recordings: data.recordings.length });
	}

	function fail(message: string) {
		console.error('[interview] start failed:', message);
		status = `Error: ${message}`;
		phase = 'setup';
	}

	async function start() {
		const { camera, mic, system, screen } = devices;
		log('start clicked', { jobPostChars: jobPost.length });
		if (!camera || !mic || !system || !screen) return;
		status = '';
		phase = 'preparing';
		try {
			const t0 = performance.now();
			log('requesting plan');
			plan = await api<Plan>('/api/interview/plan', { jobPost });
			log('plan ready', { ms: Math.round(performance.now() - t0), role: plan.role, questions: plan.questions.length });
			session = startRecording({ screen, camera, mic, system });
		} catch (e) {
			log('screen share kept for retry');
			return fail(e instanceof Error ? e.message : String(e));
		}
		startedAt = Date.now();
		phase = 'call';
		log('call started', { recording: !!session });
	}
</script>

<svelte:head><title>Mock interview</title></svelte:head>

{#if phase === 'call' && plan && devices.screen && session && devices.camera && devices.mic}
	<main class="stage">
		<Call {plan} screen={devices.screen} camera={devices.camera} mic={devices.mic} recording={session} {startedAt} onsaved={saved} />
	</main>
{:else}
	<Studio screen={devices.screen} camera={devices.camera} recordings={data.recordings}>
		<CheckRow check={devices.checks.camera} />
		<CheckRow check={devices.checks.microphone} />
		<CheckRow check={devices.checks.system} />
		<CheckRow check={devices.checks.screen} />
		{#if !devices.screen}
			<button class="btn" onclick={devices.share}>Share screen</button>
		{/if}
		<textarea
			rows="10"
			bind:value={jobPost}
			placeholder="Paste the job post"
			aria-label="Job post"
			disabled={phase === 'preparing'}
		></textarea>
		<button class="recbtn" onclick={start} disabled={!devices.ready || !devices.screen || !jobPost.trim() || phase === 'preparing'}>
			{phase === 'preparing' ? 'Preparing questions...' : '● Start interview'}
		</button>
		{#if status}
			<small class="status">{status}</small>
		{/if}
	</Studio>
{/if}

<style>
	/* Width capped so the 16:9 call plus the 40px padding fits the viewport height. */
	.stage {
		padding: 20px;
		max-width: calc((100vh - 40px) * 16 / 9 + 40px);
		margin: 0 auto;
	}
	textarea {
		background: var(--bg);
		color: var(--fg);
		border: 1px solid var(--line);
		border-radius: 6px;
		padding: 10px;
		width: 100%;
		font: inherit;
	}
</style>
