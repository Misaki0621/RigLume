# LAN、USB 与主机选择

[开发计划](../PLAN.md) · [PhoneBox 连接指南](SETUP.md) · [上游固定版本](https://github.com/ersinkoc/phonebox/tree/a2554be569b3b99fdf08d164fe8237e680525819)

## 现有路径

| 入口 | 当前实现 | RigLume 的处理 |
| --- | --- | --- |
| 正常局域网 | 用户在代理设置启用 Wi-Fi，手机扫码并在两端核对，记住电脑。支持多台已配对主机 | 主机按钮调用 `pairedPcs()` / `switchPc()`，复用原生桥。手机不需要打开 ADB 或 Wi-Fi 调试 |
| USB 数据线 | [AdbReverse.cs](../agent/PhoneBox.Agent/AdbReverse.cs) 维护端口映射，[AgentLink.kt](../android/app/src/main/java/net/oxog/phonebox/deskpanel/AgentLink.kt) 决定路径 | 手机需要打开 USB 调试并确认电脑。USB 传输生效时跟随当前电脑，切换菜单明确显示 USB 状态 |
| 无线调试 | Android 开发者选项提供的调试通道，有配对和连接两个端口 | 仅作开发验证。它不能代替普通局域网配对测试，也不能证明 USB 物理线缆可用 |

数据从 [SystemMonitor](../agent/PhoneBox.Agent/SystemMonitor.cs) 进入 [代理状态接口](../agent/PhoneBox.Agent/Program.cs)。[AgentStream](../android/app/src/main/java/net/oxog/phonebox/deskpanel/AgentStream.kt) 接收 `/api/stream` 的 SSE 事件，断流时由原面板处理重连与 `/api/state` 轮询。新组件仅订阅 `state`，读取 `D.state.pc`，不额外开端口或启动新请求。现有路由优先级、凭据校验和权限边界继续由 PhoneBox 负责。

### 组件读数

| 字段 | 解释 |
| --- | --- |
| `runId`、`seq` | 采集进程实例和样本序号。相同序号不追加点，重启或切换主机重置历史。缺帧留空，最多 61 个点 |
| `cpu`、`cpuTemp`、`cpuCores[].clockMhz` | 总负载、温度、报告时钟最高值。MHz 除以 1000 显示 GHz，缺失值不以基频填充 |
| `gpu`、`gpus[]` | 选择主显卡的 util、temp、power、vramUsed、vramTotal，保留核显无专用显存的空值 |
| `ramUsedGb`、`ramTotalGb` | 上游按 1024³ 计算，按 GiB 显示。分母无效则不计算百分比 |
| `disks[]` | 用上游 `diskOf` 选卷。readBps 和 writeBps 是 B/s，以 10⁶ 换算成 MB/s。tempC 仅在能确认传感器来源时显示 |

收到相同快照的其他事件不能维持实时状态。超过约 5 秒没有新序号，面板显示 OFFLINE 并降低亮度。普通零负载与缺少读数必须能区分。抽取采样间隔或变更单位时同步更新测试。

## 待实现的首次发现流程

1. **发送端**　用户显式开启 LAN 和“允许发现”后，在所选可信网络上用 Windows [DnsServiceRegister](https://learn.microsoft.com/en-us/windows/win32/api/windns/nf-windns-dnsserviceregister) 注册 `_riglume._tcp.local.`。只发布用户设置的显示别名、实际服务端口、协议版本、随机实例标识。关闭发现、切换网络或退出立即注销。避免在公共网络、VPN 和不相关虚拟网卡广播。
2. **接收端**　主机选择页在前台使用 Android [NSD](https://developer.android.com/develop/connectivity/wifi/use-nsd) 监听并解析服务，离开后停止。当前上游 targetSdk 36；升级到 37 时按[局域网访问规则](https://developer.android.com/privacy-and-security/local-network-permission)验证系统选择器或所需权限。权限拒绝与网络不可达分别提示。
3. **信任**　发现仅用于提供连接候选。未配对主机只显示别名和“待配对”，点选后回到上游配对流程。扫码和核对成功才允许读取。不能把 mDNS 中的标识、IP 或同名电脑当作已授权设备。证书变化要求重新核对，不关闭 TLS 校验。
4. **去重**　未验证时保留不同端点，确认身份后才把同一电脑的 LAN 和 USB 合并为一行。主机列表显示当前路径。多台同名主机可以设置本地备注。单台已配对主机可直连，多台显示上次选择和在线状态。
5. **恢复**　地址变动则重新解析并验证身份。切换主机先取消旧订阅、清理旧曲线，丢弃上一连接迟到的事件。原主机断开时，只有确认同一身份才允许换链路，其他电脑等待用户选择。
6. **发现失败**　支持使用原有配对二维码。后续手动地址仅定位主机，仍要配对。路由器隔离访客时改用可互访网络或 USB，不能靠手填地址穿过隔离。

![计划中的列表界面，示例主机均为虚构](hosts.png)

## USB 验证和边界

- 使用 Android 官方 [Platform Tools](https://developer.android.com/tools/releases/platform-tools) 与[ADB 授权流程](https://developer.android.com/tools/adb)。区分“设备未出现”“未授权”“离线”“端口冲突”和“代理未启动”。有模拟器或多台真机时按目标设备选择，避免将无线调试误认成有线。
- [反向转发](https://developer.android.com/develop/ui/views/layout/webapps/access-local-server)让手机访问电脑回环服务。实验使用临时端口、[不覆盖已有映射](https://android.googlesource.com/platform/packages/modules/adb/+/refs/heads/main/docs/user/adb.1.md)，只移除本次创建的映射。测试记录不可包含配对码、地址或设备序列号。
- **独立验收**　关闭无线调试、Wi-Fi 和移动网络，用已确认支持数据传输的线连接。先验证 ADB 有线授权，再连续看 10 分钟真实快照，重复拔插 10 次，并在 Windows 冷启动后复核自动恢复。首选兼容上游 USB 助手，不把个人 ADB 密钥交给系统服务。
- **备选**　[USB 网络共享](https://support.google.com/android/answer/9059108?hl=zh-Hans)仅作为免调试的可行性试验。核对无 SIM 时是否可用、默认路由和手机数据流量。此方案需要用户主动开启，不能默默改变电脑上网路径。
