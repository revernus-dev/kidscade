// Keep the historical campaign module and all of its storage unchanged.
if (new URLSearchParams(location.search).get('mode') === 'survival') {
  await import('./survival-ui.mjs');
} else {
  await import('./game.js');
}
