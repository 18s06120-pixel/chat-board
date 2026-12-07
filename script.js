// ============================================================
//  設定場所: ここを書き換えるだけで動作します
// ============================================================

// ① Googleフォームの formResponse URL
//    Googleフォームの編集画面で「送信」→ リンク（…formResponse）のURLを貼り付けてください。
//    例: https://docs.google.com/forms/d/e/XXXXXXXXXXXXXXXXXXXX/formResponse
const FORM_RESPONSE_URL = "ここにGoogleフォームのformResponseURLを貼り付け";

// ② entry番号（フォームの各質問に対応する番号）
//    フォームの実際の入力ページURLを開き、各入力欄の name="entry.xxxxxxx" の数字を確認してください。
//    例: entry.123456789 = 送信者名、entry.987654321 = メッセージ本文
const ENTRY_NAME = "entry.123456789";    // 送信者名（ニックネーム）用のentry番号
const ENTRY_MESSAGE = "entry.987654321"; // メッセージ本文用のentry番号

// ③ 読み込み用のスプレッドシートURL（CSV形式）
//    Googleスプレッドシートを「共有 → ウェブに公開 → CSV」として公開し、そのURLを貼り付けてください。
//    例: https://docs.google.com/spreadsheets/d/e/XXXXXXXXXXXXXXXXXXXX/pub?gid=0&single=true&output=csv
//    ※ 1行目は見出し行（ニックネーム / メッセージ / タイムスタンプ など）にしてください。
const SHEET_CSV_URL = "ここにスプレッドシートの公開CSV URLを貼り付け";

// ============================================================
//  以下は動作部分です
// ============================================================

const messageListEl = document.getElementById("message-list");
const loadingEl = document.getElementById("loading");
const form = document.getElementById("post-form");
const nameInput = document.getElementById("name-input");
const messageInput = document.getElementById("message-input");
const submitButton = document.getElementById("submit-button");
const formStatusEl = document.getElementById("form-status");

// URLが未設定かどうかを判定
function isConfigured(url) {
  return typeof url === "string" && url.startsWith("http");
}

// CSVの1行を解析する（"..."の中のカンマや改行に対応）
function parseCsvLine(line) {
  const values = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      values.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  values.push(current);
  return values;
}

// CSV全体を2次元配列に変換
function parseCsv(text) {
  const rows = [];
  let row = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      row += ch;
    } else if (ch === "\n" && !inQuotes) {
      rows.push(row);
      row = "";
    } else {
      row += ch;
    }
  }
  if (row.trim() !== "") rows.push(row);
  return rows.map(parseCsvLine).filter((cells) => cells.some((c) => c.trim() !== ""));
}

// スプレッドシート（CSV）からメッセージを取得して表示
async function loadMessages() {
  loadingEl.style.display = "";
  loadingEl.textContent = "読み込み中…";
  loadingEl.classList.remove("board__status--error");
  messageListEl.innerHTML = "";

  if (!isConfigured(SHEET_CSV_URL)) {
    loadingEl.textContent =
      "スプレッドシートのURLが未設定です。script.js 内の「SHEET_CSV_URL」と「entry番号」を設定してください。";
    loadingEl.classList.add("board__status--error");
    return;
  }

  try {
    const response = await fetch(SHEET_CSV_URL + "&t=" + Date.now());
    if (!response.ok) throw new Error("HTTP " + response.status);
    const text = await response.text();

    const rows = parseCsv(text);
    if (rows.length <= 1) {
      loadingEl.textContent = "まだメッセージがありません。最初の投稿をしてみましょう！";
      return;
    }

    // 1行目は見出しとして扱う
    for (let i = 1; i < rows.length; i++) {
      const cells = rows[i];
      const name = (cells[0] || "").trim();
      const message = (cells[1] || "").trim();
      const timestamp = (cells[2] || "").trim();
      addMessageToView(name, message, timestamp, false);
    }

    loadingEl.style.display = "none";
  } catch (err) {
    loadingEl.textContent =
      "メッセージの読み込みに失敗しました。URLが正しく公開設定されているか確認してください。";
    loadingEl.classList.add("board__status--error");
  }
}

// 画面にメッセージを1件追加する
function addMessageToView(name, message, timestamp, isSelf) {
  const li = document.createElement("li");
  li.className = "message" + (isSelf ? " message--self" : "");

  const meta = document.createElement("div");
  meta.className = "message__meta";
  const nameSpan = document.createElement("span");
  nameSpan.className = "message__name";
  nameSpan.textContent = name || "名無し";
  const timeSpan = document.createElement("span");
  timeSpan.textContent = timestamp;
  meta.appendChild(nameSpan);
  meta.appendChild(timeSpan);

  const body = document.createElement("div");
  body.className = "message__body";
  body.textContent = message;

  li.appendChild(meta);
  li.appendChild(body);
  messageListEl.appendChild(li);
}

// Googleフォームへ送信
async function submitToGoogleForm(nickname, message) {
  // no-cors モードでPOSTする（GoogleフォームはCORSを許可していないため）
  await fetch(FORM_RESPONSE_URL, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      [ENTRY_NAME]: nickname,
      [ENTRY_MESSAGE]: message,
    }),
  });
}

// フォーム送信時の処理
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  formStatusEl.textContent = "";
  formStatusEl.classList.remove("post-form__status--error", "post-form__status--success");

  if (!isConfigured(FORM_RESPONSE_URL)) {
    formStatusEl.textContent =
      "GoogleフォームのURLが未設定です。script.js 内の「FORM_RESPONSE_URL」と「entry番号」を設定してください。";
    formStatusEl.classList.add("post-form__status--error");
    return;
  }

  const nickname = nameInput.value.trim();
  const message = messageInput.value.trim();
  if (!nickname || !message) return;

  submitButton.disabled = true;
  submitButton.textContent = "送信中…";

  try {
    await submitToGoogleForm(nickname, message);
    formStatusEl.textContent = "送信しました！";
    formStatusEl.classList.add("post-form__status--success");
    messageInput.value = "";

    // 投稿した内容を自分の画面にも即時反映（文字色を変えて表示）
    const now = new Date();
    const stamp =
      now.getFullYear() + "/" + String(now.getMonth() + 1).padStart(2, "0") + "/" +
      String(now.getDate()).padStart(2, "0") + " " +
      String(now.getHours()).padStart(2, "0") + ":" +
      String(now.getMinutes()).padStart(2, "0");
    addMessageToView(nickname, message, stamp + "（送信済み）", true);
    document.querySelector(".board__messages").scrollTop =
      document.querySelector(".board__messages").scrollHeight;

    // 数秒後にステータス表示を消す
    setTimeout(() => {
      formStatusEl.textContent = "";
    }, 3000);
  } catch (err) {
    formStatusEl.textContent = "送信に失敗しました。もう一度お試しください。";
    formStatusEl.classList.add("post-form__status--error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "送信する";
  }
});

// ページ表示時にメッセージを読み込む
loadMessages();
