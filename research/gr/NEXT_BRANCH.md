2026-12-20 VPS：next_patch.py + next_ui.js/css + next_worker.js。next_deploy.py 从 before_next 对应旧版构建，next_stage 已发布到原始和 compact 138 页及 codexjmr。未同步 GitHub。
列表点击暂停，当前点/黄点/标签代表点在预测选招帧分入口重算；只按脚本调用点与最终请求 PC 区分，非按别名归并。入口百分数占整池。独立预演在最多384个随机流偏移内重现入口，核对真实路径后保持位置预演最多480帧，下个请求按原有半径3000分区取最高概率。仅全解或有100%才能报峰值；同权优先7组。不是沿途走位全搜索，也不是后续概率的空间平均。重抽、低概率、状态不可达、超时均可能未解析。
test_next.mjs 使用 ../cooldowns/jump_setup.mjs 生成 /tmp/j45ex 和烬灭刃 worker /tmp/wjn。-36° 1100 的 2:15 45% 分成 11d3→334f 30%（7:224 100%）和 11dd→27e0 15%（7:2 100%）。test_branch.py 浏览器点击烬灭刃、红兜通过。

2026-12-20 一次性指定入口：pick_patch.py + pick_worker.js + pick_ui.js，pick_deploy.py 以 before_pick 对应版本为输入，部署 pick_stage。点已复现入口后恢复运行，不移动猎人；到预测请求帧前，在 worker 从 live forecastSeed 重试该随机流偏移与至多384个候选；仅在动作、入口、时点、RNG 校验通过时推进实况随机流一次。会改变后续随机流位置，不锁后续动作。受击、提前请求、关闭预判、取消、超时等放弃。test_pick.mjs 用 /tmp/pickj.mjs 与 /tmp/j45ex：30% 入口在跳后改变距离 1800/2400 分别 7:224/7:135，15% 两者均为 7:2，换到另一侧拒绝。test_pick_ui.py 实测 Chromium 2:74 指定后 #95 实出，提示清除。未同步 GitHub。
