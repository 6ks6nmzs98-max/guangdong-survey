async function loadPosterConfig() {
  const urlNode = document.querySelector('#public-url');

  try {
    const response = await fetch('./site-config.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`Config unavailable: ${response.status}`);

    const config = await response.json();
    urlNode.textContent = config.url;
  } catch {
    urlNode.textContent = '请通过本地服务器或 GitHub Pages 打开此海报。';
  }
}

loadPosterConfig();
