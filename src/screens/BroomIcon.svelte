<script lang="ts">
  // The broom (AS-3, broom C of the mock-up, the user's pick): a fan head with two bristles, and sweep lines. Drawn in
  // the text's colour, readable from 16 px.
  let { size = 18 }: { size?: number } = $props();
</script>

<svg class="broom" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
  <path d="M21 3 15 9" />
  <path d="M13.2 7.6 16.4 10.8 14.2 13 11 9.8z" />
  <path d="M11 9.8 14.2 13 Q12.5 18.5 9.6 21.4 Q4.5 21 2.6 14.4 Q6 13 11 9.8z" />
  <path d="M8.2 14.8 5.2 18" /><path d="M10.8 16 8 19.6" />
  <path d="M16 18h4" /><path d="M17 21.5h4.5" />
</svg>

<style>
  .broom { flex: none; vertical-align: -3px; }
</style>
