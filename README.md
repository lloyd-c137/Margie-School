# Margie School

**一个完全免费、非营利的 AI-native 教育实验。**

Margie School 不只是要让学习更高效。我们要挑战一种更深的假设：一个人必须先沿着既定教育路径学习十几年、通过考试、取得文凭，才有资格探索自己热爱的领域、开启事业或为社会创造价值。

**学习、探索、实践和创造不应该被人为切割成先后阶段。**

我们希望打破传统教育路径对学习机会、能力认证和社会认可的过度控制，让人可以自主决定学什么、为什么学、何时开始行动，并以真实能力而不是单一学历标签获得理解和机会。

> 我们不是要建立另一套替人决定未来的教育体系。我们要让每个人重新拥有决定如何学习、何时开始、走向何处的权利。

## 使命与边界

- **学习自主**：学习者决定学习的方向与人生目标，Margie 不替他们制定成功标准。
- **真正掌握**：AI 做出作品不等于学生学会了。我们重视解释、应用、调试和迁移能力。
- **学习与行动并行**：不必等获得文凭才开始探索、研究、创作、协作或创业。
- **反对单一评价权威**：支持通过可验证的能力、成果与真实反馈获得社会信任。
- **教育可及性**：项目完全免费、非营利，努力降低财富、地域和背景造成的学习机会差异。
- **反强制，不反严谨**：反对强制统一路径与无意义的门槛，但尊重系统知识、优秀教师、严格验证及必要的职业安全标准。

我们**不是**反知识、反教师、反大学或反所有考试。我们也**不**要求所有学习者创业、就业或变现。一个人可以因为纯粹的好奇心而学习。

## 现代魔法学导论 · 2026-12-29

课程从一次共同的 AI 实践开始。学习者借助 AI 解读一封跨越 65 年的回信，决定如何向公众介绍第一张陌生世界的照片。挑战结果用于推荐学习起点，课程允许跨级选择。

- [课程方向、已确认决策与待定问题](docs/curriculum/MODERN_MAGIC_DECISIONS.md)
- [Voyager III｜旅行者三号 · 挑战设计与讨论](docs/curriculum/voyager-iii/README.md)
- [概念短片 V2 · 中英台词与影像方案（含剧情）](docs/curriculum/voyager-iii/CONCEPT_FILM_V2.md)

这是设计与试教准备记录。影片尚未制作，基准测评尚待验证。

## 项目文档

- [使命、愿景与思想内核](docs/MISSION.md)
- [教育原则、边界及产品决策准则](docs/PRINCIPLES.md)
- [第一阶段实验与待验证假设](docs/INITIAL_EXPERIMENT.md)
- [历史首课草案：我们一直在等你（已被替代）](docs/curriculum/FOUNDATION_001.md)
- [历史 Vibe Coding 教学交互研究（Mobile First，V0.1 设备约束已变更）](docs/curriculum/VIBE_CODING_TEACHING.md)
- [历史讨论状态与卡点（2026-11-28）](docs/CURRENT_BLOCKERS.md)
- [Break the Rules · 独立 Dino 游戏基础规范](docs/games/BREAK_THE_RULES_DINO_V0.1.md)
- **[Break the Rules · 六关游戏课程与 AI MVP 当前实施规范](docs/games/BREAK_THE_RULES_CAMPAIGN_V0.1.md)**
- [Codex 实施与验收任务](docs/games/BREAK_THE_RULES_CODEX_TASK.md)
- **[当前决策与状态记录（2026-12-09）](docs/games/BREAK_THE_RULES_DECISIONS.md)**

## Break the Rules · 2026-12-09 阶段记录

**Break the Rules 游戏课程实现与验证阶段（2026-12-09）。** 首个 Vibe Coding 案例为 Chrome Dino 式跑酷，V0.1 PC-first。用户确认每关目标统一为 99,999,999 分且通关方式不同；AI 采用预设函数 Function Calling，不编辑或执行生成的源代码。当前六关设计、Margie 首次登场、权限与教学反馈为实施基线，具体细节仍待验证。

远程实现：[独立游戏 Draft PR #1](https://github.com/lloyd-c137/Margie-School/pull/1)；[Campaign + AI MVP Draft PR #2](https://github.com/lloyd-c137/Margie-School/pull/2)（head ddf5cb8，叠加于独立游戏分支）。两者均未合并。PR #2 报告 29/29 单元测试、生产构建及 1/1 mock Chromium E2E 通过；真实模型评估因凭证未配置而 BLOCKED。未独立复测，不视为完整验收或生产就绪。详见 [当前决策与状态记录](docs/games/BREAK_THE_RULES_DECISIONS.md)。

旧独立游戏规范作为工程基础参考，新 Campaign 规范优先用于教学关卡；旧首课主题及 Mobile First 要求不适用于本次 V0.1。教育效果尚未验证。

Break the Rules V0.1 暂不开发在线 IDE、AI 源代码编辑、完整课程平台、Landing Page、账号系统或移动端适配。

名称受到 Isaac Asimov 的短篇小说 *The Fun They Had* 启发。我们希望技术帮助人学习，而不是成为另一种支配人的机械教育体系。

---

*Updated 2026-12-29 · 本文档记录项目方向与当前实施范围，并非教育效果研究报告。*
