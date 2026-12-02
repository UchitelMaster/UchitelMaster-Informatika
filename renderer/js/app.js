import { initBoard } from './board.js';
import { initCalc } from './calc.js';
import { initTests } from './tests.js';
import { getUserDataPath, showError } from './storage.js';

async function bootstrap() {
  window.addEventListener('error', (event) => {
    showError(`Непредвиденная ошибка интерфейса: ${event.message}`);
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason instanceof Error ? event.reason.message : String(event.reason);
    showError(`Ошибка выполнения операции: ${reason}`);
  });

  const boardApi = await initBoard();
  await initCalc();
  await initTests();

  const navTabs = document.querySelectorAll('.nav-tab');
  const tabPanels = document.querySelectorAll('.tab-panel');

  navTabs.forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const targetId = `tab-${tabBtn.dataset.tab}`;

      navTabs.forEach((btn) => {
        const active = btn === tabBtn;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      tabPanels.forEach((panel) => {
        panel.classList.toggle('is-active', panel.id === targetId);
      });

      if (tabBtn.dataset.tab === 'board' && boardApi && boardApi.resizeCanvas) {
        requestAnimationFrame(() => boardApi.resizeCanvas());
      }
    });
  });

  const userDataPath = await getUserDataPath();
  const pathLabel = document.getElementById('userdata-path-label');
  if (pathLabel && userDataPath) {
    pathLabel.textContent = `Данные: ${userDataPath}`;
  }
}

document.addEventListener('DOMContentLoaded', bootstrap);
