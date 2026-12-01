const tierData = {
  "エンジン": [1500000, 2000000, 2500000, 3000000, 3400000],
  "トランスミッション": [1500000, 2000000, 2500000, 3000000],
  "サスペンション": [1500000, 2000000, 2500000, 3000000, 3400000],
  "ブレーキ": [1500000, 2000000, 2500000, 3000000],
  "オイルポンプ": [1500000, 2000000, 2500000],
  "ドライブシャフト": [1500000, 2000000, 2500000],
  "シリンダーヘッド": [1500000, 2000000, 2500000],
  "燃料タンク": [1500000, 2000000, 2500000],
  "バッテリーケーブル": [1500000, 2000000, 2500000]
};

const parts = [
  ["アーマー", 40000000, false],
  ["ターボ", 4500000, false],
  ["アンチラグ", 2000000, false],
  ["ドリフトタイヤ", 2000000, false],
  ["マニュアルギア", 2000000, false],
  ["塗装缶", 250000, true],
  ["ニトロ新規", 3000000, true],
  ["ニトロ交換", 1500000, true],
  ["ダクトテープ", 100000, true],
  ["ネオンコントローラー", 2000000, true],
  ["クリーニングキット", 300000, true]
];

const yen = n => "¥" + Number(n).toLocaleString("ja-JP");

/* =========================
   性能カスタム
========================= */

const tierItems = document.getElementById("tierItems");

for (const [name, prices] of Object.entries(tierData)) {
  const row = document.createElement("div");
  row.className = "tier-row";

  const nameLabel = document.createElement("span");
  nameLabel.textContent = name;
  row.appendChild(nameLabel);

  for (let i = 0; i < 5; i++) {
    const cell = document.createElement("div");
    cell.className = "tier-cell";

    if (prices[i]) {
      const label = document.createElement("label");
      const input = document.createElement("input");

      input.type = "checkbox";
      input.className = "tier-check";
      input.dataset.price = prices[i];
      input.dataset.discountEligible = "true";
      input.dataset.name = name;
      input.dataset.tier = i + 1;

      const price = document.createElement("span");
      price.className = "tier-price";
      price.textContent = yen(prices[i]);

      label.append(input, price);
      cell.appendChild(label);
    }

    row.appendChild(cell);
  }

  tierItems.appendChild(row);
}

/* =========================
   その他パーツ
========================= */

const partsGrid = document.getElementById("partsGrid");

const certificateEligibleParts = new Set(["アーマー", "ターボ", "アンチラグ", "ドリフトタイヤ", "マニュアルギア"]);
for (const [name, price, hasQty] of parts) {
  const card = document.createElement("div");
  card.className = "part";

  card.innerHTML = `
    <div>
      <div class="part-name">${name}</div>
      <div class="part-price">${yen(price)}${hasQty ? " / 個" : ""}</div>
      ${
        hasQty
          ? `<input type="number" min="0" value="0" class="qty" data-price="${price}" data-discount-eligible="${certificateEligibleParts.has(name)}">`
          : ""
      }
    </div>
    ${
      hasQty
        ? ""
        : `<input type="checkbox" class="part-check" data-price="${price}" data-discount-eligible="${certificateEligibleParts.has(name)}">`
    }
  `;

  partsGrid.appendChild(card);
}

/* =========================
   合計計算
========================= */

// 写真の白市民割引対象のみ20%割引。ニトロ新規ほか対象外には適用しない。
function getChargeBreakdown() {
  let total = 0;
  let eligibleTotal = 0;
  const addCharge = (input, quantity) => {
    const price = Number(input.dataset.price);
    if (!Number.isFinite(price) || price < 0) return;
    const amount = price * quantity;
    total += amount;
    if (input.dataset.discountEligible === "true") eligibleTotal += amount;
  };
  document.querySelectorAll(".qty").forEach(input => {
    const quantity = Math.max(0, Number(input.value) || 0);
    if (Number.isFinite(quantity)) addCharge(input, quantity);
  });
  document.querySelectorAll(".tier-check:checked, .part-check:checked")
    .forEach(input => addCharge(input, 1));
  const savings = Math.round(eligibleTotal * 0.20);
  return { total, eligibleTotal, savings, discountedTotal: total - savings };
}

// 数量入力のカードを、チェック式パーツと同じ選択色に連動させる。
// フルカス・リセットなど、コードから数値を書き換えた場合も再計算時に反映する。
function updateQuantityCardStyles() {
  document.querySelectorAll(".qty").forEach(input => {
    const card = input.closest(".part, .basic-row");
    if (!card) return;
    const quantity = Number(input.value);
    card.classList.toggle("has-quantity", Number.isFinite(quantity) && quantity >= 1);
  });
}

function calculate() {
  updateQuantityCardStyles();
  const amounts = getChargeBreakdown();
  const normalButton = document.getElementById("total");
  const discountButton = document.getElementById("discountTotal");
  normalButton.textContent = yen(amounts.total);
  discountButton.textContent = yen(amounts.discountedTotal);
  document.getElementById("discountSavings").textContent = `割引額 ${yen(amounts.savings)}`;
  normalButton.setAttribute("aria-label", `通常料金${yen(amounts.total)}をコピー`);
  discountButton.setAttribute("aria-label", `善良市民証明書適用後${yen(amounts.discountedTotal)}をコピー`);
  return amounts.total;
}

document.addEventListener("input", calculate);
document.addEventListener("change", calculate);

/* =========================
   全修理：7か所（¥200,000 × 7 = ¥1,400,000）
   修理件数の既存入力欄と連動するため、金額は二重計上しない。
   修理は白市民割引20%の対象外。
========================= */
const fullRepairBtn = document.getElementById("fullRepairBtn");
const repairQtyInput = document.getElementById("repairQty");
const FULL_REPAIR_COUNT = 7;

function updateFullRepairButton() {
  if (!fullRepairBtn || !repairQtyInput) return;
  const active = Number(repairQtyInput.value) === FULL_REPAIR_COUNT;
  fullRepairBtn.classList.toggle("is-active", active);
  fullRepairBtn.setAttribute("aria-pressed", String(active));
  fullRepairBtn.textContent = active ? "✓ 全修理解除" : "全修理（7か所）";
  fullRepairBtn.title = active
    ? "全修理を解除して、修理件数を0に戻します"
    : "修理件数を7か所に設定します（7か所 × ¥200,000）";
}

if (fullRepairBtn && repairQtyInput) {
  fullRepairBtn.addEventListener("click", () => {
    const isSelected = Number(repairQtyInput.value) === FULL_REPAIR_COUNT;
    repairQtyInput.value = isSelected ? "0" : String(FULL_REPAIR_COUNT);
    repairQtyInput.dispatchEvent(new Event("input", { bubbles:true }));
    updateFullRepairButton();
    document.getElementById("message").textContent = isSelected
      ? "全修理を解除しました"
      : "全修理7か所（¥1,400,000）を設定しました";
  });
  repairQtyInput.addEventListener("input", updateFullRepairButton);
  repairQtyInput.addEventListener("change", updateFullRepairButton);
  updateFullRepairButton();
}

/* 性能カスタム：1項目につき1段階 */
document.querySelectorAll(".tier-check").forEach(input => {
  input.addEventListener("change", () => {
    if (input.checked) {
      document
        .querySelectorAll(`.tier-check[data-name="${input.dataset.name}"]`)
        .forEach(other => {
          if (other !== input) other.checked = false;
        });
    }

    calculate();
  });
});

/* =========================
   フルカス：指定の性能段階＋アーマー＋ターボ＋ニトロ新規（1個）。
   サスペンションは対象外（個別の選択状態を保持）。
   それ以外の性能項目は、選択できる最高T。
   基本作業・外装・塗装・他のパーツには影響しない。
========================= */
const fullCustomBtn = document.getElementById("fullCustomBtn");
const fullCustomTierPreset = Object.freeze({
  "エンジン": 4,
  "トランスミッション": 3,
  "ブレーキ": 3,
  "オイルポンプ": 3,
  "ドライブシャフト": 3,
  "シリンダーヘッド": 3,
  "燃料タンク": 3,
  "バッテリーケーブル": 3
});
const fullCustomParts = Object.freeze(["アーマー", "ターボ"]);
const fullCustomNitroName = "ニトロ新規";
const fullCustomNitroQty = 1;

function getFullCustomNitroInput() {
  const card = Array.from(document.querySelectorAll("#partsGrid .part"))
    .find(part => part.querySelector(".part-name")?.textContent.trim() === fullCustomNitroName);
  return card ? card.querySelector(".qty") : null;
}

function getFullCustomPartInputs() {
  return Array.from(document.querySelectorAll("#partsGrid .part"))
    .filter(card => fullCustomParts.includes(card.querySelector(".part-name")?.textContent.trim()))
    .map(card => card.querySelector(".part-check"))
    .filter(Boolean);
}

function isFullCustomSelected() {
  const performanceReady = Object.entries(fullCustomTierPreset).every(([name, tier]) => {
    return Array.from(document.querySelectorAll(".tier-check")).some(input =>
      input.dataset.name === name && Number(input.dataset.tier) === tier && input.checked
    );
  });
  const partInputs = getFullCustomPartInputs();
  const nitro = getFullCustomNitroInput();
  return performanceReady && partInputs.length === fullCustomParts.length &&
    partInputs.every(input => input.checked) &&
    nitro !== null && Number(nitro.value) === fullCustomNitroQty;
}

function updateFullCustomButton() {
  const active = isFullCustomSelected();
  fullCustomBtn.setAttribute("aria-pressed", String(active));
  fullCustomBtn.classList.toggle("is-active", active);
  fullCustomBtn.textContent = active ? "✓ フルカス解除" : "⚡ フルカス";
  fullCustomBtn.title = active
    ? "フルカス対象の性能8項目・アーマー・ターボ・ニトロ新規を解除します（サスペンションはそのまま）"
    : "エンジンT4・トランスミッションT3・ブレーキT3・その他性能最高T、アーマー・ターボ・ニトロ新規1個を選択（サスペンション除外）";
}

fullCustomBtn.addEventListener("click", () => {
  const clearPreset = isFullCustomSelected();

  document.querySelectorAll(".tier-check").forEach(input => {
    const targetTier = fullCustomTierPreset[input.dataset.name];
    // サスペンションは選択・解除とも行わず、個別の状態を保持する。
    if (targetTier === undefined) return;
    input.checked = !clearPreset && Number(input.dataset.tier) === targetTier;
  });
  getFullCustomPartInputs().forEach(input => {
    input.checked = !clearPreset;
  });
  const nitro = getFullCustomNitroInput();
  if (nitro) nitro.value = clearPreset ? "0" : String(fullCustomNitroQty);

  updateFullCustomButton();
  calculate();
  document.getElementById("message").textContent = clearPreset
    ? "フルカス対象の性能8項目・アーマー・ターボ・ニトロ新規を解除しました（サスペンションは変更なし）"
    : "エンジンT4／ブレーキT3／トランスミッションT3＋その他性能最高T・アーマー・ターボ・ニトロ新規1個を選択しました（サスペンション対象外）";
});

// 個別操作やアーマー・ターボ・ニトロ新規の変更があれば、押下状態も更新する。
document.querySelectorAll(".tier-check").forEach(input =>
  input.addEventListener("change", updateFullCustomButton)
);
getFullCustomPartInputs().forEach(input =>
  input.addEventListener("change", updateFullCustomButton)
);
const nitroInput = getFullCustomNitroInput();
if (nitroInput) {
  nitroInput.addEventListener("input", updateFullCustomButton);
  nitroInput.addEventListener("change", updateFullCustomButton);
}
updateFullCustomButton();

/* =========================
   車両解析
   order-parser(2).js の分類ロジックをベースに使用
========================= */

const categoryOrder = {
  "バンパー":10,
  "スカート":20,
  "ボンネット":30,
  "ルーフ":40,
  "マフラー":50,
  "スポイラー":60,
  "シートカラー":70,
  "カスタムホイール":80,
  "内装カスタム":90,
  "外装カスタム":100,
  "ロールケージ":110,
  "ナンバープレート":120,
  "カラー":130,
  "フィルムキット":140,
  "リバリー":150,
  "クラクション":160,
  "ヘッドライト":170,
  "アンダーネオン":180,
  "タイヤスモーク":190,
  "ニトロパージ":200,
  "未登録":99999
};

const nameOrder = {
  "リアバンパー":10,
  "フロントバンパー":20,
  "グリル":30,

  "左フェンダー":40,
  "右フェンダー":50,
  "右フェンダー（バニティホルダー）":60,
  "サイドスカート":70,
  "スカート":80,

  "ボンネット":90,
  "フード":100,
  "ルーフ":110,
  "マフラー":120,
  "スポイラー":130,
  "シート":140,

  "Wheels":150,
  "ホイールリム":160,
  "ホイールリム（バイク用）":170,

  "ドアスピーカー":180,
  "ダイヤル":190,
  "ステアリングホイール":200,

  "トリムA":210,
  "トリムB":220,
  "アンテナ":230,
  "アーチカバー":240,
  "エンジンブロック":250,
  "フィルター":260,
  "ストラットタワーバー":270,
  "トランク":280,
  "突力装置":290,
  "燃料タンク":300,
  "エクストラパーツ":310,

  "ロールケージ":320,

  "バニティプレート":330,
  "カスタムプレート":340,
  "ナンバープレートホルダー":350,
  "ナンバープレート":360,

  "ダッシュボード":370,
  "メインカラー":380,
  "プライマリ":390,
  "サブカラー":400,
  "セカンダリー":410,
  "パール":420,
  "パールセント":430,
  "ホイール":440,
  "ホイールカラー":450,
  "内装":460,
  "インテリア":470,

  "ウィンドウの色合い":480,
  "ガラススモーク":490,
  "ラッピング":500,
  "リバリー":510,
  "クラクション":520,
  "ヘッドライト兼アンダーライト":530,
  "ヘッドライト":540,
  "アンダーカラー変更":550,
  "アンダーネオンカラー":560,
  "タイヤスモーク":570,
  "ニトロ冷却噴射時カラー":580,
  "ニトロパージコントロール":590
};

function parseSelectionDetail(detail) {
  const raw = String(detail || "").trim();
  const match = raw.match(/^(-?\d+)\s*\.\s*(.*?)\s*$/s);

  if (!match) {
    return {
      hasNumber: false,
      number: null,
      label: raw,
      isNull: false,
      raw
    };
  }

  const number = match[1];
  const label = (match[2] || "").trim();
  const isNull = /^NULL$/i.test(label);

  return {
    hasNumber: true,
    number,
    label,
    isNull,
    raw
  };
}

function isColorItem(name, detail) {
  // 「5. ○○」のように番号付きで選択されている項目は、
  // 説明文に「カラー」などが入っていてもパーツ変更として扱う。
  if (parseSelectionDetail(detail).hasNumber) return false;

  const colorNames = [
    "メインカラー",
    "サブカラー",
    "プライマリ",
    "セカンダリー",
    "パール",
    "パールセント",
    "ホイールカラー",
    "インテリア",
    "内装"
  ];

  if (colorNames.includes(name)) return true;

  // Wheels はホイール本体、ホイールはカラー
  if (name === "ホイール") return true;

  // ダッシュボードはパーツ変更とカラー変更の両方がある
  if (name === "ダッシュボード") {
    const colorWords =
      /メタリック|マット|クローム|金属|パール|カラー|ブラック|ホワイト|レッド|ブルー|グリーン|イエロー|オレンジ|パープル|ピンク|シルバー|ゴールド|グレー/i;

    if (colorWords.test(detail)) return true;
  }

  return false;
}

function getCategory(name, detail) {
  if (isColorItem(name, detail)) return "カラー";

  if (
    name === "リアバンパー" ||
    name === "フロントバンパー" ||
    name === "グリル"
  ) return "バンパー";

  if (
    name === "左フェンダー" ||
    name === "右フェンダー" ||
    name === "右フェンダー（バニティホルダー）" ||
    name === "サイドスカート" ||
    name === "スカート"
  ) return "スカート";

  if (name === "ボンネット" || name === "フード")
    return "ボンネット";

  if (name === "ルーフ")
    return "ルーフ";

  if (name === "マフラー")
    return "マフラー";

  if (name === "スポイラー")
    return "スポイラー";

  if (name === "シート")
    return "シートカラー";

  if (
    name === "Wheels" ||
    name === "ホイールリム" ||
    name === "ホイールリム（バイク用）"
  ) return "カスタムホイール";

  if (
    name === "ドアスピーカー" ||
    name === "ダッシュボード" ||
    name === "ダイヤル" ||
    name === "ステアリングホイール" ||
    name === "メーター" ||
    name === "オーナメント" ||
    name === "プレート" ||
    name === "シフトレバー" ||
    name === "スピーカー"
  ) return "内装カスタム";

  const exteriorNames = [
    "トリムA",
    "トリムB",
    "アンテナ",
    "アーチカバー",
    "エンジンブロック",
    "フィルター",
    "ストラットタワーバー",
    "エアフィルター",
    "エンジンストラット",
    "トランク",
    "突力装置",
    "燃料タンク",
    "エクストラパーツ",
    "エクストラ",
    "外装コスメティックパーツ"
  ];

  if (exteriorNames.includes(name))
    return "外装カスタム";

  if (name === "ロールケージ")
    return "ロールケージ";

  if (
    name === "バニティプレート" ||
    name === "カスタムプレート" ||
    name === "ナンバープレートホルダー" ||
    name === "ナンバープレート"
  ) return "ナンバープレート";

  if (
    name === "ウィンドウの色合い" ||
    name === "ガラススモーク"
  ) return "フィルムキット";

  if (name === "ラッピング" || name === "リバリー")
    return "リバリー";

  if (name === "クラクション")
    return "クラクション";

  if (
    name === "ヘッドライト兼アンダーライト" ||
    name === "ヘッドライト"
  ) return "ヘッドライト";

  if (
    name === "アンダーカラー変更" ||
    name === "アンダーネオンカラー"
  ) return "アンダーネオン";

  if (name === "タイヤスモーク")
    return "タイヤスモーク";

  if (
    name === "ニトロ冷却噴射時カラー" ||
    name === "ニトロパージコントロール"
  ) return "ニトロパージ";

  return "未登録";
}

function parseOrder(text) {
  const result = [];
  const regex =
    /([^,\[\]]+?)\s*-\s*\[\s*([^\]]*?)\s*\](?:,|$)/g;

  let match;

  while ((match = regex.exec(text)) !== null) {
    const name = match[1].trim();
    const detail = match[2].trim();

    if (!name) continue;

    result.push({
      category: getCategory(name, detail),
      name,
      detail
    });
  }

  return result;
}

/* 必要アイテム名は、これまで確認できた対応のみ */
const requiredItemMap = {
  "外装カスタム":["外装コスメティックパーツ","Exterior Cosmetics / externals"],
  "カラー":["塗装缶","Vehicle Paint Can / paintcan"],
  "バンパー":["バンパーパーツ","Vehicle Bumper / bumper"],
  "スカート":["スカートパーツ","Vehicle Skirts / skirts"],
  "ナンバープレート":["カスタムプレート","Customized Plates / customplate"],
  "ボンネット":["フードパーツ","Vehicle Hood / hood"],
  "ルーフ":["ルーフパーツ","Vehicle Roof / roof"],
  "マフラー":["エグゾーストパーツ","Vehicle Exhaust / exhaust"],
  "内装カスタム":["内装コスメティックパーツ","Internal Cosmetics / internals"],
  "リバリー":["リバリーロール","Livery Roll / livery"],
  "ロールケージ":["ロールケージ","Roll Cage / rollcage"],
  "シートカラー":["座席装飾パーツ","Seat Cosmetics / seat"],
  "スポイラー":["スポイラーパーツ","Vehicle Spoiler / spoiler"],
  "フィルムキット":["ウィンドウティントキット","Window Tint Kit / tint_supplies"]
};

// 作業指示の「パーツ」欄も、実際に使用するアイテム名で表示する。
// 内部のカテゴリ名は解析・集計用としてそのまま保持する。
function getPartDisplayName(category) {
  return requiredItemMap[category]?.[0] || category;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#039;"
  }[char]));
}

function cleanOptionValue(detail) {
  const parsed = parseSelectionDetail(detail);

  if (!parsed.hasNumber) return parsed.raw;
  if (parsed.isNull) return parsed.number;

  return parsed.label || parsed.number;
}

function isNumberOption(detail) {
  return parseSelectionDetail(detail).hasNumber;
}

// 番号付き選択肢を表示用に整形する。
// 例: 「5. NULL」→「#5.NULL」
//     「5. ダブルサイド・エア・ボンネット」→「#5」 + 説明文
function getInstructionChoice(detail) {
  const parsed = parseSelectionDetail(detail);

  if (!parsed.hasNumber) {
    return {
      numbered: false,
      numberText: "",
      description: parsed.raw || "未設定"
    };
  }

  if (parsed.isNull) {
    return {
      numbered: true,
      numberText: `#${parsed.number}`,
      description: ""
    };
  }

  return {
    numbered: true,
    numberText: `#${parsed.number}`,
    description: parsed.label || ""
  };
}

function formatInstructionChoice(detail) {
  const choice = getInstructionChoice(detail);

  if (choice.numbered) {
    return choice.description
      ? `${choice.numberText} — ${choice.description}`
      : choice.numberText;
  }

  return choice.description;
}

function renderUnregistered(items) {
  const section = document.getElementById("unregisteredSection");
  const grid = document.getElementById("unregisteredGrid");
  const count = document.getElementById("unregisteredCount");

  if (!section || !grid || !count) return;

  count.textContent = `${items.length}件`;

  if (!items.length) {
    section.hidden = true;
    grid.innerHTML = "";
    return;
  }

  section.hidden = false;
  grid.innerHTML = items.map(item => {
    const choice = getInstructionChoice(item.detail);

    return `
      <div class="instruction-card unregistered-card">
        <div class="instruction-row">
          <span class="instruction-label">状態</span>
          <span class="instruction-value unregistered-badge">未登録</span>
        </div>
        <div class="instruction-row">
          <span class="instruction-label">変更項目</span>
          <span class="instruction-value">${escapeHtml(item.name)}</span>
        </div>
        <div class="instruction-row">
          <span class="instruction-label">${choice.numbered ? "選択番号" : "設定内容"}</span>
          <span class="instruction-value instruction-choice">${escapeHtml(choice.numbered ? choice.numberText : choice.description)}</span>
        </div>
        ${choice.numbered && choice.description ? `
        <div class="instruction-row">
          <span class="instruction-label">選択内容</span>
          <span class="instruction-value">${escapeHtml(choice.description)}</span>
        </div>` : ""}
      </div>
    `;
  }).join("");
}

function renderInstructions(items) {
  // 未登録項目は左右の一覧には混ぜず、一番下の「未登録」へ送る。
  const registeredItems = items.filter(item => item.category !== "未登録");
  const unregisteredItems = items.filter(item => item.category === "未登録");

  // 右側にはカラー系だけを表示する。
  // それ以外（バンパー、スカート、ホイール、リバリー、ロールケージ等）は左側へ。
  const isColorSide = item => item.category === "カラー";

  const partItems = registeredItems
    .filter(item => !isColorSide(item))
    .sort((a,b) => (nameOrder[a.name] ?? 9999) - (nameOrder[b.name] ?? 9999));

  const settingItems = registeredItems
    .filter(isColorSide)
    .sort((a,b) => (nameOrder[a.name] ?? 9999) - (nameOrder[b.name] ?? 9999));

  const partGrid = document.getElementById("partInstructionGrid");
  const settingGrid = document.getElementById("settingInstructionGrid");

  document.getElementById("partInstructionCount").textContent =
    partItems.length ? `0/${partItems.length} 取付済` : "0件";

  document.getElementById("settingInstructionCount").textContent =
    `${settingItems.length}件`;

  // Each installation item is a full-size, keyboard-accessible toggle button.
  partGrid.innerHTML = partItems.length
    ? partItems.map((item,index) => {
        const choice = getInstructionChoice(item.detail);
        const label = `${getPartDisplayName(item.category)} ${item.name} ${choice.numbered ? choice.numberText : choice.description}`;
        return `
          <button type="button" class="instruction-card install-card" data-install-index="${index}" aria-pressed="false" aria-label="${escapeHtml(label)}、未取付。押すと取付済みに変更">
            <span class="install-card-head"><strong class="install-state">未取付</strong><span class="install-card-hint">カードを押して切替</span><span class="install-state-symbol" aria-hidden="true">○</span></span>
            <span class="instruction-row">
              <span class="instruction-label">パーツ</span>
              <span class="instruction-value">${escapeHtml(getPartDisplayName(item.category))}</span>
            </span>
            <span class="instruction-row">
              <span class="instruction-label">変更項目</span>
              <span class="instruction-value">${escapeHtml(item.name)}</span>
            </span>
            <span class="instruction-row">
              <span class="instruction-label">${choice.numbered ? "選択番号" : "選択内容"}</span>
              <span class="instruction-value instruction-choice">${escapeHtml(choice.numbered ? choice.numberText : choice.description)}</span>
            </span>
            ${choice.numbered && choice.description ? `
            <span class="instruction-row">
              <span class="instruction-label">選択内容</span>
              <span class="instruction-value">${escapeHtml(choice.description)}</span>
            </span>` : ""}
          </button>
        `;
      }).join("")
    : '<div class="instruction-empty">パーツ項目はありません。</div>';

  settingGrid.innerHTML = settingItems.length
    ? settingItems.map(item => `
        <div class="instruction-card">
          <div class="instruction-row">
            <span class="instruction-label">パーツ</span>
            <span class="instruction-value">${escapeHtml(getPartDisplayName(item.category))}</span>
          </div>
          <div class="instruction-row">
            <span class="instruction-label">変更項目</span>
            <span class="instruction-value">${escapeHtml(item.name)}</span>
          </div>
          <div class="instruction-row">
            <span class="instruction-label">設定内容</span>
            <span class="instruction-value instruction-choice">${escapeHtml(String(item.detail || "").trim() || "未設定")}</span>
          </div>
        </div>
      `).join("")
    : '<div class="instruction-empty">カラー項目はありません。</div>';

  // Click or keyboard-operate anywhere on a card; the button controls the whole hit target.
  const installButtons = [...partGrid.querySelectorAll(".install-card")];
  const updateInstallProgress = () => {
    const installed = installButtons.filter(button => button.getAttribute("aria-pressed") === "true").length;
    const total = installButtons.length;
    document.getElementById("partInstructionCount").textContent =
      total ? `${installed}/${total} 取付済` : "0件";
  };
  installButtons.forEach(button => {
    const baseLabel = button.getAttribute("aria-label").replace(/、未取付。押すと取付済みに変更$/, "");
    button.addEventListener("click", () => {
      const next = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(next));
      button.classList.toggle("is-installed", next);
      button.querySelector(".install-state").textContent = next ? "取付済" : "未取付";
      button.querySelector(".install-state-symbol").textContent = next ? "✓" : "○";
      button.setAttribute("aria-label", `${baseLabel}、${next ? "取付済。押すと未取付に変更" : "未取付。押すと取付済みに変更"}`);
      updateInstallProgress();
    });
  });
  updateInstallProgress();
  renderUnregistered(unregisteredItems);
}

let analyzerCustomContribution = 0;
let analyzerPaintContribution = 0;

function analyzeVehicleOrder() {
  const orderInput = document.getElementById("orderInput");
  const customQty = document.getElementById("customQty");
  const paintQty = document.getElementById("paintQty");
  const status = document.getElementById("analyzerStatus");

  const items = parseOrder(orderInput.value);

  if (!items.length) {
    status.textContent = "解析できる項目がありません";
    return;
  }

  const manualCustom =
    Math.max(0, (Number(customQty.value) || 0) - analyzerCustomContribution);

  const manualPaint =
    Math.max(0, (Number(paintQty.value) || 0) - analyzerPaintContribution);

  analyzerPaintContribution =
    items.filter(item => item.category === "カラー").length;

  analyzerCustomContribution =
    items.length - analyzerPaintContribution;

  customQty.value =
    manualCustom + analyzerCustomContribution;

  paintQty.value =
    manualPaint + analyzerPaintContribution;

  const grouped = new Map();

  items
    .filter(item => item.category !== "未登録")
    .forEach(item => {
    const info =
      requiredItemMap[item.category] ||
      [item.category, item.category];

    const key = info[0];

    if (!grouped.has(key)) {
      grouped.set(key, {
        name:info[0],
        sub:info[1],
        count:0,
        category:item.category
      });
    }

    grouped.get(key).count++;
  });

  const groups = [...grouped.values()].sort((a,b) =>
    (categoryOrder[a.category] ?? 9999) -
    (categoryOrder[b.category] ?? 9999)
  );

  document.getElementById("needGrid").innerHTML =
    groups.map(item => `
      <div class="need-card">
        <div>
          <b>${escapeHtml(item.name)}</b>
          
        </div>
        <strong>×${item.count}</strong>
      </div>
    `).join("");

  document.getElementById("analysisItemCount").textContent =
    `${items.length}個`;

  document.getElementById("analysisTypeCount").textContent =
    `${groups.length}種類`;

  document.getElementById("analysisCustomCount").textContent =
    analyzerCustomContribution;

  document.getElementById("analysisPaintCount").textContent =
    analyzerPaintContribution;

  renderInstructions(items);

  const unregisteredCount = items.filter(item => item.category === "未登録").length;

  status.textContent = unregisteredCount
    ? `${items.length}件を解析（未登録 ${unregisteredCount}件）`
    : `${items.length}件を解析して料金に反映しました`;

  document.getElementById("analyzerResult")
    .classList.add("show");

  calculate();
}

function clearVehicleAnalysis() {
  const customQty = document.getElementById("customQty");
  const paintQty = document.getElementById("paintQty");

  customQty.value =
    Math.max(0, (Number(customQty.value) || 0) - analyzerCustomContribution);

  paintQty.value =
    Math.max(0, (Number(paintQty.value) || 0) - analyzerPaintContribution);

  analyzerCustomContribution = 0;
  analyzerPaintContribution = 0;

  document.getElementById("orderInput").value = "";
  document.getElementById("needGrid").innerHTML = "";
  document.getElementById("partInstructionGrid").innerHTML = "";
  document.getElementById("settingInstructionGrid").innerHTML = "";
  document.getElementById("partInstructionCount").textContent = "0件";
  document.getElementById("settingInstructionCount").textContent = "0件";
  const unregisteredSection = document.getElementById("unregisteredSection");
  if (unregisteredSection) unregisteredSection.hidden = true;
  const unregisteredGrid = document.getElementById("unregisteredGrid");
  if (unregisteredGrid) unregisteredGrid.innerHTML = "";
  const unregisteredCount = document.getElementById("unregisteredCount");
  if (unregisteredCount) unregisteredCount.textContent = "0件";
  document.getElementById("analysisItemCount").textContent = "0個";
  document.getElementById("analysisTypeCount").textContent = "0種類";
  document.getElementById("analysisCustomCount").textContent = "0";
  document.getElementById("analysisPaintCount").textContent = "0";
  document.getElementById("partInstructionGrid").innerHTML = "";
  document.getElementById("settingInstructionGrid").innerHTML = "";
  document.getElementById("partInstructionCount").textContent = "0件";
  document.getElementById("settingInstructionCount").textContent = "0件";
  document.getElementById("analyzerStatus").textContent = "入力待ち";

  document.getElementById("analyzerResult")
    .classList.remove("show");

  calculate();
}

document.getElementById("analyzeBtn")
  .addEventListener("click", analyzeVehicleOrder);

document.getElementById("clearAnalysisBtn")
  .addEventListener("click", clearVehicleAnalysis);

/* =========================
   共通ボタン
========================= */

document.getElementById("resetBtn").addEventListener("click", () => {
  document.querySelectorAll("input[type=checkbox]").forEach(input => {
    input.checked = false;
  });

  document.querySelectorAll(".qty").forEach(input => {
    input.value = 0;
  });

  analyzerCustomContribution = 0;
  analyzerPaintContribution = 0;

  document.getElementById("orderInput").value = "";
  document.getElementById("needGrid").innerHTML = "";
  document.getElementById("analysisItemCount").textContent = "0個";
  document.getElementById("analysisTypeCount").textContent = "0種類";
  document.getElementById("analysisCustomCount").textContent = "0";
  document.getElementById("analysisPaintCount").textContent = "0";
  document.getElementById("partInstructionGrid").innerHTML = "";
  document.getElementById("settingInstructionGrid").innerHTML = "";
  document.getElementById("partInstructionCount").textContent = "0件";
  document.getElementById("settingInstructionCount").textContent = "0件";
  const unregisteredSection = document.getElementById("unregisteredSection");
  if (unregisteredSection) unregisteredSection.hidden = true;
  const unregisteredGrid = document.getElementById("unregisteredGrid");
  if (unregisteredGrid) unregisteredGrid.innerHTML = "";
  const unregisteredCount = document.getElementById("unregisteredCount");
  if (unregisteredCount) unregisteredCount.textContent = "0件";
  document.getElementById("analyzerStatus").textContent = "入力待ち";
  document.getElementById("analyzerResult").classList.remove("show");

  updateFullCustomButton();
  updateFullRepairButton();
  calculate();
  document.getElementById("message").textContent =
    "リセットしました";
});

// 表示金額をクリックすると、その金額の数値だけをコピーする。
async function copyAmount(amount, label) {
  const raw = String(amount);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(raw);
    } else {
      const temporary = document.createElement("textarea");
      temporary.value = raw;
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      document.body.appendChild(temporary);
      temporary.select();
      const ok = document.execCommand("copy");
      temporary.remove();
      if (!ok) throw new Error("clipboard unavailable");
    }
    document.getElementById("message").textContent = `${label} ${yen(amount)} をコピーしました`;
  } catch {
    document.getElementById("message").textContent = "コピーできませんでした。ブラウザのコピー権限を確認してください";
  }
}

document.getElementById("total").addEventListener("click", () => {
  copyAmount(getChargeBreakdown().total, "通常料金");
});
document.getElementById("discountTotal").addEventListener("click", () => {
  copyAmount(getChargeBreakdown().discountedTotal, "証明書割引後");
});

/* =========================
   ダークモード
========================= */

const themeBtn = document.getElementById("themeBtn");

if (localStorage.getItem("mechanic-theme") === "dark") {
  document.body.classList.add("dark");
  themeBtn.textContent = "☀️";
}

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  const dark =
    document.body.classList.contains("dark");

  localStorage.setItem(
    "mechanic-theme",
    dark ? "dark" : "light"
  );

  themeBtn.textContent =
    dark ? "☀️" : "🌙";
});

calculate();
