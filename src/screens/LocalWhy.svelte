<script lang="ts">
  import { APP_NAME } from '../appname';
</script>

<!-- What the folder on this computer is for (LF-1): the same words in the offer and in Settings. -->
<p>Best when the team's folder is on a network drive. What is only this computer's is kept here, so the app needn't
  wait on the drive for it. For now that is your settings and shortcuts; copies of the scripts you open come next, and
  they are what make opening faster. Nothing in it is shared with the team.</p>
<p class="help">Make an empty folder, such as {APP_NAME} in Documents. Not one that OneDrive or another tool syncs.</p>

<style>
  p { margin: 0; font-size: 14px; line-height: 1.5; color: var(--muted); }
  p + p { margin-top: 8px; }
</style>
