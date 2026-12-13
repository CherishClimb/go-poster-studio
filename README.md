# Go Poster Studio · 围棋海报编辑器

A standalone, local-first poster editor for international Go friendship events. No server, npm installation, API keys, or JavaScript libraries are required. A licensed brush font is bundled with the app.

[Open Go Poster Studio](https://cherishclimb.github.io/go-poster-studio/) · [Source repository](https://github.com/CherishClimb/go-poster-studio)

## 使用 / Nutzung

Open `index.html` in a recent Chrome, Edge, Firefox or Safari browser. Choose one of four photo templates or nine templates without participant photos, select a language, and edit the seven preset text fields, fill in two teams of eight players, and optionally add custom text with adjustable position, size, color and alignment. Upload a photo or illustration by clicking its placeholder. The PDF and PNG buttons download an A4 portrait poster (2520 × 3564 px). PDF is image-based, not editable text. Save a project as JSON to reopen and continue editing later; it contains the photos and text. Keep it private.

新增六个无照片模板：**书卷擂台、朱砂双城、维港棋风、黑金擂主、柏林连线、青春擂台**。默认赛事标题为「香港德国青少年网络围棋擂台赛」。德国黑红金、勃兰登堡门、香港紫荆花形与维港天际线均使用本地 Canvas 矢量绘制，不含照片或照片占位框。切换模板不会删除已选照片；切回原模板仍可使用。

六款模板均包含清晰的围棋棋盘及黑白落子：中文书卷版使用十三路棋盘，其余版式使用九路棋盘。棋盘与棋子由 Canvas 本地绘制，与标题、队员名单分区排版，并随 PNG/PDF 一起导出。

「**暗夜棋局**」采用原创生成的低视角围棋背景：暖色木纹、透视网格、立体黑色与象牙白棋子。名单与石子主体分区，点阵城市轮廓缩小下移，保留白色衬线标题和橙色笔触。「**双城友谊 · 水彩**」取代旧的双城棋境模板，使用毛笔标题、斯图加特与香港建筑、中央棋盘、蓝红笔触队名及下方两组八人名单。旧双城棋境项目打开时会自动转为水彩版，文字与队员资料保留。参考图中的参赛者资料及赞助商标志没有复制。

在「字体与字号」选择整张海报的字体，也可为各标题、队名、姓名、段级位和自定义文字单独设置。支持黑体、宋体、系统楷体及内置的**马善政毛笔楷书**。字号留空时随模板，过大的文字会缩小至版面允许的尺寸。字体与字号会随项目 JSON 保存；旧版本项目自动使用原有模板排版。书卷模板在中文下采用从右至左的双列竖排，德文下使用横排以保持可读性。

## GitHub Pages

Create an independent public repository named `go-poster-studio` and push this source to `main`. In **Settings → Pages → Build and deployment**, select **GitHub Actions**. The workflow in `.github/workflows/pages.yml` tests every pull request and automatically deploys pushes to `main`. It can also be started manually from the Actions tab. No backend or build framework is needed.

The workflow runs `node --test`, then `node scripts/prepare.mjs`. The preparation script recreates `_site` and copies **only `index.html`, `.nojekyll`, the fixed artwork bundle, the bundled font stylesheet and its license/attribution files**, so local project files and test exports cannot enter the published artifact. Deployment uses GitHub's built-in token with Pages write permission and an OIDC token; no stored deployment secret is required. See [GitHub's custom workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

After the workflow succeeds, use the public URL shown in its `github-pages` deployment environment. Repository creation and Pages enablement require an authenticated GitHub account with administration access.

## Project structure and development

| File | Purpose |
| --- | --- |
| `index.html` | Complete application: CSS, editor markup, translations, state, canvas rendering, local project import and export |
| `.nojekyll` | Disable Jekyll processing for static hosting |
| `assets/brush-font.css` | Ma Shan Zheng font embedded as a data URL; no external font service |
| `assets/fonts/` | Font license, upstream source and checksum |
| `assets/artwork.js` | Fixed generated backgrounds embedded as data URLs for offline export |
| `assets/artwork/` | Three reviewed synthetic source PNGs and generation prompts; no participant data |
| `scripts/pack-artwork.mjs` | Rebuild the fixed artwork bundle from the three allowlisted source images |
| `.gitignore` | Exclude saved JSON projects, images, PDFs, archives and generated output |
| `tests/app.test.mjs` | Dependency-free Node tests against the actual inline application script, with DOM and canvas doubles |
| `scripts/prepare.mjs` | Prepare an allowlisted static deployment directory |
| `.github/workflows/pages.yml` | Test pull requests; test and deploy `main` |

Application logic remains in one HTML file, with a local font stylesheet, a fixed image-data bundle and no JavaScript libraries. Download the entire repository folder, including `assets`, for offline use. Node 24 is needed only for development checks and the deployment script; users can open the HTML directly. For a local preview, run `python -m http.server 8766 --bind 127.0.0.1` and visit `http://127.0.0.1:8766`. This is a development file server, not an application backend.

Run checks with `node --test`. These cover all thirteen designs in all three languages, sixteen players and ranks, custom text, preservation of edited text across language changes, project round trips and validation, corrupt-photo handling, failed PNG encoding, PDF byte offsets, privacy restrictions, photo-free rendering, typography persistence, legacy projects, artwork decoding and font-loading failures. Canvas doubles do not verify actual browser rendering; also follow the browser checklist below. When changing fixed raster art, update the exact file list in `scripts/pack-artwork.mjs`, document its origin and regenerate the bundle. Keep all personal images excluded.

## Adding a poster template

1. Add a stable identifier to `themes` in `index.html` (for example `festival`). Keep existing identifiers so saved projects stay compatible.
2. Append its translated display name at the corresponding index of `I.zh.styles`, `I.tw.styles` and `I.de.styles`.
3. Add a palette to `P`, using the existing keys (`bg`, `text`, `muted`, `a`, `b`, `line`, `card`, `photo`, `head`, `font`), and a matching CSS swatch class.
4. For a photo template, add a case to `background(g,p)` for decorative canvas elements. For a photo-free template, also add the identifier to `textThemes`, add a case to `drawTextPoster(g,p)`, and reuse its roster helpers. The `typeface` palette property supplies its default font. Reuse `team()`, `photo()` and text helpers. The shared canvas is 840 × 1188 units, and exports render it at 3× resolution. Keep decorations outside text and player areas.
5. If the template needs a layout variation, make it an explicit conditional in the relevant drawing helper; discuss substantial changes before altering existing templates. Keep the two teams of eight and the seven content fields intact.
6. Add the identifier to the rendering test's theme list, then verify every language, long names, photos, custom text, save/reopen, PNG and PDF in a real browser. Add only synthetic assets to tests, never participant data.

## Browser verification checklist

- Switch through all thirteen styles in German, Simplified Chinese and Traditional Chinese. Check glyphs and long German headings.
- Enter names and `8k` / `1d` ranks for both teams. Upload and remove a synthetic image; ensure it appears in the preview.
- Edit each preset field; add text and change its position, size, color and alignment, then remove it.
- Save a project, reload, reopen it and confirm every field, image and extra text returns. Invalid JSON or corrupt embedded images must leave the current project intact.
- Download PNG and PDF; check 2520 × 3564 px PNG and a single A4 portrait PDF with the same content. PDF text is rasterized.
- Check a narrow mobile viewport for horizontal overflow and usable controls.
- In browser developer tools, confirm that edits, local image selection, project reopening and exports make no remote requests. Loading a hosted page itself contacts the hosting provider.

Verification on 13 December 2026: the original ten Node checks passed before deployment. The expanded suite now has twenty-one checks covering all thirty-nine template/language combinations. Chromium browser checks confirmed language and style switching, sixteen editable names/ranks, custom text controls, local synthetic-photo selection, project saving and reopening with the photo and style restored, and successful PNG/PDF downloads without console errors. The downloaded PNG is 2520 × 3564 px; Poppler reports a single A4 page (595.276 × 841.89 pt) and its rendered page was visually inspected. A 390 px mobile viewport showed no horizontal overflow. Other browser engines and physical printing have not been tested.

For the six added templates, all six PNG exports were visually inspected with synthetic player names. Separate browser checks confirmed global and per-field fonts and sizes survive save/reload/reopen, the photo-free editor exposes zero photo inputs, brush text appears in PNG and a rendered A4 PDF, and German, Traditional Chinese and a 390 px viewport remain usable. All decorative symbols are local vector motifs rather than official flag artwork or photos.

## Privacy / Datenschutz

The editor contains no analytics, accounts, third-party font loading or upload endpoints. Images and typed data stay in the browser; exporting a PDF, PNG or JSON creates a local file. Reloading the page resets the editor; save the JSON if you want to resume. Never commit actual participant photos, names or saved project files to the public repository. Obtain appropriate consent before sharing posters containing minors' personal information; avatars and nicknames are alternatives. System fonts and fallback glyphs depend on fonts installed on the user's device. The bundled brush face is provided under SIL OFL 1.1; see `assets/fonts/OFL.txt`. Some Traditional Chinese and Latin characters may fall back to a system font.

A Content Security Policy blocks application network connections, forms, plugins and remote images. Stylesheets can load from the same origin; font bytes can load only from embedded data URLs. The fixed font stylesheet never contains user-entered text or participant data. Export waits for the selected brush font to load. Photos selected through the file picker are decoded and resized locally to at most 1000 pixels on the longest side, then embedded as JPEG data URLs. Reopened projects accept embedded JPEG, PNG or WebP data URLs only; they cannot load a remote participant image. Imported photos are decoded before replacing the current project, so a corrupt image produces a localized error instead of silently vanishing from the poster. No automatic storage is used.

The three reviewed generated backgrounds are bundled as image data in a same-origin static script. Participant data is never added to this bundle. Export waits for artwork decoding and reports a failure if it cannot load. The final dark board has six stones: four in the background and a white 3–3 / black 4–4 corner pair. Browser exports of the revised dark and illustrated city templates were checked on 13 December 2026; both PNG and PDF downloads succeeded without console errors, and the rendered PDFs were visually inspected. The dark PDF is one A4 page. The illustrated template also passed save/reload/reopen with synthetic names and German text.

Saved project JSON files contain personal data, including the embedded photos. Keep them outside the repository when possible. Ignore rules provide a safeguard, but can be overridden with `git add -f`; review `git diff --cached` before every commit. The publishing allowlist is a second safeguard. GitHub Pages receives ordinary website requests, but the application never sends poster content to GitHub or another server.

The watercolor friendship template was checked with sixteen synthetic names and ranks in Chromium, including German text and save/reload/reopen. Its exported PDF was rendered and visually inspected as a single A4 page. Legacy cityboard project migration and template-specific calligraphy font loading are covered by automated checks.

「**金色山海 · 无名单**」模板保留浅蓝金色风景、德国山间城堡、香港海港和前景棋盘，只显示可编辑的顶部短句、标题、副标题、日期与底部文字；不渲染队名、选手姓名、段级位或照片。该模板下隐藏队员面板与队名输入，原数据仍保留在项目中，切回其他模板可继续使用。

The roster-free panorama was checked with synthetic participant data present: its PNG/PDF contain no names or ranks, its player and team-name controls are hidden, and switching back restores the original names. Both exports succeeded without browser errors; the rendered PDF was visually inspected.

可为整张海报统一设置文字颜色，也可单独设置标题、副标题、日期、队名、姓名、段级位及底部文字的颜色。「恢复默认」清除该项自定义颜色；单项设置优先于全局设置，颜色随项目保存。原有自定义文字继续使用自己的颜色选择器。双城棋旅模板及其人物插画已移除，旧项目自动使用双城友谊水彩版，保留原文字与队员资料。

Browser verification of text colors: global and title-specific colors reached PNG and a visually inspected PDF. Save/reload/reopen preserved both selections; resetting the title restored global-color inheritance without console errors.
