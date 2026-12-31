# RigLume

把闲置安卓手机横放在键盘旁，实时看电脑的负载、频率、温度和磁盘读写。RigLume 是基于 [PhoneBox](https://github.com/ersinkoc/phonebox) 的衍生项目，复用其桌面代理、安卓客户端、局域网配对、USB 数据线连接和多主机切换。

**开发预览**　目前已加入横屏性能模板和可切换主题。自动发现未配对电脑、登录前启动和独立采集探针仍在计划中。没有 RigLume 正式安装包。上游安装脚本和更新链接仍指向原版 PhoneBox。

![RigLume 横屏设计示意，模拟数据](docs/dashboard.png)

[开发计划](PLAN.md) · [连接与数据流](docs/link.md) · [采集与开源调研](docs/research.md) · [主机列表概念稿](docs/hosts.png) · [上游说明](README.phonebox.md)

## 预览和使用

- **离线看效果**　使用 Node.js 运行 `node tools/riglume-preview.mjs RigLume.html`，打开生成的文件。点右上角切换主题，点主机名切换三台模拟电脑。示例数据不读取本机硬件。
- **在衍生版中使用**　从本仓库源码构建配套的桌面代理与安卓客户端。在桌面设置的 Pages 中新建页面，选择 **RigLume** 模板，保存。默认读取系统卷，可在组件的 Drive 选项指定其他卷。已有用户的首页和布局保持不变。
- **连接**　局域网沿用 PhoneBox 的 Wi-Fi 开关、二维码和核对码，日常使用不依赖无线调试。连接 USB 数据线需要 ADB 和调试授权。点主机名切换已配对电脑，USB 模式跟随有线连接。
- **主题**　弥散玻璃有深、浅、自选色三种外观，另有 Y2K、新拟物、新野兽派和极简。主题保存在当前显示设备上，仅作用于 RigLume 面板。原版全局主题仍然可用。
- **读数**　频率取当前能读到的最高核心时钟。Windows 下部分温度和频率依赖已有传感器来源，详见[上游指南](docs/GUIDE.md#cpu-temperature-and-power)。缺失值显示 `—`，断流时面板变暗。磁盘读写按所选卷统计。

## English

**RigLume turns a spare Android phone into a landscape PC dashboard.** This downstream project builds on [PhoneBox](https://github.com/ersinkoc/phonebox). Its new panel combines CPU and GPU activity, clocks, temperatures, RAM and drive I/O. Use LAN pairing or USB debugging, switch paired computers and choose a display style on the phone.

**Development preview.** Build both ends from this repository to use the RigLume template. For a standalone mock with simulated data, run `node tools/riglume-preview.mjs RigLume.html`. The upstream installers still install PhoneBox. Discovery of new LAN hosts, pre-login monitoring and native sensor fallbacks are planned. There is no packaged RigLume release yet.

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
