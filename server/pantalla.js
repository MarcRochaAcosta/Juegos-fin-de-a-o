// Mientras el servidor esté abierto, Windows no apaga la pantalla ni duerme el PC.
// No cambia ningún ajuste: al cerrar el servidor, todo vuelve a ser como siempre.
// Se pide desde aquí porque hay navegadores que no dejan que lo haga la página.
import { spawn } from 'node:child_process';

// 0x80000003: sigue así (continuous) + pantalla encendida (display) + PC despierto (system).
const orden = (pid) => `
$t = Add-Type -PassThru -Namespace Uvas -Name Pantalla -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint e);'
while (Get-Process -Id ${pid} -ErrorAction SilentlyContinue) { [void]$t::SetThreadExecutionState([uint32]2147483651); Start-Sleep -Seconds 20 }
`;

export function pantallaEncendida() {
  if (process.platform !== 'win32') return;
  const codigo = Buffer.from(orden(process.pid), 'utf16le').toString('base64');
  const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', codigo], { stdio: 'ignore', windowsHide: true });
  p.on('error', () => console.error('No se ha podido dejar la pantalla siempre encendida.'));
  p.unref();
}
