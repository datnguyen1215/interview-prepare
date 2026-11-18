<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import CheckRow from '#lib/CheckRow.svelte';
	import Studio from '#lib/Studio.svelte';
	import { useDevices } from '#lib/devices.svelte.js';
	import { startRecording, transcribeRecording, uploadRecording } from '#lib/media.js';
	import { clock } from '#lib/transcript.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const devices = useDevices();

	let phase = $state<'setup' | 'recording' | 'saving'>('setup');
	let status = $state('');
	let startedAt = 0;
	let elapsed = $state(0);
	let session: ReturnType<typeof startRecording> | undefined;

	const log = (...args: unknown[]) => console.log('[recording]', ...args);
	const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

	$effect(() => {
		if (phase !== 'recording') return;
		const timer = setInterval(() => (elapsed = Math.floor((Date.now() - startedAt) / 1000)), 500);
		return () => clearInterval(timer);
	});

	function start() {
		const { screen, camera, mic, system } = devices;
		log('start clicked', { ready: devices.ready, shared: !!screen });
		if (!screen || !camera || !mic || !system) return;
		status = '';
		try {
			session = startRecording({ screen, camera, mic, system });
		} catch (e) {
			console.error('[recording] start failed', e);
			status = `Error: ${message(e)}`;
			return;
		}
		screen.getVideoTracks()[0].onended = () => stop('screen share ended by browser');
		startedAt = Date.now();
		elapsed = 0;
		phase = 'recording';
		log('recording started');
	}

	async function stop(reason: string) {
		if (phase !== 'recording' || !session) return log('stop ignored', { reason, phase });
		phase = 'saving';
		const duration = Math.floor((Date.now() - startedAt) / 1000);
		log('stop', { reason, duration });
		let name: string | undefined;
		try {
			name = await uploadRecording(await session.stop(), 'recording', duration);
			log('saved', { name });
		} catch (e) {
			console.error('[recording] save failed', e);
			status = `Error: ${message(e)}`;
		}
		session = undefined;
		devices.releaseScreen();
		await invalidateAll();
		phase = 'setup';
		log('back to setup', { recordings: data.recordings.length });
		if (name) await transcript(name);
	}

	async function transcript(name: string) {
		status = 'Transcribing...';
		try {
			await transcribeRecording(name);
			status = '';
			log('transcript saved', { name });
		} catch (e) {
			console.error('[recording] transcribe failed', e);
			status = `Error: ${message(e)}`;
		}
		await invalidateAll();
	}
</script>

<svelte:head><title>Screen recorder</title></svelte:head>

<Studio screen={devices.screen} camera={devices.camera} recordings={data.recordings}>
	{#if phase === 'setup'}
		<CheckRow check={devices.checks.camera} />
		<CheckRow check={devices.checks.microphone} />
		<CheckRow check={devices.checks.system} />
		<CheckRow check={devices.checks.screen} />
		{#if !devices.screen}
			<button class="btn" onclick={devices.share}>Share screen</button>
		{/if}
		<button class="recbtn" onclick={start} disabled={!devices.ready || !devices.screen}>● Start recording</button>
	{:else}
		<span class="timer">{clock(elapsed)}</span>
		<button class="recbtn" onclick={() => stop('Stop clicked')} disabled={phase === 'saving'}>■ Stop</button>
	{/if}
	{#if phase === 'saving' || status}
		<small class="status">{phase === 'saving' ? 'Saving...' : status}</small>
	{/if}
</Studio>

<style>
	.timer {
		font-variant-numeric: tabular-nums;
		font-size: 24px;
		text-align: center;
	}
</style>
