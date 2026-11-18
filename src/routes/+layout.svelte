<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

<style>
	:global(:root) {
		--bg: #0c0c0d;
		--panel: #16161a;
		--fg: #f4f4f5;
		--muted: #a1a1aa;
		--line: #27272a;
		--accent: #60a5fa;
		--good: #4ade80;
		--bad: #f87171;
	}
	:global(*) {
		box-sizing: border-box;
	}
	:global(html, body) {
		background: var(--bg);
		color: var(--fg);
		margin: 0;
		font-family: system-ui, sans-serif;
	}
	:global(:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
