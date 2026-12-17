# 怪物行动 Lab 静态优化试验

2026-12-17 在 /root/showhtml/monster-lab 独立发布。旧站和 Pages 保持原版。发布目录实际文件合计 876,075,280 字节，包含原有离线 HTML。所有加载路径相对站点。浏览器需要 HTTPS 或 localhost，不能用 file 协议双击目录页。

## 复现

在 research/gr 运行。PAGES_SOURCE 指向提交 f680908 的完整 docs 检出目录，包含原始页面模板。VPS 上的稀疏检出没有全部模板。OUT 是空的临时构建目录，最后的目标目录必须不存在。不要并发执行两次 survey。

```sh
export PAGES_SOURCE=/tmp/monster-sites/docs
export OUT=/tmp/lab-static
python3 compact_assets.py --survey
python3 compact_assets.py --snapshots
python3 compact_assets.py --resources
python3 compact_chunks.py
python3 compact_site.py
node check_compact.mjs
python3 compact_stage.py /path/to/new-site
SITE=/path/to/new-site node compact_hit.mjs
SITE=/path/to/new-site python3 test_compact.py
```

快照按 4608 字节记录分组，保留全部原始数据、地址、有效位和零段。按内容分组后再按引用者集合打包，重建后以原始完整 SHA-256 校验。模块按 WASM 和元数据成对分组，同地址不同版本保留独立选择。原引擎保留源页和有效位校验。首次全量核对 138 个快照共 8,081,582,749 字节。最后调整的是代码包分片和页面装配，快照数据不变。

保留入口和浏览器存储键。10 种战斗、6 种图鉴模块共用。静态站不在缺页时回源编译，未收录的分支会显示缺失地址。验证包含阻止站点目录外请求的 Chromium 测试，烬灭刃和巨兽战斗及预判、两者和金雷公图鉴。离线回放种子 1337，第 620 步输入 6 号部位，读到 0x40、1100、10:20、尾状态 4，810 步时尾状态回到 0。尚未验证全部分支。
