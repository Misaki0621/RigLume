# 发布前的隐私检查

公开分支以 [PhoneBox 固定版本](https://github.com/ersinkoc/phonebox/tree/a2554be569b3b99fdf08d164fe8237e680525819) 的源码快照为起点，附 [MIT 许可](../LICENSE)。保留上游来源，避免把早期运行配置重新带进分支。上游更新应先评审差异，再移植必要改动。

- 配对、登录、证书、ADB 授权、签名文件、个人配置、调试转储与真实日志留在工程外。示例使用合成值，TLS 仪器测试每次在内存中生成身份。
- 提交前用 `git diff --cached --stat` 核对文件。检查图像、视频、压缩包和新依赖，尤其注意设备名、主机地址、通知、二维码和个人目录。自动文本扫描不覆盖所有二进制内容。
- 安装 [Gitleaks](https://github.com/gitleaks/gitleaks) 后，在工程根目录运行 `python tools/riglume-privacy.py --staged` 检查暂存区，`python tools/riglume-privacy.py HEAD` 核对当前分支全部可达提交。只报告检查结果，不输出敏感值。推送钩子使用 `--pre-push`，按 Git 提供的目标提交检查。钩子仅对安装它的本地副本生效。
- 扫描器缺失或检查失败时先排除问题。遇到真实泄漏，先在签发方撤销或轮换对应凭据，检查审计记录，再清理提交历史。重写分支不能清除已有克隆、缓存或其他仓库里的对象。
