# 采集选型与开源参考

[返回计划](../PLAN.md) · [链路设计](link.md)

**开发基线**　直接基于 [PhoneBox](https://github.com/ersinkoc/phonebox/tree/a2554be569b3b99fdf08d164fe8237e680525819) 修改。当前 Windows 路径沿用原有系统接口、LibreHardwareMonitor 本地 Web 接口及 MSI Afterburner 共享内存。可单独关闭的 LibreHardwareMonitorLib 探针属于后续候选方案。已有工具可以做对照，也可以按公开接口接入。测试时先关掉其余扫描软件，逐个评估对照工具本身的影响。

## 类似项目中值得借鉴的部分

| 一手资料 | 已有做法 | RigLume 的取舍 |
| --- | --- | --- |
| [PhoneBox](../README.phonebox.md) · [使用指南](GUIDE.md) | 已有 .NET 代理、Kotlin 与 WebView 面板、SSE、USB 转发、Wi-Fi 配对、多主机切换及多页面编辑，MIT | 使用注明来源的源码快照。补充独立性能组件、主题和采集需求判断。按可用性逐步加入发现和增强探针 |
| [Xeakaes / PcHWmonitor](https://github.com/Xeakaes/PcHWmonitor) | Windows 端接入 LibreHardwareMonitor，按秒通过 WebSocket 给 Android 发状态，手机处理可选字段。仓库标注 AGPL-3.0 | 参考“能力描述 + 快照”的思路。保留 PhoneBox 原协议，无需另起常驻 Python 服务 |
| [zvocrljen / HWMonitor](https://github.com/zvocrljen/HWMonitor) | Android 与 .NET 服务组合，支持网络搜索和 USB 串行链路 | 借鉴主机选择和连接入口。它的 USB 串行方案与本项目拟用的 ADB 端口映射有区别 |
| [Turing Smart Screen Python](https://github.com/mathoudebine/turing-smart-screen-python) | 专用小屏、主题、模拟显示和自定义传感器，仓库标注 GPL-3.0 | 借鉴离线模拟数据和小屏信息层级。由手机画图，避免电脑持续渲染和传图 |
| [LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor) · [NuGet 包](https://www.nuget.org/packages/LibreHardwareMonitorLib/) | 提供 .NET 库，可读取 CPU、GPU、存储等设备。部分传感器需要管理员权限和底层驱动 | 作为首选增强探针。按稳定版验证具体驱动路径和开销，仅启动必要设备组，记录来源与传感器 ID |
| [CrystalDiskInfo](https://github.com/hiyohiyo/CrystalDiskInfo) | 仓库标注 MIT，可参考不同磁盘类型的识别与健康字段处理 | 先用 Windows 存储 API。以同一物理盘、同一温度源校准，不在读写循环里反复启动 GUI |

优先参考上游自己的发布包、代码和许可证。LibreHardwareMonitor 上游与 NuGet 标注 MPL-2.0，另含不同条款的第三方部分。个别应用对其依赖的许可证描述与上游不一致。引入前按选定版本的源文件、依赖、驱动和分发物逐项核查。项目保留 PhoneBox 上游源码、素材和原始许可。未从本机图吧工具箱复制程序、驱动、配置或授权文件。

## 如何利用图吧工具箱

| 工具 | 建议用途 | 使用边界 |
| --- | --- | --- |
| HWiNFO | 对照 CPU Package、核心频率、SSD 和板载传感器。可选读取用户主动开启的共享内存 | 官方说明非 Pro 64 位共享内存限时 12 小时，捆绑分发需明确批准。不能依赖它全天候供数。[版本说明](https://www.hwinfo.com/licenses/) · [许可原文](https://www.hwinfo.com/files/license.pdf) |
| Core Temp | 当用户已经运行时，评估共享内存补充 CPU 温度 | 只用[官方公开接口](https://www.alcpu.com/CoreTemp/developers.html)，处理来源进程退出、映射失效和版本变化 |
| AIDA64 | 在用户已有许可且主动启用时，按[外部应用接口](https://www.aida64.com/user-manual/hardware-monitoring/external-applications)验证读数 | 共享内存模式可选。跨 Windows 会话时先验证访问权限，必要时由用户会话助手代读 |
| CrystalDiskInfo | 对照 NVMe / SATA 温度、健康字段和盘符归属 | [官方硬盘支持说明](https://crystalmark.info/en/software/crystaldiskinfo/)供兼容性参考。不同控制器可能不透传字段 |
| CPU-Z、GPU-Z、HWMonitor | 校准硬件身份、时钟与温度，排查差异 | 首版仅做人工对照，无截图识别、窗口抓取、自动启动或打包分发 |

## Windows 采集接口

| 类别 | 首选及对照方式 | 易错点 |
| --- | --- | --- |
| CPU | [GetSystemTimes](https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-getsystemtimes) 用 `100 × (1 − Δidle / (Δkernel + Δuser))`，分母须为正。超过 64 线程走分组采集或 PDH | kernel 时间已包括 idle。与任务管理器依频率折算的利用率可能不等，须用同口径计数器校准 |
| CPU MHz | [PROCESSOR_POWER_INFORMATION](https://learn.microsoft.com/en-us/windows/win32/power/processor-power-information-str) 或 PDH。增强模式另读核心传感器 | 验证闲置和单核负载下是否变化。系统报告时钟可能接近基频，不能当作瞬时有效频率 |
| RAM | [GlobalMemoryStatusEx](https://learn.microsoft.com/en-us/windows/win32/api/sysinfoapi/nf-sysinfoapi-globalmemorystatusex) | 物理内存、提交量、页面文件分别处理。字节传输、GiB 展示 |
| 读写 | PDH PhysicalDisk 按实例读取，优先 [PdhAddEnglishCounterW](https://learn.microsoft.com/en-us/windows/win32/api/pdh/nf-pdh-pdhaddenglishcounterw) 避免中英文系统路径差异。累计值可参照 [DISK_PERFORMANCE](https://learn.microsoft.com/en-us/windows/win32/api/winioctl/ns-winioctl-disk_performance) | 热插拔后重建实例，计数回绕或重置时重新预热。磁盘编号只在本次枚举有效 |
| 盘温与磨损 | [存储温度描述符](https://learn.microsoft.com/en-us/windows/win32/api/winioctl/ns-winioctl-storage_temperature_data_descriptor) 和 [NVMe 健康日志](https://learn.microsoft.com/en-us/windows/win32/api/nvme/ns-nvme-nvme_health_info_log)。诊断用 [Get-StorageReliabilityCounter](https://learn.microsoft.com/en-us/powershell/module/storage/get-storagereliabilitycounter) | NVMe PercentageUsed 是厂商估算的已用寿命，可超过 100%。保留原值，不能直接反算通用健康分。RAID、USB 桥接及 SATA 需要单独验证 |
| 显卡 | 当前保留上游按需的 nvidia-smi 流、系统与 LHM 来源。后续可比较驱动提供的 [NVML](https://docs.nvidia.com/deploy/nvml-api/latest/index.html) | 同一设备只激活一个优先来源。核显共享内存与独显专用显存分开。限制进程调用，避免每秒拉起命令行 |
| 服务 | [.NET Windows Service](https://learn.microsoft.com/en-us/dotnet/core/extensions/windows-service) 与[运行时支持周期](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core) | 优先试用自包含 .NET 10 x64。按[微软平台清单](https://learn.microsoft.com/en-us/dotnet/core/install/windows)，普通 Win10 22H2 需作为单独的实机兼容目标，不能承诺上游正式支持 |

## 第一次实验要留下什么

1. 在相同负载下分三轮测量系统接口、增强探针、已有工具共享内存，分别记录新增 CPU、峰值工作集、读数时延及所需权限。每轮只增加一种来源。
2. 以“已读到 / 需授权 / 无传感器 / 来源超时 / 不同口径”记录能力。对照 CPU 闲置与单核加速、独显休眠与工作、多卷同盘、无温度读数、SSD 高读写和唤醒后首帧。
3. 优先覆盖 AMD + NVIDIA 和 Intel 核显两类电脑，再补不同 SATA 控制器。公开报告仅保留硬件类别、系统版本、探针版本和结果。无真实机器的数据写成待测。
4. 若增强探针独占开销过大，优先减少设备组和读取频率。若 ADB 或驱动有冲突，保留 LAN 和系统基础采集。用户可在配置工具中逐项关闭额外来源。
