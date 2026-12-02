/* TXT headers must keep speaker boundaries even when a chat starts with AI. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const context = vm.createContext({});
for (const file of ['namespace.js', 'constants.js', 'default-settings.js', 'export-engine.js']) {
  vm.runInContext(await readFile(new URL('../src/shared/' + file, import.meta.url), 'utf8'), context);
}
const root = context.ChatExportAi;
const human = { role: 'human', speakerLabel: 'Human', text: 'My question' };
const assistant = { role: 'assistant', speakerLabel: 'Grok', text: 'Previous answer' };
function exportText(messages, overrides = {}) {
  return root.exporters.toChatText({ messages, metadata: [],
    settings: { ...root.defaults.settings, ...overrides } });
}

assert.ok(exportText([human, assistant]).startsWith('<Human>:\n\n\tMy question'));
assert.ok(exportText([human], { txtTrimStartFirstHumanHeader: false }).startsWith('\n\n<Human>:'));
const assistantFirst = exportText([assistant, human, assistant, human]);
assert.ok(assistantFirst.includes('Previous answer\n\n<Human>:\n\n\tMy question'));
assert.equal((assistantFirst.match(/answer\n\n<Human>:/g) || []).length, 2);
assert.ok(exportText([assistant, human], { messageSeparator: '\n---\n' })
  .includes('Previous answer\n---\n\n\n<Human>:'));
assert.ok(exportText([assistant, human], { txtHumanMessageHeaderTemplate: '\n<HumanName>:\n' })
  .includes('Previous answer\nHuman:\n\tMy question'));
console.log('PASS TXT speaker boundaries, leading Human trim, custom separators and header templates');
