(function () {
  const STORAGE_KEY = "rightsAdvocacyGlossary";
  const root = document.getElementById("glossary-root");
  const search = document.getElementById("search");
  const exportButton = document.getElementById("export-button");
  const clearButton = document.getElementById("clear-button");

  function loadGlossary() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveGlossary(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function formatDate(value) {
    if (!value) return "";
    return new Intl.DateTimeFormat("ja-JP", {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(new Date(value));
  }

  function render() {
    const query = search.value.trim();
    const items = loadGlossary()
      .filter((item) => !query || [item.term, item.definition, item.related].join(" ").includes(query))
      .sort((a, b) => String(b.lastMissedAt).localeCompare(String(a.lastMissedAt)));

    if (!items.length) {
      root.innerHTML = `<div class="empty">まだ用語は保存されていません。クイズで間違えた項目がここに追加されます。</div>`;
      return;
    }

    root.innerHTML = items.map((item) => `
      <article class="glossary-card">
        <h3>${escapeHtml(item.term)}</h3>
        <dl>
          <dt>正しい意味</dt>
          <dd>${escapeHtml(item.definition)}</dd>
          <dt>関連制度・論点</dt>
          <dd>${escapeHtml(item.related)}</dd>
          <dt>間違えたポイント</dt>
          <dd>${escapeHtml(item.missedPoint)}</dd>
          <dt>復習メモ</dt>
          <dd>${escapeHtml(item.review)}</dd>
          <dt>記録</dt>
          <dd>${escapeHtml(formatDate(item.lastMissedAt))} / ${escapeHtml(item.count || 1)}回</dd>
        </dl>
      </article>
    `).join("");
  }

  function exportMarkdown() {
    const items = loadGlossary();
    const body = [
      "# 権利擁護クイズ 用語集",
      "",
      ...items.map((item) => [
        `## ${item.term}`,
        "",
        `- 正しい意味: ${item.definition}`,
        `- 関連制度・論点: ${item.related}`,
        `- 間違えたポイント: ${item.missedPoint}`,
        `- 復習メモ: ${item.review}`,
        `- 最終記録: ${formatDate(item.lastMissedAt)}`,
        `- 回数: ${item.count || 1}`,
        ""
      ].join("\n"))
    ].join("\n");
    const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "rights-advocacy-glossary.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  search.addEventListener("input", render);
  exportButton.addEventListener("click", exportMarkdown);
  clearButton.addEventListener("click", () => {
    if (confirm("保存済みの用語集を空にしますか。")) {
      saveGlossary([]);
      render();
    }
  });
  render();
})();
