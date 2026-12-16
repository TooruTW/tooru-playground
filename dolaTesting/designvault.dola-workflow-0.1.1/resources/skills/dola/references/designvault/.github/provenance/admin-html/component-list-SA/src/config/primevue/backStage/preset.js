import { definePreset } from "@primeuix/themes";
// v5 的 aura 以 16px root 為基準、尺寸比 v4 小；本專案 root 為 16px 且切版以 v4 尺寸為準，故用 14px 基準的 compat 版保留既有版面
import Aura from "@primeuix/themes/aura-compat";
import { primitive, semantic } from "./tokens.js";
import { components } from "./components.js";

/**
 * PrimeVue 主題 Preset
 *
 * 基於 Aura 主題進行客製化
 * 整合專案的顏色、字體、間距等設計令牌
 */

export const CustomTheme = definePreset(Aura, {
  primitive,
  semantic,
  components,
});
