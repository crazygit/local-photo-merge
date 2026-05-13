import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const htmlPath = new URL("./local-photo-merge.html", import.meta.url);
const readmePath = new URL("./README.md", import.meta.url);

async function readPage() {
  return readFile(htmlPath, "utf8");
}

async function readReadme() {
  return readFile(readmePath, "utf8");
}

test("page exposes the expected local photo merge controls", async () => {
  const html = await readPage();

  assert.match(html, /<input[^>]+type="file"[^>]+multiple/i);
  assert.match(html, /accept="image\/\*"/i);
  assert.match(html, /id="layoutSelect"/);
  for (const layout of ["auto", "horizontal", "vertical", "cols-2", "cols-3"]) {
    assert.match(html, new RegExp(`value="${layout}"`));
  }
  assert.match(html, /id="spacingInput"/);
  assert.match(html, /生成文件最大MB/);
  assert.doesNotMatch(html, />最大文件 MB</);
  assert.match(html, /id="maxSizeInput"/);
  assert.match(html, /id="backgroundColorInput"[^>]+value="#ffffff"/i);
  assert.match(html, /id="previewCanvas"/);
  assert.match(
    html,
    /<footer class="site-footer">\s*<a href="https:\/\/github\.com\/crazygit\/local-photo-merge" target="_blank" rel="noopener noreferrer">GitHub 源码地址<\/a>\s*<\/footer>/
  );
  assert.doesNotMatch(html, /项目开源：/);
  assert.doesNotMatch(html, /id="downloadButton"/);
  assert.doesNotMatch(html, />下载 JPG</);
});

test("page embeds SortableJS and keeps image processing local", async () => {
  const html = await readPage();

  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+href=["']https?:\/\//i);
  assert.match(html, /https:\/\/github\.com\/crazygit\/local-photo-merge/);
  assert.doesNotMatch(html, /cdn\.jsdelivr\.net/);
  assert.match(html, /Sortable\.min\.js v1\.15\.7/);
  assert.match(html, /Sortable\.create/);
  assert.match(html, /canvas\.toBlob/);
  assert.doesNotMatch(html, /\bfetch\s*\(/);
  assert.doesNotMatch(html, /\bXMLHttpRequest\b/);
  assert.doesNotMatch(html, /\bFormData\b/);
});

test("page implements merge and target-size compression helpers", async () => {
  const html = await readPage();

  assert.match(html, /async function mergeImages/);
  assert.match(html, /async function compressCanvasToTarget/);
  assert.match(html, /function computeLayout/);
  assert.match(html, /function drawRotatedImage/);
  assert.match(html, /function formatBytes/);
});

test("page automatically downloads after generating the merged JPG", async () => {
  const html = await readPage();

  assert.match(html, /function downloadBlob/);
  assert.match(html, /link\.download = "merged-photo\.jpg"/);
  assert.match(html, /link\.click\(\)/);
  assert.match(html, /downloadBlob\(compressed\.blob\)/);
  assert.doesNotMatch(html, /refs\.downloadButton/);
});

test("page escapes local filenames and uses compatible id generation", async () => {
  const html = await readPage();

  assert.match(html, /function escapeHtml/);
  assert.match(html, /escapeHtml\(item\.file\.name\)/);
  assert.match(html, /window\.crypto\s*&&\s*window\.crypto\.randomUUID/);
});

test("page refreshes preview after image and control changes", async () => {
  const html = await readPage();

  assert.match(html, /function schedulePreviewUpdate/);
  assert.match(html, /async function updatePreview/);
  assert.match(html, /copyCanvasToPreview\(preview\.canvas\)/);
  assert.match(html, /addFiles[\s\S]*schedulePreviewUpdate\(\)/);
  assert.match(html, /onEnd\(\)[\s\S]*schedulePreviewUpdate\(\)/);
  assert.match(html, /removeItem[\s\S]*schedulePreviewUpdate\(\)/);
  assert.match(html, /rotateItem[\s\S]*schedulePreviewUpdate\(\)/);
  assert.match(html, /control\.addEventListener\("input"[\s\S]*schedulePreviewUpdate\(\)/);
});

test("page keeps the preview visible while the photo controls scroll", async () => {
  const html = await readPage();

  assert.match(html, /\.app\s*{[\s\S]*display:\s*flex/);
  assert.match(html, /\.app\s*{[\s\S]*min-height:\s*100vh/);
  assert.match(html, /\.app\s*{[\s\S]*width:\s*100%/);
  assert.match(html, /\.workspace\s*{[\s\S]*flex:\s*1/);
  assert.match(html, /\.site-footer\s*{[\s\S]*margin-top:\s*auto/);
  assert.match(html, /@media \(max-width: 880px\)[\s\S]*\.workspace\s*{[\s\S]*flex:\s*none/);
  assert.match(html, /@media \(max-width: 880px\)[\s\S]*\.site-footer\s*{[\s\S]*margin-top:\s*18px/);
  assert.match(html, /class="panel preview-panel"/);
  assert.match(html, /\.preview-panel\s*{[\s\S]*position:\s*sticky/);
  assert.match(html, /\.preview-panel\s*{[\s\S]*top:\s*24px/);
  assert.match(html, /\.preview-wrap\s*{[\s\S]*display:\s*grid/);
  assert.match(html, /@media \(max-width: 880px\)[\s\S]*\.preview-panel\s*{[\s\S]*position:\s*static/);
  assert.match(html, /@media \(max-width: 880px\)[\s\S]*\.preview-wrap\s*{[\s\S]*min-height:\s*220px/);
  assert.match(html, /@media \(max-width: 880px\)[\s\S]*#previewCanvas\s*{[\s\S]*max-height:\s*42vh/);
  assert.match(html, /@media \(max-width: 520px\)[\s\S]*\.preview-wrap\s*{[\s\S]*min-height:\s*180px/);
});

test("page uses a modern theme and prominent privacy message", async () => {
  const html = await readPage();

  assert.match(html, /--accent:\s*#14b8a6/);
  assert.match(html, /--privacy-bg:\s*#ecfdf5/);
  assert.match(html, /class="privacy-card"/);
  assert.match(html, /class="privacy-label"/);
  assert.match(html, /照片只在本机浏览器内处理/);
  assert.match(html, /不会上传服务器/);
  assert.match(html, /不需要联网/);
  assert.match(html, /个人照片不会离开你的电脑/);
  assert.doesNotMatch(html, /断网也能使用/);
  assert.doesNotMatch(html, /拖拽排序库已内嵌在页面中/);
  assert.doesNotMatch(html, /拖拽排序库加载失败/);
  assert.match(html, /\.privacy-card\s*{[\s\S]*border:\s*1px solid var\(--privacy-line\)/);
});

test("README describes offline usage without CDN dependency", async () => {
  const readme = await readReadme();

  assert.match(readme, /真正离线可用/);
  assert.match(readme, /!\[local-photo-merge 使用效果图\]\(\.\/demo\.png\)/);
  assert.match(readme, /不需要联网/);
  assert.match(readme, /local-photo-merge\.html/);
  assert.match(readme, /直接使用：打开下面的地址/);
  assert.match(
    readme,
    /\[https:\/\/share\.wiseturtles\.com\/local-photo-merge\.html\]\(https:\/\/share\.wiseturtles\.com\/local-photo-merge\.html\)/
  );
  assert.match(readme, /下面两个地址下载 `local-photo-merge\.html` 到电脑/);
  assert.match(readme, /GitHub 原始文件下载到本地/);
  assert.match(readme, /代理 CDN 下载到本地/);
  assert.match(
    readme,
    /\[https:\/\/raw\.githubusercontent\.com\/crazygit\/local-photo-merge\/main\/local-photo-merge\.html\]\(https:\/\/raw\.githubusercontent\.com\/crazygit\/local-photo-merge\/main\/local-photo-merge\.html\)/
  );
  assert.match(
    readme,
    /\[https:\/\/gh-proxy\.com\/https:\/\/raw\.githubusercontent\.com\/crazygit\/local-photo-merge\/main\/local-photo-merge\.html\]\(https:\/\/gh-proxy\.com\/https:\/\/raw\.githubusercontent\.com\/crazygit\/local-photo-merge\/main\/local-photo-merge\.html\)/
  );
  assert.ok(
    readme.indexOf("https://share.wiseturtles.com/local-photo-merge.html") <
      readme.indexOf("https://raw.githubusercontent.com/crazygit/local-photo-merge/main/local-photo-merge.html")
  );
  assert.match(readme, /node --test local-photo-merge\.test\.mjs/);
  assert.doesNotMatch(readme, /依赖\s*CDN|从\s*CDN\s*加载/);
});
