/*
 * Offline regression coverage for Google Search AI Mode. The optional private
 * snapshot is parsed inertly by the same harness as the ChatGPT tests.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { startBrowser, cleanupProfile, extractFixture } from './chatgpt-provider.test.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scriptPaths = [
  'src/shared/namespace.js', 'src/shared/constants.js', 'src/shared/default-settings.js',
  'src/shared/sanitize.js', 'src/shared/text-converter.js', 'src/shared/post-process.js',
  'src/shared/export-engine.js', 'src/providers/provider-registry.js',
  'src/providers/gemini-provider.js', 'src/providers/gemini-google-provider.js'
];
const url = 'https://www.google.com/search?udm=50&q=fixture';

async function main() {
  const scripts = (await Promise.all(scriptPaths.map(file => readFile(path.join(repoRoot, file), 'utf8')))).join('\n');
  const context = vm.createContext({ URL });
  vm.runInContext(scripts, context);
  const root = context.ChatExportAi;
  const provider = root.providers.findProviderForUrl(url);
  assert.equal(provider.id, 'gemini-google');
  assert.equal(root.providers.findProviderForUrl('https://gemini.google.com/app').id, 'gemini');
  for (const invalid of ['http://www.google.com/search?q=x', 'https://www.google.com/searching?q=x',
    'https://www.google.com/maps', 'https://www.google.com.evil.invalid/search?q=x', 'https://google.com/search?q=x']) {
    assert.equal(provider.matchesUrl(invalid), false, invalid);
  }
  assert.equal(root.defaults.mergeSettings({ showHeaderExportButtonGemini: false }).showHeaderExportButtonGeminiGoogle, true);
  assert.equal(root.defaults.mergeSettings({ showHeaderExportButton: false }).showHeaderExportButtonGeminiGoogle, false);
  assert.equal(root.defaults.mergeSettings({ showHeaderExportButtonGeminiGoogle: false }).showHeaderExportButtonGemini, true);
  console.log('PASS separate URL matching and independent integration defaults');

  const { client, browser, profile } = await startBrowser();
  try {
    const html = await readFile(path.join(repoRoot, 'tests/fixtures/gemini-google.html'), 'utf8');
    const result = await extractFixture(client, html, url, scripts);
    assert.deepEqual(result.roles, ['human', 'assistant', 'human', 'assistant']);
    assert.equal(result.status.messageCount, 4);
    assert.equal(result.isChatPage, true);
    assert.equal(result.chatName, 'Visible Google chat name');
    assert.equal(result.title, 'Initial question - Google Search');
    assert.equal(result.anchorLabel, 'AI Mode history');
    assert.equal(new Set(result.ids).size, 4);
    assert.ok(result.html[0].includes('First question<br>Second line'));
    assert.ok(result.html[1].includes('<h2>Answer heading</h2>'));
    for (const fragment of ['<strong>one</strong>', '<li>First item</li>', 'const answer = 42;', '<td>42</td>',
      'Useful unknown element text.', 'café', '🙂']) assert.ok(result.html[1].includes(fragment), fragment);
    assert.ok(result.txt.includes('<Human>') && result.txt.includes('<Gemini Google>'));
    assert.ok(!result.txt.includes('(Gemini Google)'));
    assert.ok(result.txt.includes('(Attached: [Notes.txt], [Report.pdf])'));
    assert.ok(!/NOISE|ACCESSIBILITY|example\.com|\[SVG:/.test(result.txt + result.exportHtml));
    assert.equal(result.metadata.find(item => item.label === 'Chat URL').value, url);
    console.log('PASS ordered prompts outside turns, attachments, rich content, metadata, cleanup and top-row anchor');

    const references = await extractFixture(client, html, url, scripts, { showAssistantWebReferences: true });
    assert.ok(references.html[1].includes('href="https://example.com/article"'));
    assert.deepEqual(references.references[1].map(item => item.url), ['https://example.com/article', 'https://example.com/source']);
    const noFiles = await extractFixture(client, html, url, scripts, { showUserAttachmentNames: false });
    assert.ok(!noFiles.txt.includes('Notes.txt') && !noFiles.txt.includes('Report.pdf'));
    const empty = await extractFixture(client, '<html><body><main><h1>Ordinary search results</h1></main></body></html>', url, scripts);
    assert.equal(empty.isChatPage, false);
    assert.deepEqual(empty.roles, []);
    console.log('PASS web-reference and attachment toggles; ordinary searches remain inactive');

    const hydrated = await extractFixture(client, html, url, scripts, {}, `(() => {
      const main = document.querySelector('[role="main"]');
      main.style.cssText = 'height:1000px;width:800px;overflow:auto';
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'height:5000px';
      const children = Array.from(main.children);
      wrapper.append(...children.slice(2));
      main.replaceChildren(wrapper);
      const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
      const measurements = globalThis.fixtureHydration = { mounted: false, writes: [] };
      Object.defineProperty(main, 'scrollTop', {
        get() { return descriptor.get.call(this); },
        set(top) {
          measurements.writes.push(top);
          descriptor.set.call(this, top);
          if (top >= 1700 && !measurements.mounted) {
            wrapper.prepend(...children.slice(0, 2));
            measurements.mounted = true;
          }
        }
      });
      const timeout = window.setTimeout.bind(window);
      window.setTimeout = (callback, delay, ...args) => timeout(callback, Math.min(delay, 5), ...args);
    })()`, { hydrateVirtualized: true, maxHydrationMs: 5000 });
    assert.deepEqual(hydrated.roles, result.roles);
    assert.equal(hydrated.hydration.mounted, true);
    assert.ok(hydrated.hydration.writes.at(-1) >= 4000);
    console.log('PASS history loading recovers earlier turns and finishes at the bottom');

    if (process.env.GEMINI_GOOGLE_SNAPSHOT_PATH) {
      const snapshotHtml = await readFile(process.env.GEMINI_GOOGLE_SNAPSHOT_PATH, 'utf8');
      const snapshot = await extractFixture(client, snapshotHtml, process.env.GEMINI_GOOGLE_SNAPSHOT_URL || url, scripts);
      const answers = (snapshotHtml.match(/data-container-id="main-col"/g) || []).length;
      assert.ok(answers > 0);
      assert.deepEqual(snapshot.roles, Array.from({ length: answers }, () => ['human', 'assistant']).flat());
      assert.ok(snapshot.text.every(text => text.trim()));
      assert.ok(!/Las respuestas de la IA pueden contener errores|Copiado en el portapapeles|\[SVG:/.test(snapshot.txt));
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
