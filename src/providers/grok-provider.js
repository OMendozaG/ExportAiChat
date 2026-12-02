/*
 * Grok provider adapter.
 * Current layouts expose semantic message markers; older layouts use response-*
 * containers and alignment classes. Keep both DOM variants local to this adapter.
 */
(() => {
  const root = globalThis.ChatExportAi;
  const { ROLES } = root.constants;

  const HOSTNAME = "grok.com";
  const MESSAGE_SELECTOR = '[data-testid="user-message"], [data-testid="assistant-message"]';
  const TURN_SELECTOR = `div[id^="response-"], ${MESSAGE_SELECTOR}`;
  const THINKING_SECONDS_REGEX = /(\d+(?:\.\d+)?)\s*(?:seconds?|secs?|s|segundos?|seg)\b/i;
  const THINKING_DURATION_LABEL_REGEX = /(?:thought|thinking|reasoning|pensado|pensando|pensamiento|razonando|razonamiento)(?:\s*(?:for|durante))?\s+([0-9hms.: ]+)/i;
  const SHARE_LABEL_REGEX = /\b(?:share|compartir)\b/i;

  function normalizeText(value) {
    const rawValue = String(value || "").replace(/\s+/g, " ").trim();
    return rawValue.normalize ? rawValue.normalize("NFC") : rawValue;
  }

  function hostnameFromUrl(url) {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch (_error) {
      return "";
    }
  }

  function matchesUrl(url) {
    return hostnameFromUrl(url) === HOSTNAME;
  }

  function isVisibleElement(element) {
    return Boolean(element && element.getClientRects && element.getClientRects().length);
  }

  function extractWindowTitle() {
    const rawTitle = normalizeText(document.title || document.querySelector("title")?.textContent);

    if (!rawTitle) {
      return "";
    }

    const cleanedTitle = rawTitle
      .replace(/\s*[-|·•]\s*grok$/i, "")
      .replace(/^grok\s*[-|·•]\s*/i, "")
      .trim();

    if (!cleanedTitle || /^grok$/i.test(cleanedTitle)) {
      return "";
    }

    return cleanedTitle;
  }

  function extractChatName() {
    // The visible conversation name can differ from the browser tab title.
    return normalizeText(document.querySelector('[data-testid="conversation-title-trigger"]')?.textContent)
      || extractWindowTitle() || "Grok Chat";
  }

  function extractModelName() {
    // Grok mode/model controls are highly dynamic. Keep this conservative for now.
    return "";
  }

  function isChatPage() {
    return readTurnNodes().some((node) => classifyTurnRole(node) !== ROLES.UNKNOWN);
  }

  function readTurnNodes() {
    // Modern message markers are nested inside response-* rows. Select each
    // turn once, while also supporting messages rendered without a response ID.
    return Array.from(document.querySelectorAll(TURN_SELECTOR))
      .filter((node) => !node.parentElement?.closest(TURN_SELECTOR));
  }

  function getConversationScrollContainer(probeNode) {
    // Prefer Grok's explicit viewport over generic overflow heuristics.
    const transcript = probeNode?.closest('[data-testid="chat-transcript-scroller"]');
    if (transcript) {
      return transcript;
    }

    let current = probeNode?.parentElement || null;

    while (current) {
      const style = window.getComputedStyle(current);
      const overflowY = String(style.overflowY || "").toLowerCase();
      const canScroll = (overflowY.includes("auto") || overflowY.includes("scroll") || overflowY.includes("overlay"))
        && current.scrollHeight > current.clientHeight + 60;

      if (canScroll) {
        return current;
      }

      current = current.parentElement;
    }

    const scrollingRoot = document.scrollingElement || document.documentElement;
    return scrollingRoot instanceof HTMLElement ? scrollingRoot : null;
  }

  function scrollTopOf(container) {
    return Number(container?.scrollTop || 0);
  }

  function scrollLeftOf(container) {
    return Number(container?.scrollLeft || 0);
  }

  function scrollHeightOf(container) {
    return Number(container?.scrollHeight || 0);
  }

  function clientHeightOf(container) {
    return Number(container?.clientHeight || window.innerHeight || 0);
  }

  function setScrollTop(container, value) {
    if (!container) {
      return;
    }

    container.scrollTop = Number(value || 0);
  }

  function isDocumentScrollContainer(container) {
    const root = document.scrollingElement || document.documentElement;
    return container === root || container === document.documentElement || container === document.body;
  }

  function setScrollPosition(container, top, left) {
    if (!container) {
      return;
    }

    const safeTop = Number(top || 0);
    const safeLeft = Number(left || 0);

    if (isDocumentScrollContainer(container)) {
      window.scrollTo(safeLeft, safeTop);
      const root = document.scrollingElement || document.documentElement;
      if (root) {
        root.scrollTop = safeTop;
        root.scrollLeft = safeLeft;
      }
      if (document.body) {
        document.body.scrollTop = safeTop;
        document.body.scrollLeft = safeLeft;
      }
      return;
    }

    container.scrollTop = safeTop;
    container.scrollLeft = safeLeft;
  }

  function scrollToTopAnimated(container) {
    if (!container) {
      return;
    }

    const safeLeft = scrollLeftOf(container);

    try {
      if (isDocumentScrollContainer(container)) {
        window.scrollTo({
          top: 0,
          left: safeLeft,
          behavior: "smooth"
        });
        return;
      }

      if (typeof container.scrollTo === "function") {
        container.scrollTo({
          top: 0,
          left: safeLeft,
          behavior: "smooth"
        });
        return;
      }
    } catch (_error) {
      // Fall back to immediate positioning for hosts that reject smooth scroll.
    }

    setScrollPosition(container, 0, safeLeft);
  }

  function scrollToPositionAnimated(container, top, left) {
    if (!container) {
      return;
    }

    const safeTop = Math.max(0, Number(top || 0));
    const safeLeft = Number(left || 0);

    try {
      if (isDocumentScrollContainer(container)) {
        window.scrollTo({
          top: safeTop,
          left: safeLeft,
          behavior: "smooth"
        });
        return;
      }

      if (typeof container.scrollTo === "function") {
        container.scrollTo({
          top: safeTop,
          left: safeLeft,
          behavior: "smooth"
        });
        return;
      }
    } catch (_error) {
      // Fall back to immediate positioning for hosts that reject smooth scroll.
    }

    setScrollPosition(container, safeTop, safeLeft);
  }

  function waitForRender(ms = 84) {
    return new Promise((resolve) => {
      window.setTimeout(() => {
        window.requestAnimationFrame(() => resolve());
      }, ms);
    });
  }

  async function runRequestedHydrationCycle(scrollContainer, hydrationBudgetExceeded, onCollect, topReachThreshold = 2) {
    // Overlap viewports so short turns cannot fall between two mounted windows.
    const sweepStepPx = Math.max(1, Math.min(1700, Math.floor(clientHeightOf(scrollContainer) * 0.8) || 1700));
    const stepWaitMs = 500;
    const postSweepWaitMs = 2000;
    const postTopWaitMs = 2000;
    const retryTopWaitMs = 1000;
    const retryBottomWaitMs = 1000;
    const bottomReachThreshold = 2;
    const horizontal = scrollLeftOf(scrollContainer);
    const maxSweepIterations = 1600;
    const getBottomTop = () => Math.max(0, scrollHeightOf(scrollContainer) - clientHeightOf(scrollContainer));

    // 1) Move to top:0.
    setScrollPosition(scrollContainer, 0, horizontal);
    onCollect();
    await waitForRender(stepWaitMs);
    onCollect();

    // 2) Sweep down in overlapping steps with 0.5s between steps.
    let iterations = 0;
    while (!hydrationBudgetExceeded() && iterations < maxSweepIterations) {
      const bottomTop = getBottomTop();
      const currentTop = scrollTopOf(scrollContainer);
      if (currentTop >= bottomTop - bottomReachThreshold) {
        break;
      }

      const nextTop = Math.min(bottomTop, currentTop + sweepStepPx);
      if (nextTop <= currentTop) {
        break;
      }
      setScrollPosition(scrollContainer, nextTop, horizontal);
      onCollect();
      await waitForRender(stepWaitMs);
      onCollect();
      iterations += 1;
    }

    // 3) Hold 2 seconds.
    await waitForRender(postSweepWaitMs);
    onCollect();

    // 4) Move to top:0 without animation and hold 2 seconds.
    setScrollPosition(scrollContainer, 0, horizontal);
    onCollect();
    await waitForRender(postTopWaitMs);
    onCollect();

    // 5) If not at top yet, keep forcing top every 1 second.
    while (!hydrationBudgetExceeded() && scrollTopOf(scrollContainer) > topReachThreshold) {
      setScrollPosition(scrollContainer, 0, horizontal);
      onCollect();
      await waitForRender(retryTopWaitMs);
      onCollect();
    }

    if (scrollTopOf(scrollContainer) > topReachThreshold) {
      return false;
    }

    // 6) Move to bottom and keep forcing it every 1 second until it sticks.
    setScrollPosition(scrollContainer, getBottomTop(), horizontal);
    onCollect();
    await waitForRender(retryBottomWaitMs);
    onCollect();

    while (!hydrationBudgetExceeded()) {
      const bottomTop = getBottomTop();
      if (scrollTopOf(scrollContainer) >= bottomTop - bottomReachThreshold) {
        return true;
      }

      setScrollPosition(scrollContainer, bottomTop, horizontal);
      onCollect();
      await waitForRender(retryBottomWaitMs);
      onCollect();
    }

    return false;
  }

  async function runWithHydratedMessageNodes(options, worker) {
    const readNodes = readTurnNodes;
    let messageNodes = readNodes();

    if (!messageNodes.length && options?.hydrateVirtualized !== false) {
      await waitForRender(140);
      messageNodes = readNodes();
    }

    if (options?.hydrateVirtualized === false || !messageNodes.length) {
      return worker(messageNodes);
    }

    const scrollContainer = getConversationScrollContainer(messageNodes[0]);
    if (!scrollContainer) {
      return worker(messageNodes);
    }

    const requestedBudgetMs = Number(options?.maxHydrationMs);
    const maxHydrationMs = Number.isFinite(requestedBudgetMs)
      ? Math.max(1200, Math.round(requestedBudgetMs))
      : 120000;
    const hydrationStartedAt = Date.now();
    const hydrationBudgetExceeded = () => (Date.now() - hydrationStartedAt) >= maxHydrationMs;
    const collected = new Map();
    const anonymousKeys = new WeakMap();
    let nextAnonymousKey = 0;
    const collect = () => {
      messageNodes = readNodes();
      for (const node of messageNodes) {
        const role = classifyTurnRole(node);
        if (role === ROLES.UNKNOWN) continue;

        const planeRow = node.closest('[data-plane-row]');
        const messageNode = node.matches(MESSAGE_SELECTOR) ? node : node.querySelector(MESSAGE_SELECTOR);
        // A plane row can be recycled for another turn. Use its current message
        // key, never its element identity or text (repeated prompts are valid).
        const stableKey = planeRow?.getAttribute("data-plane-row") || node.id
          || messageNode?.getAttribute("aria-labelledby");
        if (!stableKey && !anonymousKeys.has(node)) {
          anonymousKeys.set(node, `anonymous-${nextAnonymousKey++}`);
        }
        const key = stableKey || anonymousKeys.get(node);
        // Grok absolutely positions rows with translateY. Retain that logical
        // order even when the initial viewport is at the end of the chat.
        const offset = planeRow?.style.transform.match(/translateY\(\s*(-?[\d.]+)px\s*\)/);
        const viewportTop = isDocumentScrollContainer(scrollContainer) ? 0 : scrollContainer.getBoundingClientRect().top;
        const order = offset ? Number(offset[1]) : node.getBoundingClientRect().top - viewportTop + scrollTopOf(scrollContainer);
        const existing = collected.get(key);
        const weight = node.textContent.length + node.querySelectorAll("img, video, audio").length;
        collected.set(key, {
          order,
          sequence: existing?.sequence ?? collected.size,
          weight: Math.max(weight, existing?.weight || 0),
          // Clone while mounted: keeping live nodes loses content if Grok reuses
          // or unmounts them. Avoid replacing a full message with a placeholder.
          node: !existing || weight >= existing.weight ? node.cloneNode(true) : existing.node
        });
      }
    };
    collect();
    const topReachThreshold = 2;
    const reachedPositions = await runRequestedHydrationCycle(
      scrollContainer,
      hydrationBudgetExceeded,
      collect,
      topReachThreshold
    );
    if (!reachedPositions) {
      throw new Error("HYDRATION_TOP_REACH_FAILED: Grok hydration did not finish top/bottom stabilization within timeout.");
    }

    collect();
    messageNodes = Array.from(collected.values())
      .sort((left, right) => left.order - right.order || left.sequence - right.sequence)
      .map((entry) => entry.node);
    return worker(messageNodes);
  }

  function dedupeByLabelAndUrl(items) {
    const seen = new Set();
    const unique = [];

    for (const item of items) {
      const key = `${normalizeText(item?.label)}::${normalizeText(item?.url)}`.toLowerCase();
      if (!key || seen.has(key)) {
        continue;
      }

      seen.add(key);
      unique.push(item);
    }

    return unique;
  }

  function isLikelyAttachmentLabel(label) {
    return /\.[a-z0-9]{2,8}(?:\b|$)/i.test(String(label || ""));
  }

  function isLikelyAttachmentHref(href) {
    return /\/files?\//i.test(String(href || "")) || /download/i.test(String(href || ""));
  }

  function extractUserAttachments(turnNode) {
    const attachmentNodes = Array.from(turnNode.querySelectorAll("figure + span.truncate"));

    const items = attachmentNodes.map((labelNode) => {
      const label = normalizeText(labelNode.textContent);

      if (!label || !isLikelyAttachmentLabel(label)) {
        return null;
      }

      return {
        kind: "attachment",
        label,
        url: ""
      };
    }).filter(Boolean);

    return dedupeByLabelAndUrl(items);
  }

  function extractAssistantReferences(turnNode, contentRoot) {
    const anchors = Array.from((contentRoot || turnNode).querySelectorAll("a[href]"));

    const items = anchors.map((anchor) => {
      const href = normalizeText(anchor.getAttribute("href"));
      const label = normalizeText(anchor.getAttribute("aria-label") || anchor.getAttribute("title") || anchor.textContent);

      if (!href && !label) {
        return null;
      }

      return {
        kind: isLikelyAttachmentHref(href) || isLikelyAttachmentLabel(label) ? "attachment" : "url",
        label,
        url: href || ""
      };
    }).filter(Boolean);

    return dedupeByLabelAndUrl(items);
  }

  function extractThinkingLabel(turnNode) {
    const thinkingContainer = turnNode.querySelector(".thinking-container");

    if (!thinkingContainer) {
      return "";
    }

    const explicitLabel = normalizeText(thinkingContainer.querySelector("button span:last-child")?.textContent);
    if (explicitLabel) {
      return explicitLabel;
    }

    return normalizeText(thinkingContainer.textContent);
  }

  function buildThinkingMessage(turnNode, settings, messageId) {
    // Keep extraction available when either reasoning text or thinking time is enabled.
    if (!settings.includeThinking && !settings.includeThinkingDuration) {
      return null;
    }

    const thinkingLabel = extractThinkingLabel(turnNode);
    if (!thinkingLabel) {
      return null;
    }

    const secondsMatch = thinkingLabel.match(THINKING_SECONDS_REGEX);
    const durationMatch = thinkingLabel.match(THINKING_DURATION_LABEL_REGEX);

    return {
      id: `${messageId}-thinking`,
      role: ROLES.ASSISTANT,
      safeHtml: `<p>${root.sanitize.escapeHtml(thinkingLabel)}</p>`,
      hasMedia: false,
      isThinking: true,
      thinkingSeconds: secondsMatch ? secondsMatch[1] : null,
      thinkingLabel,
      thinkingDurationLabel: durationMatch ? normalizeText(durationMatch[1]) : ""
    };
  }

  function pickContentRoot(turnNode, role) {
    const messageNode = turnNode.matches(MESSAGE_SELECTOR)
      ? turnNode : turnNode.querySelector(MESSAGE_SELECTOR) || turnNode;
    const selector = role === ROLES.HUMAN
      ? '[data-bubble-text], .message-bubble'
      : '[data-response-markdown], [data-streamdown-chat-markdown], .response-content-markdown, .message-bubble';
    const candidates = Array.from(messageNode.querySelectorAll(selector));
    const contentNodes = candidates.filter((node) => !candidates.some((other) => other !== node && other.contains(node)));
    const contentRoot = document.createElement("div");

    // Restrict extraction to message bodies. The article also contains hidden
    // speaker headings, reasoning controls, toolbars and follow-up suggestions.
    for (const node of contentNodes.length ? contentNodes : [messageNode]) {
      contentRoot.append(node.cloneNode(true));
    }
    contentRoot.querySelectorAll([
      '[data-no-copy]', '[data-testid="conversation-trace-slot"]', '.thinking-container',
      '[data-testid="user-message-actions"]', '[data-testid="response-footer-actions"]',
      '[data-pdf-exclude="true"]', '[role="toolbar"]', 'button'
    ].join(", ")).forEach((node) => node.remove());

    // Grok displays raw newlines in user bubbles through CSS. Make them explicit
    // so the shared sanitizer preserves the same lines in HTML/PDF/MHT as TXT.
    contentRoot.querySelectorAll('[data-bubble-text]').forEach((bubble) => {
      const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      while (walker.nextNode()) {
        textNodes.push(walker.currentNode);
      }
      for (const textNode of textNodes) {
        const lines = textNode.textContent.split(/\r?\n/);
        if (lines.length < 2) {
          continue;
        }
        const fragment = document.createDocumentFragment();
        lines.forEach((line, index) => {
          if (index) fragment.append(document.createElement("br"));
          fragment.append(document.createTextNode(line));
        });
        textNode.replaceWith(fragment);
      }
    });
    return contentRoot;
  }

  function classifyTurnRole(turnNode) {
    // data-testid survives the generated grok-* class names in the new UI,
    // including project conversations addressed through ?chat= rather than /c/.
    const messageNode = turnNode.matches(MESSAGE_SELECTOR) ? turnNode : turnNode.querySelector(MESSAGE_SELECTOR);
    if (messageNode) {
      return messageNode.getAttribute("data-testid") === "user-message" ? ROLES.HUMAN : ROLES.ASSISTANT;
    }

    if (turnNode.classList.contains("items-end")) {
      return ROLES.HUMAN;
    }

    if (turnNode.classList.contains("items-start")) {
      return ROLES.ASSISTANT;
    }

    if (turnNode.querySelector(".thinking-container")) {
      return ROLES.ASSISTANT;
    }

    return ROLES.UNKNOWN;
  }

  async function extractConversation(settings, options = {}) {
    const shouldExtractAssistantReferences = Boolean(
      settings.showAssistantUserAttachmentReferences
      || settings.showAssistantGeneratedAttachmentReferences
      || settings.showAssistantWebReferences
      || settings.showAssistantReferences
    );

    return runWithHydratedMessageNodes(
      options,
      (turnNodes) => {
        const messages = [];

        for (let index = 0; index < turnNodes.length; index += 1) {
          const turnNode = turnNodes[index];
          const messageId = `grok-${index + 1}`;
          const role = classifyTurnRole(turnNode);

          if (role === ROLES.UNKNOWN) {
            continue;
          }

          const contentRoot = pickContentRoot(turnNode, role);
          const sanitized = root.sanitize.sanitizeMessageNode(contentRoot, {
            mediaHandling: settings.mediaHandling
          });
          const textContent = normalizeText((sanitized.safeHtml || "").replace(/<[^>]*>/g, " "));

          if (role === ROLES.ASSISTANT) {
            const thinkingMessage = buildThinkingMessage(turnNode, settings, messageId);
            if (thinkingMessage) {
              messages.push(thinkingMessage);
            }

            const references = shouldExtractAssistantReferences
              ? extractAssistantReferences(turnNode, contentRoot)
              : [];

            if (!textContent && !sanitized.hasMedia && !references.length) {
              continue;
            }

            messages.push({
              id: messageId,
              role: ROLES.ASSISTANT,
              safeHtml: sanitized.safeHtml,
              hasMedia: sanitized.hasMedia,
              attachments: [],
              references
            });

            continue;
          }

          const attachments = settings.showUserAttachmentNames ? extractUserAttachments(turnNode) : [];

          if (!textContent && !sanitized.hasMedia && !attachments.length) {
            continue;
          }

          messages.push({
            id: messageId,
            role: ROLES.HUMAN,
            safeHtml: sanitized.safeHtml,
            hasMedia: sanitized.hasMedia,
            attachments,
            references: []
          });
        }

        const chatName = extractChatName();

        return {
          providerId: "grok",
          sourceUrl: location.href,
          folderName: "",
          chatName,
          title: extractWindowTitle() || chatName,
          modelName: extractModelName(),
          messages
        };
      }
    );
  }

  function getLiveStatus() {
    const turnNodes = readTurnNodes();
    const conversationTurns = turnNodes.filter((turnNode) => classifyTurnRole(turnNode) !== ROLES.UNKNOWN);

    return {
      isChatPage: isChatPage(),
      messageCount: conversationTurns.length
    };
  }

  function findInlineActionAnchor() {
    const buildAnchor = (candidate) => {
      const header = candidate.closest("header");
      let referenceNode = candidate;
      // Icon actions can have narrow wrappers. Insert in their nearest
      // non-wrapping horizontal row and use the icon only as a style reference.
      while (referenceNode.parentElement) {
        const container = referenceNode.parentElement;
        const style = window.getComputedStyle(container);
        if ((style.display === "flex" || style.display === "inline-flex")
          && !style.flexDirection.startsWith("column") && style.flexWrap === "nowrap") {
          return { container, referenceNode, styleReferenceNode: candidate, preferBefore: true };
        }
        if (!header || container === header) break;
        referenceNode = container;
      }
      return { container: candidate.parentElement, referenceNode: candidate, styleReferenceNode: candidate, preferBefore: true };
    };

    // Project headers now expose an actions menu instead of a visible Share
    // button. This stable hook is independent of the UI language and CSS hashes.
    const conversationActions = document.querySelector('header [data-testid="conversation-actions-trigger"]');
    if (isVisibleElement(conversationActions)) {
      return buildAnchor(conversationActions);
    }

    const candidates = Array.from(document.querySelectorAll("header button, header [role='button'], button[aria-label], main button"));

    for (const candidate of candidates) {
      if (!isVisibleElement(candidate)) {
        continue;
      }

      const label = normalizeText(candidate.getAttribute("aria-label") || candidate.textContent);
      if (!label || !SHARE_LABEL_REGEX.test(label)) {
        continue;
      }

      const rect = candidate.getBoundingClientRect();
      if (rect.top > 240 || rect.width <= 0 || candidate.closest(TURN_SELECTOR)) {
        continue;
      }

      return buildAnchor(candidate);
    }

    return null;
  }

  root.providers.registerProvider({
    id: "grok",
    displayName: "Grok",
    matchesUrl,
    isChatPage,
    extractConversation,
    getLiveStatus,
    findInlineActionAnchor
  });
})();
