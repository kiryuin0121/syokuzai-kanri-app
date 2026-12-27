# 用中文参与「食材管理アプリ」开发的操作手册

你用中文说出想做的事，Codex 负责写代码、操作 Git、提交到 GitHub。**不需要先学习 Git 或 Next.js。**

---

## 先读这里（1 分钟）

### 这本手册怎么用

每一步都按同样的格式写：

- **操作**：你要做的事。
- **应该看到**：做完后，屏幕上应该出现什么。
- **如果不一样**：和你看到的不同时，怎么办。

**最重要的一条：看到的和手册写的不一样时，请停下来，不要自己猜着继续。** 能用 Codex 时，先把截图发给 Codex 问原因；还不能用 Codex，或者它也解决不了时，再发给 kiryuin。

软件更新后，按钮的位置或名称可能与手册略有不同。意思相近的按钮，可以放心使用。

### 整体流程

```text
你用中文提出要求
  → Codex 在你的电脑上修改
  → 你在浏览器里看效果
  → Codex 把修改提交到 GitHub
  → 自动检查开始运行（3 到 5 分钟），没通过时由 Codex 修改
  → GitHub 自动通知 kiryuin，由 kiryuin 确认并批准
  → 批准后，自动采用，正式网站自动更新
```

**你只需要做三件事：说明想要什么、看效果、决定是否提交。**

在 kiryuin 采用之前，正式网站不会改变，所以可以放心尝试。

### 名词表

| 名称 | 可以这样理解 |
|---|---|
| Codex | 听中文指令、替你写代码的 AI 助手 |
| GitHub | 保存项目代码的网站，大家在这里共享修改 |
| Git | 记录每次修改的工具，由 Codex 操作 |
| PowerShell | Windows 自带的“命令窗口”，在里面输入命令 |
| 提交申请（Pull Request，PR） | “我改好了，请检查”的申请 |
| `main` | 正式版本，只由 kiryuin 更新 |
| 测试版（localhost） | 只在你自己的电脑上运行的试用版。改坏画面不影响别人。但里面的数据保存在开发成员共用的测试数据库里，所以只用自己的测试账号 |

---

## 第 0 部分：基本操作（先学会这 6 个动作）

后面会反复用到。已经熟悉的话可以跳过。

### 0-1. 打开 PowerShell

**操作**：点击屏幕左下角的开始菜单，输入 `PowerShell`，点击 **Windows PowerShell**。不需要选择“以管理员身份运行”。

**应该看到**：一个蓝色或黑色的窗口，最后一行类似下面这样，后面有闪烁的光标：

```text
PS C:\Users\你的用户名>
```

### 0-2. 运行一条命令

1. 复制手册里灰色框中的一行文字。
2. 点击一下 PowerShell 窗口。
3. 按 `Ctrl + V` 粘贴（也可以在窗口里点鼠标右键）。
4. 按 `Enter`。

**一次只运行一个灰色框。** 不要把几个框一起粘贴。

**如果不一样**：粘贴时如果弹出“多行”之类的警告，说明复制的内容超过一行，请点“取消”，重新只复制一个框。

### 0-3. 等它运行完

命令运行时，窗口最后一行不会出现 `PS C:\...>`。**等这一行重新出现，再进行下一步。**

### 0-4. 重新打开 PowerShell

点窗口右上角的 `×` 关闭，再按 0-1 重新打开。安装软件之后，必须这样做，否则电脑认不出新装的软件。

### 0-5. 截图并发给 kiryuin

按 `Win + Shift + S`，拖动鼠标框选要发的区域，然后在 Teams 的输入框里按 `Ctrl + V` 粘贴并发送。

**发送前请确认：截图里没有密码，也没有 `.env.development.local` 的内容。**

### 0-6. 打开文件夹

按 `Win + E` 打开资源管理器。在窗口上方的地址栏中粘贴路径，按 `Enter`，就能打开那个文件夹。

---

## 第 1 部分：首次准备（只做一次）

按 1-1 到 1-10 的顺序做。**每做完一步，都对照“应该看到”确认，再进入下一步。**

### 1-1. 先确认手头有这些

- [ ] **ChatGPT 账号**：免费版也能用 Codex，但可用量较少。
- [ ] **GitHub 账号**：已经把用户名告诉了 kiryuin。
- [ ] **项目权限**：kiryuin 已经把你加为项目成员。如果收到 GitHub 的邀请邮件，请点击接受。
- [ ] **`.env.development.local` 文件**：kiryuin 已经发给你。它相当于开发用数据库的钥匙，**不要发给别人，也不要把内容粘贴到聊天里**。

### 1-2. 安装 ChatGPT 桌面版

**操作**：

1. 打开 [ChatGPT 的 Microsoft Store 下载页](https://get.microsoft.com/installer/download/9PLM9XGG6VKS?cid=website_cta_psi)，按提示安装。
2. 安装完成后，在开始菜单搜索 `ChatGPT`，点击打开，并登录你的账号。

**应该看到**：ChatGPT 的窗口，显示你的账号已登录。

**如果不一样**：如果下载页打不开，可以用命令安装（在 PowerShell 中运行，方法见 0-2）：

```powershell
winget install --id 9PLM9XGG6VKS -s msstore
```

如果提示要同意条款，输入 `Y` 并按 `Enter`。

> 如果你已经安装好了 ChatGPT 桌面版，这一步可以跳过。

### 1-3. 检查三个辅助工具，缺什么装什么

这个项目需要三个工具：**Git**（记录修改）、**Node.js 22**（运行项目）、**GitHub CLI**（登录 GitHub）。

**操作**：打开 PowerShell（0-1），**一行一行**运行下面三条命令，查看结果。

```powershell
git --version
```

```powershell
node -v
```

```powershell
gh --version
```

**应该看到**：

| 命令 | 应该看到 |
|---|---|
| `git --version` | `git version 2.` 开头的一行 |
| `node -v` | `v22.` 开头的一行（例如 `v22.14.0`） |
| `gh --version` | `gh version 2.` 开头的一行 |

三条都对，直接跳到 **1-4**。

**如果不一样**，按下面处理：

**`git --version` 提示“无法识别”**：运行

```powershell
winget install --id Git.Git -e
```

**`gh --version` 提示“无法识别”**：运行

```powershell
winget install --id GitHub.cli -e
```

**`node -v` 提示“无法识别”**：运行

```powershell
winget install --id OpenJS.NodeJS.22 -e
```

**`node -v` 显示的不是 `v22`**：先卸载旧版本，再安装 22 版。

1. 点开始菜单，输入“已安装的应用”并打开。
2. 在列表里搜索 `Node.js`，点右边的 `…`，选择“卸载”。
3. 运行上面的 `winget install --id OpenJS.NodeJS.22 -e`。

如果你的其他项目也在使用 Node.js，请先告诉 kiryuin。

安装过程中可能出现：

- “是否允许此应用对你的设备进行更改？”：点**是**。
- 同意条款的提问：输入 `Y` 并按 `Enter`。

**装完之后，必须做两件事**：

1. **关闭 PowerShell，再重新打开**（0-4），把上面三条检查命令再运行一遍，确认都对了。
2. **完全退出 ChatGPT 桌面版再重新打开**：在屏幕右下角的任务栏找到 ChatGPT 图标（可能在 `^` 里面），点鼠标右键，选择“退出”，然后重新打开。不这样做，Codex 可能找不到刚装好的工具。

### 1-4. 登录 GitHub

**操作**：在 PowerShell 中运行：

```powershell
gh auth login --hostname github.com --git-protocol https --web
```

然后按屏幕提示：

1. 如果问 `Authenticate Git with your GitHub credentials?`，输入 `Y`，按 `Enter`。
2. 屏幕上会出现 `First copy your one-time code:` 和一个形如 `XXXX-XXXX` 的代码。**把这个代码记下来**（或选中后复制）。
3. 按 `Enter`，浏览器会自动打开 GitHub 的页面。
4. 在网页里输入刚才的代码，用**已加入项目的 GitHub 账号**登录，点击允许（Authorize）。
5. 回到 PowerShell，等它显示 `Logged in as ……`。

**应该看到**：PowerShell 里出现 `Logged in as 你的用户名`。

再运行一次确认：

```powershell
gh auth status
```

**应该看到**：`Logged in to github.com account 你的用户名`。

**如果不一样**：

- 浏览器没有自动打开：手动打开 <https://github.com/login/device>，输入代码。
- 代码过期了：重新运行上面的登录命令。
- 登录的账号不是已加入项目的账号：运行 `gh auth logout`，再重新登录。

### 1-5. 确认项目文件夹

项目文件夹应该在你的用户文件夹里，名字是 `syokuzai-kanri-app`（完整路径是 `C:\Users\你的用户名\syokuzai-kanri-app`）。

**操作**：按 `Win + E` 打开资源管理器，在地址栏粘贴下面的路径并按 `Enter`：

```text
%USERPROFILE%\syokuzai-kanri-app
```

**情况 A：能打开文件夹，里面有 `package.json`、`src` 等文件。**

不要删除，也不要重新下载。在 PowerShell 中运行下面两条，检查它连接的是正确的项目：

```powershell
cd $env:USERPROFILE\syokuzai-kanri-app
```

```powershell
git remote -v
```

**应该看到**：两行，都包含 `github.com/kiryuin0121/syokuzai-kanri-app`。

**如果不一样**：如果显示 `not a git repository` 或其他地址，请截图发给 kiryuin，不要继续。

**情况 B：提示找不到文件夹。**

在 PowerShell 中逐行运行：

```powershell
cd $env:USERPROFILE
```

```powershell
gh repo clone kiryuin0121/syokuzai-kanri-app
```

**应该看到**：出现 `Cloning into 'syokuzai-kanri-app'...`，最后回到 `PS C:\...>`。文件夹会出现在 `C:\Users\你的用户名\syokuzai-kanri-app`。

**如果不一样**：提示没有权限（403、Permission denied、Repository not found），说明还没接受 GitHub 的邀请，或登录的账号不对。检查邮箱里的邀请邮件，并重新做 1-4。

### 1-6. 放入 `.env.development.local` 文件

这个文件是 kiryuin 发给你的，让项目在你的电脑上能连接数据库。

**操作**：

1. 把文件放进项目文件夹的最外层，也就是和 `package.json` 在同一个位置。
2. **文件名必须一模一样**：`.env.development.local`（开头有一个点）。

**Windows 常见的陷阱**：文件名可能被悄悄加上 `.txt`，变成 `.env.development.local.txt`。请这样检查：

1. 在资源管理器上方点击“查看” → “显示” → 勾选“文件扩展名”。
2. 查看文件名，末尾不能有 `.txt`。

然后在 PowerShell 里运行（只检查文件在不在，不会显示内容）：

```powershell
cd $env:USERPROFILE\syokuzai-kanri-app
```

```powershell
Test-Path .env.development.local
```

**应该看到**：`True`。

**如果不一样**：显示 `False`，说明文件名或位置不对。对照上面检查；还不行就截图发给 kiryuin（截图里不要出现文件内容）。

### 1-7. 在 Codex 中打开项目

**操作**：

1. 打开 **ChatGPT** 桌面版，选择 **Codex**（在左侧边栏，或界面上方的切换处）。
2. 按键盘上的 `Ctrl + O`（或点击“Add new project”之类的按钮）。
3. 在弹出的选择文件夹窗口里，在上方地址栏粘贴 `%USERPROFILE%\syokuzai-kanri-app`，按 `Enter`，再点“选择文件夹”。如果打不开，就一层一层点开：此电脑 → C 盘 → 用户 → 你的用户名 → `syokuzai-kanri-app`。

**应该看到**：项目名称 `syokuzai-kanri-app` 出现在 Codex 的侧边栏或输入框附近。

**如果不一样**：找不到 Codex，先把 ChatGPT 更新到最新版本，退出再重新打开。

如果出现“是否信任这个项目”之类的提问，选择**信任**。不信任的话，Codex 不会读取后面 1-9 的个人设置。

接着做两个设置：

**设置 1：沙盒（保护功能）**。如果出现 **Set up Agent sandbox to continue**，点击 **Set up** 并等待完成。这是限制 Codex 只能在项目范围内操作的保护功能。如果弹出“是否允许更改”，点**是**。

**设置 2：权限**。在输入框附近，找到显示权限的地方（可能写着 `Approve for me`、`Ask for approval` 等）。选择 **`Ask for approval`**（需要时先问我）。**不要选择 `Full access`。**

**应该看到**：输入框附近显示的是 `Ask for approval`。

**如果不一样**：找不到这个选项，截图发给 kiryuin，先不要继续。

### 1-8. 让 Codex 检查环境

**操作**：在 Codex 里点击“New chat”（新建聊天），把下面的内容整段复制，粘贴到输入框，按 `Enter` 发送：

```text
检查环境。
请先阅读 AGENTS.md，并按照其中的规则工作。
如果这个文件夹里已经有我的修改，请不要删除，先告诉我是什么。
如果项目不是最新版本，请先说明情况，再问我是否更新。
```

**应该看到**：Codex 开始回复，检查 Git、Node.js、GitHub 登录等。第一次可能需要几分钟（它会自动下载项目需要的组件），请耐心等待，不要关闭窗口。

最后它会用中文告诉你：哪些没问题，哪些需要你做。

**Codex 请求许可时**：看第 3 部分。看不懂就先不要允许，问它：“这个操作是做什么的？会改变或删除什么？”

**如果不一样**：

- Codex 说找不到 `AGENTS.md` 的规则，或者不认识“检查环境”：对它说“请先阅读项目文件夹里的 AGENTS.md，并按里面的规则工作”。还不行，就联系 kiryuin。
- Codex 说找不到 `git`、`node` 或 `gh`：先完全退出并重新打开 ChatGPT（见 1-3 末尾），再试一次。

### 1-9. 放入你个人的 Codex 设置

让 Codex 用中文、按初学者能懂的方式和你说话。这个设置**只对你、只在这个项目里**生效，不影响你的其他项目，也不会上传到 GitHub。

**操作**：在 PowerShell 里逐行运行：

```powershell
cd $env:USERPROFILE\syokuzai-kanri-app
```

```powershell
Copy-Item docs\codex-personal.zh.toml .codex\config.toml
```

然后完全退出并重新打开 ChatGPT，在这个项目里新建一个聊天，发送：

```text
现在是什么情况
```

**应该看到**：Codex 用简体中文，用简单的话说明现在的状态。

**如果不一样**：

- 第二条命令提示找不到文件：项目还不是最新版本。在 1-8 的聊天里说“请切换到 main，并更新到最新版本”，再运行一次。
- 回答不是中文：确认已经信任这个项目（1-7），然后再新建一个聊天。还不行，就联系 kiryuin。

以后想改变说话方式，可以用记事本修改 `.codex\config.toml`。

### 1-10. 确认应用能打开

**操作**：对 Codex 说：

```text
让我看看效果
```

Codex 会启动测试版，并告诉你打开哪个网址。在浏览器中打开 <http://localhost:3000>。

**应该看到**：一个日语的登录页面。第一次启动可能要等 1 到 2 分钟。

**注册一个测试账号**：

1. 点击上面的 **新規登録** 标签（意思是“注册”）。
2. **メールアドレス**（邮箱）填一个不存在的地址，格式是 `test-你的名字-日期@example.com`，例如 `test-wang-0105@example.com`。**不要用真实的邮箱。** 测试数据库是大家共用的，和别人用同一个地址会注册失败。
3. **パスワード**（密码）填至少 8 位的字母和数字，例如 `test-pass-1234`。**不要用你平时用的密码。**
4. 点击 **登録する**（注册）。

**应该看到**：进入“食材管理”的主画面。准备工作就完成了。

**如果不一样**：

- 打不开网页：对 Codex 说“请重新启动测试版”。
- 画面能打开，但注册不了：先换一个邮箱地址。还不行，对 Codex 说“测试版可能连不上数据库，请用可以联网的方式重新启动”，并允许它的请求。
- 提示 **試した回数が多すぎます**（尝试次数太多）：等 1 分钟再试。
- 其他错误：截图发给 kiryuin（先确认截图里没有密码）。

---

## 第 2 部分：每天怎么工作

**一个任务用一个新聊天。**

### 第 1 步：说出想做的事

**操作**：在 Codex 里点击“New chat”，发送下面的格式（在 `……` 处写上你的要求）：

```text
开始新任务：……
```

要求越具体越好。可以写“哪个画面、现在什么样、想变成什么样、哪些不要改”，也可以直接贴截图。

例子：

```text
开始新任务：
想改的地方：手机画面的“買うもの”列表
现在的情况：文字有点小，看不清
希望变成：食材名称大一点，但一行仍然能放下
不要改变：电脑画面
```

如果要做新的画面，或者大幅改变布局，Codex 会先做一个外观方案。请把它发给 kiryuin 看，同意后再开始做，这样可以避免做完再重来。小修改不需要。

**应该看到**：Codex 先读取项目，然后用中文说明它的理解和打算怎么改，并问你是否同意。

**操作**：看一下它的理解对不对。

- 没有误会：回复 `可以，开始吧`。
- 有误会：直接说哪里不对。
- 看不懂：回复 `请用更简单的话解释，不要用专业词`。
- 它问是否得到 kiryuin 的同意：只有 kiryuin 已经明确告诉你同意时，才回复 `kiryuin 已经同意了`。**没有明确同意，不要这样回答，先问 kiryuin。**

**如果不一样**：如果 Codex 没有按这些步骤做，或者不认识“开始新任务”，先发送这句话，再重新发送要求：

```text
请先阅读项目里的 AGENTS.md，并按照里面的规则工作。
```

### Codex 工作时

- 它会连续做一些事，比如读文件、修改文件、运行检查。**等它结束，不要中途关闭窗口。**
- 窗口里出现“允许 / 拒绝”之类的选项，说明它在请求许可，请看第 3 部分。
- 想中途停下，对它说 `先停下来，告诉我现在改了什么`。

### 第 2 步：看效果

**操作**：对 Codex 说：

```text
让我看看效果
```

在浏览器打开 <http://localhost:3000>（Codex 会告诉你地址）。按 Codex 的说明操作。

**应该看到**：你要的修改，已经出现在画面上。

想看手机画面：在浏览器按 `F12`，再按 `Ctrl + Shift + M`，窗口会切换成手机大小。电脑画面是窗口宽度在 1024 像素以上时的样子。

不满意就直接用中文说，例如：

```text
文字还是太小，再大一点。按钮的颜色恢复成原来的。
```

Codex 修改后，刷新网页再看。重复到满意为止。

### 第 3 步：提交

**操作**：满意之后发送：

```text
提交给 kiryuin
```

**应该看到**：Codex 用中文告诉你改了哪些文件、改了什么，并问你是否提交。

**操作**：确认没问题后回复 `可以提交`。

**应该看到**：Codex 先检查，再提交，然后等 GitHub 的自动检查（3 到 5 分钟）。最后给你一个以 `https://github.com/kiryuin0121/syokuzai-kanri-app/pull/` 开头的**链接**。

**不需要另外联系 kiryuin。** GitHub 会自动通知。kiryuin 批准后，会自动采用并公开。

**如果不一样**：如果自动检查失败，Codex 会尝试修复。同一个问题失败 3 次后，它会停下来，并写出可以发给 kiryuin 的日语消息，请原样发给 kiryuin。

### 第 4 步：处理意见

kiryuin 看过之后，可能会提出意见。GitHub 会发邮件通知你。过了一天还没有消息时，也可以用下面的话确认。

**操作**：回到**同一个聊天**，发送：

```text
查看审核意见
```

Codex 会用中文说明意见，并问你怎么改。同意修改方法后，它会修改、重新提交，并再次请 kiryuin 批准（修改后，之前的批准会自动取消）。

### 第 5 步：结束

收到 GitHub 的“Merged”邮件，或者想知道有没有被采用时：

```text
任务结束了
```

已经采用的话，Codex 会整理好，准备下一个任务。还没有采用的话，它会告诉你在等什么。

下一个任务请新建聊天，回到第 1 步。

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

Codex 在联网或保存修改记录时，会请求你的许可，这很正常。**看不懂就先不要允许**，问它：

```text
这个操作是做什么的？会改变或删除什么？请用简单的中文说明。
```

| 情况 | 怎么做 |
|---|---|
| 只是查看：`git status`、`git diff`、`git fetch`、`gh pr view`、`gh pr list`、`gh pr checks`、`gh run view`、`gh api user` | 可以允许 |
| 检查环境时的 `git config --local user.email`、`user.name`（把提交记录里的邮箱换成 GitHub 的匿名地址） | 可以允许 |
| 你刚同意开始或提交，看到 `git switch`、`git add`、`git commit`、`git pull`、`git merge origin/main`、`gh pr create`、`gh pr edit` | 可以允许 |
| 同意提交后的 `gh pr merge --auto --merge`（**有 `--auto`**） | 可以允许。这只是预约：检查通过，并且 kiryuin 批准之后，才会自动采用 |
| 处理意见时，在 GitHub 上回复意见、标记为已解决（`gh api … comments`、`resolveReviewThread`） | 你同意修改方法后，可以允许 |
| `git push`，目标是 `feat/…` 或 `fix/…` | 你同意提交后，可以允许 |
| `npm ci`、`npm run …`、`npm test`、`node scripts/ci/check-pr.mjs` | 可以允许；但 `npm run db:migrate` 除外 |
| `git push`，目标是 `main` | **拒绝** |
| 含有 `--admin` 的 `gh pr merge`，或者**没有 `--auto`** 的 `gh pr merge` | **拒绝** |
| 含有 `--force`、`reset --hard`、`git clean`、`stash drop`、`branch -D` | **拒绝** |
| 含有 `prisma migrate`、`prisma db`、`db:migrate` | **拒绝，先问 kiryuin** |
| 删除文件、访问项目以外的文件夹、要求 Full access | 先问清楚，不确定就拒绝 |

如果有“以后都允许”之类的选项，请选择**只允许这一次**。

### 五条安全规则

1. **不要把密码、验证码、`.env` 文件的内容发给 Codex 或贴到 GitHub。** 这个项目的代码任何人都能看到。
2. 不要在 GitHub 网站上点击 **Merge**。Codex 会预约，kiryuin 批准后自动采用。
3. 涉及数据库、登录功能、食材数据的保存、添加新工具、添加新页面、向外部服务发送信息的修改，先得到 kiryuin 的同意。
4. GitHub 上可能出现 Vercel 的预览链接。它连接的是与正式环境分开的测试数据库，但也请只使用测试账号，不要输入真实信息。
5. 不小心泄露了密码或 `.env` 内容，马上告诉 kiryuin。只删除消息是不够的。

### 测试账号的使用方法

- 测试用的邮箱，用不存在的地址，例如 `test-wang-0105@example.com`（加上你的名字和日期，避免和别人重复）。
- 测试用的密码，用一个只在这里用的密码，不要用平时的密码。
- 测试“删除账号”时，**只能删除你刚创建的测试账号**。

---

## 第 4 部分：遇到问题时

先把错误的全文或截图发给 Codex（先确认里面没有密码）：

```text
出现了这个问题。请检查原因，用简单的中文告诉我，然后帮我解决：
（粘贴错误）
```

| 问题 | 解决方法 |
|---|---|
| 找不到 `git`、`node` 或 `gh` | 关闭并重新打开 PowerShell，并完全退出再重新打开 ChatGPT（见 1-3）。仍然不行就重新安装 |
| `npm` 提示“スクリプトの実行が無効”或“禁止运行脚本” | 对 Codex 说“请使用 `npm.cmd`”。在 PowerShell 里自己运行时，把 `npm` 换成 `npm.cmd` |
| <http://localhost:3000> 打不开 | 对 Codex 说“请重新启动测试版”，并等 1 到 2 分钟 |
| 画面能打开，但不能注册或登录 | 换一个测试邮箱再试。还不行，对 Codex 说“测试版可能连不上数据库，请用可以联网的方式重新启动”，并允许它的请求。然后检查 `.env.development.local`（见 1-6），仍然不行就联系 kiryuin |
| 提示 **試した回数が多すぎます** | 注册或登录的次数太多了，等 1 分钟再试 |
| 提交之后一直没有被采用 | 对 Codex 说“现在是什么情况”。它会查看检查、批准、冲突的状态 |
| GitHub 提示没有权限（403、Permission denied） | 确认已接受邀请，再做一次 1-4 |
| 出现“冲突”或 conflict | 对 Codex 说“请说明冲突内容，不要删除任何一方的修改” |
| Codex 提示用量已达上限 | 等到它显示的恢复时间。已经修改的文件还在电脑里 |
| Codex 忘记了规则，或不认识“开始新任务” | 对它说“请先阅读项目里的 AGENTS.md，并按照里面的规则工作” |
| Codex 一直没有反应 | 等 2 分钟。还是没有，对它说“现在是什么情况”；仍然没有，截图发给 kiryuin |
| 同一个问题试了 3 次仍不行 | 对 Codex 说“写成可以发给 kiryuin 的日语消息”，然后发给 kiryuin |

---

## 附录 A：应用画面里的日语对照

应用的界面是日语，这里是常用的词：

| 画面上的字 | 意思 |
|---|---|
| ログイン | 登录 |
| 新規登録 | 注册 |
| 登録する | “注册”按钮 |
| メールアドレス | 邮箱 |
| パスワード | 密码 |
| ログアウト | 退出登录 |
| 設定 | 设置 |
| アカウントを削除 | 删除账号 |
| 削除する | “删除”按钮 |
| やめる | 取消 |
| 買うもの | 要买的东西 |
| ある・少ない・ない | 有、少、没有（食材的三种状态） |
| 試した回数が多すぎます | 尝试次数太多（稍等一会儿再试） |

## 附录 B：Codex CLI（备用，可以以后再装）

CLI 是在 PowerShell 黑色窗口里使用的 Codex。**平时用桌面版就够了**，桌面版出问题时再用它。

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
```

安装后，**重新打开 PowerShell**，逐行运行：

```powershell
cd $env:USERPROFILE\syokuzai-kanri-app
```

```powershell
codex
```

第一次启动时选择 **Sign in with ChatGPT**。之后的说法与桌面版完全相同。不要让桌面版和 CLI 同时修改这个项目。

## 最短版本

```text
开始新任务：……  →  让我看看效果  →  提交给 kiryuin  →  查看审核意见  →  任务结束了
```
