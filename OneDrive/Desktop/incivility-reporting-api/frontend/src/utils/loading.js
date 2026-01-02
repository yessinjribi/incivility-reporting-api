export function showLoading(container) {
  container.innerHTML = `
    <div class="flex justify-center items-center min-h-screen">
      <div class="spinner"></div>
    </div>
  `;
}

export function hideLoading(container) {
  const spinner = container.querySelector('.spinner');
  if (spinner) {
    spinner.parentElement.remove();
  }
}
