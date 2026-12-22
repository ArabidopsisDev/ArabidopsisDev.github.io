(() => {
  const get = id => document.getElementById(id);
  const entries = [...document.querySelectorAll('.entries a')];
  const tabs = [...document.querySelectorAll('.tabs button')];
  const baseUrl = get('library').dataset.url;
  const search = get('search');
  const group = get('group');
  const text = get('text');
  const save = get('save');
  const dialog = document.querySelector('dialog');
  let current, blobUrl, timer;

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      get('feedback').textContent = '已复制';
      clearTimeout(timer);
      timer = setTimeout(() => { get('feedback').textContent = ''; }, 1600);
    } catch {
      const field = dialog.querySelector('textarea');
      field.value = value;
      dialog.showModal();
      field.select();
    }
  }

  function filter() {
    const normalize = s => s.toLowerCase().replace(/v(?=\d)/g, '').replace(/[\s.-]/g, '');
    const query = normalize(search.value);
    let count = 0;
    for (const entry of entries) {
      const item = entry.dataset;
      const matches = normalize([item.base, item.original, item.id, item.name, item.summary, item.group, item.slug].join(' ')).includes(query);
      entry.hidden = !matches || (group.value !== '' && group.value !== item.group);
      if (!entry.hidden) count++;
    }
    get('count').textContent = count + ' 项';
    get('empty').hidden = count > 0;
  }

  function reset() {
    search.value = group.value = '';
    filter();
  }

  function preview() {
    const year = get('year').value.trim() || '[year]';
    const owner = get('owner').value.trim() || '[copyright holder]';
    text.textContent = current.querySelector('template').content.textContent
      .replace('[year] [copyright holder]', () => year + ' ' + owner);
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    // A text/plain download can silently turn LICENSE into LICENSE.txt in Chrome.
    blobUrl = URL.createObjectURL(new Blob([text.textContent], { type: 'application/octet-stream' }));
    save.href = blobUrl;
  }

  function snippets(target, examples) {
    const panel = get(target);
    panel.replaceChildren();
    for (const [label, value] of examples) {
      const row = get('snippet').content.cloneNode(true);
      row.querySelector('h3').textContent = label;
      row.querySelector('pre').textContent = value;
      const button = row.querySelector('button');
      button.setAttribute('aria-label', '复制 ' + label);
      button.addEventListener('click', () => copy(value));
      panel.append(row);
    }
  }

  function select(entry) {
    if (entry.hidden) reset();
    current?.removeAttribute('aria-current');
    current = entry;
    entry.setAttribute('aria-current', 'true');
    const item = entry.dataset;
    const url = baseUrl + item.file;
    const badge = item.id.slice('LicenseRef-'.length).replaceAll('-', '--');
    get('title').textContent = item.name;
    get('type').textContent = item.group;
    get('source').textContent = item.original + ' 原文 ↗';
    get('source').href = item.source;
    get('summary').textContent = item.summary;
    get('direct').href = './' + item.file;
    document.title = item.base + ' — No Claude 许可证库 — Arabidopsis';
    preview();
    text.scrollTop = 0;
    snippets('examples', [
      ['README.md', `[${item.name}](./LICENSE)`],
      ['Markdown 徽章', `[![License: ${item.name}](https://img.shields.io/badge/License-${badge}-175643.svg)](./LICENSE)`],
      ['源码头（按语言添加注释符）', 'SPDX-License-Identifier: ' + item.id],
      ['自定义 SPDX 标识', item.id],
      ['package.json', '"license": "SEE LICENSE IN LICENSE"'],
      ['Cargo.toml · [package]（移除原 license 字段）', 'license-file = "LICENSE"'],
      ['pyproject.toml · [project]（PEP 639）', `license = "${item.id}"\nlicense-files = ["LICENSE"]`],
      ['NuGet（LICENSE 与项目文件同目录）', `<PropertyGroup>
  <PackageLicenseFile>LICENSE</PackageLicenseFile>
</PropertyGroup>
<ItemGroup>
  <None Include="LICENSE" Pack="true" PackagePath="" />
</ItemGroup>`],
      ['HTML', `<a href="./LICENSE" rel="license">${item.name}</a>`],
      ['模板来源', item.name + ' — ' + baseUrl + '#' + item.slug]
    ]);
    snippets('commands', [
      ['TXT 直链', url],
      ['curl', `curl -fL "${url}" -o "${item.file}"`],
      ['wget', `wget "${url}" -O "${item.file}"`],
      ['PowerShell', `Invoke-WebRequest -Uri "${url}" -OutFile ".\\${item.file}"`]
    ]);
  }

  // Fragment names are stable even when the list is filtered or reordered.
  function route() {
    const slug = location.hash.slice(1);
    const entry = entries.find(a => a.dataset.slug === slug);
    if (!entry && slug && current) return;
    select(entry || entries[0]);
    const list = current.parentElement;
    const offset = current.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (offset < 0 || offset + current.offsetHeight > list.clientHeight) list.scrollTop += offset;
    if (entry && matchMedia('(max-width: 800px)').matches) get('detail').scrollIntoView();
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      for (const button of tabs) {
        button.setAttribute('aria-pressed', String(button === tab));
        get(button.getAttribute('aria-controls')).hidden = button !== tab;
      }
    });
  }
  for (const entry of entries) {
    entry.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== entry.hash) history.pushState(null, '', entry.hash);
      select(entry);
      if (matchMedia('(max-width: 800px)').matches || event.detail === 0 || get('detail').getBoundingClientRect().top < 75) {
        get('title').focus({ preventScroll: true });
        get('detail').scrollIntoView();
      }
    });
  }
  get('reset').addEventListener('click', reset);
  search.addEventListener('input', filter);
  search.addEventListener('keydown', e => {
    if (e.key === 'Enter') entries.find(entry => !entry.hidden)?.click();
  });
  group.addEventListener('change', filter);
  get('year').addEventListener('input', preview);
  get('owner').addEventListener('input', preview);
  get('copy').addEventListener('click', () => copy(text.textContent));
  get('share').addEventListener('click', () => copy(baseUrl + '#' + current.dataset.slug));
  window.addEventListener('hashchange', route);
  filter();
  route();
})();
