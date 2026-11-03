// 介面：按鈕事件綁定
export function setupControls({ onStart, onReset }) {
  document.getElementById('btn-start').addEventListener('click', onStart);
  document.getElementById('btn-reset').addEventListener('click', onReset);
}
