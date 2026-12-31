using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows.Forms;

class Program {
    private const int WH_KEYBOARD_LL = 13;
    private const int WH_MOUSE_LL = 14;
    private const int WM_KEYDOWN = 0x0100;
    private const int WM_KEYUP = 0x0101;
    private const int WM_SYSKEYDOWN = 0x0104;
    private const int WM_SYSKEYUP = 0x0105;
    private const int WM_LBUTTONDOWN = 0x0201;
    private const int WM_LBUTTONUP = 0x0202;
    private const int WM_RBUTTONDOWN = 0x0204;
    private const int WM_RBUTTONUP = 0x0205;
    private const int WM_MBUTTONDOWN = 0x0207;
    private const int WM_MBUTTONUP = 0x0208;
    private const int WM_MOUSEMOVE = 0x0200;
    private const int WM_MOUSEWHEEL = 0x020A;
    private const int WM_XBUTTONDOWN = 0x020B;
    private const int WM_XBUTTONUP = 0x020C;

    private static IntPtr _kbHook = IntPtr.Zero;
    private static IntPtr _msHook = IntPtr.Zero;
    private static LowLevelProc? _kbProc;
    private static LowLevelProc? _msProc;
    private static long _lastMoveMs = 0;
    private static readonly object _lock = new object();

    delegate IntPtr LowLevelProc(int nCode, IntPtr wParam, IntPtr lParam);

    static void Main() {
        _kbProc = KbHookCallback;
        _msProc = MsHookCallback;
        using var curProcess = Process.GetCurrentProcess();
        using var curModule = curProcess.MainModule!;
        IntPtr moduleHandle = GetModuleHandle(curModule.ModuleName);
        _kbHook = SetWindowsHookEx(WH_KEYBOARD_LL, _kbProc, moduleHandle, 0);
        _msHook = SetWindowsHookEx(WH_MOUSE_LL, _msProc, moduleHandle, 0);
        if (_kbHook == IntPtr.Zero || _msHook == IntPtr.Zero) {
            Console.Error.WriteLine("Falha ao instalar hooks de entrada. Win32: " + Marshal.GetLastWin32Error());
            if (_kbHook != IntPtr.Zero) UnhookWindowsHookEx(_kbHook);
            if (_msHook != IntPtr.Zero) UnhookWindowsHookEx(_msHook);
            Environment.ExitCode = 1;
            return;
        }
        Emit(new { type = "ready" });
        Application.Run();
        UnhookWindowsHookEx(_kbHook);
        UnhookWindowsHookEx(_msHook);
    }

    private static IntPtr KbHookCallback(int nCode, IntPtr wParam, IntPtr lParam) {
        if (nCode >= 0) {
            int vk = Marshal.ReadInt32(lParam);
            int scan = Marshal.ReadInt32(lParam, 4);
            bool extended = (Marshal.ReadInt32(lParam, 8) & 1) != 0;
            var name = new System.Text.StringBuilder(64);
            int length = GetKeyNameText((scan << 16) | (extended ? 1 << 24 : 0), name, name.Capacity);
            string key = length > 0 ? name.ToString() : ((Keys)vk).ToString();
            if (vk == 13 && extended) { vk = 269; key = "Num Enter"; }
            // Resolve generic modifiers to physical left/right keys.
            if (vk == 16) vk = scan == 0x36 ? 161 : 160;
            if (vk == 17) vk = extended ? 163 : 162;
            if (vk == 18) vk = extended ? 165 : 164;
            if (wParam == (IntPtr)WM_KEYDOWN || wParam == (IntPtr)WM_SYSKEYDOWN) {
                Emit(new { type = "keydown", key, vk, scan });
            } else if (wParam == (IntPtr)WM_KEYUP || wParam == (IntPtr)WM_SYSKEYUP) {
                Emit(new { type = "keyup", key, vk });
            }
        }
        return CallNextHookEx(_kbHook, nCode, wParam, lParam);
    }

    private static IntPtr MsHookCallback(int nCode, IntPtr wParam, IntPtr lParam) {
        if (nCode >= 0) {
            var info = Marshal.PtrToStructure<MSLLHOOKSTRUCT>(lParam);
            if (wParam == (IntPtr)WM_MOUSEMOVE) {
                long now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
                if (now - _lastMoveMs > 16) { // ~60fps cap
                    _lastMoveMs = now;
                    Emit(new { type = "mousemove", x = info.pt.x, y = info.pt.y });
                }
            } else if (wParam == (IntPtr)WM_LBUTTONDOWN) {
                Emit(new { type = "mousedown", button = "left", x = info.pt.x, y = info.pt.y });
            } else if (wParam == (IntPtr)WM_LBUTTONUP) {
                Emit(new { type = "mouseup", button = "left", x = info.pt.x, y = info.pt.y });
            } else if (wParam == (IntPtr)WM_RBUTTONDOWN) {
                Emit(new { type = "mousedown", button = "right", x = info.pt.x, y = info.pt.y });
            } else if (wParam == (IntPtr)WM_RBUTTONUP) {
                Emit(new { type = "mouseup", button = "right", x = info.pt.x, y = info.pt.y });
            } else if (wParam == (IntPtr)WM_MBUTTONDOWN) {
                Emit(new { type = "mousedown", button = "middle", x = info.pt.x, y = info.pt.y });
            } else if (wParam == (IntPtr)WM_MBUTTONUP) {
                Emit(new { type = "mouseup", button = "middle", x = info.pt.x, y = info.pt.y });
            } else if (wParam == (IntPtr)WM_XBUTTONDOWN || wParam == (IntPtr)WM_XBUTTONUP) {
                string button = ((info.mouseData >> 16) & 0xffff) == 1 ? "x1" : "x2";
                Emit(new { type = wParam == (IntPtr)WM_XBUTTONDOWN ? "mousedown" : "mouseup", button, x = info.pt.x, y = info.pt.y });
            } else if (wParam == (IntPtr)WM_MOUSEWHEEL) {
                int delta = (short)((info.mouseData >> 16) & 0xffff);
                Emit(new { type = "mousewheel", delta, x = info.pt.x, y = info.pt.y });
            }
        }
        return CallNextHookEx(_msHook, nCode, wParam, lParam);
    }

    private static void Emit(object payload) {
        try {
            string json = JsonSerializer.Serialize(payload);
            lock (_lock) {
                Console.Out.WriteLine(json);
                Console.Out.Flush();
            }
        } catch { }
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct POINT { public int x; public int y; }

    [StructLayout(LayoutKind.Sequential)]
    private struct MSLLHOOKSTRUCT {
        public POINT pt;
        public uint mouseData;
        public uint flags;
        public uint time;
        public IntPtr dwExtraInfo;
    }

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    private static extern int GetKeyNameText(int code, System.Text.StringBuilder name, int size);

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    private static extern IntPtr SetWindowsHookEx(int idHook, LowLevelProc lpfn, IntPtr hMod, uint dwThreadId);

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool UnhookWindowsHookEx(IntPtr hhk);

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    private static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);

    [DllImport("kernel32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    private static extern IntPtr GetModuleHandle(string? lpModuleName);
}
