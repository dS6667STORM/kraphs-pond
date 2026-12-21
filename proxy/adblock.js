'use strict';
// Karph's Pond does not block ads or trackers. This module stays only so the rest of the
// engine can ask "is this blocked?" (never) and work out a page's base domain.

function baseDomain(host) {
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  const last = parts[parts.length - 1];
  const second = parts[parts.length - 2];
  // co.uk, com.au, ...
  const n = last.length === 2 && second.length <= 3 ? 3 : 2;
  return parts.slice(-n).join('.');
}

module.exports = {
  start: () => {},
  isBlocked: () => false,
  css: () => '',
  optionalLists: () => [],
  loadLists: () => {},
  saveCustom: () => {},
  readCustom: () => '',
  baseDomain,
  info: () => ({ enabled: false, lists: [], networkRules: 0, cosmeticRules: 0 }),
};
