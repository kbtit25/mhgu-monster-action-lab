# 2026-12-19 预判盘重抽分支
本地 showhtml 和 monster-lab 双版本仅更新 hd、ct/{ql,tglw,cjc,xl2,nmxl2}。部署前备份 before_retry_pages，变更 retry_stage，构建 retry_build.py / make_graph.py / deploy_retry.py。保留轨迹修正。尚未发布 GitHub。
红兜 seed 1337 #369：verification/run1/ex_hd-1337-369.gz。抽签位置 0xc8e 相同但 actor+0x73b2 不同（143/160），不能直接当原样重抽。增加 trace op 100，以抽签位置和前序脚本区分节点，解期望访问次数后汇总出口。并不证明对所有怪这两个量足以刻画状态。0xa3 仅迅龙两页。0x0b 原点无偏移并且比较值对得上才按水平距离分。
node redhelm_regression.mjs ../hd：-95.5*360/256 度，1499 与 1501 的 2:7 预测分别 0 和 4.51963%，原程序同一随机流跳过 0..499 次分别命中 0、23 次，非独立抽样。该盘原 93 格有 4 个池外样点，现 97 格 582 点无池外。
verification/run3/{ql,tglw,nmxl2} 和 run4/{xl2,cjc,ex_hd} 候选测试共 51 次决策 5958 个已解析格内及近边界点，无池外。仅 9 格通过首抽枚举权重核对，复杂多抽不在该验证内。未解析红兜 #153 1 格、彻甲虫 #449 6 格；ALL=1 node replay.mjs cjc 451 1337 部署后当下位置恢复 3:1/3:20/3:17/3:18 = 51/30/17/2。nmqrl #324 仍有大片空白，未部署。扩大范围前需关注多抽调用开销。

修正：nmqrl 是狞猛化千刃龙。#324 部分分支没有当帧请求（q.key=null），返回时 Z=1676.6053467，EMC 首条指令 Z=1676.3623047；用返回位置复核选招距离会误拒绝。pose_build.py 在 0x836d4 length==1 记录 101/102；pose_patch.py 统一使用入口位置、朝向，保留比较时检查。部署 deploy_pose.py 仅千刃龙两页及对应紧凑版。verification/pose/old-nmqrl-324.gz 是旧页面快照；候选 18 盘 2028 点无池外，#324 从 46/56 空变为 0/56，调用 1100→1080。彻甲虫 #449 的 6 格不是此原因。未同步 GitHub。
