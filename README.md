# MHGU AI Lab

面向竞速研究的怪物行为实验工具。关注位置、朝向、怒态、前一招和部位状态如何改变下一次动作请求。

- [研究索引](docs/README.md)
- [运行与数据结构](docs/integrated.md)
- [独立实验和纠错](docs/experiments.md)
- [覆盖与已知限制](docs/coverage.md)

## 仓库范围

研究预览版。这里保存网页运行接口、预判算法、动作分组、金雷公硬直实验代码和回放检查工具。目录中的 JS 片段由外部页面装配，部分工具依赖本地研究环境。游戏文件、解包资源、执行快照、生成的程序页和编译服务均未随仓库分发。仅克隆仓库无法启动战斗场景。

已有本地部署的研究者可以运行以下命令检查目录、资源引用及历史预判报告。需要 Python 3，参数为包含 ct/catalog.json 的部署根目录。

```sh
python3 research/gr/release_audit.py /path/to/showhtml
```

可使用 Node.js 20 对预判模块做语法检查。

```sh
node --check research/gr/forecast.mjs
```
