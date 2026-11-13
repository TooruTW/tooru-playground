# Frame Naming Convention

This rule applies to **top-level page frames** (screens) and frames that provide a scrollable area.
Component layers, spec titles, and category titles follow the standard rules in this skill.

## Scrollable frame naming

Frames that support scrolling SHALL use the direction-specific `ScrollView` name:

- horizontal scrolling (left/right): `Horizontal ScrollView`
- vertical scrolling (up/down): `Vertical ScrollView`

When one screen contains multiple scrollable frames, append a sequential number after `ScrollView`, ordered from top to bottom and then left to right:

```
Horizontal ScrollView 1
Vertical ScrollView 2
Horizontal ScrollView 3
```

Do not use generic names such as `Frame 1`, `Frame 2`, or `PriceCardList` for a frame whose primary behavior is scrolling.

## Existing convention first

Most projects already name their screens. Infer the convention from the majority of top-level frame names in the audit scope and audit against it, then ask which format renaming should follow (see the question below); recommend keeping the existing convention when one is found. Do not rename frames into a different format unless the user chooses it.

Example of an existing convention (PJ2026048 樹保):

```
UI01-1-前台-首頁
UI02-前台-會員登入
UI04-2-前台-註冊資料填寫
UI05-前台-考選-2-選擇場次
```

Here the second segment is the site area (`前台`), sub-pages use `-1`, `-2`, and 登入 is `UI02`, not `UI01`. All of that is valid for this project.

## Recommended format

```
UI{序號兩位}-{前台|後台}-{頁面名稱}
```

1. Number pages in flow order starting from `01`; sub-pages add `-1`, `-2` after the number (`UI04-1-前台-註冊資料填寫`).
2. The area segment is `前台` or `後台`; use another value (for example `APP`) only when the user names it.
3. Only top-level page frames use this convention. Nested frames, components, and layers do NOT.

Examples:

```
UI01-前台-首頁
UI05-前台-選擇報名類別
UI12-後台-會員管理
```

This format is a recommendation. Ask in the same stop that asks which items to fix, before any renaming list, for example:

> 畫面命名大多是 `UI{nn}[-{子頁}]-前台-{頁面名稱}`（例如 `UI04-2-前台-註冊資料填寫`），改名要依哪種格式？
> - 沿用現有格式，例如 `UI04-2-前台-註冊資料填寫`（建議）
> - `UIXX-前台／後台-頁面名稱`，例如 `UI05-前台-選擇報名類別`
> - 我提供格式

When no convention is found, say so (for example 「首頁」「UI3_登入」「會員-註冊」混用), audit against the recommended format, drop the first option, mark `UIXX-前台／後台-頁面名稱` as recommended, and add 「不改名，只列出問題」.

## Audit checks

- Do frames follow the convention in use (existing or the one the user chose)?
- Are there duplicate frame names (two frames with exactly the same name)?
- Is sub-numbering consistent within the same flow (for example not mixing `UI05-前台-考選-2-…` and `UI05-5-前台-…`)?
- Are sequence numbers continuous with no gaps?
- Is the area segment consistent across all frames?

## Fixes

- If a frame uses a generic name like `Frame 1` or `首頁`, rename it to the convention in use.
- If two frames share a name, add the distinguishing state or variant to one of them.
- If sequence or sub-numbering is inconsistent, propose a renumbering list first.
- Always confirm with the user before batch renaming.
