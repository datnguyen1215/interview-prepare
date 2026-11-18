<script lang="ts">
	import type { Snippet } from 'svelte';
	import { preview } from './Call.svelte';
	import Library from './Library.svelte';
	import type { Recording } from './server/recordings.js';

	let {
		screen,
		camera,
		recordings,
		children
	}: { screen?: MediaStream; camera?: MediaStream; recordings: Recording[]; children: Snippet } = $props();
</script>

<main class="studio">
	<div class="screen">
		{#if screen}
			<video use:preview={screen} autoplay muted></video>
		{/if}
		<video class:pip={!!screen} use:preview={camera} autoplay muted></video>
	</div>
	<aside class="side">
		{@render children()}
	</aside>
	<Library {recordings} />
</main>

<style>
	.studio {
		max-width: 1100px;
		margin: 0 auto;
		padding: 20px 16px;
		display: grid;
		grid-template-columns: 1fr 280px;
		gap: 16px;
		align-items: start;
	}
	.screen {
		aspect-ratio: 16 / 9;
		border-radius: 8px;
		overflow: hidden;
		background: linear-gradient(135deg, #1e293b, #0f172a);
		border: 1px solid var(--line);
		position: relative;
		container-type: inline-size;
	}
	.screen video {
		width: 100%;
		height: 100%;
		object-fit: contain;
		display: block;
	}
	/* Mirrors composite() in media.ts: camera at 1/4 width, 16px inset on a 1920 frame. */
	.screen .pip {
		position: absolute;
		width: 25%;
		height: auto;
		right: calc(100cqw * 16 / 1920);
		bottom: calc(100cqw * 16 / 1920);
	}
	.side {
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: 10px;
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.side :global(.recbtn) {
		min-height: 48px;
		border-radius: 8px;
		border: 0;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		background: var(--bad);
		color: var(--bg);
	}
	.side :global(.recbtn:hover) {
		filter: brightness(1.1);
	}
	.side :global(.recbtn:disabled) {
		background: var(--line);
		color: var(--muted);
		cursor: not-allowed;
	}
	.side :global(.btn) {
		min-height: 44px;
		padding: 0 16px;
		border-radius: 8px;
		border: 1px solid var(--line);
		background: var(--panel);
		color: var(--fg);
		font: inherit;
		cursor: pointer;
	}
	.side :global(.btn:hover) {
		border-color: var(--accent);
	}
	.side :global(.status) {
		color: var(--muted);
		font-size: 12px;
	}
	@media (max-width: 760px) {
		.studio {
			grid-template-columns: 1fr;
		}
	}
</style>
