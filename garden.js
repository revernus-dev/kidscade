/* Versioned avatar bootstrap. Keep this filename for older lobby templates. */
(() => {
  'use strict';

  let version = 'dev';
  try {
    const src = document.currentScript?.src || '';
    version = new URL(src, document.baseURI).searchParams.get('v') || 'dev';
  } catch (_) {}

  const withVersion = path => path + '?v=' + encodeURIComponent(version);
  const writeScript = path => document.write('<scr' + 'ipt src="' + withVersion(path) + '"></scr' + 'ipt>');

  writeScript('app/features/avatar/avatar-v4-runtime.js');
  writeScript('avatar-integration.js');
  writeScript('avatar-preview-boot-fix.js');
})();
