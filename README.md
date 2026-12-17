# 怪物行动 Lab · MHGU Monster Action Lab

## [点击这里直接玩 · Play in browser · ブラウザで遊ぶ](https://kbtit25.github.io/mhgu-monster-action-lab/)

手机、电脑浏览器都能打开，无需安装。可选中文、日本語、English。

**[烬灭刃](https://kbtit25.github.io/mhgu-monster-action-lab/jmr/)**　·　**[金雷公](https://kbtit25.github.io/mhgu-monster-action-lab/jlg/)**　·　[全部 138 个条目](https://kbtit25.github.io/mhgu-monster-action-lab/)

### 单怪物离线下载

[烬灭刃 HTML](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-jmr.html)　·　[金雷公 HTML](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-jlg.html)　·　[全部下载列表](https://github.com/kbtit25/mhgu-monster-action-lab/releases/tag/v2026.12.17)

在[怪物目录](https://kbtit25.github.io/mhgu-monster-action-lab/)里搜索名字，点卡片上的 **↓ 下载 HTML**。每只怪物一个文件，包含战斗与动作图鉴。无需解压，保存后用浏览器打开即可。手机若只显示文件预览，请改用浏览器打开。

**Offline** · Pick a monster and select **Save HTML**. Open the downloaded file in a browser for both battle and atlas.

**オフライン** · 一覧でモンスターを選び、**HTML 保存** を押してください。保存したファイルをブラウザで開くと、戦闘と図鑑を利用できます。

## 第一次使用

1. 打开目录，在左上角选择中文、日本語或 EN。输入怪物名，点「进入战斗」或「动作图鉴」。
2. 等模型加载完，点「开始」。用左下角摇杆或 WASD 移动猎人，拖动画面旋转视角。
3. 打开「思考与出招」查看动作记录，打开「预判盘」查看不同站位的下一招候选。展开「普通受击硬直」可以选部位试验。
4. 单文件里点「打开原程序动作图鉴」进入图鉴，点「返回战斗模拟器」重新开始战斗。切换页面会结束当前回合。

这是单怪平地研究环境。在线版首次加载会下载较大的资源。别名保存在当前浏览器，同一设备的不同域名也各自保存，换站前可在图鉴导出动作别名。

## 研究文档

- [研究索引](docs/README.md)
- [运行与数据结构](docs/integrated.md)
- [独立实验和纠错](docs/experiments.md)
- [覆盖与已知限制](docs/coverage.md)

## 仓库范围

优化版网页、共享资源和运行模块都在 `docs/`，由 GitHub Pages 同站提供。未收录的代码分支可能停止运行。单怪物 HTML 见 Releases。仓库包含研究工具、回放检查和批量装配脚本，未包含完整游戏和本地研究环境。

已有本地部署的研究者可以运行以下命令检查目录、资源引用及历史预判报告。需要 Python 3，参数为包含 ct/catalog.json 的部署根目录。

```sh
python3 research/gr/release_audit.py /path/to/showhtml
```

可使用 Node.js 20 对预判模块做语法检查。

```sh
node --check research/gr/forecast.mjs
```

## 复核本次更新

[134 个条目的长测摘要](research/gr/endurance_report.json)记录固定输入下的决策次数、不同动作数、最长连续动作和高度偏离。详见[测试条件与限制](docs/coverage.md)。分组测试只需 Node.js，页面检查需要已有部署。

```sh
node research/gr/test_peers.mjs
SHOWHTML=/path/to/showhtml node --experimental-vm-modules research/gr/check_scripts.mjs
```

本地维护者重新生成页面后可按以下顺序更新。脚本会修改发布目录，请先备份。需要兼容的页面模板、本地 extract/romfs/nativeNX 资源与配套编译产物。静态模块应按原始二进制提供，浏览器使用 HTTPS 或 localhost。

```sh
export SHOWHTML=/path/to/showhtml
python3 research/gr/static_pages.py /path/to/compiler/output "$SHOWHTML/ct/modules"
python3 research/gr/deploy_preview.py
python3 research/gr/all_parts.py --apply
python3 research/gr/check_parts.py
python3 research/gr/test_preview.py
```

浏览器测试使用 Python Playwright 与 Chromium。以下回放禁止向本地编译服务请求缺失模块。全量运行耗时较长，请使用新的报告目录。若需复跑单个条目，可在 endurance.py 后追加页面缩写。汇总程序接受多个目录，后面的同路径结果覆盖前面的结果。

```sh
export REPORT_DIR="$(mktemp -d)"
STATIC_ONLY=1 python3 research/gr/endurance.py
python3 research/gr/summarize.py "$REPORT_DIR"
```

## 部位受击及三语界面

维护者可编辑 `research/gr/ui.tsv` 和 `research/gr/monsters.tsv` 两份以竖线分隔的中日英词表，重新运行批量装配脚本。装配时需要本地部署和对应资源。界面支持切换语言，图鉴负责编辑部位名称，战斗面板内直接展开部位列表。实测范围见[部位测试](docs/coverage.md#部位硬直与语言切换)。

```sh
python3 research/gr/test_parts.py
export REPORT_DIR="$(mktemp -d)"
STATIC_ONLY=1 HIT_PARTS=1 FRAMES=36 python3 research/gr/endurance.py
python3 research/gr/check_parts.py "$REPORT_DIR"
```

## 按部位比较受击反应

[超特开局对照](docs/part-reactions.md)使用原程序的受击入口。每个槽独立重置，另跑一次无输入对照，避免前一次硬直影响下一次。原地硬直、倒地等含义需要结合对应怪物的后续动作确认。

```sh
export REPORT_DIR="$(mktemp -d)"
EX_ONLY=1 SCAN_AT=2 python3 research/gr/endurance.py
python3 research/gr/reaction_report.py "$REPORT_DIR"
```

去掉 EX_ONLY 即按常规长测范围运行。SCAN_AT 表示每次受击前先运行的更新次数。第 200 至 235 步每隔 5 步输入一次百分比伤害。更换种子或时间请换用新的报告目录。回放仍需本地构建产物和所用代码页。

## 按名字下载

<details>
<summary>超特 · 18</summary>

| 怪物 | 在线 | 离线文件 |
| --- | --- | --- |
| 红兜 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/hd/) | [下载 HTML · 40.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-hd.html) |
| 大雪主 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/dxz/) | [下载 HTML · 41.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-dxz.html) |
| 矛碎 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ms/) | [下载 HTML · 42.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-ms.html) |
| 紫毒姬 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/zdj/) | [下载 HTML · 50.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-zdj.html) |
| 岩穿 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/yc/) | [下载 HTML · 46.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-yc.html) |
| 白疾风 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/bjf/) | [下载 HTML · 42.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-bjf.html) |
| 宝缠 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/bc/) | [下载 HTML · 48.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-bc.html) |
| 独眼 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/dy/) | [下载 HTML · 49.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-dy.html) |
| 黑炎王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/hyw/) | [下载 HTML · 48.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-hyw.html) |
| 金雷公 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/jlg/) | [下载 HTML · 42.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-jlg.html) |
| 荒钩爪 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/hgz/) | [下载 HTML · 47.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-hgz.html) |
| 烬灭刃 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/jmr/) | [下载 HTML · 48.6 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-jmr.html) |
| 胧隐 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ly/) | [下载 HTML · 42.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-ly.html) |
| 铠裂 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/kl/) | [下载 HTML · 46.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-kl.html) |
| 天眼 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ty/) | [下载 HTML · 49.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-ty.html) |
| 青电主 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/qdz/) | [下载 HTML · 48.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-qdz.html) |
| 银岭 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/yl/) | [下载 HTML · 55.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-yl.html) |
| 鏖魔 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/am/) | [下载 HTML · 45.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ex-am.html) |

</details>

<details>
<summary>常规 · 76</summary>

| 怪物 | 在线 | 离线文件 |
| --- | --- | --- |
| 雌火龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/chl/) | [下载 HTML · 49.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/chl.html) |
| 雄火龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/xhl/) | [下载 HTML · 50.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/xhl.html) |
| 奇怪龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/qgl/) | [下载 HTML · 50.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/qgl.html) |
| 岩龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/yl/) | [下载 HTML · 50.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/yl.html) |
| 铠龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/kl/) | [下载 HTML · 52.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/kl.html) |
| 角龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/jl/) | [下载 HTML · 50.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/jl.html) |
| 大怪鸟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/dgn/) | [下载 HTML · 50.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/dgn.html) |
| 毒怪鸟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/dgn2/) | [下载 HTML · 50.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/dgn2.html) |
| 水龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/sl/) | [下载 HTML · 48.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/sl.html) |
| 麒麟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/ql/) | [下载 HTML · 42.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ql.html) |
| 老山龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/lsl/) | [下载 HTML · 54.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/lsl.html) |
| 黑龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hl/) | [下载 HTML · 54.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hl.html) |
| 蓝速龙王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/lslw/) | [下载 HTML · 40.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/lslw.html) |
| 黄速龙王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hslw/) | [下载 HTML · 42.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hslw.html) |
| 红速龙王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hslw2/) | [下载 HTML · 42.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hslw2.html) |
| 沙龙王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/slw/) | [下载 HTML · 47.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/slw.html) |
| 黑狼鸟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hln/) | [下载 HTML · 52.6 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hln.html) |
| 盾蟹 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/dx/) | [下载 HTML · 47.6 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/dx.html) |
| 镰蟹 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/lx/) | [下载 HTML · 48.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/lx.html) |
| 桃毛兽王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/tmsw/) | [下载 HTML · 49.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/tmsw.html) |
| 雪狮子王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/xszw/) | [下载 HTML · 45.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/xszw.html) |
| 金狮子 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/jsz/) | [下载 HTML · 47.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/jsz.html) |
| 钢龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/gl/) | [下载 HTML · 51.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/gl.html) |
| 霞龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/xl/) | [下载 HTML · 51.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/xl.html) |
| 炎王龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/ywl/) | [下载 HTML · 52.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ywl.html) |
| 大野猪王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/dyzw/) | [下载 HTML · 46.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/dyzw.html) |
| 轰龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hl2/) | [下载 HTML · 52.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hl2.html) |
| 霸龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/bl/) | [下载 HTML · 54.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/bl.html) |
| 白速龙王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/bslw/) | [下载 HTML · 44.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/bslw.html) |
| 熔岩龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/ryl/) | [下载 HTML · 51.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ryl.html) |
| 迅龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/xl2/) | [下载 HTML · 45.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/xl2.html) |
| 崩龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/bl2/) | [下载 HTML · 54.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/bl2.html) |
| 冰牙龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/byl/) | [下载 HTML · 53.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/byl.html) |
| 恐暴龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/kbl/) | [下载 HTML · 49.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/kbl.html) |
| 土砂龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/tsl/) | [下载 HTML · 53.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/tsl.html) |
| 爆锤龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/bcl/) | [下载 HTML · 52.6 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/bcl.html) |
| 海龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hl3/) | [下载 HTML · 50.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hl3.html) |
| 水兽 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/ss/) | [下载 HTML · 52.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ss.html) |
| 炎戈龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/ygl/) | [下载 HTML · 51.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ygl.html) |
| 煌黑龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hhl/) | [下载 HTML · 54.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hhl.html) |
| 尾锤龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/wcl/) | [下载 HTML · 54.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/wcl.html) |
| 潜口龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/qkl/) | [下载 HTML · 55.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/qkl.html) |
| 雷狼龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/lll/) | [下载 HTML · 46.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/lll.html) |
| 岚龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/ll/) | [下载 HTML · 54.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/ll.html) |
| 青熊兽 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/qxs/) | [下载 HTML · 51.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/qxs.html) |
| 白兔兽 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/bts/) | [下载 HTML · 52.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/bts.html) |
| 赤甲兽 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/cjs/) | [下载 HTML · 54.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/cjs.html) |
| 碎龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/sl2/) | [下载 HTML · 53.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/sl2.html) |
| 奇猿狐 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/qyh/) | [下载 HTML · 56.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/qyh.html) |
| 鬼蛙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/gw/) | [下载 HTML · 55.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/gw.html) |
| 化鲛 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hj/) | [下载 HTML · 57.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hj.html) |
| 绞蛇龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/jsl/) | [下载 HTML · 59.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/jsl.html) |
| 重甲虫 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/zjc/) | [下载 HTML · 53.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/zjc.html) |
| 影蜘蛛 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/yzz/) | [下载 HTML · 58.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/yzz.html) |
| 黑蚀龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hsl/) | [下载 HTML · 60.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hsl.html) |
| 天回龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/thl/) | [下载 HTML · 62.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/thl.html) |
| 彻甲虫 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/cjc/) | [下载 HTML · 57.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/cjc.html) |
| 千刃龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/qrl/) | [下载 HTML · 59.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/qrl.html) |
| 夜鸟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/yn/) | [下载 HTML · 52.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/yn.html) |
| 斩龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/zl/) | [下载 HTML · 49.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/zl.html) |
| 电龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/dl/) | [下载 HTML · 60.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/dl.html) |
| 泡狐龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/phl/) | [下载 HTML · 51.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/phl.html) |
| 巨兽 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/js/) | [下载 HTML · 60.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/js.html) |
| 骸龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hl4/) | [下载 HTML · 68.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hl4.html) |
| 跳狗龙王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/tglw/) | [下载 HTML · 50.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/tglw.html) |
| 天彗龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/thl2/) | [下载 HTML · 53.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/thl2.html) |
| 阁螳螂·墟城 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/gtlxc/) | [下载 HTML · 58.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/gtlxc.html) |
| 阁螳螂 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/gtl/) | [下载 HTML · 59.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/gtl.html) |
| 红黑龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hhl2/) | [下载 HTML · 62.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hhl2.html) |
| 金火龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/jhl/) | [下载 HTML · 58.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/jhl.html) |
| 银火龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/yhl/) | [下载 HTML · 59.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/yhl.html) |
| 祖龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/zl2/) | [下载 HTML · 62.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/zl2.html) |
| 激昂金狮子 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/jajsz/) | [下载 HTML · 55.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/jajsz.html) |
| 惶怒恐暴龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hnkbl/) | [下载 HTML · 56.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hnkbl.html) |
| 猛爆碎龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/mbsl/) | [下载 HTML · 55.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/mbsl.html) |
| 混沌黑蚀龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/hdhsl/) | [下载 HTML · 60.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/hdhsl.html) |

</details>

<details>
<summary>狞猛化 · 44</summary>

| 怪物 | 在线 | 离线文件 |
| --- | --- | --- |
| 狞猛化雌火龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmchl/) | [下载 HTML · 58.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmchl.html) |
| 狞猛化雄火龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmxhl/) | [下载 HTML · 57.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmxhl.html) |
| 狞猛化奇怪龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmqgl/) | [下载 HTML · 57.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmqgl.html) |
| 狞猛化岩龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmyl/) | [下载 HTML · 58.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmyl.html) |
| 狞猛化铠龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmkl/) | [下载 HTML · 59.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmkl.html) |
| 狞猛化角龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmjl/) | [下载 HTML · 57.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmjl.html) |
| 狞猛化大怪鸟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmdgn/) | [下载 HTML · 57.6 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmdgn.html) |
| 狞猛化毒怪鸟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmdgn2/) | [下载 HTML · 56.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmdgn2.html) |
| 狞猛化水龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmsl/) | [下载 HTML · 55.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmsl.html) |
| 狞猛化黑狼鸟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmhln/) | [下载 HTML · 58.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmhln.html) |
| 狞猛化盾蟹 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmdx/) | [下载 HTML · 53.6 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmdx.html) |
| 狞猛化镰蟹 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmlx/) | [下载 HTML · 54.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmlx.html) |
| 狞猛化桃毛兽王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmtmsw/) | [下载 HTML · 54.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmtmsw.html) |
| 狞猛化雪狮子王 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmxszw/) | [下载 HTML · 51.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmxszw.html) |
| 狞猛化金狮子 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmjsz/) | [下载 HTML · 55.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmjsz.html) |
| 狞猛化轰龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmhl2/) | [下载 HTML · 57.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmhl2.html) |
| 狞猛化熔岩龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmryl/) | [下载 HTML · 55.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmryl.html) |
| 狞猛化迅龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmxl2/) | [下载 HTML · 53.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmxl2.html) |
| 狞猛化冰牙龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmbyl/) | [下载 HTML · 57.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmbyl.html) |
| 狞猛化恐暴龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmkbl/) | [下载 HTML · 56.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmkbl.html) |
| 狞猛化土砂龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmtsl/) | [下载 HTML · 57.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmtsl.html) |
| 狞猛化爆锤龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmbcl/) | [下载 HTML · 57.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmbcl.html) |
| 狞猛化海龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmhl3/) | [下载 HTML · 54.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmhl3.html) |
| 狞猛化水兽 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmss/) | [下载 HTML · 56.1 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmss.html) |
| 狞猛化炎戈龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmygl/) | [下载 HTML · 54.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmygl.html) |
| 狞猛化尾锤龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmwcl/) | [下载 HTML · 57.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmwcl.html) |
| 狞猛化潜口龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmqkl/) | [下载 HTML · 57.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmqkl.html) |
| 狞猛化雷狼龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmlll/) | [下载 HTML · 54.7 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmlll.html) |
| 狞猛化碎龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmsl2/) | [下载 HTML · 55.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmsl2.html) |
| 狞猛化奇猿狐 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmqyh/) | [下载 HTML · 57.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmqyh.html) |
| 狞猛化鬼蛙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmgw/) | [下载 HTML · 57.5 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmgw.html) |
| 狞猛化化鲛 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmhj/) | [下载 HTML · 58.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmhj.html) |
| 狞猛化绞蛇龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmjsl/) | [下载 HTML · 60.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmjsl.html) |
| 狞猛化重甲虫 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmzjc/) | [下载 HTML · 54.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmzjc.html) |
| 狞猛化影蜘蛛 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmyzz/) | [下载 HTML · 59.2 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmyzz.html) |
| 狞猛化黑蚀龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmhsl/) | [下载 HTML · 60.6 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmhsl.html) |
| 狞猛化千刃龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmqrl/) | [下载 HTML · 59.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmqrl.html) |
| 狞猛化夜鸟 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmyn/) | [下载 HTML · 53.0 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmyn.html) |
| 狞猛化斩龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmzl/) | [下载 HTML · 50.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmzl.html) |
| 狞猛化电龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmdl/) | [下载 HTML · 60.4 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmdl.html) |
| 狞猛化泡狐龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmphl/) | [下载 HTML · 59.3 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmphl.html) |
| 狞猛化巨兽 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmjs/) | [下载 HTML · 60.6 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmjs.html) |
| 狞猛化金火龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmjhl/) | [下载 HTML · 58.8 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmjhl.html) |
| 狞猛化银火龙 | [打开](https://kbtit25.github.io/mhgu-monster-action-lab/ct/nmyhl/) | [下载 HTML · 59.9 MB](https://github.com/kbtit25/mhgu-monster-action-lab/releases/download/v2026.12.17/nmyhl.html) |

</details>
