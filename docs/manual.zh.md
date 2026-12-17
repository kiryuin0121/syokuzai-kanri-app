# 用中文参与「食材管理アプリ」开发的操作手册

你用中文说出想做的事，Codex 负责写代码、操作 Git、提交到 GitHub。**不需要先学习 Git 或 Next.js。**

- 第一次使用：按顺序完成[第 1 部分](#第-1-部分首次准备只做一次)。
- 已经装好：直接看[第 2 部分](#第-2-部分每天怎么工作)。
- 遇到问题：看[第 4 部分](#第-4-部分遇到问题时)。

## 先了解整体流程

```text
你用中文提出要求
  → Codex 在你的电脑上修改
  → 你在浏览器里看效果
  → Codex 把修改提交到 GitHub
  → kiryuin 检查并决定是否采用
  → 采用后，正式网站自动更新
```

**你只需要做三件事：说明想要什么、看效果、决定是否提交。**

在 kiryuin 采用之前，正式网站的程序不会改变，所以可以放心尝试。

| 名称 | 可以这样理解 |
|---|---|
| Codex | 听中文指令、替你写代码的 AI 助手 |
| GitHub | 保存项目代码的网站，大家在这里共享修改 |
| Git | 记录每次修改的工具，由 Codex 操作 |
| 提交申请（Pull Request，PR） | “我改好了，请检查”的申请 |
| `main` | 正式版本，只由 kiryuin 更新 |

---

## 第 1 部分：首次准备（只做一次）

以下步骤适用于 Windows。

### 1-1. 确认账号和文件

- [ ] **ChatGPT 账号**：免费版也能用 Codex，但可用量较少。
- [ ] **GitHub 账号**：把用户名告诉 kiryuin。
- [ ] **项目权限**：如果收到 GitHub 的邀请邮件，请点击接受。
- [ ] **`.env.development.local` 文件**：向 kiryuin 索取。它相当于开发用数据库的钥匙，**不要发给别人，也不要把内容粘贴到聊天里**。

> OpenAI 的支持地区列表中有日本，没有中国大陆和香港。在这些地区可能无法使用。

### 1-2. 安装 ChatGPT 桌面版（内含 Codex）

1. 打开 [ChatGPT 的 Microsoft Store 下载页](https://get.microsoft.com/installer/download/9PLM9XGG6VKS?cid=website_cta_psi)并安装。
2. 启动 **ChatGPT**，登录你的账号。
3. 在应用中选择 **Codex**。

### 1-3. 安装三个辅助工具

在开始菜单搜索 **PowerShell** 并打开。把下面的命令**一行一行**粘贴进去，每行按一次 Enter。出现“是否允许更改”时选择“是”。

> 这个项目使用 Node.js **22**。如果 `node -v` 显示的是其他版本（例如 `v26`），请先在 Windows 的“设置 → 应用 → 已安装的应用”中卸载 Node.js。如果你的其他项目正在使用它，请先问 kiryuin。

```powershell
winget install --id Git.Git -e
```

```powershell
winget install --id OpenJS.NodeJS.22 -e
```

```powershell
winget install --id GitHub.cli -e
```

完成后，**关闭 PowerShell 再重新打开**，逐行检查：

```powershell
git --version
```

```powershell
node -v
```

```powershell
gh --version
```

三条都显示版本号，并且 Node.js 以 `v22` 开头，就成功了。

### 1-4. 登录 GitHub

```powershell
gh auth login --hostname github.com --git-protocol https --web
```

1. 如果询问 `Authenticate Git with your GitHub credentials?`，输入 `Y` 并按 Enter。
2. 记下屏幕上的一次性代码，按 Enter 打开浏览器。
3. 在浏览器中输入代码，登录并允许。

### 1-5. 把项目放到电脑上

先看 `C:\Users\你的用户名` 里有没有 `syokuzai-kanri-app` 文件夹。

**已经有：不要删除，也不要重新下载**，直接进入下一步。

**没有：** 逐行运行：

```powershell
cd $env:USERPROFILE
```

```powershell
gh repo clone kiryuin0121/syokuzai-kanri-app
```

然后，把 kiryuin 给你的 `.env.development.local` 放进 `syokuzai-kanri-app` 文件夹。文件名不要改。

### 1-6. 在 Codex 中打开项目

1. 在 ChatGPT 桌面版中选择 **Codex**。
2. 按 `Ctrl + O`，选择 `syokuzai-kanri-app` 文件夹。
3. 如果出现 **Set up Agent sandbox to continue**，点击 **Set up**。这是限制 Codex 操作范围的保护功能。
4. 在输入框附近的权限选项中，选择 **Ask for approval**（需要时先问我）。**不要选择 Full access。**

应用更新后，按钮的位置或名称可能略有不同。

### 1-7. 让 Codex 检查环境

新建一个聊天，粘贴：

```text
检查环境。
请先阅读 AGENTS.md，并按照其中的规则工作。
如果这个文件夹里已经有我的修改，请不要删除，先告诉我是什么。
如果项目不是最新版本，请先说明情况，再问我是否更新。
```

Codex 说没有问题，准备就完成了。如果它说找不到 `AGENTS.md` 中的“合言葉と手順”，请联系 kiryuin。

### 1-8. 安装 Codex CLI（备用，可以以后再装）

CLI 是在 PowerShell 黑色窗口里使用的 Codex。**平时用桌面版就够了**，桌面版出问题时再用它。

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
```

重新打开 PowerShell，逐行运行：

```powershell
cd $env:USERPROFILE\syokuzai-kanri-app
```

```powershell
codex
```

第一次启动时选择 **Sign in with ChatGPT**。之后的说法与桌面版完全相同。不要让桌面版和 CLI 同时修改这个项目。

---

## 第 2 部分：每天怎么工作

**一个任务用一个新聊天。** 把下面的话发给 Codex 就可以。

### 第 1 步：说出想做的事

```text
开始新任务：
想改的地方：（哪个画面、哪个部分）
现在的情况：（现在是什么样）
希望变成：（想要什么效果）
不要改变：（没有可以不写）
```

例子：

```text
开始新任务：
想改的地方：手机画面的“買うもの”列表
现在的情况：文字有点小，看不清
希望变成：食材名称大一点，但一行仍然能放下
不要改变：电脑画面
```

也可以贴截图。Codex 会先说明它的理解，**确认没有误会后，回答“可以，开始吧”**。

### 第 2 步：看效果

```text
让我看看效果
```

在浏览器打开 <http://localhost:3000>。这是只在你电脑上运行的测试版。注册一个测试账号，按 Codex 说的方法检查。

不满意就直接说，例如：

```text
文字还是太小，再大一点。按钮的颜色恢复成原来的。
```

### 第 3 步：提交

满意之后发送：

```text
提交给 kiryuin
```

Codex 会自动检查，并告诉你改了什么。没有问题就回答“可以提交”。完成后，把它给你的**链接和日语消息**发给 kiryuin。

### 第 4 步：处理意见

kiryuin 提出意见后，回到同一个聊天：

```text
查看审核意见
```

Codex 会用中文说明意见。同意修改方法后，它会修改并重新提交。

### 第 5 步：结束

kiryuin 说已经采用（合并）后：

```text
任务结束了
```

下一个任务请新建聊天，从第 1 步开始。

### 随时可以说的话

| 想做的事 | 对 Codex 说 |
|---|---|
| 不知道进行到哪里 | `现在是什么情况` |
| 看不懂 | `请用更简单的话解释，不要用专业词` |
| 想暂停 | `先停下来，告诉我现在改了什么` |
| 想取消修改 | `我想取消这次修改。先告诉我会失去什么，等我同意再做` |
| 没有想法 | `请看看这个应用，提出 3 个小改进，先不要修改` |
| 想联系 kiryuin | `把现在的问题写成可以发给 kiryuin 的日语消息` |

---

## 第 3 部分：Codex 请求许可时怎么选

Codex 在联网或保存修改记录时会请求许可，这很正常。**看不懂就先不要允许**，问它：

```text
这个操作是做什么的？会改变或删除什么？请用简单的中文说明。
```

| 情况 | 怎么做 |
|---|---|
| 你刚同意开始或提交，看到 `git switch`、`git add`、`git commit`、`git pull`、`gh pr create` | 可以允许 |
| `git push`，目标是 `feat/…` 或 `fix/…` | 你同意提交后，可以允许 |
| `npm ci`、`npm run …`、`npm test` | 可以允许；但 `npm run db:migrate` 除外 |
| `git push`，目标是 `main` | **拒绝** |
| 含有 `--force`、`reset --hard`、`git clean`、`gh pr merge` | **拒绝** |
| 含有 `prisma migrate`、`prisma db`、`db:migrate` | **拒绝，先问 kiryuin** |
| 删除文件、访问项目以外的文件夹、要求 Full access | 先问清楚，不确定就拒绝 |

如果有“以后都允许”之类的选项，请选择**只允许这一次**。

### 五条安全规则

1. **不要把密码、验证码、`.env` 文件的内容发给 Codex 或贴到 GitHub。** 这个项目的代码任何人都能看到。
2. 不要在 GitHub 网站上点击 **Merge**，这由 kiryuin 决定。
3. 涉及数据库、登录功能、添加新工具的修改，先得到 kiryuin 的同意。
4. GitHub 上可能出现 Vercel 的预览链接。它连接的是**正式数据库**，只使用测试账号，不要输入真实信息。
5. 不小心泄露了密码或 `.env` 内容，马上告诉 kiryuin。只删除消息是不够的。

---

## 第 4 部分：遇到问题时

先把错误的全文或截图发给 Codex（先确认里面没有密码）：

```text
出现了这个问题。请检查原因，用简单的中文告诉我，然后帮我解决：
（粘贴错误）
```

| 问题 | 解决方法 |
|---|---|
| 找不到 `git`、`node` 或 `gh` | 关闭并重新打开 PowerShell 和 ChatGPT。仍然不行就重新安装 |
| `npm` 提示“スクリプトの実行が無効”或“禁止运行脚本” | 对 Codex 说“请使用 `npm.cmd`” |
| <http://localhost:3000> 打不开 | 对 Codex 说“请重新启动测试版” |
| 画面能打开，但不能注册或登录 | 可能是 `.env.development.local` 有问题，联系 kiryuin |
| GitHub 提示没有权限（403、Permission denied） | 确认已接受邀请，再做一次 1-4 |
| 出现“冲突”或 conflict | 对 Codex 说“请说明冲突内容，不要删除任何一方的修改” |
| Codex 提示用量已达上限 | 等到它显示的恢复时间。已经修改的文件还在电脑里 |
| Codex 忘记了规则 | 对它说“请重新阅读 AGENTS.md，再继续” |
| 同一个问题试了 3 次仍不行 | 对 Codex 说“写成可以发给 kiryuin 的日语消息”，然后发给 kiryuin |

## 最短版本

```text
开始新任务：……  →  让我看看效果  →  提交给 kiryuin  →  查看审核意见  →  任务结束了
```
