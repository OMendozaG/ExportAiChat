/*
 * Google Search AI Mode is a separate provider from gemini.google.com.
 * Its prompts can sit outside data-scope-id="turn", so read both message
 * markers in document order rather than assuming every turn contains a pair.
 */
(() => {
  const root = globalThis.ChatExportAi;
  const { ROLES } = root.constants;
  const MAIN_SELECTOR = '[role="main"][data-xid="Lr04i"]';
  const HUMAN_SELECTOR = '.sUKAcb';
  const AI_SELECTOR = '[data-subtree="aimc"] [data-container-id="main-col"]';

  function normalizeText(value) {
    return String(value || "").replace(/\s+/g, " ").trim().normalize("NFC");
  }

  function matchesUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && url.hostname === "www.google.com"
        && url.pathname === "/search";
    } catch (_error) {
      return false;
    }
  }

  function readMessageNodes() {
    const main = document.querySelector(MAIN_SELECTOR);
    if (!main) return [];
    // A single selector list preserves interleaved prompts and answers.
    return Array.from(main.querySelectorAll(`${HUMAN_SELECTOR}, ${AI_SELECTOR}`));
  }

  function isChatPage() {
    // Ordinary Google results and AI Overviews do not expose these chat hooks.
    return matchesUrl(location.href) && readMessageNodes().length > 0;
  }

  function extractChatName() {
    // The selected history row holds Google's conversation name. The browser
    // title instead contains the search query; keep these as separate fields.
    const selected = document.querySelector('.cp7uzb [data-thread-id], [data-thread-id][aria-selected="true"]');
    const name = normalizeText(selected?.querySelector('.tEJJ1d')?.textContent || selected?.textContent);
    if (name) return name;
    const firstPrompt = readMessageNodes().find(node => node.matches(HUMAN_SELECTOR));
    return normalizeText(firstPrompt?.querySelector('[jsname="y5v2y"]')?.textContent || firstPrompt?.textContent)
      || "Google AI Mode Chat";
  }

  function extractAttachments(node) {
    const container = node.closest('.AdmSkc');
    const seen = new Set();
    return Array.from(container?.querySelectorAll('.HAzzKb .PQHXJe') || []).flatMap(chip => {
      const label = normalizeText(chip.textContent);
      if (!label || seen.has(label)) return [];
      seen.add(label);
      return [{ kind: "attachment", label, url: "" }];
    });
  }

  function cleanAssistantNode(node, settings) {
    const content = node.cloneNode(true);
    // These hooks identify source panels, action toolbars, query previews and
    // Google's disclaimer. They are page chrome, not part of the answer.
    content.querySelectorAll('[data-ignore-copy], [data-xid="Gd7Hsc"], .alk4p, [role="button"], [role="dialog"], svg')
      .forEach(element => element.remove());
    content.querySelectorAll('[role="heading"]').forEach(heading => {
      const level = Math.min(6, Math.max(2, Number(heading.getAttribute('aria-level')) || 3));
      const replacement = document.createElement(`h${level}`);
      replacement.append(...Array.from(heading.childNodes));
      heading.replaceWith(replacement);
    });
    // Preserve prose inside ordinary links when web references are disabled.
    // When enabled, resolve relative citation URLs against the conversation.
    content.querySelectorAll('a[href]').forEach(anchor => {
      if (!settings.showAssistantWebReferences) {
        anchor.replaceWith(...Array.from(anchor.childNodes));
      } else {
        try { anchor.setAttribute('href', new URL(anchor.getAttribute('href'), location.href).href); }
        catch (_error) { anchor.removeAttribute('href'); }
      }
    });
    return content;
  }

  function extractReferences(node, settings) {
    if (!settings.showAssistantWebReferences) return [];
    const answer = node.closest('[data-subtree="aimc"]');
    const seen = new Set();
    // Source cards live outside the answer body. Only their article links are
    // references; sharing dialogs and unrelated search results are excluded.
    const links = [...node.querySelectorAll('a[href]'), ...Array.from(answer?.querySelectorAll('.N6Axvb a[href]') || [])];
    return links.flatMap(anchor => {
      let url;
      try { url = new URL(anchor.getAttribute('href'), location.href); } catch (_error) { return []; }
      if (!['https:', 'http:'].includes(url.protocol) || seen.has(url.href)) return [];
      seen.add(url.href);
      return [{ kind: "url", label: normalizeText(anchor.textContent || anchor.getAttribute('aria-label')), url: url.href }];
    });
  }

  function getScrollContainer(node) {
    for (let container = node?.parentElement; container; container = container.parentElement) {
      if (/(auto|scroll|overlay)/.test(window.getComputedStyle(container).overflowY)
        && container.scrollHeight > container.clientHeight + 60) return container;
    }
    return document.scrollingElement || document.documentElement;
  }

  function waitForRender(ms) {
    return new Promise(resolve => window.setTimeout(() => window.requestAnimationFrame(resolve), ms));
  }

  async function hydrateMessages(options) {
    const nodes = readMessageNodes();
    if (!nodes.length || options.hydrateVirtualized === false) return;
    const container = getScrollContainer(nodes[0]);
    const requestedBudget = Number(options.maxHydrationMs);
    const budget = Number.isFinite(requestedBudget) ? Math.max(1200, requestedBudget) : 120000;
    const started = Date.now();
    const bottom = () => Math.max(0, container.scrollHeight - container.clientHeight);
    const expired = () => Date.now() - started >= budget;
    const setTop = value => { container.scrollTop = value; };
    // Match the existing providers' history-loading cycle before taking one
    // snapshot for all requested export formats.
    setTop(0);
    while (!expired() && container.scrollTop < bottom() - 2) {
      setTop(Math.min(bottom(), container.scrollTop + 1700));
      await waitForRender(500);
    }
    await waitForRender(2000);
    setTop(0);
    await waitForRender(2000);
    while (!expired() && container.scrollTop > 2) {
      setTop(0);
      await waitForRender(1000);
    }
    if (container.scrollTop > 2 || expired()) {
      throw new Error('HYDRATION_TOP_REACH_FAILED: Google AI Mode history loading timed out.');
    }
    do {
      setTop(bottom());
      await waitForRender(1000);
    } while (!expired() && container.scrollTop < bottom() - 2);
    if (container.scrollTop < bottom() - 2) {
      throw new Error('HYDRATION_TOP_REACH_FAILED: Google AI Mode could not stabilize at the bottom.');
    }
  }

  async function extractConversation(settings, options = {}) {
    await hydrateMessages(options);
    const messages = readMessageNodes().flatMap((node, index) => {
      const human = node.matches(HUMAN_SELECTOR);
      const attachments = human && settings.showUserAttachmentNames ? extractAttachments(node) : [];
      let content;
      if (human) {
        // Query previews are decorative buttons. Read the query span itself,
        // preserving literal newlines without exporting preview icons.
        const query = node.querySelector('[jsname="y5v2y"]') || node.querySelector('.VndcI') || node;
        const clone = query.cloneNode(true);
        clone.querySelectorAll('[role="button"], button, svg').forEach(element => element.remove());
        content = document.createElement('div');
        content.innerHTML = `<p>${root.sanitize.escapeHtml(clone.textContent || '').replace(/\r\n?/g, '\n').replace(/\n/g, '<br>')}</p>`;
      } else {
        content = cleanAssistantNode(node, settings);
      }
      const sanitized = root.sanitize.sanitizeMessageNode(content, { mediaHandling: settings.mediaHandling });
      const references = human ? [] : extractReferences(node, settings);
      if (!sanitized.safeHtml.trim() && !attachments.length && !references.length) return [];
      return [{
        id: `gemini-google-${human ? 'user' : 'assistant'}-${index + 1}`,
        role: human ? ROLES.HUMAN : ROLES.ASSISTANT,
        safeHtml: sanitized.safeHtml,
        hasMedia: sanitized.hasMedia,
        attachments,
        references
      }];
    });
    return {
      providerId: 'gemini-google', sourceUrl: location.href,
      chatName: extractChatName(), title: normalizeText(document.title),
      folderName: '', modelName: '', messages
    };
  }

  function getLiveStatus() {
    return { isChatPage: isChatPage(), messageCount: readMessageNodes().length };
  }

  function findInlineActionAnchor() {
    if (!isChatPage()) return null;
    // Google has no conversation-level Share in this layout. Its top action
    // row contains history and new search; place Export To... in that row.
    const rows = Array.from(document.querySelectorAll('.KCMqmc'));
    for (const container of rows) {
      const referenceNode = container.querySelector('a[role="button"], button');
      if (referenceNode?.getClientRects().length) {
        return { container, referenceNode, preferBefore: true };
      }
    }
    return null;
  }

  root.providers.registerProvider({
    id: 'gemini-google', displayName: 'Gemini Google', matchesUrl,
    isChatPage, extractConversation, getLiveStatus, findInlineActionAnchor
  });
})();
