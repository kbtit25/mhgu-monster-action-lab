# 怪物行动 Lab · MHGU Monster Action Lab

## [点击这里直接玩 · Play in browser · ブラウザで遊ぶ](https://kbtit25.github.io/mhgu-monster-action-lab/)

手机、电脑浏览器都能打开，无需安装。可选中文、日本語、English。

**[烬灭刃](https://kbtit25.github.io/mhgu-monster-action-lab/jmr/)**　·　**[金雷公](https://kbtit25.github.io/mhgu-monster-action-lab/jlg/)**　·　[全部 138 个条目](https://kbtit25.github.io/mhgu-monster-action-lab/)　·　[备用入口](https://i.penguinlicker.dpdns.org/ct/)

[下载烬灭刃离线版 HTML，约 46 MB](https://raw.githubusercontent.com/kbtit25/mhgu-monster-action-lab/main/docs/jmr.html)

## 第一次使用

1. 打开目录，在左上角选择中文、日本語或 EN。输入怪物名，点「进入战斗」或「动作图鉴」。
2. 等模型加载完，点「开始」。用左下角摇杆或 WASD 移动猎人，拖动画面旋转视角。
3. 打开「思考与出招」查看动作记录，打开「预判盘」查看不同站位的下一招候选。展开「普通受击硬直」可以选部位试验。
4. 想离线看烬灭刃，保存上面的单文件为 `jmr.html`，用浏览器打开。离线包只含战斗页，未收录的分支可能需要在线版。

这是单怪平地研究环境。在线版首次加载会下载较大的资源。别名保存在当前浏览器，同一设备的不同域名也各自保存，换站前可在图鉴导出动作别名。

## 研究文档

- [研究索引](docs/README.md)
- [运行与数据结构](docs/integrated.md)
- [独立实验和纠错](docs/experiments.md)
- [覆盖与已知限制](docs/coverage.md)

## 仓库范围

目录和各怪物的战斗、图鉴页面在 `docs/`。在线页依赖现有资源服务器和按需编译服务，下载整个仓库后直接双击目录页无法代替这些服务。独立版 `docs/jmr.html` 已内嵌对应资源。仓库另包含研究工具、回放检查和批量装配脚本，未包含完整游戏和本地研究环境。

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
