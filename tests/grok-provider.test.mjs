/*
 * Grok DOM regression coverage. Optional private HTML snapshots stay local and
 * inert: the shared browser harness strips scripts and blocks network requests.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startBrowser, cleanupProfile, extractFixture } from './chatgpt-provider.test.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scriptPaths = [
  'src/shared/namespace.js', 'src/shared/constants.js', 'src/shared/default-settings.js',
  'src/shared/sanitize.js', 'src/shared/text-converter.js', 'src/shared/post-process.js',
  'src/shared/export-engine.js', 'src/providers/provider-registry.js', 'src/providers/grok-provider.js'
];
const projectUrl = 'https://grok.com/project/test-project?chat=test-chat';

async function main() {
  const scripts = (await Promise.all(scriptPaths.map(file => readFile(path.join(repoRoot, file), 'utf8')))).join('\n');
  const { client, browser, profile } = await startBrowser();
  try {
    const html = await readFile(path.join(repoRoot, 'tests/fixtures/grok-current.html'), 'utf8');
    const current = await extractFixture(client, html, projectUrl, scripts);
    assert.deepEqual(current.roles, ['human', 'assistant', 'human', 'assistant']);
    assert.equal(current.status.messageCount, 4);
    assert.equal(current.isChatPage, true);
    assert.equal(current.chatName, 'Visible chat name');
    assert.equal(current.title, 'Browser title');
    assert.equal(current.anchorLabel, 'Conversation actions');
    assert.equal(new Set(current.ids).size, 4);
    assert.ok(current.html[0].includes('First question<br>Second line'));
    for (const fragment of ['<h2>Answer heading</h2>', '<strong>answer</strong>', '<li>First item</li>',
      'const answer = 42;', '<td>42</td>', 'Useful unknown element text.', 'café', '🙂']) {
      assert.ok(current.html[1].includes(fragment), fragment);
    }
    assert.ok(current.txt.includes('<Human>') && current.txt.includes('<Grok>'));
    assert.ok(!current.txt.includes('(Grok)'));
    assert.ok(!/NOISE/.test(current.txt + current.exportHtml + current.pdfHtml));
    assert.equal(current.metadata.find(item => item.label === 'Chat URL').value, projectUrl);
    console.log('PASS current project layout: ordered messages, formatting, metadata, cleanup and icon header anchor');

    const standalone = await extractFixture(client, html, 'https://grok.com/c/test-chat', scripts, {}, `
      document.querySelectorAll('[id^="response-"]').forEach(node => node.removeAttribute('id'));
    `);
    assert.deepEqual(standalone.roles, current.roles);
    assert.equal(standalone.status.messageCount, 4);
    assert.equal(standalone.isChatPage, true);
    const empty = await extractFixture(client, '<div id="response-placeholder">PAGE_NOISE</div>', projectUrl, scripts);
    assert.equal(empty.isChatPage, false);
    assert.deepEqual(empty.roles, []);
    console.log('PASS message markers without response IDs; unknown placeholders remain inactive');

    const legacyHtml = `<title>Legacy chat - Grok</title>
      <header style="display:flex;flex-flow:row nowrap"><button aria-label="Share">Share</button></header>
      <div id="response-1" class="items-end"><div class="message-bubble">Legacy question</div>
        <figure></figure><span class="truncate">Notes.txt</span></div>
      <div id="response-2" class="items-start"><div class="thinking-container"><button><span>Thought for 2 seconds</span></button></div>
        <div class="response-content-markdown"><p>Legacy answer</p></div></div>`;
    const legacy = await extractFixture(client, legacyHtml, 'https://grok.com/c/legacy', scripts);
    assert.deepEqual(legacy.roles, ['human', 'assistant']);
    assert.equal(legacy.chatName, 'Legacy chat');
    assert.equal(legacy.anchorLabel, 'Share');
    assert.ok(legacy.txt.includes('(Attached: [Notes.txt])'));
    assert.ok(!legacy.txt.includes('Thought for'));
    const thinking = await extractFixture(client, legacyHtml, projectUrl, scripts,
      { includeThinkingDuration: true });
    assert.deepEqual(thinking.roles, ['human', 'assistant', 'assistant']);
    assert.match(thinking.txt, /Thought: 2\s*s/);
    console.log('PASS legacy alignment, file chips, title, share action and optional thinking duration');

    const hydrated = await extractFixture(client, html, projectUrl, scripts, {}, `(() => {
      const scroller = document.querySelector('[data-testid="chat-transcript-scroller"]');
      scroller.style.cssText = 'height:1000px;width:800px;overflow:auto';
      const wrapper = document.createElement('div');
      wrapper.style.height = '5000px';
      const turns = Array.from(scroller.children);
      wrapper.append(...turns.slice(2));
      scroller.replaceChildren(wrapper);
      const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
      const measurements = globalThis.fixtureHydration = { mounted: false, writes: [] };
      Object.defineProperty(scroller, 'scrollTop', {
        get() { return descriptor.get.call(this); },
        set(top) {
          measurements.writes.push(top);
          descriptor.set.call(this, top);
          if (top >= 1700 && !measurements.mounted) {
            wrapper.prepend(...turns.slice(0, 2));
            measurements.mounted = true;
          }
        }
      });
      const timeout = window.setTimeout.bind(window);
      window.setTimeout = (callback, delay, ...args) => timeout(callback, Math.min(delay, 5), ...args);
    })()`, { hydrateVirtualized: true, maxHydrationMs: 5000 });
    assert.deepEqual(hydrated.roles, current.roles);
    assert.equal(hydrated.hydration.mounted, true);
    assert.ok(hydrated.hydration.writes.at(-1) >= 4000);
    console.log('PASS history loading uses the transcript scroller and finishes at the bottom');

    // Unlike lazy loading, Grok's plane renderer removes offscreen messages.
    // Start at the end and recycle the same row elements as the viewport moves.
    const virtualized = await extractFixture(client, html, projectUrl, scripts, {}, `(() => {
      const scroller = document.querySelector('[data-testid="chat-transcript-scroller"]');
      scroller.style.cssText = 'height:500px;width:800px;overflow:auto;position:relative';
      scroller.dataset.transcriptRenderer = 'plane';
      const canvas = document.createElement('div');
      canvas.style.cssText = 'height:6000px;position:relative';
      const rows = Array.from({ length: 4 }, () => {
        const row = document.createElement('div');
        row.style.cssText = 'position:absolute;top:0;width:100%';
        canvas.append(row);
        return row;
      });
      scroller.replaceChildren(canvas);
      const measurements = globalThis.fixtureHydration = { writes: [], visited: [] };
      const render = () => {
        const section = Math.min(2, Math.floor(scroller.scrollTop / 2000));
        if (!measurements.visited.includes(section)) measurements.visited.push(section);
        rows.forEach((row, slot) => {
          const index = section * 4 + slot;
          row.dataset.planeRow = 'gateway:virtual-' + index;
          row.style.transform = 'translateY(' + (index * 500) + 'px)';
          const role = index % 2 ? 'assistant' : 'user';
          // Repeated prompts must remain separate; identity comes from the row.
          const content = role === 'user'
            ? '<span data-bubble-text>Repeated question</span>'
            : '<div data-response-markdown><p>Answer ' + index + '</p></div>';
          row.innerHTML = '<div id="response-virtual-' + index + '"><div data-testid="' + role + '-message">' + content + '</div></div>';
        });
      };
      const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
      Object.defineProperty(scroller, 'scrollTop', {
        get() { return descriptor.get.call(this); },
        set(top) {
          descriptor.set.call(this, top);
          measurements.writes.push(top);
          render();
        }
      });
      scroller.scrollTop = 5500;
      render();
      const timeout = window.setTimeout.bind(window);
      window.setTimeout = (callback, delay, ...args) => timeout(callback, Math.min(delay, 5), ...args);
    })()`, { hydrateVirtualized: true, maxHydrationMs: 5000 });
    assert.deepEqual(virtualized.roles, Array.from({ length: 6 }, () => ['human', 'assistant']).flat());
    assert.equal(new Set(virtualized.ids).size, 12);
    assert.deepEqual(virtualized.text, Array.from({ length: 12 }, (_, index) => index % 2 ? 'Answer ' + index : 'Repeated question'));
    assert.ok(virtualized.hydration.visited.includes(0) && virtualized.hydration.visited.includes(1) && virtualized.hydration.visited.includes(2));
    assert.equal(virtualized.hydration.writes.at(-1), 5500);
    console.log('PASS virtual history keeps all 12 messages in order despite unmounting and recycled rows');

    if (process.env.GROK_SNAPSHOT_PATH) {
      const snapshotHtml = await readFile(process.env.GROK_SNAPSHOT_PATH, 'utf8');
      const snapshot = await extractFixture(client, snapshotHtml, process.env.GROK_SNAPSHOT_URL || projectUrl, scripts);
      const expectedRoles = Array.from(snapshotHtml.matchAll(/data-testid="(user|assistant)-message"/g),
        match => match[1] === 'user' ? 'human' : 'assistant');
      assert.ok(expectedRoles.length > 0);
      assert.deepEqual(snapshot.roles, expectedRoles);
      assert.equal(snapshot.status.messageCount, expectedRoles.length);
      assert.ok(snapshot.text.every(text => text.trim()));
      assert.ok(snapshot.anchorLabel);
      assert.ok(!snapshot.html.some(value => /data-no-copy|conversation-trace-slot|response-footer-actions/.test(value)));
      console.log(`PASS private snapshot: ${snapshot.roles.length} ordered messages; contents omitted`);
    }
  } finally {
    await client.send('Browser.close').catch(() => {});
    client.close();
    if (browser.exitCode === null) {
      await Promise.race([
        new Promise(resolve => browser.once('exit', resolve)),
        new Promise(resolve => setTimeout(() => { browser.kill(); resolve(); }, 3000))
      ]);
    }
    await cleanupProfile(profile);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
