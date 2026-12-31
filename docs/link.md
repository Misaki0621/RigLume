# LAN、USB 与主机选择

[开发计划](../PLAN.md) · [PhoneBox 连接指南](SETUP.md) · [上游固定版本](https://github.com/ersinkoc/phonebox/tree/a2554be569b3b99fdf08d164fe8237e680525819)

## 现有路径

| 入口 | 当前实现 | RigLume 的处理 |
| --- | --- | --- |
| 正常局域网 | 新安装代理默认监听 HTTPS 8766 并开启 RigLume 局域网发现。手机前台向同一私有网段发送一次 UDP 48766 查询，找到的主机仍需二维码和指纹核对后才保存 | 主机按钮调用 `pairedPcs()` / `switchPc()`，复用原生桥。手机不需要打开 ADB 或 Wi-Fi 调试 |
| USB 数据线 | [AdbReverse.cs](../agent/PhoneBox.Agent/AdbReverse.cs) 维护端口映射，[AgentLink.kt](../android/app/src/main/java/net/oxog/phonebox/deskpanel/AgentLink.kt) 决定路径 | 手机需要打开 USB 调试并确认电脑。USB 传输生效时跟随当前电脑，切换菜单明确显示 USB 状态 |
| 无线调试 | Android 开发者选项提供的调试通道，有配对和连接两个端口 | 仅作开发验证。它不能代替普通局域网配对测试，也不能证明 USB 物理线缆可用 |

数据从 [SystemMonitor](../agent/PhoneBox.Agent/SystemMonitor.cs) 进入 [代理状态接口](../agent/PhoneBox.Agent/Program.cs)。[AgentStream](../android/app/src/main/java/net/oxog/phonebox/deskpanel/AgentStream.kt) 接收 `/api/stream` 的 SSE 事件，断流时由原面板处理重连与 `/api/state` 轮询。新组件仅订阅 `state`，读取 `D.state.pc`，不额外开端口或启动新请求。现有路由优先级、凭据校验和权限边界继续由 PhoneBox 负责。

### 组件读数

| 字段 | 解释 |
| --- | --- |
| `runId`、`seq` | 采集进程实例和样本序号。相同序号不追加点，重启或切换主机重置历史。缺帧留空，最多 61 个点 |
| `cpu`、`cpuTemp`、`cpuCores[].clockMhz`、`cpuOsClockMhz` | 总负载、温度、可读核心时钟最高值。无核心时钟时显示 Windows [CurrentMhz](https://learn.microsoft.com/en-us/windows/win32/power/processor-power-information-str) 最高报告值「系统报告频率」，不能据此判断瞬时睿频。MHz 除以 1000 显示 GHz |
| `gpu`、`gpus[]` | 选择主显卡的 util、temp、power、vramUsed、vramTotal，保留核显无专用显存的空值 |
| `ramUsedGb`、`ramTotalGb` | 上游按 1024³ 计算，按 GiB 显示。分母无效则不计算百分比 |
| `disks[]` | 用上游 `diskOf` 选卷。readBps 和 writeBps 是 B/s，以 10⁶ 换算成 MB/s。tempC 仅在能确认传感器来源时显示 |

收到相同快照的其他事件不能维持实时状态。超过约 5 秒没有新序号，面板显示 OFFLINE 并降低亮度。普通零负载与缺少读数必须能区分。抽取采样间隔或变更单位时同步更新测试。

Windows 在面板活跃期间按需使用 [LibreHardwareMonitorLib](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/tree/v0.9.6) 的 CPU 模块，每两秒读取一次。驱动由用户单独安装，程序不安装驱动或修改系统防护。每 15 秒按所选卷对应的物理盘查询 [Windows 存储温度](https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/ntddstor/ns-ntddstor-_storage_temperature_data_descriptor)。只采纳综合温度传感器，不用告警阈值替代。

## 首次发现流程

1. **发送端**　代理在私有 IPv4 网卡上监听 UDP 48766。用户可在设置里关闭 LAN 或“允许发现”。回复只带固定协议、手机随机数和本机 TLS 证书指纹前缀，不发布密钥、指标或完整地址清单。
2. **接收端**　手机主机选择页只在前台短时发送定向广播并绑定对应 Wi-Fi 网络，离开页面后停止。扫描结果只是候选，不能直接读取状态。
3. **信任**　未知电脑显示配对提示和指纹前八位。点击 RigLume 的「附近的电脑 → 扫码配对」，允许相机后扫描电脑设置里的 Wi-Fi 配对二维码。画面仅在本机解码。系统相机可能把自定义链接显示成文字，此时可复制完整链接并在应用内点「粘贴配对链接」。两种方式都须核对识别码并确认。二维码过期时重新生成。已授权的 ADB 通道也可自动交换配对信息。短指纹只作候选提示。更新地址时必须通过完整证书校验。
4. **选择**　广播按指纹前缀和来源地址去重。启动时把已连接的电脑和校验成功的候选按完整指纹合并。只有一台时自动连接，多台时展示选择器。已连 USB 时优先 USB。
5. **恢复**　先尝试上次保存的电脑，同时在前台短时查找。已配对电脑换地址后，验证通过才更新地址。切换主机后按采样进程实例重置曲线。选机或接入 USB 后丢弃过期的查找结果。
6. **发现失败**　可重新查找、扫描配对二维码或粘贴一次性链接。路由器隔离访客时改用可互访的网络或 USB。检查电脑上的局域网与发现开关、私有网络入站设置和端口（UDP 48766 用于发现，默认 TCP 8766 用于 HTTPS）。Android 5.0 不支持此广播绑定方式，可使用配对链接。

![计划中的列表界面，示例主机均为虚构](hosts.png)

## USB 验证和边界

- 使用 Android 官方 [Platform Tools](https://developer.android.com/tools/releases/platform-tools) 与[ADB 授权流程](https://developer.android.com/tools/adb)。区分“设备未出现”“未授权”“离线”“端口冲突”和“代理未启动”。有模拟器或多台真机时按目标设备选择，避免将无线调试误认成有线。
- [反向转发](https://developer.android.com/develop/ui/views/layout/webapps/access-local-server)让手机访问电脑回环服务。实验使用临时端口、[不覆盖已有映射](https://android.googlesource.com/platform/packages/modules/adb/+/refs/heads/main/docs/user/adb.1.md)，只移除本次创建的映射。测试记录不可包含配对码、地址或设备序列号。
- **独立验收**　关闭无线调试、Wi-Fi 和移动网络，用已确认支持数据传输的线连接。先验证 ADB 有线授权，再连续看 10 分钟真实快照，重复拔插 10 次，并在 Windows 冷启动后复核自动恢复。首选兼容上游 USB 助手，不把个人 ADB 密钥交给系统服务。
- **备选**　[USB 网络共享](https://support.google.com/android/answer/9059108?hl=zh-Hans)仅作为免调试的可行性试验。核对无 SIM 时是否可用、默认路由和手机数据流量。此方案需要用户主动开启，不能默默改变电脑上网路径。
