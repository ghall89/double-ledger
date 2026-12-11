<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		x: number;
		y: number;
		onclose: () => void;
		children: Snippet;
	};

	let { x, y, onclose, children }: Props = $props();

	let element = $state<HTMLElement>();
	let width = $state(0);
	let height = $state(0);
	let viewportWidth = $state(0);
	let viewportHeight = $state(0);

	const left = $derived(Math.max(4, Math.min(x, viewportWidth - width - 4)));
	const top = $derived(Math.max(4, Math.min(y, viewportHeight - height - 4)));

	$effect(() => {
		element?.querySelector<HTMLElement>('button, a')?.focus();
	});

	const onpointerdown = (event: PointerEvent) => {
		if (!element?.contains(event.target as Node)) onclose();
	};

	const onkeydown = (event: KeyboardEvent) => {
		if (event.key === 'Escape') onclose();
	};
</script>

<svelte:window
	bind:innerWidth={viewportWidth}
	bind:innerHeight={viewportHeight}
	{onpointerdown}
	{onkeydown}
	onresize={onclose}
	onscrollcapture={onclose}
	onblur={onclose}
/>

<ul
	bind:this={element}
	bind:clientWidth={width}
	bind:clientHeight={height}
	role="menu"
	class="menu fixed z-50 w-40 rounded-box bg-base-100 shadow-lg"
	style:left="{left}px"
	style:top="{top}px"
	oncontextmenu={(event) => event.preventDefault()}
>
	{@render children()}
</ul>
