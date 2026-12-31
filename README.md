# RigLume

把闲置安卓手机横放在键盘旁，实时看电脑的负载、频率、温度和磁盘读写。RigLume 是基于 [PhoneBox](https://github.com/ersinkoc/phonebox) 的衍生项目，复用其桌面代理、安卓客户端、局域网配对、USB 数据线连接和多主机切换。

**开发预览**　新安装默认显示 RigLume 性能页，开启局域网 HTTPS 和自动发现。手机会查找同一私有网段的电脑，无需输入 IP。首次连接需授权，之后只有一台已验证的电脑在线时自动连接，有多台时可选择。

![RigLume 横屏设计示意，模拟数据](docs/dashboard.png)

[开发计划](PLAN.md) · [连接与数据流](docs/link.md) · [采集与开源调研](docs/research.md) · [主机列表概念稿](docs/hosts.png) · [上游说明](README.phonebox.md)

## 预览和使用

- **离线看效果**　使用 Node.js 运行 `node tools/riglume-preview.mjs RigLume.html`，打开生成的文件。点右上角切换主题，点主机名切换三台模拟电脑。示例数据不读取本机硬件。
- **启动**　从本仓库[构建两端](PLAN.md#07维护和回归)。Windows 运行 `PhoneBoxAgent.exe`，默认留在后台。双击托盘图标打开设置，右击可选择登录时启动。手机安装独立应用 `app.riglume.panel`。单独使用 RigLume 整页模板时背景铺满屏幕，混合布局保留原边距。在 Drive 选项指定卷。
- **连接**　手机打开后自动查找附近电脑。电脑设置顶部点 **Wi-Fi 配对**，手机打开 RigLume → **附近的电脑** → **扫码配对**，扫描电脑二维码，核对两端识别码再确认。系统相机若只显示 `riglume://` 文字，可复制完整链接并在应用里点 **粘贴配对链接**。二维码和链接含一次性凭据，请勿转发。日常局域网连接无需无线调试。已授权的 USB 数据线也可通过 ADB 连接。点主机名切换电脑，USB 连接期间跟随当前电脑。
- **主题**　弥散玻璃有深、浅、自选色三种外观，另有 Y2K、新拟物、新野兽派和极简。主题保存在当前显示设备上，仅作用于 RigLume 面板。原版全局主题仍然可用。
- **读数**　「最高核心频率」取本次采样中最快核心的报告值。无可用核心时钟时才显示「系统报告频率」。Windows 上的 CPU 温度可由内置 LibreHardwareMonitorLib 读取，需要另行安装官方签名版 [PawnIO](https://pawnio.eu/)。也可使用[已有传感器](docs/GUIDE.md#cpu-temperature-and-power)。支持的 SSD 可由 Windows 直接提供温度。缺失显示 `—`。磁盘读写按所选卷统计，默认系统卷。

## English

**RigLume turns a spare Android phone into a landscape PC dashboard.** This downstream project builds on [PhoneBox](https://github.com/ersinkoc/phonebox). Its new panel combines CPU and GPU activity, clocks, temperatures, RAM and drive I/O. The phone can discover the agent on the same private LAN, pair once with a QR code, reconnect automatically to one paired PC, switch among several paired computers, and use USB debugging as a cable path.

**Development preview.** Build both apps from this repository. Run `PhoneBoxAgent.exe`, open Settings from the tray and select Wi-Fi pairing. In RigLume on Android, choose **Nearby PCs → Scan to pair**, scan the QR code and compare the codes before confirming. If the system camera only shows text, paste the complete pairing link inside RigLume. Starting at sign-in is optional. For a mock with simulated data, run `node tools/riglume-preview.mjs RigLume.html`. Upstream installers still install PhoneBox. There is no official RigLume release yet.

The catalog includes **173 widgets** and **37 templates**. The original [PhoneBox README](README.phonebox.md), [MIT license](LICENSE) and attribution are preserved. Public history starts from a reviewed source snapshot. See [privacy checks](docs/privacy.md). Based on [a2554be5](https://github.com/ersinkoc/phonebox/tree/a2554be569b3b99fdf08d164fe8237e680525819) by Ersin KOÇ and contributors. Upstream release and CI workflows are inactive and archived under `.github/phonebox-workflows`.

<details>
<summary>PhoneBox documentation in 25 languages · 上游多语言说明</summary>

<h1 align="center">PhoneBox</h1>

<p align="center">
  <b>English</b> ·
  <a href="docs/README.tr.md">Türkçe</a> ·
  <a href="docs/README.de.md">Deutsch</a> ·
  <a href="docs/README.fr.md">Français</a> ·
  <a href="docs/README.es.md">Español</a> ·
  <a href="docs/README.it.md">Italiano</a> ·
  <a href="docs/README.pt.md">Português</a> ·
  <a href="docs/README.pt-BR.md">Português (Brasil)</a> ·
  <a href="docs/README.ro.md">Română</a> ·
  <a href="docs/README.nl.md">Nederlands</a> ·
  <a href="docs/README.pl.md">Polski</a> ·
  <a href="docs/README.ru.md">Русский</a> ·
  <a href="docs/README.el.md">Ελληνικά</a> ·
  <a href="docs/README.vi.md">Tiếng Việt</a> ·
  <a href="docs/README.zh.md">中文 (简体)</a> ·
  <a href="docs/README.ja.md">日本語</a> ·
  <a href="docs/README.ko.md">한국어</a> ·
  <a href="docs/README.id.md">Bahasa Indonesia</a> ·
  <a href="docs/README.th.md">ไทย</a> ·
  <a href="docs/README.uk.md">Українська</a> ·
  <a href="docs/README.hi.md">हिन्दी</a> ·
  <a href="docs/README.cs.md">Čeština</a> ·
  <a href="docs/README.ar.md">العربية</a> ·
  <a href="docs/README.fa.md">فارسی</a> ·
  <a href="docs/README.zh-Hant.md">中文（繁體）</a>
</p>

[English documentation](README.phonebox.md)
</details>
