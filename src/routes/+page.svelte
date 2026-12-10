<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<div class="card w-full max-w-sm bg-base-100 shadow">
	<div class="card-body items-center text-center">
		<p>You're logged in as <span class="font-semibold">{data.email}</span></p>
		<form method="post" action="?/logout" use:enhance class="mt-2 card-actions">
			<button class="btn btn-outline">Log out</button>
		</form>
	</div>
</div>
