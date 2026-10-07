/*
 * Options page controller.
 * Handles loading, editing and saving persistent settings.
 */
(() => {
  const root = globalThis.ChatExportAi;
  const { AI_NAME_MODE, EXPORT_FORMATS } = root.constants;
  const { MAX_EXPORT_TIMEOUT_SECONDS } = root.constants;
  const EXPORT_BUTTON_ORDER_DEFAULT = [
    EXPORT_FORMATS.MULTI,
    EXPORT_FORMATS.PDF,
    EXPORT_FORMATS.MHT,
    EXPORT_FORMATS.HTML,
    EXPORT_FORMATS.TXT
  ];
  const EXPORT_BUTTON_LABELS = {
    [EXPORT_FORMATS.MULTI]: "Multi",
    [EXPORT_FORMATS.PDF]: ".PDF",
    [EXPORT_FORMATS.MHT]: ".MHT",
    [EXPORT_FORMATS.HTML]: ".HTML",
    [EXPORT_FORMATS.TXT]: ".TXT"
  };
  const CHATNAME_PROVIDER_OPTIONS = [
    "ChatGPT",
    "Claude",
    "Gemini",
    "Gemini Google",
    "DeepSeek",
    "Grok",
    "Unknown"
  ];

  const form = document.getElementById("settingsForm");
  const statusNode = document.getElementById("status");
  const resetButton = document.getElementById("resetButton");

  const humanNameInput = document.getElementById("humanName");
  const aiCustomNameInput = document.getElementById("aiCustomName");
  const textFormattingSelect = document.getElementById("textFormatting");
  const quoteDividerStyleSelect = document.getElementById("quoteDividerStyle");
  const multilineFormatSelect = document.getElementById("multilineFormat");
  const txtApplyMultilineOnFirstLineCheckbox = document.getElementById("txtApplyMultilineOnFirstLine");
  const htmlPdfAiBorderColorInput = document.getElementById("htmlPdfAiBorderColor");
  const htmlPdfHumanBorderColorInput = document.getElementById("htmlPdfHumanBorderColor");
  const messageSeparatorTextarea = document.getElementById("messageSeparator");
  const txtHumanMessageHeaderTemplateTextarea = document.getElementById("txtHumanMessageHeaderTemplate");
  const txtTrimStartFirstHumanHeaderCheckbox = document.getElementById("txtTrimStartFirstHumanHeader");
  const txtAiMessageHeaderTemplateTextarea = document.getElementById("txtAiMessageHeaderTemplate");
  const appThemeSelect = document.getElementById("appTheme");
  const autoFileNameCheckbox = document.getElementById("autoFileName");
  const fileNameTemplateInput = document.getElementById("fileNameTemplate");
  const invalidFileNameReplacementInput = document.getElementById("invalidFileNameReplacement");
  const customDownloadFolderInput = document.getElementById("customDownloadFolder");
  const autosaveConflictActionSelect = document.getElementById("autosaveConflictAction");
  const mediaHandlingSelect = document.getElementById("mediaHandling");
  const companionMhtOnMediaCheckbox = document.getElementById("companionMhtOnMedia");
  const includeExportTitleCheckbox = document.getElementById("includeExportTitle");
  const metadataEnabledCheckbox = document.getElementById("metadataEnabled");
  const metadataExportedAtCheckbox = document.getElementById("metadataExportedAt");
  const metadataDeviceUserCheckbox = document.getElementById("metadataDeviceUser");
  const metadataFolderCheckbox = document.getElementById("metadataFolder");
  const metadataTitleCheckbox = document.getElementById("metadataTitle");
  const metadataModelCheckbox = document.getElementById("metadataModel");
  const metadataUrlCheckbox = document.getElementById("metadataUrl");
  const metadataSummaryProviderCheckbox = document.getElementById("metadataSummaryProvider");
  const metadataSummaryChatNameCheckbox = document.getElementById("metadataSummaryChatName");
  const metadataSummaryMessagesCheckbox = document.getElementById("metadataSummaryMessages");
  const metadataStartTimeCheckbox = document.getElementById("metadataStartTime");
  const metadataEndTimeCheckbox = document.getElementById("metadataEndTime");
  const metadataDurationCheckbox = document.getElementById("metadataDuration");
  const includeThinkingCheckbox = document.getElementById("includeThinking");
  const includeThinkingDurationCheckbox = document.getElementById("includeThinkingDuration");
  const includeMessageTimeCheckbox = document.getElementById("includeMessageTime");
  const includeMessageIdCheckbox = document.getElementById("includeMessageId");
  const showUserAttachmentNamesCheckbox = document.getElementById("showUserAttachmentNames");
  const showAssistantUserAttachmentReferencesCheckbox = document.getElementById("showAssistantUserAttachmentReferences");
  const showAssistantGeneratedAttachmentReferencesCheckbox = document.getElementById("showAssistantGeneratedAttachmentReferences");
  const showAssistantWebReferencesCheckbox = document.getElementById("showAssistantWebReferences");
  const showHeaderExportButtonChatgptCheckbox = document.getElementById("showHeaderExportButtonChatgpt");
  const showHeaderExportButtonClaudeCheckbox = document.getElementById("showHeaderExportButtonClaude");
  const showHeaderExportButtonGeminiCheckbox = document.getElementById("showHeaderExportButtonGemini");
  const showHeaderExportButtonGeminiGoogleCheckbox = document.getElementById("showHeaderExportButtonGeminiGoogle");
  const showHeaderExportButtonDeepseekCheckbox = document.getElementById("showHeaderExportButtonDeepseek");
  const showHeaderExportButtonGrokCheckbox = document.getElementById("showHeaderExportButtonGrok");
  const exportTimeoutSecondsInput = document.getElementById("exportTimeoutSeconds");
  const showExportPdfCheckbox = document.getElementById("showExportPdf");
  const showExportMhtCheckbox = document.getElementById("showExportMht");
  const showExportHtmlCheckbox = document.getElementById("showExportHtml");
  const showExportTxtCheckbox = document.getElementById("showExportTxt");
  const showExportMultiCheckbox = document.getElementById("showExportMulti");
  const multiExportPdfCheckbox = document.getElementById("multiExportPdf");
  const multiExportMhtCheckbox = document.getElementById("multiExportMht");
  const multiExportHtmlCheckbox = document.getElementById("multiExportHtml");
  const multiExportTxtCheckbox = document.getElementById("multiExportTxt");
  const exportButtonOrderListNode = document.getElementById("exportButtonOrderList");
  const counterTotalCountInput = document.getElementById("counterTotalCount");
  const counterDayCountInput = document.getElementById("counterDayCount");
  const counterNextChatNameCountInput = document.getElementById("counterNextChatNameCount");
  const counterDayKeyNode = document.getElementById("counterDayKey");
  const counterMapBodyNode = document.getElementById("counterMapBody");
  const applyCounterValuesButton = document.getElementById("applyCounterValues");
  const resetDayCounterButton = document.getElementById("resetDayCounter");
  const resetAllCountersButton = document.getElementById("resetAllCounters");
  const clearChatNameMappingsButton = document.getElementById("clearChatNameMappings");
  const backupExportSettingsButton = document.getElementById("backupExportSettingsButton");
  const backupImportSettingsFileInput = document.getElementById("backupImportSettingsFile");
  const backupImportSettingsButton = document.getElementById("backupImportSettingsButton");
  const backupSummaryNode = document.getElementById("backupSummary");

  const aiNameModeRadios = Array.from(form.querySelectorAll('input[name="aiNameMode"]'));
  const saveModeRadios = Array.from(form.querySelectorAll('input[name="saveMode"]'));
  const tabButtons = Array.from(document.querySelectorAll(".tab-button"));
  const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));
  let autoSaveTimer = null;
  let lastCounterSummary = null;
  let lastSavedSettingsSnapshot = "";
  let exportButtonOrder = [...EXPORT_BUTTON_ORDER_DEFAULT];
  let draggedExportFormat = "";

  function isAutoSaveIgnoredTarget(target) {
    if (!(target instanceof Element)) {
      return false;
    }

    return Boolean(target.closest("[data-no-autosave]"));
  }

  function downloadJsonFile(filename, payloadText) {
    const blob = new Blob([payloadText], { type: "application/json;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);

    try {
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    }
  }

  async function refreshBackupSummary() {
    if (!backupSummaryNode || typeof root.storage?.getSettingsBackup !== "function") {
      return;
    }

    try {
      const backup = await root.storage.getSettingsBackup();
      const overrideCount = Object.keys(backup || {}).length;
      backupSummaryNode.textContent = overrideCount
        ? `Current backup would include ${overrideCount} changed setting${overrideCount === 1 ? "" : "s"}.`
        : "No changed settings yet. Export would generate an empty JSON object.";
    } catch (_error) {
      backupSummaryNode.textContent = "";
    }
  }

  async function exportSettingsBackup() {
    if (typeof root.storage?.getSettingsBackup !== "function") {
      throw new Error("Settings backup export is not available.");
    }

    const backup = await root.storage.getSettingsBackup();
    const jsonText = `${JSON.stringify(backup, null, 2)}\n`;
    downloadJsonFile("chat-export-ai-settings-backup.json", jsonText);
    const overrideCount = Object.keys(backup || {}).length;
    showStatus(`Settings backup exported (${overrideCount} override${overrideCount === 1 ? "" : "s"}).`, "success");
    await refreshBackupSummary();
  }

  async function importSettingsBackupFromFile() {
    if (typeof root.storage?.importSettingsBackup !== "function") {
      throw new Error("Settings backup import is not available.");
    }

    const file = backupImportSettingsFileInput?.files?.[0];
    if (!file) {
      throw new Error("Select a backup JSON file first.");
    }

    const rawText = await file.text();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (_error) {
      throw new Error("Invalid backup JSON file.");
    }

    const settings = await root.storage.importSettingsBackup(parsed);
    root.appTheme.applyThemeDocument(settings.appTheme);
    applySettingsToForm(settings);
    lastSavedSettingsSnapshot = JSON.stringify(readSettingsFromForm());
    if (backupImportSettingsFileInput) {
      backupImportSettingsFileInput.value = "";
    }
    await refreshBackupSummary();
    showStatus("Settings backup imported.", "success");
  }

  function showStatus(message, tone = "info") {
    statusNode.textContent = message;
    statusNode.classList.remove("status--info", "status--success", "status--error");
    const safeTone = tone === "error" || tone === "success" ? tone : "info";
    statusNode.classList.add(`status--${safeTone}`);
  }

  function escapeAttribute(value) {
    return escapeHtml(value).replace(/\n/g, " ");
  }

  function providerOptionsMarkup(currentProvider) {
    const normalizedCurrent = String(currentProvider || "").trim() || "Unknown";
    const options = new Set([...CHATNAME_PROVIDER_OPTIONS, normalizedCurrent]);

    return Array.from(options).map((option) => {
      const isSelected = option.toLowerCase() === normalizedCurrent.toLowerCase();
      return `<option value="${escapeAttribute(option)}"${isSelected ? " selected" : ""}>${escapeHtml(option)}</option>`;
    }).join("");
  }

  function getAiNameModeFromForm() {
    const checked = aiNameModeRadios.find((radio) => radio.checked);
    return checked ? checked.value : AI_NAME_MODE.PROVIDER;
  }

  function updateAiCustomFieldState() {
    const mode = getAiNameModeFromForm();
    const isCustom = mode === AI_NAME_MODE.CUSTOM;
    aiCustomNameInput.disabled = !isCustom;
  }

  function getSaveModeFromForm() {
    const checked = saveModeRadios.find((radio) => radio.checked);
    return checked ? checked.value : "autosave";
  }

  function updateFileNameFieldState() {
    const isAutomatic = autoFileNameCheckbox.checked;
    fileNameTemplateInput.disabled = false;
    fileNameTemplateInput.placeholder = isAutomatic ? "<ChatNameCount*3>. <ChatName>" : "chat";
  }

  function updateDownloadModeFieldState() {
    const mode = getSaveModeFromForm();
    const directSave = mode === "autosave" || mode === "custom";
    autosaveConflictActionSelect.disabled = !directSave;
    customDownloadFolderInput.disabled = mode !== "custom";
  }

  function updateMetadataFieldState() {
    const enabled = metadataEnabledCheckbox.checked;
    [
      metadataExportedAtCheckbox,
      metadataDeviceUserCheckbox,
      metadataFolderCheckbox,
      metadataTitleCheckbox,
      metadataModelCheckbox,
      metadataUrlCheckbox,
      metadataSummaryProviderCheckbox,
      metadataSummaryChatNameCheckbox,
      metadataSummaryMessagesCheckbox,
      metadataStartTimeCheckbox,
      metadataEndTimeCheckbox,
      metadataDurationCheckbox
    ].forEach((input) => {
      input.disabled = !enabled;
    });
  }

  function activateTab(tabId) {
    tabButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.tab === tabId);
    });

    tabPanels.forEach((panel) => {
      const isActive = panel.dataset.panel === tabId;
      panel.hidden = !isActive;
      panel.classList.toggle("is-active", isActive);
    });
  }

  function clampTimeoutSeconds(value) {
    const numericValue = Number(value);
    const safeValue = Number.isFinite(numericValue) ? numericValue : MAX_EXPORT_TIMEOUT_SECONDS;
    return Math.min(MAX_EXPORT_TIMEOUT_SECONDS, Math.max(1, Math.round(safeValue)));
  }

  function clampNonNegativeInteger(value, fallback = 0) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) {
      return Math.max(0, Math.round(fallback));
    }

    return Math.max(0, Math.round(numericValue));
  }

  function ensureAtLeastOneMultiTarget(preferredCheckbox = null) {
    const targetCheckboxes = [
      multiExportPdfCheckbox,
      multiExportMhtCheckbox,
      multiExportHtmlCheckbox,
      multiExportTxtCheckbox
    ].filter(Boolean);
    const hasAnySelected = targetCheckboxes.some((checkbox) => checkbox.checked);

    if (hasAnySelected) {
      return;
    }

    if (preferredCheckbox) {
      preferredCheckbox.checked = true;
      return;
    }

    if (multiExportTxtCheckbox) {
      multiExportTxtCheckbox.checked = true;
      return;
    }

    if (targetCheckboxes[0]) {
      targetCheckboxes[0].checked = true;
    }
  }

  function clampPositiveInteger(value, fallback = 1) {
    return Math.max(1, clampNonNegativeInteger(value, fallback));
  }

  function normalizeExportButtonOrder(value) {
    const seen = new Set();
    const normalized = [];

    if (Array.isArray(value)) {
      value.forEach((item) => {
        const format = String(item || "").trim().toLowerCase();
        if (!EXPORT_BUTTON_ORDER_DEFAULT.includes(format) || seen.has(format)) {
          return;
        }

        seen.add(format);
        normalized.push(format);
      });
    }

    EXPORT_BUTTON_ORDER_DEFAULT.forEach((format) => {
      if (!seen.has(format)) {
        seen.add(format);
        normalized.push(format);
      }
    });

    return normalized.length ? normalized : [...EXPORT_BUTTON_ORDER_DEFAULT];
  }

  function renderExportButtonOrderList() {
    if (!exportButtonOrderListNode) {
      return;
    }

    exportButtonOrderListNode.innerHTML = exportButtonOrder.map((format) => {
      const label = EXPORT_BUTTON_LABELS[format] || format.toUpperCase();
      return [
        `<li class="export-order-item" draggable="true" data-format="${escapeAttribute(format)}">`,
        "  <span class=\"export-order-handle\" aria-hidden=\"true\">::</span>",
        `  <span class="export-order-label">${escapeHtml(label)}</span>`,
        "</li>"
      ].join("\n");
    }).join("\n");
  }

  function moveExportFormat(dragFormat, targetFormat, insertAfter = false) {
    const from = exportButtonOrder.indexOf(dragFormat);
    const to = exportButtonOrder.indexOf(targetFormat);
    if (from < 0 || to < 0 || from === to) {
      return false;
    }

    const next = [...exportButtonOrder];
    next.splice(from, 1);
    const nextTargetIndex = next.indexOf(targetFormat);
    const insertIndex = insertAfter ? nextTargetIndex + 1 : nextTargetIndex;
    next.splice(insertIndex, 0, dragFormat);
    const changed = next.join("::") !== exportButtonOrder.join("::");
    if (changed) {
      exportButtonOrder = next;
    }
    return changed;
  }

  function moveExportFormatToEnd(dragFormat) {
    const from = exportButtonOrder.indexOf(dragFormat);
    if (from < 0 || from === exportButtonOrder.length - 1) {
      return false;
    }

    const next = [...exportButtonOrder];
    next.splice(from, 1);
    next.push(dragFormat);
    exportButtonOrder = next;
    return true;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function applyCounterSummary(summary) {
    if (!summary || typeof summary !== "object") {
      return;
    }

    if (
      !counterTotalCountInput
      || !counterDayCountInput
      || !counterNextChatNameCountInput
      || !counterDayKeyNode
      || !counterMapBodyNode
    ) {
      return;
    }

    lastCounterSummary = summary;
    counterTotalCountInput.value = String(clampNonNegativeInteger(summary.totalCount, 0));
    counterDayCountInput.value = String(clampNonNegativeInteger(summary.dayCount, 0));
    counterNextChatNameCountInput.value = String(clampPositiveInteger(summary.nextChatNameCount, 1));
    counterDayKeyNode.textContent = String(summary.dayKey || "-");

    const entries = Array.isArray(summary.entries) ? summary.entries : [];
    if (!entries.length) {
      counterMapBodyNode.innerHTML = "<tr><td colspan=\"4\">No mappings yet.</td></tr>";
      return;
    }

    counterMapBodyNode.innerHTML = entries.map((entry) => {
      const safeMappingKey = escapeHtml(entry.key || "");
      const safeChatNameInputValue = escapeAttribute(entry.chatName || entry.chatPath || "");
      return [
        "<tr>",
        `  <td class="counter-id-cell"><input class="counter-id-input" type="number" min="1" step="1" value="${escapeHtml(entry.count)}" data-counter-key="${safeMappingKey}" aria-label="ChatNameCount id"></td>`,
        `  <td class="counter-provider-cell"><select class="counter-provider-select" data-counter-key="${safeMappingKey}" aria-label="Provider">${providerOptionsMarkup(entry.providerName)}</select></td>`,
        `  <td class="counter-chat-cell"><input class="counter-chat-input" type="text" maxlength="220" value="${safeChatNameInputValue}" data-counter-key="${safeMappingKey}" aria-label="Chat name"></td>`,
        `  <td class="counter-action-cell"><button type="button" class="counter-inline-delete" data-counter-key="${safeMappingKey}" aria-label="Delete ChatNameCount association">Delete</button></td>`,
        "</tr>"
      ].join("");
    }).join("");
  }

  async function loadCounterSummary() {
    if (!root.storage || typeof root.storage.getCounterSummary !== "function") {
      return;
    }

    if (!counterTotalCountInput || !counterDayCountInput || !counterNextChatNameCountInput) {
      return;
    }

    const summary = await root.storage.getCounterSummary();
    applyCounterSummary(summary);
  }

  async function applyCounterValues() {
    if (!root.storage || typeof root.storage.updateCounterValues !== "function") {
      return;
    }

    if (!counterTotalCountInput || !counterDayCountInput || !counterNextChatNameCountInput) {
      return;
    }

    const summary = await root.storage.updateCounterValues({
      totalCount: clampNonNegativeInteger(counterTotalCountInput.value, lastCounterSummary?.totalCount ?? 0),
      dayCount: clampNonNegativeInteger(counterDayCountInput.value, lastCounterSummary?.dayCount ?? 0),
      nextChatNameCount: clampPositiveInteger(
        counterNextChatNameCountInput.value,
        lastCounterSummary?.nextChatNameCount ?? 1
      ),
      dayKey: String(lastCounterSummary?.dayKey || "")
    });
    applyCounterSummary(summary);
    showStatus("Counter values updated.", "success");
  }

  async function resetDayCounter() {
    if (!root.storage || typeof root.storage.resetCounterValues !== "function") {
      return;
    }

    const summary = await root.storage.resetCounterValues("day");
    applyCounterSummary(summary);
    showStatus("Day counter reset.", "success");
  }

  async function resetAllCounters() {
    if (!root.storage || typeof root.storage.resetCounterValues !== "function") {
      return;
    }

    const summary = await root.storage.resetCounterValues("all");
    applyCounterSummary(summary);
    showStatus("All counters reset.", "success");
  }

  async function updateChatNameCountMapping(mappingKey, nextCount) {
    if (!root.storage || typeof root.storage.updateChatNameCountMapping !== "function") {
      throw new Error("ChatNameCount mapping updates are not available.");
    }

    const summary = await root.storage.updateChatNameCountMapping(mappingKey, nextCount);
    applyCounterSummary(summary);
    showStatus("ChatNameCount id updated.", "success");
  }

  async function updateChatNameCountAssociation(mappingKey, patch) {
    if (!root.storage || typeof root.storage.updateChatNameCountAssociation !== "function") {
      throw new Error("ChatNameCount association updates are not available.");
    }

    const summary = await root.storage.updateChatNameCountAssociation(mappingKey, patch);
    applyCounterSummary(summary);
    showStatus("ChatNameCount association updated.", "success");
  }

  async function deleteChatNameCountMapping(mappingKey) {
    if (!root.storage || typeof root.storage.deleteChatNameCountMapping !== "function") {
      throw new Error("ChatNameCount mapping deletion is not available.");
    }

    const summary = await root.storage.deleteChatNameCountMapping(mappingKey);
    applyCounterSummary(summary);
    showStatus("ChatNameCount association deleted.", "success");
  }

  async function clearChatNameMappings() {
    if (!root.storage || typeof root.storage.clearChatNameCountMappings !== "function") {
      throw new Error("Clearing ChatNameCount associations is not available.");
    }

    const summary = await root.storage.clearChatNameCountMappings();
    applyCounterSummary(summary);
    showStatus("All ChatNameCount associations were cleared.", "success");
  }

  function applySettingsToForm(settings) {
    humanNameInput.value = settings.humanName || "";
    aiCustomNameInput.value = settings.aiCustomName || "";
    textFormattingSelect.value = settings.textFormatting;
    quoteDividerStyleSelect.value = settings.quoteDividerStyle;
    multilineFormatSelect.value = settings.multilineFormat;
    txtApplyMultilineOnFirstLineCheckbox.checked = Boolean(settings.txtApplyMultilineOnFirstLine ?? true);
    htmlPdfAiBorderColorInput.value = settings.htmlPdfAiBorderColor || "#2563eb";
    htmlPdfHumanBorderColorInput.value = settings.htmlPdfHumanBorderColor || "#f59e0b";
    messageSeparatorTextarea.value = settings.messageSeparator || "";
    txtHumanMessageHeaderTemplateTextarea.value = settings.txtHumanMessageHeaderTemplate || "\n\n<<HumanName>>:\n\n";
    txtTrimStartFirstHumanHeaderCheckbox.checked = Boolean(settings.txtTrimStartFirstHumanHeader ?? true);
    txtAiMessageHeaderTemplateTextarea.value = settings.txtAiMessageHeaderTemplate || "\n\n<<AiName>>:\n\n";
    appThemeSelect.value = settings.appTheme || "auto";
    autoFileNameCheckbox.checked = Boolean(settings.autoFileName);
    fileNameTemplateInput.value = settings.fileNameTemplate || "";
    invalidFileNameReplacementInput.value = settings.invalidFileNameReplacement || ".";
    customDownloadFolderInput.value = settings.customDownloadFolder || "Chat Export AI";
    autosaveConflictActionSelect.value = settings.autosaveConflictAction || "overwrite";
    mediaHandlingSelect.value = settings.mediaHandling;
    companionMhtOnMediaCheckbox.checked = Boolean(settings.companionMhtOnMedia);
    includeExportTitleCheckbox.checked = Boolean(settings.includeExportTitle ?? true);
    metadataEnabledCheckbox.checked = Boolean(settings.metadataEnabled ?? true);
    metadataExportedAtCheckbox.checked = Boolean(settings.metadataExportedAt);
    metadataDeviceUserCheckbox.checked = Boolean(settings.metadataDeviceUser);
    metadataFolderCheckbox.checked = Boolean(settings.metadataFolder);
    metadataTitleCheckbox.checked = Boolean(settings.metadataTitle);
    metadataModelCheckbox.checked = Boolean(settings.metadataModel);
    metadataUrlCheckbox.checked = Boolean(settings.metadataUrl);
    metadataSummaryProviderCheckbox.checked = Boolean(settings.metadataSummaryProvider);
    metadataSummaryChatNameCheckbox.checked = Boolean(settings.metadataSummaryChatName);
    metadataSummaryMessagesCheckbox.checked = Boolean(settings.metadataSummaryMessages);
    metadataStartTimeCheckbox.checked = Boolean(settings.metadataStartTime);
    metadataEndTimeCheckbox.checked = Boolean(settings.metadataEndTime);
    metadataDurationCheckbox.checked = Boolean(settings.metadataDuration);
    includeThinkingCheckbox.checked = Boolean(settings.includeThinking);
    includeThinkingDurationCheckbox.checked = Boolean(settings.includeThinkingDuration);
    includeMessageTimeCheckbox.checked = Boolean(settings.includeMessageTime);
    includeMessageIdCheckbox.checked = Boolean(settings.includeMessageId);
    showUserAttachmentNamesCheckbox.checked = Boolean(settings.showUserAttachmentNames);
    showAssistantUserAttachmentReferencesCheckbox.checked = Boolean(settings.showAssistantUserAttachmentReferences);
    showAssistantGeneratedAttachmentReferencesCheckbox.checked = Boolean(settings.showAssistantGeneratedAttachmentReferences);
    showAssistantWebReferencesCheckbox.checked = Boolean(settings.showAssistantWebReferences);
    showHeaderExportButtonChatgptCheckbox.checked = Boolean(
      settings.showHeaderExportButtonChatgpt ?? settings.showHeaderExportButton
    );
    showHeaderExportButtonClaudeCheckbox.checked = Boolean(
      settings.showHeaderExportButtonClaude ?? settings.showHeaderExportButton
    );
    showHeaderExportButtonGeminiCheckbox.checked = Boolean(
      settings.showHeaderExportButtonGemini ?? settings.showHeaderExportButton
    );
    showHeaderExportButtonGeminiGoogleCheckbox.checked = Boolean(
      settings.showHeaderExportButtonGeminiGoogle ?? settings.showHeaderExportButton
    );
    showHeaderExportButtonDeepseekCheckbox.checked = Boolean(
      settings.showHeaderExportButtonDeepseek ?? settings.showHeaderExportButton
    );
    showHeaderExportButtonGrokCheckbox.checked = Boolean(
      settings.showHeaderExportButtonGrok ?? settings.showHeaderExportButton
    );
    exportTimeoutSecondsInput.value = String(clampTimeoutSeconds(settings.exportTimeoutSeconds));
    showExportPdfCheckbox.checked = Boolean(settings.showExportPdf);
    showExportMhtCheckbox.checked = Boolean(settings.showExportMht);
    showExportHtmlCheckbox.checked = Boolean(settings.showExportHtml);
    showExportTxtCheckbox.checked = Boolean(settings.showExportTxt);
    showExportMultiCheckbox.checked = Boolean(settings.showExportMulti ?? true);
    multiExportPdfCheckbox.checked = Boolean(settings.multiExportPdf ?? root.defaults.settings.multiExportPdf);
    multiExportMhtCheckbox.checked = Boolean(settings.multiExportMht ?? root.defaults.settings.multiExportMht);
    multiExportHtmlCheckbox.checked = Boolean(settings.multiExportHtml ?? root.defaults.settings.multiExportHtml);
    multiExportTxtCheckbox.checked = Boolean(settings.multiExportTxt ?? root.defaults.settings.multiExportTxt);
    exportButtonOrder = normalizeExportButtonOrder(settings.exportButtonOrder);
    renderExportButtonOrderList();
    ensureAtLeastOneMultiTarget();
    saveModeRadios.forEach((radio) => {
      radio.checked = radio.value === settings.saveMode;
    });

    aiNameModeRadios.forEach((radio) => {
      radio.checked = radio.value === settings.aiNameMode;
    });

    updateAiCustomFieldState();
    updateFileNameFieldState();
    updateDownloadModeFieldState();
    updateMetadataFieldState();
  }

  function readSettingsFromForm() {
    const multiTargets = {
      multiExportPdf: multiExportPdfCheckbox.checked,
      multiExportMht: multiExportMhtCheckbox.checked,
      multiExportHtml: multiExportHtmlCheckbox.checked,
      multiExportTxt: multiExportTxtCheckbox.checked
    };
    if (!Object.values(multiTargets).some(Boolean)) {
      multiTargets.multiExportTxt = true;
    }

    return {
      humanName: humanNameInput.value.trim() || "Human",
      aiNameMode: getAiNameModeFromForm(),
      aiCustomName: aiCustomNameInput.value.trim() || "AI",
      textFormatting: textFormattingSelect.value,
      quoteDividerStyle: quoteDividerStyleSelect.value,
      multilineFormat: multilineFormatSelect.value,
      txtApplyMultilineOnFirstLine: txtApplyMultilineOnFirstLineCheckbox.checked,
      htmlPdfAiBorderColor: htmlPdfAiBorderColorInput.value,
      htmlPdfHumanBorderColor: htmlPdfHumanBorderColorInput.value,
      messageSeparator: messageSeparatorTextarea.value,
      txtHumanMessageHeaderTemplate: txtHumanMessageHeaderTemplateTextarea.value,
      txtTrimStartFirstHumanHeader: txtTrimStartFirstHumanHeaderCheckbox.checked,
      txtAiMessageHeaderTemplate: txtAiMessageHeaderTemplateTextarea.value,
      appTheme: appThemeSelect.value,
      autoFileName: autoFileNameCheckbox.checked,
      fileNameTemplate: fileNameTemplateInput.value,
      invalidFileNameReplacement: invalidFileNameReplacementInput.value,
      saveMode: getSaveModeFromForm(),
      customDownloadFolder: customDownloadFolderInput.value,
      autosaveConflictAction: autosaveConflictActionSelect.value,
      mediaHandling: mediaHandlingSelect.value,
      companionMhtOnMedia: companionMhtOnMediaCheckbox.checked,
      includeExportTitle: includeExportTitleCheckbox.checked,
      metadataEnabled: metadataEnabledCheckbox.checked,
      metadataExportedAt: metadataExportedAtCheckbox.checked,
      metadataDeviceUser: metadataDeviceUserCheckbox.checked,
      metadataFolder: metadataFolderCheckbox.checked,
      metadataTitle: metadataTitleCheckbox.checked,
      metadataModel: metadataModelCheckbox.checked,
      metadataUrl: metadataUrlCheckbox.checked,
      metadataSummaryProvider: metadataSummaryProviderCheckbox.checked,
      metadataSummaryChatName: metadataSummaryChatNameCheckbox.checked,
      metadataSummaryMessages: metadataSummaryMessagesCheckbox.checked,
      metadataStartTime: metadataStartTimeCheckbox.checked,
      metadataEndTime: metadataEndTimeCheckbox.checked,
      metadataDuration: metadataDurationCheckbox.checked,
      includeThinking: includeThinkingCheckbox.checked,
      includeThinkingDuration: includeThinkingDurationCheckbox.checked,
      includeMessageTime: includeMessageTimeCheckbox.checked,
      includeMessageId: includeMessageIdCheckbox.checked,
      showUserAttachmentNames: showUserAttachmentNamesCheckbox.checked,
      showAssistantUserAttachmentReferences: showAssistantUserAttachmentReferencesCheckbox.checked,
      showAssistantGeneratedAttachmentReferences: showAssistantGeneratedAttachmentReferencesCheckbox.checked,
      showAssistantWebReferences: showAssistantWebReferencesCheckbox.checked,
      showHeaderExportButton: showHeaderExportButtonChatgptCheckbox.checked,
      showHeaderExportButtonChatgpt: showHeaderExportButtonChatgptCheckbox.checked,
      showHeaderExportButtonClaude: showHeaderExportButtonClaudeCheckbox.checked,
      showHeaderExportButtonGemini: showHeaderExportButtonGeminiCheckbox.checked,
      showHeaderExportButtonGeminiGoogle: showHeaderExportButtonGeminiGoogleCheckbox.checked,
      showHeaderExportButtonDeepseek: showHeaderExportButtonDeepseekCheckbox.checked,
      showHeaderExportButtonGrok: showHeaderExportButtonGrokCheckbox.checked,
      exportTimeoutSeconds: clampTimeoutSeconds(exportTimeoutSecondsInput.value),
      showExportMulti: showExportMultiCheckbox.checked,
      showExportPdf: showExportPdfCheckbox.checked,
      showExportMht: showExportMhtCheckbox.checked,
      showExportHtml: showExportHtmlCheckbox.checked,
      showExportTxt: showExportTxtCheckbox.checked,
      exportButtonOrder: normalizeExportButtonOrder(exportButtonOrder),
      ...multiTargets
    };
  }

  async function loadSettings() {
    const settings = await root.storage.getSettings();
    root.appTheme.applyThemeDocument(settings.appTheme);
    root.buttonSystem.ensureDocumentStyles(document);
    applySettingsToForm(settings);
    if (applyCounterValuesButton) {
      root.buttonSystem.decorateButton(applyCounterValuesButton, {
        label: "Apply counter values"
      });
    }
    if (resetDayCounterButton) {
      root.buttonSystem.decorateButton(resetDayCounterButton, {
        label: "Reset day counter",
        secondary: true
      });
    }
    if (resetAllCountersButton) {
      root.buttonSystem.decorateButton(resetAllCountersButton, {
        label: "Reset all counters",
        secondary: true
      });
    }
    if (clearChatNameMappingsButton) {
      root.buttonSystem.decorateButton(clearChatNameMappingsButton, {
        label: "Clear ChatNameCount associations",
        secondary: true
      });
    }
    if (backupExportSettingsButton) {
      root.buttonSystem.decorateButton(backupExportSettingsButton, {
        label: "Export settings backup (.json)"
      });
    }
    if (backupImportSettingsButton) {
      root.buttonSystem.decorateButton(backupImportSettingsButton, {
        label: "Import settings backup",
        secondary: true
      });
    }
    lastSavedSettingsSnapshot = JSON.stringify(readSettingsFromForm());
    await loadCounterSummary();
    await refreshBackupSummary();
    showStatus("Settings loaded.", "success");
  }

  async function saveSettings() {
    const next = readSettingsFromForm();
    const nextSnapshot = JSON.stringify(next);

    if (nextSnapshot === lastSavedSettingsSnapshot) {
      return;
    }

    await root.storage.saveSettings(next);
    root.appTheme.applyThemeDocument(next.appTheme);
    lastSavedSettingsSnapshot = nextSnapshot;
    await refreshBackupSummary();
    showStatus("Settings auto-saved.", "success");
  }

  async function resetSettings() {
    const settings = await root.storage.resetSettings();
    root.appTheme.applyThemeDocument(settings.appTheme);
    applySettingsToForm(settings);
    lastSavedSettingsSnapshot = JSON.stringify(readSettingsFromForm());
    await refreshBackupSummary();
    showStatus("Settings reset to defaults.", "success");
  }

  function scheduleAutoSave() {
    if (autoSaveTimer !== null) {
      window.clearTimeout(autoSaveTimer);
    }

    autoSaveTimer = window.setTimeout(() => {
      autoSaveTimer = null;
      saveSettings().catch((error) => {
        showStatus(`Error saving settings: ${error.message}`, "error");
      });
    }, 120);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  metadataEnabledCheckbox.addEventListener("change", () => {
    updateMetadataFieldState();
  });

  resetButton.addEventListener("click", () => {
    const confirmed = window.confirm("Reset all settings to their default values?");
    if (!confirmed) {
      return;
    }

    resetSettings().catch((error) => {
      showStatus(`Error resetting settings: ${error.message}`, "error");
    });
  });

  if (applyCounterValuesButton) {
    applyCounterValuesButton.addEventListener("click", () => {
      applyCounterValues().catch((error) => {
        showStatus(`Error updating counters: ${error.message}`, "error");
      });
    });
  }

  if (resetDayCounterButton) {
    resetDayCounterButton.addEventListener("click", () => {
      resetDayCounter().catch((error) => {
        showStatus(`Error resetting day counter: ${error.message}`, "error");
      });
    });
  }

  if (resetAllCountersButton) {
    resetAllCountersButton.addEventListener("click", () => {
      const confirmed = window.confirm("Reset all filename counters and ChatNameCount associations?");
      if (!confirmed) {
        return;
      }

      resetAllCounters().catch((error) => {
        showStatus(`Error resetting all counters: ${error.message}`, "error");
      });
    });
  }

  if (clearChatNameMappingsButton) {
    clearChatNameMappingsButton.addEventListener("click", () => {
      const confirmed = window.confirm("Clear all ChatNameCount associations?");
      if (!confirmed) {
        return;
      }

      clearChatNameMappings().catch((error) => {
        showStatus(`Error clearing ChatNameCount associations: ${error.message}`, "error");
      });
    });
  }

  aiNameModeRadios.forEach((radio) => {
    radio.addEventListener("change", updateAiCustomFieldState);
  });

  autoFileNameCheckbox.addEventListener("change", updateFileNameFieldState);
  saveModeRadios.forEach((radio) => {
    radio.addEventListener("change", updateDownloadModeFieldState);
  });
  appThemeSelect.addEventListener("change", () => {
    root.appTheme.applyThemeDocument(appThemeSelect.value);
  });
  exportTimeoutSecondsInput.addEventListener("change", () => {
    exportTimeoutSecondsInput.value = String(clampTimeoutSeconds(exportTimeoutSecondsInput.value));
  });
  [
    multiExportPdfCheckbox,
    multiExportMhtCheckbox,
    multiExportHtmlCheckbox,
    multiExportTxtCheckbox
  ].forEach((checkbox) => {
    if (!checkbox) {
      return;
    }

    checkbox.addEventListener("change", () => {
      ensureAtLeastOneMultiTarget(checkbox.checked ? checkbox : null);
    });
  });
  if (exportButtonOrderListNode) {
    exportButtonOrderListNode.addEventListener("dragstart", (event) => {
      const target = event.target instanceof Element ? event.target.closest(".export-order-item") : null;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      const format = String(target.dataset.format || "").trim().toLowerCase();
      if (!EXPORT_BUTTON_ORDER_DEFAULT.includes(format)) {
        return;
      }

      draggedExportFormat = format;
      target.classList.add("is-dragging");
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", format);
      }
    });

    exportButtonOrderListNode.addEventListener("dragover", (event) => {
      if (!draggedExportFormat) {
        return;
      }

      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "move";
      }
    });

    exportButtonOrderListNode.addEventListener("drop", (event) => {
      if (!draggedExportFormat) {
        return;
      }

      event.preventDefault();
      const target = event.target instanceof Element ? event.target.closest(".export-order-item") : null;
      let changed = false;

      if (target instanceof HTMLElement) {
        const targetFormat = String(target.dataset.format || "").trim().toLowerCase();
        const rect = target.getBoundingClientRect();
        const insertAfter = event.clientY > (rect.top + (rect.height / 2));
        changed = moveExportFormat(draggedExportFormat, targetFormat, insertAfter);
      } else {
        changed = moveExportFormatToEnd(draggedExportFormat);
      }

      if (changed) {
        renderExportButtonOrderList();
        scheduleAutoSave();
      }
    });

    exportButtonOrderListNode.addEventListener("dragend", () => {
      draggedExportFormat = "";
      exportButtonOrderListNode
        .querySelectorAll(".export-order-item.is-dragging")
        .forEach((node) => node.classList.remove("is-dragging"));
    });
  }
  if (counterTotalCountInput) {
    counterTotalCountInput.addEventListener("change", () => {
      counterTotalCountInput.value = String(clampNonNegativeInteger(counterTotalCountInput.value, 0));
    });
  }
  if (counterDayCountInput) {
    counterDayCountInput.addEventListener("change", () => {
      counterDayCountInput.value = String(clampNonNegativeInteger(counterDayCountInput.value, 0));
    });
  }
  if (counterNextChatNameCountInput) {
    counterNextChatNameCountInput.addEventListener("change", () => {
      counterNextChatNameCountInput.value = String(clampPositiveInteger(counterNextChatNameCountInput.value, 1));
    });
  }
  if (counterMapBodyNode) {
    counterMapBodyNode.addEventListener("input", (event) => {
      const target = event.target;
      if (
        target instanceof HTMLInputElement
        && (target.classList.contains("counter-id-input") || target.classList.contains("counter-chat-input"))
      ) {
        event.stopPropagation();
      }
    });

    counterMapBodyNode.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
        return;
      }

      event.stopPropagation();
      const mappingKey = target.dataset.counterKey || "";
      if (!mappingKey) {
        return;
      }

      if (target instanceof HTMLInputElement && target.classList.contains("counter-id-input")) {
        const nextCount = clampPositiveInteger(target.value, 1);
        target.value = String(nextCount);
        updateChatNameCountMapping(mappingKey, nextCount).catch((error) => {
          showStatus(`Error updating ChatNameCount id: ${error.message}`, "error");
          void loadCounterSummary();
        });
        return;
      }

      if (target instanceof HTMLInputElement && target.classList.contains("counter-chat-input")) {
        const nextChatName = target.value.trim();
        updateChatNameCountAssociation(mappingKey, {
          chatName: nextChatName
        }).catch((error) => {
          showStatus(`Error updating chat name: ${error.message}`, "error");
          void loadCounterSummary();
        });
        return;
      }

      if (target instanceof HTMLSelectElement && target.classList.contains("counter-provider-select")) {
        const nextProviderName = target.value.trim();
        updateChatNameCountAssociation(mappingKey, {
          providerName: nextProviderName
        }).catch((error) => {
          showStatus(`Error updating provider: ${error.message}`, "error");
          void loadCounterSummary();
        });
        return;
      }

      if (target instanceof HTMLInputElement) {
        return;
      }

      showStatus("Error updating ChatNameCount association.", "error");
      void loadCounterSummary();
    });

    counterMapBodyNode.addEventListener("blur", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || !target.classList.contains("counter-chat-input")) {
        return;
      }

      target.value = target.value.trim();
    }, true);

    counterMapBodyNode.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement) || !target.classList.contains("counter-inline-delete")) {
        return;
      }

      const mappingKey = target.dataset.counterKey || "";
      const confirmed = window.confirm("Delete this ChatNameCount association?");
      if (!confirmed) {
        return;
      }

      deleteChatNameCountMapping(mappingKey).catch((error) => {
        showStatus(`Error deleting ChatNameCount association: ${error.message}`, "error");
        void loadCounterSummary();
      });
    });
  }

  if (backupExportSettingsButton) {
    backupExportSettingsButton.addEventListener("click", () => {
      exportSettingsBackup().catch((error) => {
        showStatus(`Error exporting settings backup: ${error.message}`, "error");
      });
    });
  }

  if (backupImportSettingsButton) {
    backupImportSettingsButton.addEventListener("click", () => {
      importSettingsBackupFromFile().catch((error) => {
        showStatus(`Error importing settings backup: ${error.message}`, "error");
      });
    });
  }

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activateTab(button.dataset.tab);
    });
  });

  form.addEventListener("input", (event) => {
    if (isAutoSaveIgnoredTarget(event.target)) {
      return;
    }

    scheduleAutoSave();
  });
  form.addEventListener("change", (event) => {
    if (isAutoSaveIgnoredTarget(event.target)) {
      return;
    }

    scheduleAutoSave();
  });
  activateTab("general");

  loadSettings().catch((error) => {
    showStatus(`Error loading settings: ${error.message}`, "error");
  });
})();
