# 团队快捷栏（Team Quick Bar）

当根会话开启 **智能体团队协作（Agent Teams）** 时，显示一条轻量工具条，把 Agent Teams 最常调整的三项设置放到触手可及的位置。它出现在两个座位：

- **会话视图**：输入框下方的 dock 区域，与用量统计胶囊同排。
- **新会话 / 首页**：工作区与预设选项行右侧，发首条消息前就能先选好。

子代理会话中不显示；Team 模式关闭时整条隐藏。两个座位不会同时出现。

## 三个控件

### 领队模型

切换当前根会话使用的模型。它和输入框的模型菜单、`/model` 弹窗共用同一份按会话解析的 `ModelDirectory`，任一入口切换后其他入口即时同步；目录中已不存在的当前模型仍会显示，已保存的选择不会被静默丢弃。

### 队友模型

写入 `subagent-model-selection-settings` 的 `defaultModel`：

- 选「跟随父级」会清除 `defaultModel`，新建队友继承领队当前模型。
- 选择具体模型时，会同时将该模型并入 `allowedModels` 并打开 `enabled`，然后写入 `defaultModel`。
- 下拉选项来自完整的模型目录，按提供商分组；目录中不再存在的已保存模型和当前默认值仍保留为补充选项。
- 该默认值在下一次委派时生效；只对支持模型选择的委派工具生效。在 DSH Desktop 0.3.x 默认预设中，`subagent` 使用它，`subagent_fork` 继承领队模型。

### 子代理数量

用 `− / +` 调整 `subagent` 设置的 `maxActiveSubagents`，范围 1–64。它是**并发上限**，不是必须启动的队友数量；调高后已有团队可以接纳更多子代理，调低后正在运行或驻留的子代理不会被打断，直到使用量降到新上限以下才会重新准入。

## 交互与安全

- 三个控件都直接读写 DSH 的公开设置表单（`configForms`），使用 revision 围栏；写入被拒绝时界面回弹到最新快照。
- 控件只使用 DSH 主题 token，自动适配浅色 / 深色主题与中英文界面。
- 不包含 Host 逻辑，不发起网络请求，不读取凭据，也不额外持久化数据；所有状态都由 DSH 的会话模型目录与设置文档持有。
- 需要的宿主服务：`slots`、`locale`、`configForms`、`modelDirectories`。

## 兼容性

- 已在 DeepSeek Harness `0.3.0-rc.4` 与 `0.4.0-rc.1` 上验证。
- `engines.dsh`：`>=0.3.0-0 <0.5.0-0`。
- 可选 peer dependencies：`@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-ui-conversation`、`@deepseek-ai/dsh-client-ui-settings`、`@deepseek-ai/dsh-client-ui-model-selection`；React `^18.2.0 || ^19.3.1`。

## 安装

```sh
# 从 GitHub Release 预构建包
dsh plugin --profile <profile> add https://github.com/aazurt/dsh-team-quick-bar/releases/download/v1.2.0/dsh-team-quick-bar-1.2.0.tgz

# 或从 GitHub 源码
dsh plugin --profile <profile> add github:aazurt/dsh-team-quick-bar
```

完整说明见仓库根目录的 [README](../README.md)。
