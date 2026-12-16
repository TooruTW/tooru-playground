# Creative Developer 學習計畫

**目標：** 從 React Front-end Engineer 進階至 Creative Developer / 3D Web Specialist

**預計期間：** 6 個月  
**每週投入：** 8～10 小時  
**主要技術：** React、Three.js、React Three Fiber、GSAP、GLSL

## 學習任務表

| 階段 | 時間 | 學習任務 | 實作成果 |
|---|---|---|---|
| Phase 1：Motion Engineering | Week 1–4 | GSAP、ScrollTrigger、SVG、Timeline、Animation | 滾動觸發產品動畫 |
| Phase 2：3D Fundamentals | Week 5–8 | Three.js、Vector、Matrix、Camera、Geometry、Material、Lighting | 3D 鋁罐展示與拆解 |
| Phase 3：React 3D Integration | Week 9–12 | React Three Fiber、Drei、useFrame、Raycasting、GSAP 整合 | Scroll-driven 3D 鋁罐拆解網站 |
| Phase 4：Shader / Creative Coding | Week 13–18 | GLSL、GPU Pipeline、Vertex Shader、Fragment Shader、Noise、UV | 自訂材質、粒子、扭曲特效 |
| Phase 5：Performance / Advanced Graphics | Week 19–24 | Draw Calls、Instancing、Memory、LOD、WebGL、WebGPU 基礎 | 完整且經過效能最佳化的 Creative Website |

## 每週學習安排

| 任務 | 時間 |
|---|---:|
| 實作專題 | 4 小時 |
| 原理與數學 | 2 小時 |
| 文件與範例研究 | 1.5 小時 |
| 重構與效能實驗 | 1.5 小時 |

## 技術優先級

| 優先級 | 技術 |
|---|---|
| S | Three.js、GSAP、React Three Fiber |
| A | Blender、GLSL、Drei、WebGL |
| B | WebGPU、Compute Shader |
| C | Unity（暫不投入） |

## 專題任務清單

### 專題一：3D 鋁罐拆解動畫
- [ ] 建立鋁罐 3D 模型
- [ ] 建立 Camera、Light、Material
- [ ] 控制鋁罐旋轉
- [ ] 將鋁罐拆成多個 Mesh
- [ ] 使用 GSAP 控制 Scroll Progress
- [ ] 實現零件分離與組合
- [ ] 整合至 React 網站

### 專題二：Shader 特效實驗
- [ ] 學習 GLSL 基礎
- [ ] 製作水波扭曲
- [ ] 製作發光粒子
- [ ] 製作程序化材質
- [ ] 製作物件消散效果

### 專題三：Creative Website
- [ ] 整合 3D 與動畫
- [ ] 支援 Desktop / Mobile
- [ ] 優化模型與貼圖
- [ ] 控制 GPU / CPU 負載
- [ ] 加入 Loading 與資產管理
- [ ] 完成部署

## 學習原則

1. 以實作作品驅動學習，不以看完課程為目標。
2. 數學採實作導向，優先理解向量、矩陣與座標轉換。
3. 不只學習套件 API，也要理解背後的圖學原理。
4. 優先掌握 WebGL，再探索 WebGPU。
5. 每個階段都留下獨立的實驗成果。

**最終目標：** 能獨立設計並實作具有複雜動畫、3D 互動、自訂 Shader 與良好效能的 Web Experience。