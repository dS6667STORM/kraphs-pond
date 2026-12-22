'use strict';
// Blocks listed words, including l33t spellings, repeated letters and s p a c e d letters.
const BASE = 'fuck fucker fucking shit bullshit bitch cunt dick pussy asshole bastard whore slut porn sex rape kys nigger nigga faggot fag retard';
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', '$': 's', '!': 'i' };
const squash = (w) => w.replace(/(.)\1+/g, '$1');

function createFilter(extra = '') {
  const words = `${BASE} ${extra.replace(/,/g, ' ')}`.toLowerCase().split(/\s+/).filter(Boolean);
  // A word written with its doubled letters is compared as is; stretched ones must be longer.
  const exact = new Set(words), squashed = new Map(words.map((w) => [squash(w), w.length]));
  const hit = (w) => exact.has(w) || (squashed.has(squash(w)) && w.length >= squashed.get(squash(w)));
  return (text) => {
    const plain = String(text).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
    const tokens = plain.replace(/[013457@$!](?=[a-z])|(?<=[a-z])[013457@$!]/g, (c) => LEET[c]).split(/[^a-z]+/).filter(Boolean);
    let run = '';
    for (const t of [...tokens, '..']) {
      if (t.length === 1) { run += t; continue; }
      if ((run && hit(run)) || hit(t)) return true;
      run = '';
    }
    return false;
  };
}
module.exports = { createFilter };
