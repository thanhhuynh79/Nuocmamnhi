import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/chapters.css';
import { initI18n } from './engine/i18n';
import { initUI } from './engine/ui';

async function boot(): Promise<void> {
  initUI();
  await initI18n();
}

void boot();
