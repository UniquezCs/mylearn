# 日常学习

这里汇总近期计划和下一步。每个主题的学习路线、答题记录和复习安排保存在各自的主题页。

## 当前计划

| 主题 | 学习目标 | 计划日期 | 当前进度 | 下一步 |
| --- | --- | --- | --- | --- |
| [VoxCPM2 的 LocDiT 与 Flow Matching](topics/audio-diffusion-dit.md) | 理解音色克隆和采样加速原理 | 2026-12-14 | 步长与移动距离的关系待复核 | 判断速度不变、步长减半时的单步距离 |
| [音频大模型（TTS）性能优化全景](topics/tts-perf-optimization.md) | 掌握 TTS 工程链路与模型压缩原理，能独立定位瓶颈并选型优化 | 2026-12-15 | Roofline 模型已通过，进入 CPU 发射与同步预测 | 预测 vod-tts Eager 模式下 5.4s 耗时及 .cpu().item() 拖慢推理的原因 |

[观看 Flow Matching 原理动画](flow-matching/Flow-Matching.html) · 普通话旁白，约 2 分 27 秒，可拖动步长做练习。

前置已完成归档：[VoxCPM2 架构直觉层](topics/voxcpm2-architecture.md)（2026-12-11）。

## 待复习

| 计划日期 | 主题 | 需要再试的问题 |
| --- | --- | --- |

## 日常使用

- 「今天有 20 分钟，接着上次的问题学。」
- 「先记下这个主题，周末再开始。」
- 「回顾这周学了什么，哪些地方还没验证？」

学习时默认使用 LearnHarness，先摸底，确认路线后再逐步学习和检查。新主题沿用[主题页模板](topics/_template.md)。
