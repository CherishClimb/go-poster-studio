# Bundled fonts

All fonts are hosted with the project; no font service is contacted. Except for Ma Shan
Zheng (embedded in `../brush-font.css`), a file is downloaded only when it is selected or
needed for a missing character. `COVERAGE.md` lists measured character coverage,
`CHECKSUMS.md` the packaged and original SHA-256 values. Retrieved 13 December 2026.

| Font | Author / source | License | Packaging |
| --- | --- | --- | --- |
| 毛笔楷书 Ma Shan Zheng | The Ma Shan Zheng Project Authors, https://github.com/googlefonts/mashanzheng | SIL OFL 1.1, `OFL.txt` | Original TTF as data URL |
| 正风毛笔字体 Masa | Chun-yu Yao, based on KouzanBrushFont | SIL OFL 1.1, `licenses/masa-OFL.txt` | Upstream WOFF2; Medium converted from TTF |
| 莫大毛笔字体 Bakudai | See license file | SIL OFL 1.1, `licenses/bakudai-OFL.txt` | Upstream WOFF2 |
| 字屿云游手书 Yunyou | FontPrime 字嶼, https://fontprime.com/font-detail/180.html | Publisher grant, `licenses/yunyou-license.txt` | Original TTF, unmodified as required |
| 仓耳周珂正大榜书 Tsanger | Beijing Tsanger 仓耳字库 | Publisher grant, `licenses/tsanger.pdf` | Converted to WOFF2 |
| 漓雨手书 Liyu | Alexander Tseng, based on Yuji | SIL OFL 1.1, `licenses/liyu-OFL.txt` | Converted to WOFF2 |
| 思源黑体 Source Han Sans | Adobe | SIL OFL 1.1, `licenses/source-sans-OFL.txt` | Upstream variable WOFF2, SC and HK |
| 思源宋体 Source Han Serif | Adobe | SIL OFL 1.1, `licenses/source-serif-OFL.txt` | Upstream variable WOFF2, SC and HK |

Some fonts map characters to blanks or placeholder boxes: Liyu for accented Latin letters and
about 5,900 rarer Chinese characters, Masa for Greek and Cyrillic, Bakudai for the middle dot.
`scripts/prepare-fonts.py` excludes them through `unicode-range`, so a fallback font is used.

Yunyou: the publisher's download page grants free personal and commercial use and allows
passing the file on, but forbids modification, so it must never be converted or subset.
The metadata embedded in the font file contradicts this and asks for commercial
authorization. The page text is retained as evidence; confirm with FontPrime before
commercial use, or remove the font.

Not included: **庞门正道粗书体**. No original license covering web embedding and public
redistribution could be verified; "free for commercial use" alone does not cover that.

Ma Shan Zheng: unmodified source
https://github.com/google/fonts/blob/main/ofl/mashanzheng/MaShanZheng-Regular.ttf, SHA-256
`6d2546bb189c732a8ca29af9e22457b152387d158aa459e4ac2ce1e51788b7fb`.
