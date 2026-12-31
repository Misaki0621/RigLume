#if WINDOWS
using LibreHardwareMonitor.Hardware;
using Microsoft.Win32;

namespace PhoneBox.Agent;

public sealed partial class SystemMonitor
{
    private sealed record RigSample(long At, double? Temp, IReadOnlyList<CpuCoreReading>? Clocks);
    private volatile RigSample? _rigSensors;

    // Only enable the CPU group. No motherboard, storage, SMART, fan control or network listeners.
    // Opening/updating hardware can block, so keep it off the snapshot and network loops.
    private async Task RigSensorLoop(CancellationToken ct)
    {
        Computer? computer = null;
        void Release()
        {
            _rigSensors = null;
            try { computer?.Close(); } catch (Exception ex) { log.LogDebug("CPU close: {Type}", ex.GetType().Name); }
            computer = null;
        }
        try
        {
            while (!ct.IsCancellationRequested)
            {
                var delay = 2000;
                try
                {
                    if (!PanelReading || config == null || !config.Get().Widgets(enabledPagesOnly: true).Any(w => w.Type == "riglume")
                        || (_cpuTemp != null && _cpuCores?.Any(c => c.ClockMhz > 0) == true))
                    {
                        Release();
                    }
                    else
                    {
                        if (computer == null)
                        {
                            using var driver = Registry.LocalMachine.OpenSubKey(@"SYSTEM\CurrentControlSet\Services\PawnIO");
                            if (driver != null)
                            {
                                computer = new Computer { IsCpuEnabled = true };
                                computer.Open();
                            }
                            else delay = 15000;
                        }
                        if (computer != null)
                        {
                            var clocks = new List<CpuCoreReading>();
                            double? temp = null;
                            foreach (var cpu in computer.Hardware.Where(h => h.HardwareType == HardwareType.Cpu))
                            {
                                cpu.Update();
                                var sensors = cpu.Sensors;
                                var temperatures = sensors.Where(s => s.SensorType == SensorType.Temperature && s.Value is > 0 and <= 125);
                                var package = CpuTempNames.Select(name => temperatures.FirstOrDefault(s => s.Name == name)?.Value)
                                    .FirstOrDefault(value => value != null);
                                if (package is { } t) temp = Math.Max(temp ?? t, t);
                                foreach (var sensor in sensors.Where(s => s.SensorType == SensorType.Clock).OrderBy(s => s.Index))
                                    if (IsRigCoreClock(sensor.Name) && sensor.Value is > 0 and <= 20000)
                                        clocks.Add(new CpuCoreReading(clocks.Count + 1, null, sensor.Value, null));
                            }
                            _rigSensors = new RigSample(Environment.TickCount64, temp is { } c ? Math.Round(c, 1) : null,
                                clocks.Count == 0 ? null : clocks);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Release();
                    log.LogDebug("CPU sensors unavailable: {Type}", ex.GetType().Name);
                    delay = 30000;
                }
                await Task.Delay(delay, ct);
            }
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { }
        finally { Release(); }
    }
}
#endif
