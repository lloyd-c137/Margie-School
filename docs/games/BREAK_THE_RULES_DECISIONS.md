# Break the Rules · 当前决策与状态记录

> 2026-12-09 · Decision log / handoff
> 本文件集中记录已确认决策、当前实施基线、实际远程状态与未决事项。完整技术及关卡规范见 [Campaign V0.1](BREAK_THE_RULES_CAMPAIGN_V0.1.md)，执行任务见 [Codex Task](BREAK_THE_RULES_CODEX_TASK.md)。不以设计或 PR 自述替代实际验收。

## 1. 用户明确确认的决策

| ID | 决策 | 状态 |
|---|---|---|
| D01 | Margie School 的 Vibe Coding 首个案例为 Break the Rules，Chrome Dino-inspired 跑酷游戏，具有丰富的游戏机制和玩法。 | 已确认 |
| D02 | V0.1 PC-first，暂缓手机适配。先实现游戏本体，再实现教学交互，不先建设完整学校平台。 | 已确认 |
| D03 | AI MVP 允许用户通过对话修改游戏机制和玩法，使用预设函数（Function Calling）；暂不让 AI 直接修改源代码。 | 已确认 |
| D04 | 每一关游戏目标一致：获得 99,999,999 分；每关的通关方式应不同。 | 已确认 |
| D05 | 随关卡推进逐步开放可修改的机制/权限是用户提出的设计方向；具体权限、解锁时点与继承方式待试玩验证。 | 方向提出，细节暂定 |

此前“AI 直接编辑真实源代码”的 MOD LAB 方案不属于当前 MVP。此前独立游戏阶段“不考虑 AI”的约束仅适用于第一阶段游戏开发，不再适用于本次 AI Campaign。历史 Mobile First 与“我们一直在等你”首课草案不适用于当前 V0.1。

## 2. 当前实施基线（设计提案，并非所有细节均已获用户逐项确认）

Same Goal. Different Rules. 先让玩家体验游戏，再遇到规则限制，通过自然语言提出修改意图，观察真实变化、实验与调试。知识解释在实际体验之后出现，可选择跳过。不要求特定提示词、强制测试或唯一解法；游戏通关不等于已掌握编程。

| 关卡 | 得分机制 | 可修改能力 / 学习概念 |
|---|---|---|
| L01 The Impossible Run | 越过物理障碍后的距离奖励 | 物理参数 / 变量、因果 |
| L02 Death Is Optional | 危险区域生存时间 | 生命值、伤害、无敌 / 条件、状态 |
| L03 The Gold Rush | 高空金币 | 多段跳、喷气背包、磁铁等 / 功能与组合 |
| L04 Dino vs. Everything | 真实击杀敌人 | 武器、射速、伤害与敌人参数 / 系统优化 |
| L05 Let the Machine Play | 自动躲避障碍的真实有效行为 | 自动跳跃、下蹲、攻击及反应距离 / 算法与自动化 |
| L06 Break the Score | 修改计分规则后真实获得积分 | 全部支持能力及计分规则 / 抽象与评价规则 |

具体地图、奖励数值、时限、能力范围与界面以 Campaign 规范作为实施基线，可依据实际测试调整，不改变统一分数目标或预设函数技术边界。

- AI 角色暂称 Margie。开始时只有正常游戏；遇到第一关高墙时出现游戏内提示，再打开输入框，首次真实修改后逐渐成为可折叠的聊天伙伴。不强制失败两次；普通失败不进行无谓的主动模型调用。
- 解锁的是修改规则的能力，而不是直接赠送强化道具。已发现工具进入能力库；每关从独立默认配置开始，按关卡限制可修改范围，避免无敌或计分改动使后续关卡失去意义。重试保留本关修改，下一关重置场景、分数和运行时规则。具体跨关继承策略仍可讨论。
- 保留原有连续跑酷 Free Play；Free Lab 作为自由探索模式，不计入 Campaign 通关。当前 PR 报告 Free Lab 开放全部 41 项规则；这与早期“仅已解锁能力”提案存在差异。暂将其记作实现选择，待确认最终开放时点与权限策略，不默认为新增用户决策。
- AI 通过 apply_game_changes、control_game、undo_game_changes、reset_game_rules 操作注册函数。浏览器内确定性游戏引擎负责执行、积分、权限校验与胜负；模型无权设置分数、目标、完成状态或执行任意代码。实际游戏行为产生分数，最终关可调整奖励规则但不可凭空赋分。规则修改、撤销、重试、持久化和错误恢复应真实可验证。
- 提示和讲解应简短、情境化；用户明确要求改变支持的功能时执行，泛泛求助时给方向，不代替用户选择所有解法。实际反馈来自执行结果，不由模型杜撰。
- 设计参考：Baba Is You（规则可见）、Hack 'n' Slash（渐进式改写）、Human Resource Machine 和 Lightbot（目标一致与指令递进）、The Farmer Was Replaced（效率压力与自动化）、CodeCombat（指令对应真实行为）、Scrimba（可接管演示）、Distill（交互式解释）、Hack The Box Academy（平台视觉参考）。作为设计启发，不代表已经逐一试玩或验证教育效果。

## 3. 最新远程状态（2026-12-09 读取）

| 项目 | 远程状态 |
|---|---|
| 独立 Dino 实现 | [PR #1](https://github.com/lloyd-c137/Margie-School/pull/1), Open / Draft, head 82eafdb84f3fa41a8b760517b82a548491945dd5, base main |
| Campaign + AI MVP | [PR #2](https://github.com/lloyd-c137/Margie-School/pull/2), Open / Draft, head ddf5cb8491c6bfc600d2478121bc542b090e6138, base codex/break-the-rules-dino-v0.1 |
| 实现目录 | dino game/ |
| 主规范 | [BREAK_THE_RULES_CAMPAIGN_V0.1.md](BREAK_THE_RULES_CAMPAIGN_V0.1.md) |
| 实现任务 | [BREAK_THE_RULES_CODEX_TASK.md](BREAK_THE_RULES_CODEX_TASK.md) |

PR #2 自述已实现六关、ScoreLedger、预设规则注册表、运行时能力、Margie 登场与对话界面、服务端原生工具调用适配器、Free Play/Free Lab、EN/ZH 与本地存储。其报告为 7 个测试文件、29/29 Vitest 测试通过、生产构建成功、1/1 Chromium E2E 通过（使用 mock provider）、未配置模型时 API 返回 503 AI_UNAVAILABLE。实际模型评估明确 BLOCKED（AI_API_KEY 未配置）；未验证真实模型工具调用、中文/英文意图准确率、延迟和费用。两条 PR 均未合并。本次仅读取远程元数据及 PR 报告，不是独立运行测试，不作生产就绪或全部验收通过的结论。

## 4. 当前后续工作与待确认事项

- 优先进行真实模型配置与端到端验证；凭证只在服务端安全配置，不进入 GitHub 或客户端。
- 对实际 HEAD 独立审查六关的可解性、不同策略、默认规则不足、真实积分来源、权限隔离、撤销/重试/跨关、焦点、存储、错误与取消等。PR 报告的 1 个 mock E2E 不等于完整六关真实模型试玩。
- 核对实际实现与规范差异（如 L04 15 秒、L05 20 秒、L06 20 秒、Free Lab 全开放），依据游戏体验决定是否保留，不因参数差异自动重写。
- 试玩检验 AI 首次出现时机、用户是否理解修改权限、关卡是否有趣、成功策略所需时间、提示是否泄露答案、计分反馈是否清晰。
- 具体模型供应商、最终参数边界、关卡权限继承、Free Lab 开放策略、教学解释深度均为待验证细节。教育成效尚待真实学习者验证。
- 暂不扩展 AI 源码编辑、在线 IDE、独立 AI Tutor、完整课程平台、Landing Page、账户、移动端、多人联机；未经授权不合并或部署。

本记录只更新产品决策及状态信息，不修改游戏实现。后续决策需注明是用户确认、工程选择还是待验证设计，并同步相关规范。