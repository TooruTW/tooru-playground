// 站內搜尋驗證與字級切換
function validateSearch(form) {
  const q = form.q.value.trim();
  if (!q) {
    alert('請輸入搜尋關鍵字');
    return false;
  }
  return true;
}

document.addEventListener('DOMContentLoaded', function () {
  const toggle = document.getElementById('font-size-toggle');
  if (!toggle) return;
  toggle.addEventListener('click', function () {
    document.body.classList.toggle('large-text');
  });
});
