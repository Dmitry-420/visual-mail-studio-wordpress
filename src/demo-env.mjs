const entries = {
  'quest.jpg': 'Adventure', 'battle.jpg': 'Battle', 'escape.jpg': 'Escape', 'recon.jpg': 'Recon',
  'logo.png': 'QuantumPlay', 'vk.png': 'VK', 'telegram.png': 'Telegram', 'youtube.png': 'YouTube',
  'app-store.png': 'App Store', 'google-play.png': 'Google Play',
};
export const MSF = Object.freeze({
  images: new URL('./templates/', location.href).href,
  home: 'https://example.invalid/', site: 'Visual Mail Studio', url: 'https://example.invalid/demo/',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
});
export const media = Object.entries(entries).map(([name, alt]) => ({ url: MSF.images + name, alt }));
export const isDemoImage = (url) => media.some((item) => item.url === url);
export const vertical = matchMedia('(max-width: 650px)').matches;

export function selectDemoImage(onSelect) {
  const dialog = document.createElement('dialog');
  dialog.className = 'vms-demo-media';
  dialog.setAttribute('aria-label', 'Demo media library');
  const title = document.createElement('h2');
  title.textContent = 'Demo media library';
  const done = document.createElement('button');
  done.type = 'button';
  done.textContent = 'Close';
  done.onclick = () => dialog.close();
  const grid = document.createElement('div');
  dialog.append(title, done, grid);
  for (const item of media) {
    const button = document.createElement('button');
    button.type = 'button';
    const image = document.createElement('img');
    image.src = item.url;
    image.alt = '';
    button.append(image, item.alt);
    button.onclick = () => { dialog.close(); onSelect(item); };
    grid.append(button);
  }
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

// Links in the editor are specimens, never navigation targets.
document.addEventListener('click', (event) => {
  if (event.target.closest?.('a')) event.preventDefault();
});
document.addEventListener('auxclick', (event) => {
  if (event.target.closest?.('a')) event.preventDefault();
});