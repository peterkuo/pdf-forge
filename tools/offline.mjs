import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const escapeHtml = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

// Package the original markup plus vendored PDF engines (pdf-lib + PDF.js + worker),
// never a visitor's live files or preferences.
export function offlineHTML() {
  const source = read('index.html');
  const scriptOrder = [...source.matchAll(/<script defer src="\.\/([^"]+)"><\/script>/g)]
    .map(match => match[1])
    .filter(file => !['site.js', 'download.js', 'versions.js'].includes(file));

  // Inject pdf.worker.min.js right after pdf.min.js so PDF.js automatically runs
  // its built-in in-process worker on file:// with zero network or Blob requests.
  const expanded = [];
  for (const file of scriptOrder) {
    expanded.push(file);
    if (file === 'vendor/pdf.min.js') {
      expanded.push('vendor/pdf.worker.min.js');
    }
  }

  const scripts = expanded.map(file => {
    const code = read(file);
    if (/<\/script/i.test(code)) throw Error('Unsafe inline script in ' + file);
    const label = file.startsWith('vendor/') ? ` data-vendor="${file}"` : '';
    return `<script${label}>\n${code}\n</script>`;
  });

  const mitNotice = escapeHtml(read('LICENSE').trimEnd());
  const pdfLibNotice = escapeHtml(read('vendor/PDF-LIB-LICENSE.md').trimEnd());
  const pdfJsNotice = escapeHtml(read('vendor/PDFJS-LICENSE.txt').trimEnd());

  return source
    .replace(/<!-- web:head -->[\s\S]*?<!-- \/web:head -->/, () =>
      '<meta name="robots" content="noindex">\n  <style>\n' + read('style.css') + '\n  </style>')
    .replace(/ *<!-- web:install -->[\s\S]*?<!-- \/web:install -->\n/, '    <p data-text="fixedVersion"></p>\n')
    .replace(/<a href="\.\/vendor\/PDF-LIB-LICENSE\.md"[^>]*>([^<]+)<\/a>/, (_, label) =>
      `<details dir="ltr" lang="en"><summary>${label}</summary><pre>${pdfLibNotice}</pre></details>`)
    .replace(/<a href="\.\/vendor\/PDFJS-LICENSE\.txt"[^>]*>([^<]+)<\/a>/, (_, label) =>
      `<details dir="ltr" lang="en"><summary>${label}</summary><pre>${pdfJsNotice}</pre></details>`)
    .replace(/<a href="\.\/LICENSE" dir="ltr">([^<]+)<\/a>/, (_, label) =>
      `<details dir="ltr" lang="en"><summary>${label}</summary><pre>${mitNotice}</pre></details>`)
    .replace('</body>', () => scripts.join('\n') + '\n</body>');
}

export function buildOffline() {
  writeFileSync('offline.html', offlineHTML());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildOffline();
