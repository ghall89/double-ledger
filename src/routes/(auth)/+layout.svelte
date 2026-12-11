<script lang="ts">
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<main class="flex min-h-screen items-center justify-center bg-base-200 p-4">
	{@render children()}
</main>
