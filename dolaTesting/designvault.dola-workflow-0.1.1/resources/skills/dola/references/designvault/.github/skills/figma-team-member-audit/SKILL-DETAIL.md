# figma-team-member-audit 完整規格與操作指引 (SKILL-DETAIL)

本文件提供 `figma-team-member-audit` 的完整執行流程、API 契約、自動化腳本與除錯規範。

---

## 1. 核心架構與安全原則

* **單向門安全防護**：「將成員移出團隊」為不可逆操作，必須嚴格遵守 **「唯讀掃描 → 產出總表 → 白名單確認 → Dry-run 模擬 → 授權執行」** 流程。
* **分級權限感知**：Figma 團隊權限分為 Owner/Admin (level 900~999) 與 Editor (level 300)。僅 Owner/Admin 具備移除成員權限；非 Owner 團隊標記為「需授權」，嚴禁盲目嘗試以免造成無效請求與錯誤。
* **連線傳輸架構**：透過 `opencli` 橋接本機已登入的 Chrome 瀏覽器 Session，自動沿用 Figma 登入狀態與 Cookie，無須手動設定 Enterprise API Token。

---

## 2. API 契約與端點

### 2.1 取得使用者所屬的所有團隊清單
* **Endpoint**: `GET https://www.figma.com/api/user/state`
* **Response Payload**: `meta.teams[]`（包含 `id`, `name`, `projects`, `editors` 等）

### 2.2 取得單一團隊的成員列表
* **Endpoint**: `GET https://www.figma.com/api/teams/{team_id}/members`
* **Response Payload**: `meta[]`
  * `id` / `user_id`: 成員 ID
  * `name`: 顯示名稱
  * `email`: 信箱（或 `team_role.pending_email`）
  * `team_role.level`: 角色等級（`999` 為 Owner/Admin，`300` 為 Editor）
  * `team_role.id`: 角色 ID（用於移除成員時傳遞之 `role_id`）

### 2.3 移出團隊成員
* **Endpoint**: `DELETE https://www.figma.com/api/roles/{team_role_id}`
* **Response**: `200 OK` 或 `{ error: false, status: 200 }`

---

## 3. 自動化執行腳本 (JavaScript for opencli browser eval)

### 3.1 跨團隊掃描與違規篩選腳本

```javascript
(async () => {
  try {
    const stateRes = await fetch("/api/user/state");
    const state = await stateRes.json();
    const teams = state.meta?.teams || [];
    
    // 當前登入的使用者資訊
    const currentUserId = state.meta?.user?.id;
    const currentEmail = state.meta?.user?.email;

    // 違規判定函式
    const isChinese = (str) => /[一-龥]/.test(str || "");
    const isGmail = (str) => /@gmail\.com$/i.test((str || "").trim());

    const report = {
      totalTeams: teams.length,
      adminTeams: [],
      editorTeams: [],
      unauthorizedTeams: [],
      violations: []
    };

    const batchSize = 10;
    for (let i = 0; i < teams.length; i += batchSize) {
      const batch = teams.slice(i, i + batchSize);
      await Promise.all(batch.map(async (team) => {
        try {
          const res = await fetch(`/api/teams/${team.id}/members`);
          if (!res.ok) {
            report.unauthorizedTeams.push({ teamName: team.name, teamId: team.id, status: res.status });
            return;
          }
          const data = await res.json();
          const members = data.meta || [];

          // 判斷當前使用者在該團隊的權限
          const me = members.find(m => m.id === currentUserId || m.email === currentEmail);
          const myLevel = me?.team_role?.level || 0;
          const isMyTeamAdmin = myLevel >= 900;

          if (isMyTeamAdmin) {
            report.adminTeams.push(team.name);
          } else {
            report.editorTeams.push(team.name);
          }

          const matchedMembers = [];
          for (const m of members) {
            const email = (m.email || m.team_role?.pending_email || "").trim();
            const name = (m.name || m.team_role?.user?.handle || "").trim();

            const gmailMatch = isGmail(email);
            const nonChineseMatch = !isChinese(name);

            if (gmailMatch || nonChineseMatch) {
              matchedMembers.push({
                memberId: m.id || m.user_id,
                name: name || "(未命名)",
                email: email || "(無信箱)",
                roleId: m.team_role?.id,
                roleLevel: m.team_role?.level,
                reasons: [
                  gmailMatch ? "Gmail" : null,
                  nonChineseMatch ? "非中文名稱" : null
                ].filter(Boolean)
              });
            }
          }

          if (matchedMembers.length > 0) {
            report.violations.push({
              teamName: team.name,
              teamId: team.id,
              isManageable: isMyTeamAdmin,
              myRoleLevel: myLevel,
              totalMembers: members.length,
              matchedMembers
            });
          }
        } catch (err) {
          report.unauthorizedTeams.push({ teamName: team.name, teamId: team.id, error: err.message });
        }
      }));
      await new Promise(r => setTimeout(r, 100)); // 避免過載
    }

    return report;
  } catch (e) {
    return { error: e.message };
  }
})();
```

---

### 3.2 批次安全移除腳本（含白名單防護）

```javascript
(async (config) => {
  // config: { whitelistEmails: string[], targetRoleIds: string[], dryRun: boolean }
  const { whitelistEmails = [], targetRoleIds = [], dryRun = true } = config;
  
  const results = {
    dryRun,
    attempted: targetRoleIds.length,
    skippedWhitelist: [],
    success: [],
    failed: []
  };

  for (const item of targetRoleIds) {
    const { roleId, email, teamName, name } = item;
    
    // 白名單檢查
    if (whitelistEmails.some(w => w.toLowerCase() === (email || "").toLowerCase())) {
      results.skippedWhitelist.push({ name, email, teamName, reason: "符合白名單排除" });
      continue;
    }

    if (dryRun) {
      results.success.push({ name, email, teamName, roleId, status: "DRY_RUN_PASSED" });
      continue;
    }

    try {
      const res = await fetch(`/api/roles/${roleId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        results.success.push({ name, email, teamName, roleId, status: "DELETED" });
      } else {
        results.failed.push({ name, email, teamName, roleId, error: `HTTP ${res.status}` });
      }
    } catch (err) {
      results.failed.push({ name, email, teamName, roleId, error: err.message });
    }
  }

  return results;
})({
  // 白名單第一筆是 Design System 最高權限帳號，刪掉會讓批次移除連管理者一起清掉，不可省略。
  // 其餘請補上貴團隊實際要保護的帳號，勿留佔位值就執行。
  whitelistEmails: ["designsystem@linkchain.tw", "owner@example.com"],
  targetRoleIds: [], // 欲刪除的 roleId 陣列
  dryRun: true // 預設先跑 dry-run
});
```

---

## 4. 產出報告標準範本

產出之 Markdown 文件必須遵循以下階層：
1. **摘要與環境**：掃描團隊數、違規團隊數、權限覆蓋率。
2. **管理權限警示**：列出哪些團隊具備直接移除權限，哪些需要先請 Owner 授權。
3. **分群核對清單**：
   - 【類別 A】：外部 Gmail 帳號（附團隊名稱、帳號名稱、信箱與勾選框 `- [ ]`）。
   - 【類別 B】：內部信箱但非中文名稱（附修改建議）。
4. **獨立帳號透視表**：彙整跨多個團隊的帳號清單與涉及次數。

---

## 5. 常見問題與除錯 (Troubleshooting)

| 現象 | 可能原因 | 排除步驟 |
| :--- | :--- | :--- |
| `HTTP 403 Forbidden` (抓成員) | 該帳號未加入該團隊或被設為秘密團隊 | 在報告中標註為「未授權」，跳過該團隊 |
| `HTTP 403 Forbidden` (刪成員) | 當前帳號僅為 Editor，無管理員權限 | 檢查 `team_role.level`，需請團隊 Owner 升級至 Admin |
| 多個 Chrome Profile 衝突 | `opencli` 偵測到多個視窗但未指定 profile | 使用 `opencli --profile <name>` 明確指定 Figma 登入之 profile |
| Rate Limit (429) | 團隊數量過多時併發請求過高 | 將 `batchSize` 降為 5，並在 batch 間加入 `150ms` 延遲 |
