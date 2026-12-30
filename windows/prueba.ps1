# Comprueba la ventana de la app: capturas maximizada y con los ajustes, y que minimizar y volver no cambie su medida.
param($p)
Add-Type @'
using System; using System.Runtime.InteropServices;
public class U { [StructLayout(LayoutKind.Sequential)] public struct R { public int a, b, c, d; }
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n); [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
[DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int a, bool r);
[DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l); }
'@
function Foto($n) { $s = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object Drawing.Bitmap $s.Width, $s.Height; [Drawing.Graphics]::FromImage($b).CopyFromScreen(0, 0, 0, 0, $s.Size); $b.Save("$pwd\$n.png") }
function Medida { $r = New-Object U+R; [void][U]::GetWindowRect($h, [ref]$r); "$($r.a),$($r.b),$($r.c),$($r.d)" }
function Zona($x, $y) { [int][U]::SendMessage($h, 0x84, [IntPtr]::Zero, [IntPtr](($y -shl 16) -bor $x)) }
$h = $p.MainWindowHandle
[void][U]::MoveWindow($h, 60, 40, 880, 600, $true); Start-Sleep 3; $a = Medida; Foto 'captura1'
"Zonas: barra $(Zona 500 60) borde izquierdo $(Zona 62 300) esquina $(Zona 938 638) cerrar $(Zona 920 60)"
if ((Zona 500 60) -ne 2 -or (Zona 62 300) -ne 10 -or (Zona 938 638) -ne 17 -or (Zona 920 60) -ne 1) { throw 'Las zonas de la ventana no responden' }
foreach ($i in 1..3) { [void][U]::ShowWindow($h, 6); Start-Sleep 1; [void][U]::ShowWindow($h, 9); Start-Sleep 1 }
$b = Medida; "Antes $a despues $b"; if ($a -ne $b) { throw 'Cambia de medida al minimizar' }
[void][U]::ShowWindow($h, 3); Start-Sleep 3; "Maximizada $(Medida)"; Foto 'captura2'
[void][U]::ShowWindow($h, 9); Start-Sleep 2; if ((Medida) -ne $a) { throw "No vuelve a su medida: $(Medida)" }
[void][U]::SetForegroundWindow($h); $f = New-Object Drawing.Font 'Georgia', 12.5, ([Drawing.FontStyle]::Bold); $g = [Drawing.Graphics]::FromHwnd([IntPtr]::Zero); $x = 60 + 40 + [int]$g.MeasureString('La Escuadra', $f).Width + 10 + 72 + 17
[void][U]::SetCursorPos($x - 3, 58); Start-Sleep 1; [void][U]::SetCursorPos($x, 59); Start-Sleep 1; [U]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); [U]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep 3; Foto 'captura3'
# Minimizada no debe gastar: se mide el procesador de la pagina a la vista, minimizada y al volver.
function Gasto { $f = { (Get-Process msedgewebview2 -ErrorAction SilentlyContinue | Measure-Object CPU -Sum).Sum }; $a = & $f; Start-Sleep 10; [math]::Round(((& $f) - $a) / 10, 3) }
Start-Sleep 5; $ve = Gasto; [void][U]::ShowWindow($h, 6); Start-Sleep 6; $mi = Gasto; [void][U]::ShowWindow($h, 9); Start-Sleep 5; $vu = Gasto; "Gasto: a la vista $ve, minimizada $mi, al volver $vu"; Foto 'captura-vuelve'
if ($mi -gt 0.05 -and $mi -gt $ve * 0.35) { throw "Minimizada sigue gastando: $mi de $ve" }; if ($ve -gt 0.1 -and $vu -lt $ve * 0.25) { throw "Al volver no se mueve: $vu de $ve" }
# Cerrada con la X queda junto al reloj y tampoco debe gastar. Al abrirla otra vez, vuelve a moverse.
[void][U]::SendMessage($h, 0x112, [IntPtr]0xF060, [IntPtr]::Zero); Start-Sleep 12; $ce = Gasto; $p.Refresh(); if ($p.HasExited) { throw 'Al cerrar la ventana se cerro la app entera' }; $me = [math]::Round((Get-Process msedgewebview2 | Measure-Object WorkingSet64 -Sum).Sum / 1MB); "Memoria cerrada: $me MB"; [void][Threading.EventWaitHandle]::OpenExisting('LaEscuadra-abre').Set(); Start-Sleep 8; $re = Gasto; "Gasto: cerrada $ce, abierta otra vez $re"; Foto 'captura-reabre'
if ($ce -gt 0.05 -and $ce -gt $ve * 0.35) { throw "Cerrada sigue gastando: $ce de $ve" }; if ($ve -gt 0.1 -and $re -lt $ve * 0.25) { throw "Al reabrir no se mueve: $re de $ve" }
# Pantalla completa: se abre la mazmorra y se pulsa su boton.
$p.Kill(); Start-Sleep 2; $env:ESCUADRA_WEB = 'https://miescuadra.com/mazmorra'; $q = Start-Process .\LaEscuadra.exe -PassThru; Start-Sleep 45; $q.Refresh(); $h = $q.MainWindowHandle
[void][U]::MoveWindow($h, 40, 30, 900, 640, $true); Start-Sleep 6; Foto 'captura4'; [void][U]::SetForegroundWindow($h); [void][U]::SetCursorPos(850, 105); Start-Sleep 1; [U]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); [U]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep 5
"Completa: $(Medida)"; Foto 'captura5'; $q.Kill()
# Entrar con la cuenta del navegador: el pase llega por 127.0.0.1 y lo demas se rechaza.
$env:ESCUADRA_WEB = ''; $env:ESCUADRA_ENTRA = '8124'; $q = Start-Process .\LaEscuadra.exe -PassThru; $env:ESCUADRA_ENTRA = ''; Start-Sleep 15
$m = (& curl.exe -s -i "http://127.0.0.1:8124/?t=malo") -join ' '; $r = (& curl.exe -s -i "http://127.0.0.1:8124/?t=$('ab' * 24)") -join ' '; "Mal: $m"; "Bien: $r"; Start-Sleep 1; & curl.exe -s -m 3 "http://127.0.0.1:8124/?t=$('ab' * 24)"; $otra = $LASTEXITCODE; $q.Refresh(); $cerro = $q.HasExited; if (!$cerro) { $q.Kill() }
if ($m -notmatch '404' -or $r -notmatch '302' -or $r -notmatch 'Location: https://miescuadra.com/#app-lista' -or $otra -eq 0 -or $cerro) { throw 'No funciona entrar desde el navegador' }; $global:LASTEXITCODE = 0
# Una copia descargada con otro nombre, como «LaEscuadra (3).exe», tambien se cierra cuando entra la version nueva.
Get-Process | ? { $_.ProcessName -like 'LaEscuadra*' } | Stop-Process -Force; Start-Sleep 2; Copy-Item .\LaEscuadra.exe '.\LaEscuadra (3).exe'; $v = Start-Process '.\LaEscuadra (3).exe' -PassThru; Start-Sleep 12
if ($v.HasExited) { throw 'La copia con otro nombre no abre' }; $q = Start-Process .\LaEscuadra.exe -PassThru; Start-Sleep 12; $v.Refresh(); $q.Refresh(); "Copia con otro nombre: vieja cerrada $($v.HasExited), nueva abierta $(!$q.HasExited)"
if (!$v.HasExited -or $q.HasExited) { throw 'La version nueva no cierra a la que tiene otro nombre' }; $q.Kill(); Start-Sleep 2
# Los carteles salen dentro de la pagina, no en una ventana de Windows.
foreach ($c in 1, 2) { $env:ESCUADRA_CARTEL = "$c"; $q = Start-Process .\LaEscuadra.exe -PassThru; $env:ESCUADRA_CARTEL = ''; Start-Sleep 16; Foto "captura$(5 + $c)"; $q.Refresh(); if ($q.HasExited) { throw 'Se cerro al abrir el cartel' }; $q.Kill(); Start-Sleep 2 }
# La app ya no graba ni transmite: con Dota abierto, la cuenta puesta y tres bajas seguidas, oye a Dota pero no sale ningun video ni pide pase.
Remove-Item "$env:LOCALAPPDATA\LaEscuadra\graba.txt" -ErrorAction SilentlyContinue
@'
using System; using System.Drawing; using System.Windows.Forms;
class J { [STAThread] static void Main() { var o = new System.IO.MemoryStream(); var z = new System.IO.BinaryWriter(o); z.Write(new[] { 'R', 'I', 'F', 'F' }); z.Write(36 + 96000); z.Write("WAVEfmt ".ToCharArray()); z.Write(16); z.Write((short)1); z.Write((short)1); z.Write(48000); z.Write(96000); z.Write((short)2); z.Write((short)16); z.Write("data".ToCharArray()); z.Write(96000); for (int i = 0; i < 48000; i++) z.Write((short)(9000 * Math.Sin(i * 2 * Math.PI * 440 / 48000))); o.Position = 0; try { new System.Media.SoundPlayer(o).PlayLooping(); } catch (Exception x) { System.IO.File.WriteAllText("tono.txt", x.Message); } var f = new Form { Text = "Dota 2", Size = new Size(1000, 640), BackColor = Color.DarkGreen, StartPosition = FormStartPosition.CenterScreen }; var l = new Label { Dock = DockStyle.Fill, Font = new Font("Arial", 90), ForeColor = Color.White, TextAlign = ContentAlignment.MiddleCenter }; f.Controls.Add(l); var t = new Timer { Interval = 40 }; var a = DateTime.Now; t.Tick += delegate { l.Text = (DateTime.Now - a).TotalSeconds.ToString("0.0"); f.BackColor = Color.FromArgb((int)(DateTime.Now - a).TotalMilliseconds / 20 % 255, 90, 60); }; t.Start(); Application.Run(f); } }
'@ | Set-Content falso.cs; & C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /target:winexe /out:dotafalso.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll falso.cs
Start-Sleep 1; Add-Type -AssemblyName System.Security; $aj = "$env:LOCALAPPDATA\LaEscuadra\ajustes.txt"; $ll = [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes('123.' + 'a' * 40), $null, 'CurrentUser'))
$antes = @(Get-Content $aj); $l = @($antes | ? { $_ -notmatch '^(llave|ven|graba|avisa)=' }) + "llave=$ll", 'ven=1', 'graba=1', 'avisa=1'; [IO.File]::WriteAllLines($aj, [string[]]$l)
$cl = "$env:LOCALAPPDATA\LaEscuadra\clips"; foreach ($c in 'web-graba', 'graba', 'clips') { New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\LaEscuadra\$c" | Out-Null }; $vj = "$cl\20261201-120000_3_1_111_60.mp4"; Set-Content $vj 'viejo'
$py = Start-Process python -ArgumentList 'windows\vivo_prueba.py' -PassThru -WindowStyle Hidden; $j = Start-Process .\dotafalso.exe -PassThru; Start-Sleep 3; $env:ESCUADRA_DOTA = 'dotafalso'; $env:ESCUADRA_WEB = 'http://127.0.0.1:9926'; $q = Start-Process .\LaEscuadra.exe -ArgumentList '--oculta' -PassThru; $env:ESCUADRA_DOTA = ''; $env:ESCUADRA_WEB = ''; Start-Sleep 12; $k = ((Get-Content $aj) -match '^llaveClips=') -replace '^llaveClips=', ''
function Avisa($b, $e = 'DOTA_GAMERULES_STATE_GAME_IN_PROGRESS', $t = $k) { $c = @{auth = @{token = "$t"}; map = @{game_state = $e; matchid = '123456789'; clock_time = 600}; player = @{steamid = '76561198064150311'; kills = $b; deaths = 0}; hero = @{id = 1}} | ConvertTo-Json -Depth 4; try { Invoke-WebRequest http://127.0.0.1:37219/ -Method Post -Body $c -UseBasicParsing -TimeoutSec 5 | Out-Null } catch { "aviso: $_" } }
foreach ($e in 'HERO_SELECTION', 'PRE_GAME') { Avisa 0 "DOTA_GAMERULES_STATE_$e"; Start-Sleep 4 }; Avisa 0; Start-Sleep 6; foreach ($i in 1..3) { Avisa $i; Start-Sleep 4 }; Start-Sleep 22; Foto 'captura8'; Avisa 3 'DOTA_GAMERULES_STATE_POST_GAME'; Start-Sleep 3
$no = @(Get-Content "$env:LOCALAPPDATA\LaEscuadra\graba.txt" -ErrorAction SilentlyContinue); $r = @(Get-Content .\vivo.log -ErrorAction SilentlyContinue); '--- sin grabar'; $no; $v = @(Get-ChildItem "$cl\*.mp4"); $v | % { "Clip: $($_.Name)" }; foreach ($x in $q, $j, $py) { $x.Refresh(); if (!$x.HasExited) { $x.Kill() } }; Start-Sleep 2
if (!($no -match 'fin de partida')) { throw 'La app no oyo a Dota' }; if ($no -match ' va:' -or $v.Count -ne 1 -or $v[0].FullName -ne $vj) { throw 'Sigue grabando, o borro los videos viejos' }; if ($r -match '^pase') { throw 'Sigue pidiendo pase para transmitir' }
foreach ($c in 'web-graba', 'graba') { if (Test-Path "$env:LOCALAPPDATA\LaEscuadra\$c") { throw "Quedo la carpeta $c" } }; Remove-Item $vj; [IO.File]::WriteAllLines($aj, [string[]]$antes)
# Con Dota abierto y la ventana sin abrir, la pagina tiene que estar viva para la voz. Tambien al cerrarla con la X. Sin Dota, se duerme.
[IO.File]::WriteAllLines($aj, [string[]](@($antes | ? { $_ -notmatch '^(llave|voz)=' }) + "llave=$ll")); $pre = @((Get-Content .\vivo.log -ErrorAction SilentlyContinue) -match '^pagina').Count; "Dota falso abierto: $(@(Get-Process dotafalso -ErrorAction SilentlyContinue).Count); paginas de antes: $pre"
function Late { $a = @((Get-Content .\vivo.log) -match '^late').Count; Start-Sleep 12; @((Get-Content .\vivo.log) -match '^late').Count - $a }
$py = Start-Process python -ArgumentList 'windows\vivo_prueba.py' -PassThru -WindowStyle Hidden; Start-Sleep 2; $env:ESCUADRA_DOTA = 'dotafalso'; $env:ESCUADRA_WEB = 'http://127.0.0.1:9926'; $q = Start-Process .\LaEscuadra.exe -ArgumentList '--oculta' -PassThru; $env:ESCUADRA_DOTA = ''; $env:ESCUADRA_WEB = ''; Start-Sleep 12
$sin = @((Get-Content .\vivo.log -ErrorAction SilentlyContinue) -match '^pagina').Count - $pre; $j = Start-Process .\dotafalso.exe -PassThru; Start-Sleep 25; $l1 = Late; $q.Refresh(); $tapa = $q.MainWindowTitle
[void][Threading.EventWaitHandle]::OpenExisting('LaEscuadra-abre').Set(); Start-Sleep 8; $q.Refresh(); $abre = $q.MainWindowTitle; Foto 'captura9'; [void][U]::SendMessage($q.MainWindowHandle, 0x112, [IntPtr]0xF060, [IntPtr]::Zero); Start-Sleep 45; $l2 = Late
$j.Kill(); Start-Sleep 175; $l3 = Late; $j = Start-Process .\dotafalso.exe -PassThru; Start-Sleep 12; $l4 = Late; "Voz: sin Dota paginas $sin; oculta $l1 ($tapa); abierta '$abre'; con la X $l2; Dota cerrado $l3; Dota otra vez $l4"
foreach ($x in $q, $j, $py) { $x.Refresh(); if (!$x.HasExited) { $x.Kill() } }; Start-Sleep 2; [IO.File]::WriteAllLines($aj, [string[]]$antes)
if ($sin -ne 0 -or $l1 -lt 6 -or $tapa -eq 'La Escuadra' -or $abre -ne 'La Escuadra' -or $l2 -lt 6 -or $l3 -gt 2 -or $l4 -lt 6) { throw 'La voz no se queda viva con Dota abierto, o no se duerme al cerrarlo' }
# Al abrir la app en plena partida, la pagina tiene que salir igual.
$err = "$env:LOCALAPPDATA\LaEscuadra\error.txt"
function Tarde($exe) {
  Remove-Item $err -ErrorAction SilentlyContinue; $j = Start-Process .\dotafalso.exe -PassThru; Start-Sleep 3; $env:ESCUADRA_DOTA = 'dotafalso'; $q = Start-Process $exe -ArgumentList '--oculta' -PassThru; $env:ESCUADRA_DOTA = ''; Start-Sleep 12
  foreach ($i in 1..3) { Avisa 0; Start-Sleep 8 }; [void][Threading.EventWaitHandle]::OpenExisting('LaEscuadra-abre').Set(); Start-Sleep 18; Foto 'captura8'; foreach ($x in $q, $j) { $x.Refresh(); if (!$x.HasExited) { $x.Kill() } }; Start-Sleep 3
  if (Test-Path $err) { (Get-Content $err -TotalCount 1); return $false }; return $true
}
"Abrir tarde: $(Tarde '.\LaEscuadra.exe')"; if (Test-Path $err) { throw 'La pagina no abre en plena partida' }
# Si la app se cierra de golpe, su navegador de fondo puede quedarse. Al abrirla enseguida tiene que salir igual y volver a oir a Dota.
Remove-Item "$env:LOCALAPPDATA\LaEscuadra\graba.txt" -ErrorAction SilentlyContinue; $q = Start-Process .\LaEscuadra.exe -PassThru; Start-Sleep 14; $q.Kill(); $n = @(Get-Process msedgewebview2 -ErrorAction SilentlyContinue).Count; $q = Start-Process .\LaEscuadra.exe -PassThru; Start-Sleep 20; Foto 'captura8'
"Cerrada de golpe, quedaban $n; error: $(Test-Path $err)"; Get-Content "$env:LOCALAPPDATA\LaEscuadra\graba.txt" -ErrorAction SilentlyContinue; Get-ChildItem "$env:LOCALAPPDATA\LaEscuadra\*.pid" | % { "$($_.Name) $(Get-Content $_)" }; $q.Refresh(); if (!$q.HasExited) { $q.Kill() }; if (Test-Path $err) { Get-Content $err -TotalCount 2; throw 'No abre despues de cerrarse de golpe' }

try { Set-DisplayResolution -Width 1920 -Height 1080 -Force -ErrorAction Stop } catch { "pantalla: $_" }; Start-Sleep 2; Add-Type -AssemblyName System.Windows.Forms; "pantalla $([Windows.Forms.Screen]::PrimaryScreen.Bounds)"
# Al elegir héroe: una ventana con la barra de arriba de Dota hecha con las fotos oficiales. La app tiene que reconocer a los del otro equipo y pedir consejo con sus números.
Get-Process python -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 1; Remove-Item .\vivo.log, "$env:LOCALAPPDATA\LaEscuadra\elige.txt" -ErrorAction SilentlyContinue; $py = Start-Process python -ArgumentList 'windows\vivo_prueba.py' -PassThru -WindowStyle Hidden
$ho = @{0 = 'axe'; 1 = 'lion'; 3 = 'sniper'; 5 = 'invoker'; 7 = 'skywrath_mage'; 8 = 'shredder'; 9 = 'jakiro'}; foreach ($h in $ho.Values) { Invoke-WebRequest "https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/$h.png" -OutFile "h_$h.png" -UseBasicParsing }
@"
using System; using System.Drawing; using System.Windows.Forms;
class K { [STAThread] static void Main() { var f = new Form { FormBorderStyle = FormBorderStyle.None, StartPosition = FormStartPosition.Manual, Bounds = new Rectangle(0, 0, Screen.PrimaryScreen.Bounds.Width, Math.Min(Screen.PrimaryScreen.Bounds.Height, Screen.PrimaryScreen.Bounds.Width * 9 / 16)), BackColor = Color.FromArgb(38, 46, 54), Text = "Dota 2" }; f.Paint += (o, e) => { var g = e.Graphics; g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; float s = f.ClientSize.Height / 1440f; $(foreach ($k in $ho.Keys) { "using (var i = Image.FromFile(`"h_$($ho[$k]).png`")) g.DrawImage(i, f.ClientSize.Width / 2f + ($(if ($k -lt 5) { 130.5 + 184 * $k } else { 1520.3 + 184 * ($k - 5) })f - 1280) * s, 8.5f * s, 174 * s, 98 * s); g.FillRectangle(new SolidBrush(Color.FromArgb(200, 80, 40, 45)), f.ClientSize.Width / 2f + ($(if ($k -lt 5) { 130.5 + 184 * $k } else { 1520.3 + 184 * ($k - 5) })f - 1280) * s, 68 * s, 174 * s, 28 * s);" }) }; Application.Run(f); } }
"@ | Set-Content elige.cs; & C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /target:winexe /out:dotafalso2.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll elige.cs
$l = @($antes | ? { $_ -notmatch '^(llave|ven|graba|elige)=' }) + "llave=$ll", 'ven=0', 'graba=0', 'elige=1'; [IO.File]::WriteAllLines($aj, [string[]]$l)
$j = Start-Process .\dotafalso2.exe -PassThru; Start-Sleep 2; $env:ESCUADRA_DOTA = 'dotafalso2'; $env:ESCUADRA_ELIGE = '1'; $env:ESCUADRA_WEB = 'http://127.0.0.1:9926'; $q = Start-Process .\LaEscuadra.exe -ArgumentList '--oculta' -PassThru; $env:ESCUADRA_DOTA = ''; $env:ESCUADRA_ELIGE = ''; $env:ESCUADRA_WEB = ''; Start-Sleep 10; $k = ((Get-Content $aj) -match '^llaveClips=') -replace '^llaveClips=', ''
function Fase($e, $h) { $c = @{auth = @{token = "$k"}; map = @{game_state = "DOTA_GAMERULES_STATE_$e"; matchid = '555'; clock_time = -30}; player = @{steamid = '76561198064150311'; team_name = 'dire'; kills = 0; deaths = 0}; hero = @{id = $h}} | ConvertTo-Json -Depth 4; try { Invoke-WebRequest http://127.0.0.1:37219/ -Method Post -Body $c -UseBasicParsing -TimeoutSec 5 | Out-Null } catch { "fase: $_" } }
foreach ($i in 1..3) { Fase 'HERO_SELECTION' 0; Start-Sleep 5 }; Foto 'captura9'; Fase 'STRATEGY_TIME' 101; Start-Sleep 6; Fase 'PRE_GAME' 101; Start-Sleep 3
# Dota avisa muchas veces seguidas: a la página solo sale una por la conexión abierta, y sin la llave.
$cu = @{auth = @{token = '123.' + 'a' * 40}; map = @{game_state = 'DOTA_GAMERULES_STATE_GAME_IN_PROGRESS'; matchid = '777'; clock_time = 60}; player = @{steamid = '76561197960265851'; team_name = 'dire'; kills = 1; deaths = 0}; hero = @{id = 101}; items = @{slot0 = @{name = 'item_blink'}}} | ConvertTo-Json -Depth 5; foreach ($i in 1..12) { Invoke-WebRequest http://127.0.0.1:37220/ -Method Post -Body $cu -UseBasicParsing -TimeoutSec 5 | Out-Null }; Start-Sleep 3
'--- elegir'; Get-Content "$env:LOCALAPPDATA\LaEscuadra\elige.txt" -ErrorAction SilentlyContinue; $r = @(Get-Content .\vivo.log); $r; foreach ($x in $q, $j, $py) { $x.Refresh(); if (!$x.HasExited) { $x.Kill() } }; Start-Sleep 2; [IO.File]::WriteAllLines($aj, [string[]]$antes)
if (!($r -match 'heroe /api/app/heroe\?e=2,26,35&a=74,101,98,64&y=0')) { throw 'No reconocio a los rivales' }; if (!($r -match 'e=2,26,35&.*y=101')) { throw 'No pidio que comprar' }; if (Test-Path "$env:LOCALAPPDATA\LaEscuadra\clips\*_555_*.mp4") { throw 'Grabo sin permiso' }
$pu = @($r -match '^puente '); if ($pu.Count -ne 1 -or $pu[0] -notmatch 'item_blink' -or $pu[0] -match ('a' * 40)) { throw "El puente mando $($pu.Count): $($pu[0])" }
# Encima de Dota la ventana de las tarjetas se pone una sola vez y se queda quieta: ponerla y quitarla hace parpadear el juego.
$ta = "$env:LOCALAPPDATA\LaEscuadra\tarjetas.txt"; $l = @($antes | ? { $_ -notmatch '^(llave|ven|graba|elige|sobre)=' }) + "llave=$ll", 'ven=0', 'graba=0', 'elige=0', 'sobre=1'; [IO.File]::WriteAllLines($aj, [string[]]$l); Copy-Item .\dotafalso2.exe .\dota2.exe; Remove-Item $ta -ErrorAction SilentlyContinue
$py = Start-Process python -ArgumentList 'windows\vivo_prueba.py' -PassThru -WindowStyle Hidden; Start-Sleep 2; $env:ESCUADRA_WEB = 'http://127.0.0.1:9926'; $j = Start-Process .\dota2.exe -PassThru; Start-Sleep 4; $q = Start-Process .\LaEscuadra.exe -ArgumentList '--oculta' -PassThru; $env:ESCUADRA_WEB = ''; Start-Sleep 3; $j.Refresh(); [void][U]::SetForegroundWindow($j.MainWindowHandle); Start-Sleep 45; Foto 'captura10'; $j.Kill(); Start-Sleep 14; Foto 'captura11'
'--- tarjetas'; $r = @(Get-Content $ta -ErrorAction SilentlyContinue); $r; foreach ($x in $q, $j, $py) { $x.Refresh(); if (!$x.HasExited) { $x.Kill() } }; Start-Sleep 2; [IO.File]::WriteAllLines($aj, [string[]]$antes)
if (!($r -match 'version nueva en espera')) { throw 'El aviso de version no espero a que cierre Dota' }; $r = @($r -notmatch 'version nueva')
if ($r.Count -gt 3) { throw "La ventana de las tarjetas se puso y se quito $($r.Count) veces" }; if (!($r -match 'encima de Dota')) { 'AVISO: Dota de mentira no quedo delante' }; $global:LASTEXITCODE = 0
