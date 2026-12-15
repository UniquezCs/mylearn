# LearnHarness 学习存档：VoxCPM2 架构

## 1. 会话元信息与快速恢复提示词

- **日期**：2026-12-11
- **使用 Skill**：`learnharness`（[SKILL.md](file:///Users/zhangcong/.agents/skills/learnharness/SKILL.md)）
- **当前主题与进度**：VoxCPM2 架构 — **架构直觉层（已完成）**
- **核心代码库**：[vod-tts/third_party/VoxCPM/src/voxcpm](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm)
  - 主模型与自回归循环：[voxcpm2.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/model/voxcpm2.py)
  - 连续音频编解码器：[audio_vae_v2.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/audiovae/audio_vae_v2.py)
  - 局部音频编码器：[local_encoder.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/locenc/local_encoder.py)
  - 标量量化信息瓶颈：[scalar_quantization_layer.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/layers/scalar_quantization_layer.py)
  - 局部扩散变换器与流匹配：[local_dit_v2.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/locdit/local_dit_v2.py)、[unified_cfm.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/locdit/unified_cfm.py)

### 下次新对话直接粘贴的恢复指令

```text
请先读取 /Users/zhangcong/Documents/ChatGPT/tts/.work/learnharness/voxcpm2-architecture.md 和 /Users/zhangcong/.agents/skills/learnharness/SKILL.md。
遵循 LearnHarness 方法论、已记录的教学偏好和直接客观的风格，不要重复讲解我已掌握的"架构直觉层"内容，直接从该文档末尾的下一步选项中选择［Practice 变式练习 / Layer B 代码与数学机制 / Layer C 4090 单卡推理吞吐优化］继续。
```

---

## 2. 学习者画像与教学偏好

### 已有稳定起点（免重讲）
- 理解文本 LLM 在有限词表上按概率分布抽样（`top-k` / `temperature` 调控）。
- 理解 16kHz 原始波形直接输入 Transformer 会面临极长序列的算力瓶颈与特征提取困难。

### 本轮沉淀的教学偏好（后续会话务必遵守）
1. **选择题设计规范**：所有选项长度保持相近，正确答案位置随机打乱，干扰项必须紧扣真实混淆点（禁止让正确选项最长或明显一眼看出）。
2. **复杂结构可视化**：涉及多分支、旁路或完整链路图时，优先使用 `html_preview` + `html_render` 渲染清晰 SVG 图，避免难以阅读的复杂 ASCII 字符画。
3. **沟通风格**：遵守 LearnHarness `10-voice.md`——简洁直接、不夸赞、不渲染情绪；所有技术细节锚定真实源码路径、张量维度与具体数值。

### 本轮已定位并修复的典型误区
- **FSQ ≠ 硬件压缩量化（QAT）**：QAT 旨在尽量无损地压缩权重/激活以省显存提速；VoxCPM2 的 FSQ 是**故意做有损瓶颈**，配合声学旁路强迫语义与声学分工。
- **无约束单 LM 的退化方向**：面对高密度连续声学特征时，单 LM 会被微观声学梯度带偏去顺着接波形纹理，反而牺牲宏观文本对齐与停止控制（而不是偏向宏观）。
- **改距离损失或单纯靠参考音频无法消除均值模糊**：语音在局部微停顿、气声、语调上天生一对多；确定性网络 + 逐点距离损失仍会取中间平均（`0` 处平方误差 `100` < 选单边 `200`）；哪怕引入 GAN 裁判，确定性网络不加随机噪声 $z$ 仍会模式坍缩。

---

## 3. 已掌握的依赖图与命题推演链

### 依赖图（架构直觉层已全量通关）

```mermaid
graph TD
    discrete_vs_continuous["离散音频 Token vs 连续潜变量 (AudioVAE)"]
    speech_is_one_to_many["语音本质是一对多的多峰分布"]

    patching_locenc["4帧打包与 Local Encoder (25Hz -> 6.25Hz)"]
    regression_averaging_trap["连续输出直接回归的均值模糊陷阱"]
    local_dit_sampling["Local DiT：连续空间里的概率抽样"]

    semantic_acoustic_conflict["单 LM 处理连续特征时的语义与声学拉扯"]
    fsq_bottleneck_residual_lm["FSQ 信息瓶颈 + Base/Residual LM 分工"]

    voxcpm2_full_loop["VoxCPM2 完整闭环与架构必然性"]

    discrete_vs_continuous --> patching_locenc
    discrete_vs_continuous --> regression_averaging_trap
    speech_is_one_to_many --> regression_averaging_trap
    regression_averaging_trap --> local_dit_sampling

    patching_locenc --> semantic_acoustic_conflict
    speech_is_one_to_many --> semantic_acoustic_conflict
    semantic_acoustic_conflict --> fsq_bottleneck_residual_lm

    local_dit_sampling --> voxcpm2_full_loop
    fsq_bottleneck_residual_lm --> voxcpm2_full_loop
    discrete_vs_continuous --> voxcpm2_full_loop
```

### 已建立的核心命题与推理链

1. **`discrete_vs_continuous`（AudioVAE：连续出入口与无词表设计）**
   - **推理链**：离散音频 Token 把声音折进有限词表，好处是可直接复用文本 LLM 的“词表打分 + 概率抽样”输出头；代价是编码瞬间截断气声/音色细节、锁死音质上限。VoxCPM2 选择保留完整 64 维连续浮点表示。
   - **AudioVAE V2 实数机制**：编码端以 `encoder_rates = [2, 5, 8, 8]`（总下采样 $640\times$）将 16kHz 波形压为 $16000 / 640 = 25\text{ Hz}$ 的 64 维连续潜向量（每帧 40ms）；解码端以 `decoder_rates = [8, 6, 5, 2, 2, 2]`（总上采样 $1920\times$）直接还原并超分为 $25 \times 1920 = 48\text{ kHz}$ 波形，且全因果卷积支持流式输出。

2. **`tts_ar_sequence`（TTS 自回归序列构造与交替闭环）**
   - **推理链**：训练与推理将 `[参考音频帧, 输入文本 Token, <audio_start>, 历史音频帧...]` 拼在一条序列中；与文本 LLM 逐字续写相同，TTS LM 按“看前文文字 + 已说出的音频帧”自回归预测下一段。且必须把 Local DiT 实际抽出的特征回喂给 LM，LM 才能顺着刚刚随机抽中的音高/语调分支接续下文。

3. **`speech_is_one_to_many` + `regression_averaging_trap`（连续直接回归陷阱）**
   - **推理链**：即使锁定同一说话人与同一参考音频，语音在微停顿、气声、语调起伏上仍是一对多分布。若让确定性网络用普通回归损失（如 MSE/L1）直接输出连续帧，为最小化整体期望误差（如 `0` 处均方误差 $100$ 小于猜单边 `+10` 的 $0.5 \times 0^2 + 0.5 \times 20^2 = 200$），模型会输出合理读法的平均模糊值（类似“猫头朝左/朝右”照片求平均成重影）。

4. **`local_dit_sampling`（Local DiT：连续空间概率抽样头）**
   - **推理链**：确定性网络要对同一上文生成不同清晰分支，必须引入随机输入变量（纯高斯噪声 $z$）。LM 负责输出描述“合法清晰山峰位置”的条件向量，Local DiT 从随机噪声 $z$ 出发走 10 步 Euler 去噪，将噪声推向其中一座清晰语音峰。`seed` 控制噪声起点 $z$：固定 `seed` 输出稳定一致，更换 `seed` 等价于在连续空间重新掷骰子采样。

5. **`patching_locenc`（4 帧 Patch 化：解耦声学分辨率与 LM 步频）**
   - **推理链**：AudioVAE 保持 25Hz（40ms/帧）避免丢失辅音爆破等快速变化，但逐帧走大循环步频过密。因此以 `patch_size = 4`（160ms）成对打包：**Local Encoder** 将每 4 帧浓缩为 1 个向量送入 LM，**Local DiT** 根据 1 步条件一次去噪画完下 4 帧，使大循环步频降为 $25 / 4 = 6.25\text{ Hz}$（贴近人类语速）。Patch 按时间轴跨秒连续切分，仅整段音频末尾采样点不足 $4 \times 640 = 2560$ 的整数倍时补零对齐。

6. **`semantic_acoustic_conflict`（单 LM 语义/声学梯度拉扯）**
   - **推理链**：每个 160ms Patch 含 $4 \times 64 = 256$ 个高密度连续实数，而“念到第几个字、是否停顿/结束”是稀疏宏观信号。若无约束地交给单一 LM（即使加到 36 层），高密度声学梯度会压倒稀疏文本对齐信号，导致音色逼真但容易漏字、重复或停不下来。

7. **`fsq_bottleneck_residual_lm`（FSQ 窄门 + 原始声学旁路 + Residual LM 分工）**
   - **推理链**：
     - **FSQ 信息窄门**：将 Base LM 输出的 2048 维压到 512 维，逐维按 `scale=9` 标量舍入成有限离散档位再升回 2048 维。**窄门限死容量、挡掉微观声学碎屑；升维只是对齐后端输入接口，不会凭空变回丢失的细节**。
     - **不对称通路强迫分工**：`Residual LM` 无文本词表（`vocab_size = 0`），只能通过右侧**原始声学旁路**无损拿到 Local Encoder 输出的完整声学细节；输入文本与宏观上下文只能从 `Base LM` 穿过 FSQ 窄门。因此梯度迫使 `Base LM` 专注把有限带宽留给宏观读字、停顿与 `StopHead`（何时结束），`Residual LM` 专攻补齐声学残差与音色质感，二者共同条件化 `Local DiT`。
     - 若拆掉 FSQ 窄门，分工退化，宏观读字稳定性下降；若拆掉声学旁路，细节断源，音色发干发糊。

8. **`voxcpm2_full_loop`（因果链收口）**
   - 从单一根选择（“放弃离散词典、走连续特征”）严格推导出 6 个核心模块的存在必然性，并完成三类线上故障（编码还原发闷 → AudioVAE；音色真但乱念/不停 → Base LM + FSQ / StopHead；字对但音发糊且换 `seed` 无清晰变化 → Local DiT 连续抽样）的定位排查。

---

## 4. 本轮验证记录

| 检查节点 | 题型 / 内容 | 学习者把握度 | 结果 |
|---|---|---:|---|
| 初始探测 | LLM 概率抽样 & 长波形瓶颈 | 100% / 80% | 确立起点 |
| 离散 vs 连续 | 选离散音频 Token 核心原因 | — | 通过（选项 2） |
| 连续回归陷阱 | 单说话人纯净数据能否去掉采样模块 | 80% | 通过（选项 2；纠偏“加罚 0 / 改损失”思路） |
| Local DiT 采样 | 固定 vs 更换 `seed` 的行为差异 | 100% | 通过（选项 2） |
| Patch 步频 | `patch_size=25` 过大导致的问题 | 100% | 通过（选项 2，并确认跨秒连续拼接） |
| 语义/声学冲突 | 无拆分单 LM 出现“像真人但乱念”的原因 | 100% | 通过（选项 1；纠偏“偏宏观假音色”直觉） |
| FSQ 窄门 | 删掉 FSQ 保留旁路重训后的退化表现 | 100% | 通过（选项 3） |
| FSQ + 旁路 | 拆掉原始声学旁路只留窄门升维的问题 | 100% | 通过（选项 2） |
| 终局故障溯源 | A（AudioVAE）/ B（Base LM+FSQ）/ C（Local DiT） | — | 三项全部命中 |

---

## 5. 下一步建议（供新对话接续）

1. **Phase 4 — Practice（架构直觉变式实战）**：给出 2～3 道不标明考点的新场景/架构改动判断题（如改变 `patch_size`、修改旁路连接、流式首包延迟权衡等），检验能否独立迁移判断。
2. **Layer B — 源码与数学机制层**：深入源码追踪以下核心细节：
   - [audio_vae_v2.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/audiovae/audio_vae_v2.py)：`Snake1d` 激活、因果卷积 `CausalConv1d` / `CausalTransposeConv1d` 与 `StreamingVAEDecoder` 状态缓存。
   - [unified_cfm.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/locdit/unified_cfm.py) & [local_dit_v2.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/locdit/local_dit_v2.py)：Conditional Flow Matching（`sway_sampling`、10 步 Euler 求解、`CFG-Zero*` 的 `st_star` 缩放、`mean_mode` / `dt` 预留）。
   - [voxcpm2.py](file:///Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/model/voxcpm2.py) & `minicpm4/`：MiniCPM4 GQA、`residual_lm_no_rope` 为何关闭 RoPE、`StaticKVCache` 与 `base_lm` / `residual_lm` 前向细节。
3. **Layer C — 面向单卡 4090 吞吐与延迟优化**：将上述 6 个模块逐一映射到计算量（FLOPs）、显存带宽（算术强度）、`LocDiT` 步数与 CFG 开销、静态 KV Cache、`.cpu().item()` 同步阻塞与动态批处理（Dynamic Batching）落地路径。
