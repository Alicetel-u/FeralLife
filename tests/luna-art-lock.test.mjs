import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { EVENT_ART, EVENT_EXPRESSIONS, LUNA_DIALOGUE_NEUTRAL_ART } from '../src/character-art.js';
import { eventStageHTML } from '../src/event-stage.js';

// Approved Luna illustration (Git blob SHA). Changing it requires an intentional
// art approval and a deliberate update of this test, not a silent replacement.
const approvedPath = 'assets/events/hostess.png';
const approvedBlob = 'e078448bba0d59a783659f3eea0b7f6b74c5af24';
const compact = new Set(['neutral','happy','surprised']);
const portraitName = emotion => `hostess-${emotion}.${compact.has(emotion)?'compact.webp':'png'}`;
const expressions = ['neutral', 'happy', 'angry', 'sad', 'surprised', 'shy', 'tired'];

test('Luna keeps approved neutral art and uses explicit expressive portraits for other moods', () => {
  assert.equal(EVENT_ART.hostess, 'assets/events/luna-cel/hostess-full.png');
  assert.equal(EVENT_EXPRESSIONS.hostess.neutral, EVENT_ART.hostess);
  assert.equal(LUNA_DIALOGUE_NEUTRAL_ART, 'assets/events/luna-cel/'+portraitName('neutral'));
  for (const emotion of expressions.filter(e => e !== 'neutral')) {
    assert.equal(EVENT_EXPRESSIONS.hostess[emotion], `assets/events/luna-cel/${portraitName(emotion)}`, emotion);
  }
});

test('the original Luna image bytes cannot silently be replaced', async () => {
  const bytes = await readFile(new URL('../' + approvedPath, import.meta.url));
  const sha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(sha, approvedBlob, 'Luna art changed: approve the replacement before updating this baseline');
});

test('Luna dialogue uses consistent bust framing for neutral and expressive portraits', () => {
  const event = {
    id: 1, cast: ['hostess'], rooms: [102],
    lines: [{ speaker: 'hostess', emotion: 'neutral', text: 'こんにちは！' }],
  };
  const html = eventStageHTML(event, [], 0);
  assert.match(html, /data-character="hostess"/);
  assert.match(html, /src="assets\/events\/luna-cel\/hostess-neutral\.compact\.webp"/);
  assert.match(html, /expression-art/);
  assert.doesNotMatch(html, /fullbody-art/);
  for (const emotion of expressions.filter(e => e !== 'neutral')) {
    const scene = eventStageHTML({...event, lines:[{speaker:'hostess',emotion,text:'こんにちは！'}]},[],1);
    assert.match(scene, new RegExp(`luna-cel/${portraitName(emotion).replaceAll(".", "\\.")}`));
    assert.match(scene, /expression-art/);
  }
});
