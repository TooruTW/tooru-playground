# Design Control Packet

**Version:** 0.1
**Last Updated:** 2026-11-06

Design Control Packet 是 `dola` 在模糊需求、跨域任務、跨平台續接或設計判斷與實作交界時使用的控制文件。它的目的不是取代 agent，而是讓後續 agent 能用同一份 artifact 續接。

## 使用時機

- 使用者需求模糊，需要先整理事實、假設與未知項。
- 任務跨越研究、設計、HTML 生成、實作與 QA。
- 任務需要跨平台建立初判，例如 Codex、Claude、Gemini、Copilot 之間切換且尚未有明確 next step 與 authorization。
- 任務會改變既有規格、skill、agent 或 generated artifact。
- 任務涉及後台 HTML、Figma、a11y、Storybook、project scan 等多個工作流。

若任務已有明確 `next_step` 與 `authorization`，只是換平台接手既有任務（不是模糊需求收斂），改用 [RESUME-CONTRACT.md](./RESUME-CONTRACT.md) 的 YAML schema，不建立新的 Design Control Packet。

## Packet 格式

```markdown
# Design Control Packet

## Request
- Original request:
- Normalized request:

## Request Type
- admin-html | project-extension-html | design-review | figma-audit | figma-extract | a11y | storybook | ux-docs | planning | implementation | governance | unknown

## Facts
- <已驗證或使用者明確提供的事實>

## Assumptions
- <目前可接受，但未被完全驗證的假設>

## Unknowns
- <會影響路由、品質或交付安全的未知項>

## Source / Evidence
- User-provided:
- Repo artifacts:
- Figma artifacts:
- Existing outputs:

## Target Artifact
- path:
- type: html | md | report | code | checklist | spec | unknown
- owner: user | SA | designer | PM | engineer | AI-maintainer

## Route
- next-agent:
- required-skill:
- forbidden-agent:

## Permission Gate
- ok-design: yes | no | unknown
- ok-html: yes | no | unknown
- ok-code: yes | no | unknown
- ok-a11y: yes | no | unknown
- ok-screenshot: yes | no | unknown
- ok-figma: yes | no | unknown

## Risks
- design drift:
- source mismatch:
- over-generation:
- missing evidence:

## QA / Acceptance
- 0/1:
- 0/1:
- 0/1:

## Next Step
- exactly one next step
```

## Triage Packet 升級映射

`dola-lite` 產出的 Design Triage Packet（見 [dola-lite.agent.md](../dola-lite.agent.md)）是低成本初判，欄位比 Design Control Packet 少；`dola` 收到 Triage Packet 後，依下表把欄位升級成 Design Control Packet，不得原樣搬用 `suggested-agent`。Decision Packet（`dola/DECISION-PACKET.md`）已廢除，不再有第三套封包格式。

| Triage Packet 欄位 | Design Control Packet 對應欄位 | 轉換規則 |
| --- | --- | --- |
| `status`（pass / ask-user / fail） | 是否建立 Packet 的判斷依據，無直接對應欄位 | `pass` → 建立 Packet 並繼續填 `Route`；`ask-user` → 先問必要問題，問完再建 Packet；`fail` → 不建 Packet，直接回報使用者並停止 |
| `request-type` | `Request Type` | 值域一致，直接搬入 |
| `facts` | `Facts` | 直接搬入 |
| `assumptions` | `Assumptions` | 直接搬入 |
| `unknowns` | `Unknowns` | 直接搬入；`dola` 需評估是否已被新資訊解決 |
| `risk-level`（low/medium/high 單一等級） | `Risks`（design drift / source mismatch / over-generation / missing evidence 四項具體描述） | Triage 只給等級不給細項；`dola` 須依 `risk-level` 與 `unknowns` 展開成具體風險敘述，不可留空 |
| `suggested-agent`（固定值 `dola`，代表「交給 dola 正式路由」） | `Route.next-agent` | 不可直接搬用——Triage 的值永遠是 `dola` 本身；`next-agent` 需由 `dola` 依 `required-skill`、`request-type` 與 [routing-test-cases.md](./routing-test-cases.md) 重新判斷 |
| `required-skill` | `Route.required-skill` | 直接搬入；若為 `unknown`，`dola` 須先補上才能往下走 |
| `next-hint`（route / ask-user / stop） | 是否進入 Design Control Packet 流程的判斷依據 | `route` → 建立 Packet 並繼續路由；`ask-user` → 只問一個必要問題；`stop` → 不建立 Packet |
| （無對應欄位） | `Request.Original request` / `Normalized request` | Triage Packet 沒有這兩欄，`dola` 需從原始使用者輸入補上 |
| （無對應欄位） | `Source / Evidence` | Triage Packet 不記錄證據來源，`dola` 需依 context 補上 |
| （無對應欄位） | `Target Artifact` | Triage Packet 不判斷目標產出物，`dola` 需另外決定 path / type / owner |
| （無對應欄位） | `Permission Gate`（ok-design / ok-html / ok-code / ok-a11y / ok-screenshot / ok-figma） | Triage Packet 不處理授權，`dola` 需另外向使用者確認 |
| （無對應欄位） | `Route.forbidden-agent` | Triage Packet 沒有，`dola` 依 [routing-test-cases.md](./routing-test-cases.md) 補上，避免誤派 |

## 硬規則

- Unknown 不得被寫成 Fact。
- Assumption 必須能被後續 agent 驗證或收斂。
- 不得用聊天紀錄取代 packet。
- 若 packet 缺少安全續接所需資訊，只問一個必要問題。
- 若任務是後台管理型 demo，`required-skill` 必須包含 `admin-html-generator-kit`。
- 若任務是既有專案延伸，必須先確認 project source 或使用 `project-scan`。
