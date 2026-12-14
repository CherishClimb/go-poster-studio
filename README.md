# Go Poster Studio · 围棋海报编辑器

A standalone, local-first poster editor for international Go friendship events. No server, npm installation, API keys, or JavaScript libraries are required. Licensed brush, sans and serif fonts are bundled with the app.

[Open Go Poster Studio](https://cherishclimb.github.io/go-poster-studio/) · [Source repository](https://github.com/CherishClimb/go-poster-studio)

## 使用 / Nutzung

Open `index.html` in a recent Chrome, Edge, Firefox or Safari browser. Choose one of four photo templates or eleven templates without participant photos, select a language, and edit the seven preset text fields, fill in two teams of eight players, and optionally add custom text with adjustable position, size, color and alignment. Upload a photo or illustration by clicking its placeholder. The PDF and PNG buttons download an A4 portrait poster (2520 × 3564 px). PDF is image-based, not editable text. **Save project** stores the poster under a name in this browser; **My projects** reopens it directly, so there is no file to look for. Backup files (JSON) can be exported and imported from the same window to move a poster to another computer.

### 保存与继续编辑

「**保存项目**」（Ctrl+S）把海报连同文字、照片、字体与颜色保存到本机浏览器；「**我的项目**」显示缩略图列表，点击即可打开继续编辑，也可重命名、删除、新建或另存。项目不会跨设备同步，清除浏览器数据会一并删除，重要项目请导出备份文件。关闭页面或打开其他项目前，未保存的修改会有提示。

### 海报文字翻译

切换语言时，标题、副标题、日期、队名、底部文字和自定义文字会一起翻译，队员姓名和段级位保持不变。

- 简体 ↔ 繁体（香港用字）由内置词表离线转换，适用于所有浏览器。
- 中文 ↔ 德文使用浏览器内置的本机翻译（桌面版 Chrome）。首次使用需下载语言包，可能要几分钟；海报文字不会发送到任何服务器。其他浏览器会保留原文并提示需要手动填写的项目，填写一次后切换语言会自动记住。
- 每种语言的措辞分别保存，切回原语言会恢复原文。修改译文只影响该语言；修改最初输入的文字后，其他语言会重新翻译。也可用「以当前文字为准，重新翻译其他语言」。机器翻译请在发布前检查。

### 双语海报 / Zweisprachige Plakate

语言菜单中的「**雙語：繁體中文 / Deutsch**」和「**Zweisprachig: Deutsch / 繁體中文**」让每项文字同时显示两种语言：第一语言为主，第二语言在其正下方，默认字号为主文字的 65%（小字不低于可读尺寸）。标题、队名、日期、其他短句和自定义文字均适用，十五个模板都支持；队员姓名与段级位只显示一次。

- 选择双语后自动填入两种语言，之后可分别编辑文字、字体、字号、字重和颜色。第二语言留空则不显示。
- 修改主要文字后，未手动改过的第二语言会自动更新；手动改过的保留原样，并提示检查。
- 切换模式时，两种语言的已输入内容都会保留；字体、字重和颜色跟随文字，字号跟随主次位置。保存、重新打开和备份文件均包含双语设置。
- 书法字体只用于中文，德文默认使用无衬线字体。长标题只在词语之间换行，必要时缩小，不会拆开德文单词。

### 队员位置名称

| 语言 | 第 1–8 位 |
| --- | --- |
| 繁體中文 | 先鋒、副先鋒、三將、四將、五將、六將、副將、主將 |
| 简体中文 | 先锋、副先锋、三将、四将、五将、六将、副将、主将 |
| Deutsch | Startspieler, 2. Spieler, 3. Spieler, 4. Spieler, 5. Spieler, 6. Spieler, Vizekapitän, Kapitän |

位置名称与队员姓名使用相同的字体、字号和字重，双语海报只显示主要语言。除照片模板外，所有带名单的模板共用同一名单版式：位置、姓名、级位同行排列，级位与最长姓名相隔约一个字，姓名过长时整份名单统一缩小。照片模板的位置名称只显示在未上传照片的占位框内。

新增六个无照片模板：**书卷擂台、朱砂双城、维港棋风、黑金擂主、柏林连线、青春擂台**。默认赛事标题为「香港德国青少年网络围棋擂台赛」。德国黑红金、勃兰登堡门、香港紫荆花形与维港天际线均使用本地 Canvas 矢量绘制，不含照片或照片占位框。切换模板不会删除已选照片；切回原模板仍可使用。

六款模板均包含清晰的围棋棋盘及黑白落子：中文书卷版使用十三路棋盘，其余版式使用九路棋盘。棋盘与棋子由 Canvas 本地绘制，与标题、队员名单分区排版，并随 PNG/PDF 一起导出。

「**暗夜棋局**」采用原创生成的低视角围棋背景：暖色木纹、透视网格、立体黑色与象牙白棋子。名单与石子主体分区，点阵城市轮廓缩小下移，保留白色衬线标题和橙色笔触。「**双城友谊 · 水彩**」取代旧的双城棋境模板，使用毛笔标题、斯图加特与香港建筑、中央棋盘、蓝红笔触队名及下方两组八人名单。旧双城棋境项目打开时会自动转为水彩版，文字与队员资料保留。参考图中的参赛者资料及赞助商标志没有复制。

在「字体与字号」选择整张海报的字体，也可为各标题、队名、姓名、段级位和自定义文字单独设置。支持系统黑体、宋体、楷体，以及内置的**马善政毛笔楷书、正风毛笔、莫大毛笔、字屿云游手书、仓耳周珂正大榜书、漓雨手书、思源黑体、思源宋体**。菜单以实际字形显示字体名称，并按字体提供可用字重；大字体只在选用时下载（每个约 6–22 MB）。未收录的字依次改用其他内置毛笔字体、思源字体和系统字体，并在编辑器中提示。各字体授权与未收录字体见 `assets/fonts/README.md`。字号留空时随模板，过大的文字会缩小至版面允许的尺寸。字体与字号会随项目 JSON 保存；旧版本项目自动使用原有模板排版。书卷模板在中文下采用从右至左的双列竖排，德文下使用横排以保持可读性。

## GitHub Pages

Create an independent public repository named `go-poster-studio` and push this source to `main`. In **Settings → Pages → Build and deployment**, select **GitHub Actions**. The workflow in `.github/workflows/pages.yml` tests every pull request and automatically deploys pushes to `main`. It can also be started manually from the Actions tab. No backend or build framework is needed.

The workflow runs `node --test`, then `node scripts/prepare.mjs`. The preparation script recreates `_site` and copies **only the allowlisted application files, the fixed artwork bundle and the fonts with their license files listed in `assets/fonts/files.mjs`**, so local project files and test exports cannot enter the published artifact. Deployment uses GitHub's built-in token with Pages write permission and an OIDC token; no stored deployment secret is required. See [GitHub's custom workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

After the workflow succeeds, use the public URL shown in its `github-pages` deployment environment. Repository creation and Pages enablement require an authenticated GitHub account with administration access.

## Project structure and development

| File | Purpose |
| --- | --- |
| `index.html` | Complete application: CSS, editor markup, translations, state, canvas rendering, local project import and export |
| `.nojekyll` | Disable Jekyll processing for static hosting |
| `assets/brush-font.css` | Ma Shan Zheng font embedded as a data URL; no external font service |
| `assets/font-library.css`, `assets/font-library.js` | Generated font faces and metadata (weights, coverage) |
| `assets/font-controls.js` | Font menu, weights, lazy loading and glyph fallback |
| `assets/fonts/` | Font files, name previews, licenses, coverage and checksums |
| `assets/text-translation.js` | Poster text translation and per-language wording |
| `assets/bilingual.js` | Bilingual modes: second-language styles, line breaking and stacked layout |
| `assets/script-conversion.js` | Generated offline Simplified/Hong Kong Traditional table (OpenCC) |
| `assets/project-library.js` | Named projects in IndexedDB, save and open dialogs |
| `scripts/prepare-fonts.py`, `scripts/pack-conversion.mjs` | Maintainer-only generators; sources live in ignored `.tools/` |
| `assets/artwork.js` | Fixed generated backgrounds embedded as data URLs for offline export |
| `assets/artwork/` | Four reviewed synthetic source PNGs and generation prompts; no participant data |
| `scripts/pack-artwork.mjs` | Rebuild the fixed artwork bundle from the four allowlisted source images |
| `.gitignore` | Exclude saved JSON projects, images, PDFs, archives and generated output |
| `tests/app.test.mjs` | Dependency-free Node tests against the actual inline application script, with DOM and canvas doubles |
| `scripts/prepare.mjs` | Prepare an allowlisted static deployment directory |
| `.github/workflows/pages.yml` | Test pull requests; test and deploy `main` |

Poster state, templates and export live in `index.html`; fonts, translation and the project library are small separate scripts. There are no JavaScript libraries. Download the entire repository folder, including `assets`, for offline use. Node 24 is needed only for development checks and the deployment script; users can open the HTML directly. For a local preview, run `python -m http.server 8766 --bind 127.0.0.1` and visit `http://127.0.0.1:8766`. This is a development file server, not an application backend.

Run checks with `node --test`. These cover all fifteen designs in all three languages and both bilingual modes, player position labels, poster text translation, the project library, sixteen players and ranks, custom text, preservation of edited text across language changes, project round trips and validation, corrupt-photo handling, failed PNG encoding, PDF byte offsets, privacy restrictions, photo-free rendering, typography persistence, legacy projects, artwork decoding and font-loading failures. Canvas doubles do not verify actual browser rendering; also follow the browser checklist below. When changing fixed raster art, update the exact file list in `scripts/pack-artwork.mjs`, document its origin and regenerate the bundle. Keep all personal images excluded.

## Adding a poster template

1. Add a stable identifier to `themes` in `index.html` (for example `festival`). Keep existing identifiers so saved projects stay compatible.
2. Append its translated display name at the corresponding index of `I.zh.styles`, `I.tw.styles` and `I.de.styles`.
3. Add a palette to `P`, using the existing keys (`bg`, `text`, `muted`, `a`, `b`, `line`, `card`, `photo`, `head`, `font`), and a matching CSS swatch class.
4. For a photo template, add a case to `background(g,p)` for decorative canvas elements. For a photo-free template, also add the identifier to `textThemes`, add a case to `drawTextPoster(g,p)`, and draw its players with `rosterLayout()` and `rosterRow()`. The `typeface` palette property supplies its default font. Reuse `team()`, `photo()` and text helpers. The shared canvas is 840 × 1188 units, and exports render it at 3× resolution. Keep decorations outside text and player areas.
5. If the template needs a layout variation, make it an explicit conditional in the relevant drawing helper; discuss substantial changes before altering existing templates. Keep the two teams of eight and the seven content fields intact. For bilingual posters, draw each text with `bilingualField()` or `bilingualStack()` when `state.second` is set; both place the second language below the first within the space you give them.
6. Add the identifier to the rendering test's theme list, then verify every language, long names, photos, custom text, save/reopen, PNG and PDF in a real browser. Add only synthetic assets to tests, never participant data.

## Browser verification checklist

- Switch through all fifteen styles in German, Simplified Chinese and Traditional Chinese. Check glyphs and long German headings.
- Enter names and `8k` / `1d` ranks for both teams. Upload and remove a synthetic image; ensure it appears in the preview.
- Edit each preset field; add text and change its position, size, color and alignment, then remove it.
- Save a project, reload, reopen it from My projects and confirm every field, image and extra text returns. Rename and delete it.
- Edit texts, switch through all three languages and back; confirm translations, unchanged player names and restored original wording.
- Select both bilingual modes; edit each language and its style, switch modes and reopen a saved project. The second language must stay below the first in every template, with names and ranks shown once.
- Export and import a backup file. Invalid JSON or corrupt embedded images must leave the current project intact.
- Download PNG and PDF; check 2520 × 3564 px PNG and a single A4 portrait PDF with the same content. PDF text is rasterized.
- Check a narrow mobile viewport for horizontal overflow and usable controls.
- In browser developer tools, confirm that edits, local image selection, project reopening and exports make no remote requests. Loading a hosted page itself contacts the hosting provider.

Verification on 13 December 2026: the original ten Node checks passed before deployment. The suite at that point had twenty-one checks covering all forty-two template/language combinations. Chromium browser checks confirmed language and style switching, sixteen editable names/ranks, custom text controls, local synthetic-photo selection, project saving and reopening with the photo and style restored, and successful PNG/PDF downloads without console errors. The downloaded PNG is 2520 × 3564 px; Poppler reports a single A4 page (595.276 × 841.89 pt) and its rendered page was visually inspected. A 390 px mobile viewport showed no horizontal overflow. Other browser engines and physical printing have not been tested.

Later on 13 December 2026 the font library, poster translation and project library were checked in Chromium with synthetic data, both over HTTP and opened as a local file: all forty-two template/language combinations, every font in German, Simplified, Traditional and Cantonese text, PNG and PDF export, German/Chinese on-device translation, and save, reload, reopen, update, rename and delete. No remote requests or console errors occurred and a 390 px viewport had no horizontal overflow. Firefox, Safari and Edge were not tested.

Both bilingual modes were checked in Chromium on the same day in all fourteen templates: rendered posters with default and very long texts, PNG and PDF compared with the preview, on-device translation after edits, separate second-language styles, mode switching, save/reload/reopen, a 390 px viewport and opening as a local file. The roster version of the golden landscape was added afterwards and passed the same checks.

For the six added templates, all six PNG exports were visually inspected with synthetic player names. Separate browser checks confirmed global and per-field fonts and sizes survive save/reload/reopen, the photo-free editor exposes zero photo inputs, brush text appears in PNG and a rendered A4 PDF, and German, Traditional Chinese and a 390 px viewport remain usable. All decorative symbols are local vector motifs rather than official flag artwork or photos.

## Privacy / Datenschutz

The editor contains no analytics, accounts, third-party font loading or upload endpoints. Images and typed data stay in the browser; exporting a PDF, PNG or JSON creates a local file. Projects are stored only when you choose Save, in this browser's IndexedDB on this device; anyone using the same browser profile can open them, so delete projects on shared computers. Reloading the page starts a new poster; reopen a saved one from My projects. German/Chinese translation runs in the browser's on-device translator; only the language pack is downloaded, by the browser itself. Never commit actual participant photos, names or saved project files to the public repository. Obtain appropriate consent before sharing posters containing minors' personal information; avatars and nicknames are alternatives. System fonts and fallback glyphs depend on fonts installed on the user's device. Bundled font licenses are in `assets/fonts/licenses/` and `assets/fonts/OFL.txt`.

A Content Security Policy blocks application network connections, forms, plugins and remote images. Stylesheets, fonts and font-name previews can load only from the same origin or embedded data URLs. The fixed font stylesheets never contain user-entered text or participant data. Export waits for the selected fonts to load and fails visibly if one cannot. Photos selected through the file picker are decoded and resized locally to at most 1000 pixels on the longest side, then embedded as JPEG data URLs. Reopened projects accept embedded JPEG, PNG or WebP data URLs only; they cannot load a remote participant image. Imported photos are decoded before replacing the current project, so a corrupt image produces a localized error instead of silently vanishing from the poster. Nothing is stored automatically.

The four reviewed generated backgrounds are bundled as image data in a same-origin static script. Participant data is never added to this bundle. Export waits for artwork decoding and reports a failure if it cannot load. The final dark board has six stones: four in the background and a white 3–3 / black 4–4 corner pair. Browser exports of the revised dark and illustrated city templates were checked on 13 December 2026; both PNG and PDF downloads succeeded without console errors, and the rendered PDFs were visually inspected. The dark PDF is one A4 page. The illustrated template also passed save/reload/reopen with synthetic names and German text.

Exported backup files contain personal data, including the embedded photos. Keep them outside the repository when possible. Ignore rules provide a safeguard, but can be overridden with `git add -f`; review `git diff --cached` before every commit. The publishing allowlist is a second safeguard. GitHub Pages receives ordinary website requests, but the application never sends poster content to GitHub or another server.

The watercolor friendship template was checked with sixteen synthetic names and ranks in Chromium, including German text and save/reload/reopen. Its exported PDF was rendered and visually inspected as a single A4 page. Legacy cityboard project migration and template-specific calligraphy font loading are covered by automated checks.

「**金色山海 · 无名单**」模板保留浅蓝金色风景、德国山间城堡、香港海港和前景棋盘，只显示可编辑的顶部短句、标题、副标题、日期与底部文字；不渲染队名、选手姓名、段级位或照片。该模板下隐藏队员面板与队名输入，原数据仍保留在项目中，切回其他模板可继续使用。

「**金色山海 · 有名单**」使用同一幅风景：天空加高以容纳两队各八人的名单（位置名称、姓名、段级位），城堡、维港、棋盘与棋子整体下移并完整保留。两个版本可随时互换，文字与队员资料不变。

The roster-free panorama was checked with synthetic participant data present: its PNG/PDF contain no names or ranks, its player and team-name controls are hidden, and switching back restores the original names. Both exports succeeded without browser errors; the rendered PDF was visually inspected.

可为整张海报统一设置文字颜色，也可单独设置标题、副标题、日期、队名、姓名、段级位及底部文字的颜色。「恢复默认」清除该项自定义颜色；单项设置优先于全局设置，颜色随项目保存。原有自定义文字继续使用自己的颜色选择器。双城棋旅模板及其人物插画已移除，旧项目自动使用双城友谊水彩版，保留原文字与队员资料。

Browser verification of text colors: global and title-specific colors reached PNG and a visually inspected PDF. Save/reload/reopen preserved both selections; resetting the title restored global-color inheritance without console errors.

「**蓝焰对弈 · 无照片**」采用深蓝与暖橙光效、透视木纹棋盘、黑白棋子、德国与香港线描建筑及双列八人名单。文字由编辑器绘制，可修改内容、字体、字号与颜色；默认中文标题中的「围棋」使用蓝色强调，设置自定义标题颜色后整段采用所选颜色。背景不包含固定标题或选手资料。英文副标题等额外内容可通过自定义文字添加。
