# Team Quick Bar · 团队快捷栏

一个给 DeepSeek Harness（DSH）Agent Teams 用的小工具条：**不用离开输入框，就能切换领队模型、设置队友默认模型、调整子代理并发上限。**

当根会话开启「智能体团队协作（Agent Teams）」时，它出现在两个位置：

- **会话视图**：输入框下方的 dock 区域。
- **新会话 / 首页**：工作区与预设那一行的右侧选项区，发第一条消息之前就能选好。

子代理会话不显示，Team 模式关闭时整条隐藏。

![Team Quick Bar icon](assets/icon-512.png)

## 功能

| 控件 | 作用 | 写入位置 |
| --- | --- | --- |
| **领队模型** | 切换当前根会话使用的模型；与输入框的模型菜单共享同一份 `ModelDirectory`，任一处切换另一处同步更新 | 当前会话模型选择 |
| **队友模型** | 设置新建队友的默认模型；选「跟随父级」则清除默认值，继承领队当前模型 | `subagent-model-selection-settings` 的 `defaultModel` |
| **子代理数量** | 用 `− / +` 调整同时运行的子代理上限，范围 `1–64` | `subagent` 设置的 `maxActiveSubagents` |

实现细节：

- 模型下拉来自完整的共享模型目录，按提供商分组；当前目录里已不存在的已保存模型仍会保留为可选项。
- 第一次在快捷栏里选择队友模型时，会同时把它并入 `allowedModels` 并打开模型选择开关，不会出现「保存后列表变空」的问题。
- 设置写入走 DSH 设置表单的 revision 围栏；写入被拒绝时会自动回弹到最新快照。
- 控件样式只使用 DSH 的主题 token（`--dsw-*`、`--dsh-*`），跟随宿主主题与中英文界面。
- 没有 Host 逻辑、没有网络请求、没有额外持久化，也不读取任何凭据；只通过 DSH 的公开客户端服务读写上述设置。

> **关于「队友模型」的一点说明**：它只影响支持模型选择的委派工具。在 DSH Desktop 0.3.x 的默认预设里，`subagent`（全新上下文）会使用这里的默认队友模型，而 `subagent_fork`（继承对话历史）为了复用 KV Cache 不暴露模型字段，会继承领队模型。另外，「子代理数量」是并发上限，不是必须启动的队友数量。

## 安装

要求：DSH `0.3.x` – `0.4.x`（已在 `0.3.0-rc.4` 与 `0.4.0-rc.1` 实测）。

### 从 GitHub Release 预构建包安装（推荐）

```sh
dsh plugin --profile <profile> add https://github.com/aazurt/dsh-team-quick-bar/releases/download/v1.2.0/dsh-team-quick-bar-1.2.0.tgz
```

### 从 GitHub 源码安装

```sh
dsh plugin --profile <profile> add github:aazurt/dsh-team-quick-bar
```

也可以在 DSH Desktop 的 **插件 → 添加插件** 里选择本地目录（源码无需构建）。

安装后打开任意根会话，在模型与推理等级菜单中选择 **智能体团队协作**；开启后输入框下方就会出现这条快捷栏。

## 使用

1. 在根会话开启 **智能体团队协作**。
2. 在快捷栏里选择 **领队模型**（影响当前会话）和 **队友模型**（影响之后通过 `subagent` 新建的队友）。
3. 用 `− / +` 调整 **子代理数量**，即 `maxActiveSubagents`。
4. 之后领队调用 `subagent` 时，新队友就会按你设置的默认模型运行；若需要固定并发数，记得在提示词里明确要求领队并行创建相应数量的队友。

## 兼容性

- 已实测：DeepSeek Harness `0.3.0-rc.4` 与 `0.4.0-rc.1`（Desktop，Windows），同时验证了会话 dock 与首页选项行两个槽位。
- 依赖声明：`@deepseek-ai/dsh-client-locale`、`dsh-client-ui-conversation`、`dsh-client-ui-settings`、`dsh-client-ui-model-selection`，均为可选 peer dependency，由宿主提供。
- React 兼容 `^18.2.0 || ^19.3.1`。

## 本地开发

无需构建步骤，源码即产物：

```text
dsh-team-quick-bar/
├─ index.js              Host 占位入口（无 Host 逻辑）
├─ client.js             客户端 UI 与样式（window.__ModuleLoader__ 模块）
├─ cordis.patch.yml      bundle 插入声明
├─ package.json          dsh.bundle / dsh.client 清单与兼容性声明
├─ locale/{zh,en}.json   插件元数据
├─ docs/DETAIL.md        插件详情页文案
├─ icon.svg              插件图标（矢量）
├─ assets/icon-512.png   市场卡片位图图标
├─ README.md
└─ LICENSE
```

本地检查：

```sh
node --check index.js
node --check client.js
node -e "JSON.parse(require('fs').readFileSync('package.json','utf8')); console.log('package.json ok')"
npm pack --dry-run
```

## License

[MIT](LICENSE) © 2026 aazurt
