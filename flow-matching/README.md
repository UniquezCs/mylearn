# Flow Matching · 噪声怎样变成「明天见」

[离线播放](Flow-Matching.html) · 1920 × 1080 · 146.5 秒 · 9 章。用浏览器打开单个 HTML 即可，普通话合成旁白、字幕与图形已内嵌。空格播放或暂停，左右键快进或回退 5 秒。点「试试步长」进入独立练习，返回时保留原进度。

| 开始时间 | 复习重点 |
| --- | --- |
| 00:00 | 噪声与语音的关系 |
| 00:13.5 | 从一维特征构造训练样本 |
| 00:29 | 语音端为 3，噪声端为 1，速度标签为 −2 |
| 00:45.5 | LocDiT 的预测与训练误差 |
| 01:02.5 | 从噪声向语音端反向采样 |
| 01:19 | 步长 0.25 乘速度 +2，反向位移为 −0.5 |
| 01:35.5 | 两个位置分别求平均速度 |
| 01:51.5 | 二维噪声随速度场演化为两簇 |
| 02:09 | 回到语音生成 |

动画使用 [VoxCPM2](https://arxiv.org/abs/2606.06928) 的时间约定。结合 [Flow Matching 原论文](https://arxiv.org/abs/2210.02747) 和 [本地 UnifiedCFM](/Users/zhangcong/Documents/ChatGPT/tts/vod-tts/third_party/VoxCPM/src/voxcpm/modules/locdit/unified_cfm.py#L202) 构造教学例子。数轴演示简化了采样调度和引导。图中的训练误差和波形为示意。第 8 章使用标准高斯噪声和两个等权高斯目标分布构造解析速度场，按时间递减方向积分。两个簇代表两种可能的读法，未运行语音模型采集轨迹。旁白由 macOS Tingting 生成。

## 项目维护

- 在此目录执行 `node offline.mjs` 重建单文件动画。用 `npm ci` 安装依赖，`npm run dev` 预览 Remotion 工程。
- 九段画面可在 Studio 中分段定位，数字、文字与粒子轨迹由 `src/art.js` 逐帧绘制，修改内容请编辑源码。旁白文本见 `narration.json`。
- 可在装有 Tingting 和 FFmpeg 的 Mac 上运行 `python3 voice.py` 重新合成旁白。时长改变后需同步更新 `src/Composition.tsx` 中的分段帧数及总长。
