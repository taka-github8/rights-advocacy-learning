(function () {
  const STORAGE_KEY = "rightsAdvocacyGlossary";
  const quizRoot = document.getElementById("quiz-root");
  const resultRoot = document.getElementById("quiz-result");
  const gradeButton = document.getElementById("grade-button");
  const resetButton = document.getElementById("reset-button");
  const quizDate = document.getElementById("quiz-date");

  function getJstDate() {
    const parts = new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const date = new Date(Number(map.year), Number(map.month) - 1, Number(map.day), Number(map.hour), Number(map.minute));
    if (date.getHours() < 17) {
      date.setDate(date.getDate() - 1);
    }
    return date;
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function dayNumber(date) {
    const start = Date.UTC(2026, 4, 24);
    return Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86400000);
  }

  function todaysQuestions() {
    const bank = window.RIGHTS_ADVOCACY_QUIZZES || [];
    const today = getJstDate();
    const base = Math.abs(dayNumber(today)) * 3;
    return [0, 1, 2].map((offset) => bank[(base + offset) % bank.length]);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function renderQuiz() {
    const today = getJstDate();
    quizDate.textContent = `${dateKey(today)} 17:00更新分`;
    quizRoot.innerHTML = todaysQuestions().map((question, index) => {
      const body = question.type === "text"
        ? `<textarea id="${question.id}" name="${question.id}" placeholder="回答を入力"></textarea>`
        : `<div class="options">${question.options.map((option, optionIndex) => `
            <label>
              <input type="radio" name="${question.id}" value="${optionIndex}">
              <span>${escapeHtml(option)}</span>
            </label>
          `).join("")}</div>`;
      return `
        <article class="question" data-question-id="${question.id}">
          <div class="question-header">
            <span class="question-index">Q${index + 1}</span>
            <span class="question-type">${escapeHtml(question.typeLabel)}</span>
          </div>
          <p>${escapeHtml(question.prompt)}</p>
          ${body}
        </article>
      `;
    }).join("");
    resultRoot.innerHTML = "";
  }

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

  function addTerms(question, missedPoint) {
    const current = loadGlossary();
    const now = new Date().toISOString();
    question.terms.forEach((term) => {
      const found = current.find((item) => item.term === term.term);
      if (found) {
        found.count = (found.count || 1) + 1;
        found.lastMissedAt = now;
        found.missedPoint = missedPoint;
      } else {
        current.push({
          ...term,
          missedPoint,
          sourceQuestion: question.prompt,
          firstMissedAt: now,
          lastMissedAt: now,
          count: 1
        });
      }
    });
    saveGlossary(current);
  }

  function getAnswer(question) {
    if (question.type === "text") {
      return document.getElementById(question.id).value.trim();
    }
    const checked = document.querySelector(`input[name="${question.id}"]:checked`);
    return checked ? Number(checked.value) : null;
  }

  function isCorrect(question, answer) {
    if (question.type === "text") {
      return question.keywords.every((keyword) => answer.includes(keyword));
    }
    return answer === question.answerIndex;
  }

  function answerLabel(question, answer) {
    if (question.type === "text") return answer || "未回答";
    if (answer === null) return "未回答";
    return question.options[answer];
  }

  function correctLabel(question) {
    if (question.type === "text") return question.modelAnswer;
    return question.options[question.answerIndex];
  }

  function grade() {
    const questions = todaysQuestions();
    let correctCount = 0;
    const cards = questions.map((question, index) => {
      const answer = getAnswer(question);
      const correct = isCorrect(question, answer);
      if (correct) {
        correctCount += 1;
      } else {
        addTerms(question, `Q${index + 1}で誤答または未回答: ${answerLabel(question, answer)}`);
      }
      return `
        <div class="result-card ${correct ? "" : "wrong"}">
          <strong>Q${index + 1}: ${correct ? "正解" : "復習に追加"}</strong>
          <p>あなたの回答: ${escapeHtml(answerLabel(question, answer))}</p>
          <p>正答: ${escapeHtml(correctLabel(question))}</p>
          <p>${escapeHtml(question.explanation)}</p>
        </div>
      `;
    });
    resultRoot.innerHTML = `<h2>${correctCount} / ${questions.length} 問正解</h2>${cards.join("")}`;
  }

  gradeButton.addEventListener("click", grade);
  resetButton.addEventListener("click", renderQuiz);
  renderQuiz();
})();
