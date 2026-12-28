// App de Windows de La Escuadra: es miescuadra.com entera en su propia ventana (con WebView2, que ya trae Windows). Además arranca con Windows, avisa y enseña tarjetas encima de Dota 2.
// Es una ventana aparte: no entra en el juego ni lee su memoria. Los datos llegan de miescuadra.com y del aviso oficial de Dota (Game State Integration).
// La compila GitHub con el compilador que trae Windows (ver .github/workflows/app.yml). No necesita instalar nada más.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.Net; using System.Net.Sockets;
using System.Net.WebSockets;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;
[assembly: AssemblyTitle("La Escuadra")] [assembly: AssemblyProduct("La Escuadra")] [assembly: AssemblyVersion("25.0.0.0")]

static class App {
  public const int VERSION = 25;
  public static string Web = "https://miescuadra.com", Dir = Carpeta();
  // La versión de la tienda de Microsoft (se compila con TIENDA) guarda todo en su propia carpeta: al desinstalarla, Windows la borra entera. Se actualiza y se inicia por la tienda.
#if TIENDA
  public const bool Tienda = true;
  static string Carpeta() { return global::Windows.Storage.ApplicationData.Current.LocalFolder.Path; }
  static global::Windows.ApplicationModel.StartupTask Tarea() { return Espera(global::Windows.ApplicationModel.StartupTask.GetAsync("LaEscuadraInicio")); }
  static X Espera<X>(global::Windows.Foundation.IAsyncOperation<X> o) { for (int i = 0; i < 200 && o.Status == global::Windows.Foundation.AsyncStatus.Started; i++) Thread.Sleep(25); return o.GetResults(); }
  // Verdadero si la abrió Windows al encender la PC: entonces se queda junto al reloj, sin ventana.
  static bool ConWindows() { try { var e = global::Windows.ApplicationModel.AppInstance.GetActivatedEventArgs(); return e != null && e.Kind == global::Windows.ApplicationModel.Activation.ActivationKind.StartupTask; } catch { return false; } }
#else
  public const bool Tienda = false;
  static string Carpeta() { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "LaEscuadra"); }
  static bool ConWindows() { return false; }
#endif
  public static bool En = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "es";
  public static string T(string es, string en) { return En ? en : es; }
  public static readonly Color Fondo = Color.FromArgb(26, 16, 36), Panel = Color.FromArgb(42, 28, 54), Oro = Color.FromArgb(243, 184, 63), Verde = Color.FromArgb(143, 214, 180), Rojo = Color.FromArgb(255, 157, 128), Letra = Color.FromArgb(245, 236, 248), Suave = Color.FromArgb(185, 169, 196);
  // Escala de la pantalla (1 = 100 %, 1.5 = 150 %). Sin esto Windows estira la ventana y se ve borrosa.
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr c);
  // Hay programas que le ponen a la pieza de Microsoft que muestra la página una marca de «compatibilidad» (HIGHDPIAWARE). Con ella no abre si la app usa la escala normal, y sí con la de cada pantalla. Solo se lee: no se cambia nada en Windows.
  static bool Marcado() {
    foreach (var raiz in new[] { Registry.CurrentUser, Registry.LocalMachine }) try { using (var k = raiz.OpenSubKey(@"Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers")) if (k != null) foreach (string n in k.GetValueNames()) if (n.EndsWith("msedgewebview2.exe", StringComparison.OrdinalIgnoreCase) && Convert.ToString(k.GetValue(n)).IndexOf("HIGHDPIAWARE", StringComparison.OrdinalIgnoreCase) >= 0) return true; } catch { }
    return false;
  }
  public static float Esc = 1; public static int E(int n) { return (int)Math.Round(n * Esc); }
  static Dictionary<string, string> cfg = new Dictionary<string, string>();
  static string Archivo { get { return Path.Combine(Dir, "ajustes.txt"); } }
  public static string Lee(string k, string d) { string v; return cfg.TryGetValue(k, out v) ? v : d; }
  public static void Pon(string k, string v) { cfg[k] = v; try { Directory.CreateDirectory(Dir); var l = new List<string>(); foreach (var x in cfg) l.Add(x.Key + "=" + x.Value); File.WriteAllLines(Archivo, l.ToArray()); } catch { } }
  // La llave se guarda cifrada para este usuario de Windows.
  public static string Llave {
    get { try { string v = Lee("llave", ""); return v == "" ? "" : Encoding.UTF8.GetString(ProtectedData.Unprotect(Convert.FromBase64String(v), null, DataProtectionScope.CurrentUser)); } catch { return ""; } }
    set { Pon("llave", value == "" ? "" : Convert.ToBase64String(ProtectedData.Protect(Encoding.UTF8.GetBytes(value), null, DataProtectionScope.CurrentUser))); }
  }
  public static string Pide(string ruta, string cab, string v) {
    var r = (HttpWebRequest)WebRequest.Create(Web + ruta); r.Headers[cab] = v; r.UserAgent = "LaEscuadra-Windows/" + VERSION; r.Timeout = 15000; r.ReadWriteTimeout = 15000;
    using (var a = r.GetResponse()) using (var s = new StreamReader(a.GetResponseStream(), Encoding.UTF8)) return s.ReadToEnd();
  }
  // Baja la versión nueva a una carpeta temporal y devuelve dónde quedó. Al abrirla, ella cierra esta y ocupa su sitio. Solo se acepta un programa de La Escuadra más nuevo que este.
  public const string BAJA = "https://github.com/killer1tato91/dota-ranking/releases/latest/download/LaEscuadra.exe";
  public static string Renueva(Action<int> va) {
    string de = Environment.GetEnvironmentVariable("ESCUADRA_BAJA"); if (string.IsNullOrEmpty(de) || !de.StartsWith("http://127.0.0.1:", StringComparison.Ordinal)) de = BAJA;
    string c = Path.Combine(Path.GetTempPath(), "LaEscuadra-" + Guid.NewGuid().ToString("N")), f = Path.Combine(c, "LaEscuadra.exe"); Directory.CreateDirectory(c);
    var r = (HttpWebRequest)WebRequest.Create(de); r.UserAgent = "LaEscuadra-Windows/" + VERSION; r.Timeout = 30000; r.ReadWriteTimeout = 30000;
    using (var a = (HttpWebResponse)r.GetResponse()) { if (de == BAJA && a.ResponseUri.Scheme != "https") return null; long t = a.ContentLength, n = 0; int u = -1; using (var s = a.GetResponseStream()) using (var o = File.Create(f)) { var b = new byte[65536]; int k; while ((k = s.Read(b, 0, b.Length)) > 0) { o.Write(b, 0, k); n += k; if (n > 60000000) return null; int p = t > 0 ? (int)(n * 100 / t) : 50; if (p != u) { u = p; va(p); } } } if (t > 0 && n != t) return null; }
    var v = FileVersionInfo.GetVersionInfo(f); if (v.ProductName != "La Escuadra" || v.FileMajorPart <= VERSION) return null; return f;
  }
  public static void Abre(string u) { try { Process.Start(new ProcessStartInfo(u) { UseShellExecute = true }); } catch { } }
  const string RUN = @"Software\Microsoft\Windows\CurrentVersion\Run";
#if TIENDA
  public static bool Arranque { get { var e = Tarea().State; return e == global::Windows.ApplicationModel.StartupTaskState.Enabled || (int)e == 4; } set { var t = Tarea(); if (value) Espera(t.RequestEnableAsync()); else t.Disable(); } }
#else
  public static bool Arranque {
    get { using (var k = Registry.CurrentUser.OpenSubKey(RUN)) return k != null && k.GetValue("LaEscuadra") != null; }
    set { using (var k = Registry.CurrentUser.CreateSubKey(RUN)) if (value) k.SetValue("LaEscuadra", "\"" + Path.Combine(Dir, "LaEscuadra.exe") + "\" --oculta"); else k.DeleteValue("LaEscuadra", false); }
  }
#endif
  // Carpeta de Dota en cualquiera de las bibliotecas de Steam.
  public static string Dota() {
    try {
      string s = null; using (var k = Registry.CurrentUser.OpenSubKey(@"Software\Valve\Steam")) if (k != null) s = k.GetValue("SteamPath") as string;
      if (s == null) return null; var l = new List<string> { s }; string f = Path.Combine(s, "steamapps", "libraryfolders.vdf");
      if (File.Exists(f)) foreach (Match m in Regex.Matches(File.ReadAllText(f), "\"path\"\\s+\"([^\"]+)\"")) l.Add(m.Groups[1].Value.Replace("\\\\", "\\"));
      foreach (string x in l) { string c = Path.Combine(x, "steamapps", "common", "dota 2 beta", "game", "dota", "cfg"); if (Directory.Exists(c)) return c; }
    } catch { }
    return null;
  }
  public static bool PonDota() {
    try {
      string c = Dota(); if (c == null || Llave == "") return false; c = Path.Combine(c, "gamestate_integration"); Directory.CreateDirectory(c); string f = Path.Combine(c, "gamestate_integration_escuadra.cfg");
      string t = "\"La Escuadra\"\n{\n \"uri\" \"" + (Puente.Vivo ? "http://127.0.0.1:" + Puente.PUERTO + "/" : Web + "/api/gsi") + "\"\n \"timeout\" \"5.0\"\n \"buffer\" \"0.5\"\n \"throttle\" \"8.0\"\n \"heartbeat\" \"30.0\"\n \"data\"\n {\n  \"provider\" \"1\"\n  \"map\" \"1\"\n  \"player\" \"1\"\n  \"hero\" \"1\"\n  \"items\" \"1\"\n }\n \"auth\"\n {\n  \"token\" \"" + Llave + "\"\n }\n}\n";
      if (!File.Exists(f) || File.ReadAllText(f) != t) File.WriteAllText(f, t); return true;
    } catch { return false; }
  }
  // Al desconectar la cuenta no queda nada nuestro en la carpeta de Dota.
  public static void QuitaDota() { try { string c = Dota(); if (c != null) File.Delete(Path.Combine(c, "gamestate_integration", "gamestate_integration_escuadra.cfg")); } catch { } }
  // Las piezas de WebView2 van dentro del .exe, para que sea un solo archivo.
  static byte[] Pieza(string n) { using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(n)) { if (s == null) return null; var b = new byte[s.Length]; int i = 0, k; while (i < b.Length && (k = s.Read(b, i, b.Length - i)) > 0) i += k; return b; } }
  // La página y la grabadora usan la misma pieza y solo se puede preparar una vez: la que llegue segunda no debe fallar.
  // Si la app se cierra de golpe, su navegador de fondo puede quedarse abierto y no deja abrir la página otra vez. Se apunta cuál es (número y hora de inicio) para cerrar ese y ningún otro.
  public static void Apunta(string c, uint pid) { try { using (var p = Process.GetProcessById((int)pid)) File.WriteAllText(Path.Combine(Dir, c + ".pid"), pid + " " + p.StartTime.Ticks); } catch { } }
  public static void Suelta(string c) {
    string f = Path.Combine(Dir, c + ".pid"); try { if (!File.Exists(f)) return; var l = File.ReadAllText(f).Split(' '); File.Delete(f); using (var p = Process.GetProcessById(int.Parse(l[0]))) if (p.ProcessName.Equals("msedgewebview2", StringComparison.OrdinalIgnoreCase) && p.StartTime.Ticks == long.Parse(l[1])) { p.Kill(); p.WaitForExit(4000); } } catch { }
  }
  static bool preparada; public static void Prepara() { if (preparada) return; preparada = true; Cargador(); try { CoreWebView2Environment.SetLoaderDllFolderPath(Dir); } catch (InvalidOperationException) { } }
  public static void Cargador() { string f = Path.Combine(Dir, "WebView2Loader.dll"); byte[] b = Pieza("WebView2Loader.dll"); if (b == null) return; try { if (!File.Exists(f) || new FileInfo(f).Length != b.Length) { Directory.CreateDirectory(Dir); File.WriteAllBytes(f, b); } } catch { } }
  // El icono en el escritorio y en el menú Inicio, una sola vez: si lo borras, no vuelve a salir.
  static void Iconos() {
    try {
      string marca = Path.Combine(Dir, "iconos.txt"), exe = Path.Combine(Dir, "LaEscuadra.exe"); if (File.Exists(marca) || !File.Exists(exe)) return;
      var t = Type.GetTypeFromProgID("WScript.Shell"); object w = Activator.CreateInstance(t); const System.Reflection.BindingFlags PON = System.Reflection.BindingFlags.SetProperty, HAZ = System.Reflection.BindingFlags.InvokeMethod;
      foreach (var c in new[] { Environment.SpecialFolder.DesktopDirectory, Environment.SpecialFolder.Programs }) {
        string dir = Environment.GetFolderPath(c); if (dir == "") continue; Directory.CreateDirectory(dir);
        object l = t.InvokeMember("CreateShortcut", HAZ, null, w, new object[] { Path.Combine(dir, "La Escuadra.lnk") }); var q = l.GetType();
        q.InvokeMember("TargetPath", PON, null, l, new object[] { exe }); q.InvokeMember("WorkingDirectory", PON, null, l, new object[] { Dir }); q.InvokeMember("IconLocation", PON, null, l, new object[] { exe + ",0" }); q.InvokeMember("Description", PON, null, l, new object[] { "La Escuadra" }); q.InvokeMember("Save", HAZ, null, l, null);
      }
      File.WriteAllText(marca, "1");
    } catch (Exception x) { try { File.WriteAllText(Path.Combine(Dir, "iconos-error.txt"), x.ToString()); } catch { } }
  }
  [STAThread] static void Main(string[] a) {
    AppDomain.CurrentDomain.AssemblyResolve += (o, e) => { byte[] b = Pieza(new AssemblyName(e.Name).Name + ".dll"); return b == null ? null : Assembly.Load(b); };
    Corre(a);
  }
  [MethodImpl(MethodImplOptions.NoInlining)] static void Corre(string[] a) {
    // Si se abre una descarga nueva, cierra la versión que esté abierta y ocupa su sitio. El navegador puede haberla llamado «LaEscuadra (3)».
    bool descarga = !string.Equals(Application.ExecutablePath, Path.Combine(Dir, "LaEscuadra.exe"), StringComparison.OrdinalIgnoreCase);
    if (Tienda) { try { string mia = Application.ExecutablePath; foreach (var x in Process.GetProcessesByName("LaEscuadra")) try { if (!string.Equals(x.MainModule.FileName, mia, StringComparison.OrdinalIgnoreCase)) { x.Kill(); x.WaitForExit(4000); } } catch { } } catch { } }   // la que se descargó de la página cede el sitio
    else if (descarga) try { int yo = Process.GetCurrentProcess().Id; foreach (var x in Process.GetProcesses()) try { if (x.Id != yo && x.ProcessName.StartsWith("LaEscuadra", StringComparison.OrdinalIgnoreCase)) { x.Kill(); x.WaitForExit(4000); } } catch { } } catch { }
    ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; bool nueva; string prueba = Environment.GetEnvironmentVariable("ESCUADRA_WEB"); if (!string.IsNullOrEmpty(prueba)) Web = prueba;
    using (var m = new Mutex(true, "LaEscuadra-app", out nueva)) {
      var ev = new EventWaitHandle(false, EventResetMode.AutoReset, "LaEscuadra-abre"); if (!nueva) { ev.Set(); return; }   // ya está abierta: se muestra la que hay
      try { foreach (string l in File.ReadAllLines(Archivo)) { int i = l.IndexOf('='); if (i > 0) cfg[l.Substring(0, i)] = l.Substring(i + 1); } } catch { }
      // Se copia a su carpeta para que borrar la descarga no la rompa.
      if (!Tienda) { try { string yo = Application.ExecutablePath, d = Path.Combine(Dir, "LaEscuadra.exe"); if (!string.Equals(yo, d, StringComparison.OrdinalIgnoreCase)) { Directory.CreateDirectory(Dir); File.Copy(yo, d, true); } } catch { } Iconos(); }
      if (Lee("inicio", "") == "") { Pon("inicio", "1"); try { Arranque = true; } catch { } }
      try { if (!Marcado() || !SetProcessDpiAwarenessContext(new IntPtr(-4))) SetProcessDPIAware(); } catch { } try { using (var g = Graphics.FromHwnd(IntPtr.Zero)) Esc = Math.Max(1f, g.DpiX / 96f); } catch { }
      foreach (string c in new[] { "web", "web-2", "web-graba" }) Suelta(c);
      Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
      var v = new Ventana(); if (Array.IndexOf(a, "--actualiza") >= 0) v.BeginInvoke((Action)(() => v.Actualiza(true))); if (Array.IndexOf(a, "--oculta") < 0 && !ConWindows()) v.BeginInvoke((Action)v.Muestra); var h = new Thread(() => { while (true) { ev.WaitOne(); try { v.BeginInvoke((Action)v.Muestra); } catch { } } }); h.IsBackground = true; h.Start();
      Application.Run(v);
    }
  }
}

// Las tarjetas sobre el juego. No se pueden pulsar ni quitan el foco: el ratón pasa a través.
class Capa : Form {
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr d, int x, int y, int w, int a, uint f);
  public List<string[]> L = new List<string[]>(); public string Clave = "esquina", Def = "1"; public bool Fija; Font f; int tam = -1, baja; static IntPtr juego; string huella = ""; public static bool Delante;
  // El color que no se ve: así la ventana puede quedarse quieta sobre el juego sin tapar nada donde no hay tarjeta.
  static readonly Color Nada = Color.FromArgb(1, 2, 3); [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int e);
  // Con Dota en pantalla completa exclusiva, cualquier ventana encima hace parpadear la pantalla: ahí no se pone nada.
  static bool Exclusiva() { try { int e; return SHQueryUserNotificationState(out e) == 0 && e == 3; } catch { return false; } }
  // Mientras juegas con dos pantallas, todo sale en la que no tiene Dota.
  public static Screen Otra() { if (!Delante || juego == IntPtr.Zero) return null; string n = Screen.FromHandle(juego).DeviceName; foreach (var x in Screen.AllScreens) if (x.DeviceName != n) return x; return null; }
  public void Anota(string t) { try { string p = Path.Combine(App.Dir, "tarjetas.txt"); if (File.Exists(p) && new FileInfo(p).Length > 100000) File.Delete(p); File.AppendAllText(p, DateTime.Now.ToString("dd HH:mm:ss ") + Clave + " " + t + "\r\n"); } catch { } }
  public Capa() { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; BackColor = Nada; TransparencyKey = Nada; DoubleBuffered = true; Ajusta(); }
  // Tamaño y transparencia, a gusto de cada uno. De fábrica: chicas y al 65 %.
  public static int Num(string k, int d, int a, int b) { int n; return int.TryParse(App.Lee(k, ""), out n) ? Math.Max(a, Math.Min(b, n)) : d; }
  public void Ajusta() { Opacity = Num("ver", 65, 20, 100) / 100.0; int t = Num("tam", 0, 0, 2); if (t == tam) return; tam = t; if (f != null) f.Dispose(); f = new Font("Segoe UI", t == 0 ? 8.5f : t == 1 ? 10f : 11.5f, FontStyle.Bold); Width = App.E(t == 0 ? 215 : t == 1 ? 270 : 330); }
  protected override bool ShowWithoutActivation { get { return true; } }
  protected override CreateParams CreateParams { get { var c = base.CreateParams; c.ExStyle |= 0x20 | 0x80 | 0x8 | 0x80000 | 0x8000000; return c; } }
  public static bool HayDota() { var l = Process.GetProcessesByName("dota2"); foreach (var x in l) x.Dispose(); return l.Length > 0; }
  public bool DotaDelante() { return Delante = EsDota(); }
  static bool EsDota() { try { juego = GetForegroundWindow(); uint p; GetWindowThreadProcessId(juego, out p); using (var x = Process.GetProcessById((int)p)) return x.ProcessName.Equals("dota2", StringComparison.OrdinalIgnoreCase); } catch { return false; } }
  // Poner, quitar o mover una ventana encima del juego hace que Windows cambie la forma de pintarlo, y en algunas tarjetas de video la pantalla parpadea.
  // Por eso, con una sola pantalla, la ventana se pone una vez al entrar a Dota y se queda quieta: solo cambia lo que tiene dibujado.
  public void Pon(List<string[]> l, bool ver) {
    var otra = Otra(); bool sobre = Delante && otra == null; var pan = otra ?? (juego != IntPtr.Zero ? Screen.FromHandle(juego) : Screen.PrimaryScreen); Rectangle s = pan.Bounds;
    if (!ver || l.Count == 0 && !(Fija && sobre) || sobre && Exclusiva()) { if (Visible) { Hide(); Anota("fuera"); } huella = ""; return; }
    var hu = new StringBuilder(); foreach (var x in l) hu.Append(x[0]).Append(x[1]).Append('\n'); hu.Append(s).Append(App.Lee(Clave, Def)).Append(Num("ver", 65, 20, 100)).Append(Num("tam", 0, 0, 2)); string h1 = hu.ToString(); if (Visible && h1 == huella) return; huella = h1;
    Ajusta(); L = l; int h = 0; using (var g = CreateGraphics()) foreach (var x in L) h += Alto(g, x[1]) + 4; h = Math.Max(16, h - 4); int al = h; if (Fija && sobre) al = Math.Max(h, Visible ? Math.Max(Height, App.E(150)) : App.E(150));
    string e = App.Lee(Clave, Def); bool abajo = e == "2" || e == "3"; baja = abajo ? al - h : 0; int y = abajo ? s.Bottom - al - (int)(s.Height * .3) : s.Top + (int)(s.Height * .08), xx = e == "0" || e == "3" ? s.Left + 14 : s.Right - Width - 14; var b = new Rectangle(xx, y, Width, al);
    if (Bounds != b) Bounds = b; if (!Visible) { Show(); try { SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, 0x13); } catch { } Anota("puesta en " + pan.DeviceName + (sobre ? ", encima de Dota" : Delante ? ", en la otra pantalla" : "")); } Invalidate();
  }
  int Alto(Graphics g, string t) { return (int)Math.Ceiling(g.MeasureString(t, f, Width - App.E(20)).Height) + App.E(tam == 0 ? 7 : 12); }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; int y = baja; g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
    foreach (var x in L) { int h = Alto(g, x[1]); using (var b = new SolidBrush(App.Panel)) g.FillRectangle(b, 0, y, Width, h); using (var b = new SolidBrush(x[0] == "2" ? App.Oro : x[0] == "1" ? App.Rojo : App.Verde)) g.FillRectangle(b, 0, y, App.E(3), h); using (var b = new SolidBrush(App.Letra)) g.DrawString(x[1], f, b, new RectangleF(App.E(11), y + App.E(tam == 0 ? 3 : 6), Width - App.E(18), h)); y += h + 4; }
  }
}

// El aviso que sube desde la esquina de abajo, como los de Steam. No quita el foco. Al pulsarlo abre lo que toca.
class Tostada : Form {
  static readonly List<Tostada> todas = new List<Tostada>(); static readonly Dictionary<string, Image> fotos = new Dictionary<string, Image>(); static byte[] tono;
  readonly string nom, txt, sub; readonly Action al; Image foto; readonly System.Windows.Forms.Timer t = new System.Windows.Forms.Timer { Interval = 15 }; float k; int quedan; bool sale, encima, cruz; readonly Font f1 = new Font("Segoe UI", 11.5f, FontStyle.Bold), f2 = new Font("Segoe UI", 10f), f3 = new Font("Segoe UI", 8.5f);
  public Tostada(string nombre, string subt, string texto, string id, Action abre, int seg = 9) {
    nom = nombre; sub = subt; txt = texto; al = abre; quedan = seg * 1000; FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; AutoScaleMode = AutoScaleMode.None; BackColor = App.Fondo; DoubleBuffered = true; Cursor = Cursors.Hand; Size = new Size(App.E(350), App.E(104)); Text = "Aviso de La Escuadra";
    t.Tick += delegate { Paso(); }; if (id != "") Foto(id);
  }
  // Mientras juegas, un aviso sale en la otra pantalla y cuando la pelea ya pasó. Si solo hay una, espera a que salgas de Dota.
  static readonly List<Tostada> cola = new List<Tostada>(); Screen donde;
  public void Sale() { donde = Capa.Otra(); if (Capa.Delante && (donde == null || !Grabadora.Calma)) { while (cola.Count > 2) { cola[0].Dispose(); cola.RemoveAt(0); } cola.Add(this); return; } while (todas.Count > 2) todas[0].Fin(); todas.Add(this); Pon(); Show(); }
  public static void Pendientes() { if (cola.Count == 0 || Capa.Delante && (!Grabadora.Calma || Capa.Otra() == null)) return; var x = cola.ToArray(); cola.Clear(); foreach (var y in x) y.Sale(); }
  protected override bool ShowWithoutActivation { get { return true; } }
  protected override CreateParams CreateParams { get { var c = base.CreateParams; c.ExStyle |= 0x80 | 0x8 | 0x8000000; c.ClassStyle |= 0x20000; return c; } }
  protected override void OnShown(EventArgs e) { base.OnShown(e); t.Start(); if (todas.Count > 0 && todas[todas.Count - 1] == this) Suena(); }
  void Pon() { var a = (donde ?? Screen.PrimaryScreen).WorkingArea; int y = a.Bottom - App.E(12); for (int i = todas.Count - 1; i >= 0 && todas[i] != this; i--) y -= todas[i].Height + App.E(8); float s = 1 - (1 - k) * (1 - k) * (1 - k); Location = new Point(a.Right - Width - App.E(12), y - Height + (int)((1 - s) * (Height + App.E(30)))); Opacity = Math.Min(1, .15 + s); }
  void Paso() { if (sale) { k -= .09f; if (k <= 0) { Fin(); return; } } else { if (k < 1) k = Math.Min(1, k + .06f); if (!encima && (quedan -= 15) <= 0) sale = true; } Pon(); }
  void Fin() { t.Stop(); todas.Remove(this); if (!IsDisposed) { Close(); Dispose(); } }
  Rectangle X { get { return new Rectangle(Width - App.E(30), App.E(4), App.E(26), App.E(26)); } }
  protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); encima = true; Invalidate(); }
  protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); encima = cruz = false; quedan = Math.Max(quedan, 2500); Invalidate(); }
  protected override void OnMouseMove(MouseEventArgs e) { base.OnMouseMove(e); bool c = X.Contains(e.Location); if (c != cruz) { cruz = c; Invalidate(); } }
  protected override void OnMouseUp(MouseEventArgs e) { base.OnMouseUp(e); if (e.Button == MouseButtons.Left && !X.Contains(e.Location) && al != null) al(); sale = true; }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit; var r = new Rectangle(0, 0, Width, Height); int m = App.E(14), a = App.E(56);
    using (var b = new LinearGradientBrush(r, encima ? Color.FromArgb(84, 44, 108) : Color.FromArgb(66, 34, 86), Color.FromArgb(24, 13, 34), 25f)) g.FillRectangle(b, r); using (var b = new SolidBrush(App.Oro)) g.FillRectangle(b, 0, 0, App.E(4), Height); using (var p = new Pen(Color.FromArgb(110, 74, 138))) g.DrawRectangle(p, 0, 0, Width - 1, Height - 1);
    var q = new Rectangle(m + App.E(4), m, a, a);
    using (var c = new GraphicsPath()) {
      int d = App.E(12); c.AddArc(q.X, q.Y, d, d, 180, 90); c.AddArc(q.Right - d, q.Y, d, d, 270, 90); c.AddArc(q.Right - d, q.Bottom - d, d, d, 0, 90); c.AddArc(q.X, q.Bottom - d, d, d, 90, 90); c.CloseFigure(); var st = g.Save(); g.SetClip(c);
      if (foto != null) g.DrawImage(foto, q); else { using (var b = new SolidBrush(Color.FromArgb(90, 52, 116))) g.FillRectangle(b, q); using (var z = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center }) using (var fg = new Font("Georgia", 22f, FontStyle.Bold)) using (var b = new SolidBrush(App.Oro)) g.DrawString(nom == "" ? "E" : nom.Substring(0, 1).ToUpper(), fg, b, q, z); }
      g.Restore(st); using (var p = new Pen(App.Oro, App.E(2))) g.DrawPath(p, c);
    }
    int x = q.Right + App.E(12), w = Width - x - App.E(12);
    using (var z = new StringFormat { Trimming = StringTrimming.EllipsisCharacter, FormatFlags = StringFormatFlags.LineLimit }) {
      using (var b = new SolidBrush(App.Oro)) g.DrawString(nom, f1, b, new RectangleF(x, App.E(9), w - App.E(22), f1.Height + 2), z); using (var b = new SolidBrush(App.Suave)) g.DrawString(sub, f3, b, new RectangleF(x, App.E(32), w, f3.Height + 3), z); using (var b = new SolidBrush(App.Letra)) g.DrawString(txt, f2, b, new RectangleF(x, App.E(51), w, f2.Height * 2 + 5), z);
    }
    if (encima) using (var p = new Pen(cruz ? Color.White : App.Suave, 1.6f * App.Esc)) { var c = X; int o = App.E(8); g.DrawLine(p, c.X + o, c.Y + o, c.Right - o, c.Bottom - o); g.DrawLine(p, c.Right - o, c.Y + o, c.X + o, c.Bottom - o); }
  }
  // La foto de Steam de quien escribe. Es pública; si no se puede leer, queda su inicial.
  void Foto(string id) {
    lock (fotos) if (fotos.TryGetValue(id, out foto)) return; long n; if (!long.TryParse(id, out n)) return;
    ThreadPool.QueueUserWorkItem(delegate { try { using (var c = new WebClient()) { string s = c.DownloadString("https://steamcommunity.com/profiles/" + (76561197960265728L + n) + "?xml=1"); var m = Regex.Match(s, "<avatarMedium><!\\[CDATA\\[(https://avatars\\.[a-z.]*steamstatic\\.com/[\\w/.]+)\\]\\]>"); if (!m.Success) return; var i = Image.FromStream(new MemoryStream(c.DownloadData(m.Groups[1].Value))); lock (fotos) fotos[id] = i; BeginInvoke((Action)(() => { foto = i; Invalidate(); })); } } catch { } });
  }
  // Dos notas cortas, hechas aquí mismo.
  static void Suena() {
    try {
      if (tono == null) {
        int R = 22050, n = R * 42 / 100; var o = new MemoryStream(); var w = new BinaryWriter(o); w.Write(Encoding.ASCII.GetBytes("RIFF")); w.Write(36 + n * 2); w.Write(Encoding.ASCII.GetBytes("WAVEfmt ")); w.Write(16); w.Write((short)1); w.Write((short)1); w.Write(R); w.Write(R * 2); w.Write((short)2); w.Write((short)16); w.Write(Encoding.ASCII.GetBytes("data")); w.Write(n * 2);
        for (int i = 0; i < n; i++) { double s = i / (double)R, v = Math.Sin(6.2832 * 659 * s) * Math.Exp(-s * 14); if (s > .11) v += Math.Sin(6.2832 * 988 * (s - .11)) * Math.Exp(-(s - .11) * 11); w.Write((short)(v * 7000)); }
        tono = o.ToArray();
      }
      new System.Media.SoundPlayer(new MemoryStream(tono)).Play();
    } catch { }
  }
}

// Ventana sin el marco de Windows: barra propia del color de la página y borde fino. Se sigue pudiendo mover, estirar, maximizar y pegar a los lados.
class Marco : Form {
  [StructLayout(LayoutKind.Sequential)] struct R4 { public int a, b, c, d; }
  [StructLayout(LayoutKind.Sequential)] struct Mon { public int tam; public R4 todo, util; public int f; }
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, int f);
  [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref Mon i);
  [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr d, int x, int y, int w, int a, uint f);
  [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int k, ref int v, int t);
  [DllImport("dwmapi.dll")] static extern int DwmExtendFrameIntoClientArea(IntPtr h, ref R4 m);
  static readonly Color Barra = Color.FromArgb(18, 11, 26), Raya = Color.FromArgb(74, 50, 96), Encima = Color.FromArgb(48, 32, 64), Cierra = Color.FromArgb(196, 52, 44);
  public static int Alto { get { return App.E(38); } }
  // Botones: 0 cerrar, 1 maximizar, 2 minimizar; a la izquierda los propios de cada ventana.
  protected struct Bot { public string g, t, x; public Action a; public Rectangle r; }
  protected readonly List<Bot> izq = new List<Bot>(); protected bool fija; int sobre = -1, baja = -1; readonly ToolTip pista = new ToolTip(); readonly Font fb = new Font("Georgia", 12.5f, FontStyle.Bold), fx = new Font("Segoe UI", 10f, FontStyle.Bold); string dicho = "";
  protected Marco() { BackColor = Barra; ForeColor = App.Letra; SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.UserPaint | ControlStyles.ResizeRedraw, true); try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { Icon = SystemIcons.Application; } }
  bool Llena { get { try { return IsHandleCreated && IsZoomed(Handle); } catch { return WindowState == FormWindowState.Maximized; } } }
  void Borde() { int b = Llena ? 0 : App.E(fija ? 1 : 5); Padding = entera ? new Padding(0) : new Padding(b, Alto, b, b); }
  // Pantalla completa de verdad, para la mazmorra: sin barra ni borde, encima de la barra de Windows.
  bool entera, estabaMax; Rectangle previa;
  protected void Entera(bool si) {
    if (si == entera) return; if (si) { estabaMax = Llena; previa = estabaMax ? RestoreBounds : Bounds; if (estabaMax) WindowState = FormWindowState.Normal; entera = true; Borde(); Bounds = Screen.FromControl(this).Bounds; } else { entera = false; Bounds = previa; Borde(); if (estabaMax) WindowState = FormWindowState.Maximized; } Invalidate();
  }
  protected override void OnHandleCreated(EventArgs e) {
    base.OnHandleCreated(e); try { int v = 1; DwmSetWindowAttribute(Handle, 20, ref v, 4); v = 2; DwmSetWindowAttribute(Handle, 33, ref v, 4); v = Raya.R | Raya.G << 8 | Raya.B << 16; DwmSetWindowAttribute(Handle, 34, ref v, 4); var m = new R4 { d = 1 }; DwmExtendFrameIntoClientArea(Handle, ref m); SetWindowPos(Handle, IntPtr.Zero, 0, 0, 0, 0, 0x37); } catch { } Borde();
  }
  protected override void OnResize(EventArgs e) { base.OnResize(e); Borde(); Invalidate(); }
  protected override void WndProc(ref Message m) {
    if (m.Msg == 0x83 && m.WParam != IntPtr.Zero) {   // el área útil ocupa toda la ventana
      if (Llena) { var i = new Mon(); i.tam = Marshal.SizeOf(typeof(Mon)); if (GetMonitorInfo(MonitorFromWindow(Handle, 2), ref i)) { if (i.util.a == i.todo.a && i.util.b == i.todo.b && i.util.c == i.todo.c && i.util.d == i.todo.d) i.util.d -= 1; Marshal.StructureToPtr(i.util, m.LParam, false); } }
      m.Result = IntPtr.Zero; return;
    }
    if (m.Msg == 0x84 && entera) { m.Result = new IntPtr(1); return; }
    if (m.Msg == 0x84) {
      long l = m.LParam.ToInt64(); Point p = PointToClient(new Point((short)(l & 0xffff), (short)(l >> 16 & 0xffff))); int b = App.E(6), z = 1; Size c = ClientSize;
      if (!fija && !Llena) { bool x0 = p.X < b, x1 = p.X >= c.Width - b, y0 = p.Y < b, y1 = p.Y >= c.Height - b; z = y0 ? x0 ? 13 : x1 ? 14 : 12 : y1 ? x0 ? 16 : x1 ? 17 : 15 : x0 ? 10 : x1 ? 11 : 1; }
      if (z == 1 && p.Y < Alto && Cual(p) < 0) z = 2; m.Result = new IntPtr(z); return;
    }
    // Al volver de minimizada, Windows Forms suma el marco que ya no hay y la agranda: ahí no se le deja cambiar la medida.
    bool cambia = Visible && (m.Msg == 0x47 || m.Msg == 0x5); if (cambia) quieta++; try { base.WndProc(ref m); } finally { if (cambia) quieta--; }
  }
  int quieta;
  protected override void SetBoundsCore(int x, int y, int w, int h, BoundsSpecified s) { if (quieta == 0) base.SetBoundsCore(x, y, w, h, s); }
  Rectangle Der(int i) { int a = App.E(46); return new Rectangle(ClientSize.Width - a * (fija && i == 2 ? 2 : i + 1), 0, a, Alto); }
  int Cual(Point p) { for (int i = 0; i < 3; i++) if (!(fija && i == 1) && Der(i).Contains(p)) return i; for (int i = 0; i < izq.Count; i++) if (izq[i].r.Contains(p)) return 3 + i; return -1; }
  protected override void OnMouseMove(MouseEventArgs e) { base.OnMouseMove(e); int n = Cual(e.Location); if (n != sobre) { sobre = n; Invalidate(new Rectangle(0, 0, Width, Alto)); string t = n == 0 ? App.T("Cerrar", "Close") : n == 1 ? Llena ? App.T("Restaurar", "Restore") : App.T("Maximizar", "Maximize") : n == 2 ? App.T("Minimizar", "Minimize") : n > 2 ? izq[n - 3].t : ""; if (t != dicho) { dicho = t; pista.SetToolTip(this, t); } } }
  protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); sobre = baja = -1; Invalidate(new Rectangle(0, 0, Width, Alto)); }
  protected override void OnMouseDown(MouseEventArgs e) { base.OnMouseDown(e); baja = e.Button == MouseButtons.Left ? Cual(e.Location) : -1; }
  protected override void OnMouseUp(MouseEventArgs e) {
    base.OnMouseUp(e); int n = Cual(e.Location), b = baja; baja = -1; if (n < 0 || n != b) return; sobre = -1; Invalidate(new Rectangle(0, 0, Width, Alto));
    if (n == 0) Close(); else if (n == 1) WindowState = Llena ? FormWindowState.Normal : FormWindowState.Maximized; else if (n == 2) WindowState = FormWindowState.Minimized; else izq[n - 3].a();
  }
  protected override void OnActivated(EventArgs e) { base.OnActivated(e); Invalidate(); }
  protected override void OnDeactivate(EventArgs e) { base.OnDeactivate(e); Invalidate(); }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; int h = Alto, w = ClientSize.Width; float s = App.Esc; bool act = ActiveForm == this; g.Clear(Barra);
    using (var b = new LinearGradientBrush(new Rectangle(0, 0, Math.Max(1, w), h), Color.FromArgb(52, 28, 66), Barra, 0f)) g.FillRectangle(b, 0, 0, w, h);
    g.SmoothingMode = SmoothingMode.AntiAlias; g.PixelOffsetMode = PixelOffsetMode.HighQuality;
    // El escudo de la página.
    var st = g.Save(); g.TranslateTransform(8 * s, 5 * s); g.ScaleTransform(28f / 192 * s, 28f / 192 * s);
    using (var b = new SolidBrush(App.Oro)) g.FillPolygon(b, Pts(96, 22, 160, 46, 154, 100, 134, 138, 96, 170, 58, 138, 38, 100, 32, 46)); using (var b = new SolidBrush(Color.FromArgb(51, 26, 60))) g.FillPolygon(b, Pts(96, 46, 141, 63, 136, 98, 121, 126, 96, 149, 71, 126, 56, 98, 51, 63)); g.Restore(st);
    g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit; float x = 40 * s; string tt = Text; SizeF q = g.MeasureString(tt, fb); using (var b = new SolidBrush(act ? App.Oro : App.Suave)) g.DrawString(tt, fb, b, x, (h - q.Height) / 2); x += q.Width + 10 * s;
    int alto = App.E(34); for (int i = 0; i < izq.Count; i++) { var o = izq[i]; int an = alto;
      // Un botón con letrero, bien visible. Si la ventana es muy estrecha, se esconde para no tapar los de cerrar.
      if (o.x != null) { x += 8 * s; an = (int)(g.MeasureString(o.x, fx).Width + 20 * s); if (x + an > Der(2).X) an = 0; o.r = new Rectangle((int)x, App.E(5), an, h - App.E(11)); izq[i] = o; if (an > 0) { using (var c = new GraphicsPath()) { int d = o.r.Height; c.AddArc(o.r.X, o.r.Y, d, d, 90, 180); c.AddArc(o.r.Right - d, o.r.Y, d, d, 270, 180); c.CloseFigure(); using (var b = new SolidBrush(sobre == 3 + i ? Color.FromArgb(255, 212, 110) : App.Oro)) g.FillPath(b, c); } SizeF z = g.MeasureString(o.x, fx); using (var b = new SolidBrush(App.Fondo)) g.DrawString(o.x, fx, b, o.r.X + (an - z.Width) / 2, o.r.Y + (o.r.Height - z.Height) / 2); } x += an; continue; }
      o.r = new Rectangle((int)x, App.E(4), an, h - App.E(8)); izq[i] = o; x += an + 2 * s; if (sobre == 3 + i) using (var b = new SolidBrush(Encima)) g.FillRectangle(b, o.r); Dibuja(g, o.g, o.r, sobre == 3 + i ? App.Oro : App.Suave); }
    for (int i = 0; i < 3; i++) if (!(fija && i == 1)) { var r = Der(i); if (sobre == i) using (var b = new SolidBrush(i == 0 ? Cierra : Encima)) g.FillRectangle(b, r); Dibuja(g, i == 0 ? "x" : i == 2 ? "-" : Llena ? "oo" : "o", r, sobre == i ? Color.White : App.Suave); }
    using (var p = new Pen(Raya)) { g.SmoothingMode = SmoothingMode.None; g.DrawLine(p, 0, h - 1, w, h - 1); if (!Llena) g.DrawRectangle(p, 0, 0, w - 1, ClientSize.Height - 1); }
  }
  static PointF[] Pts(params int[] n) { var l = new PointF[n.Length / 2]; for (int i = 0; i < l.Length; i++) l[i] = new PointF(n[i * 2], n[i * 2 + 1]); return l; }
  static void Dibuja(Graphics g, string k, Rectangle r, Color c) {
    float s = App.Esc, x = r.X + r.Width / 2f, y = r.Y + r.Height / 2f, m = 5 * s;
    using (var p = new Pen(c, 1.4f * s)) {
      p.StartCap = p.EndCap = LineCap.Round; p.LineJoin = LineJoin.Round;
      if (k == "x") { g.DrawLine(p, x - m, y - m, x + m, y + m); g.DrawLine(p, x + m, y - m, x - m, y + m); }
      if (k == "-") g.DrawLine(p, x - m, y, x + m, y);
      if (k == "o") g.DrawRectangle(p, x - m, y - m, m * 2, m * 2);
      if (k == "oo") { g.DrawRectangle(p, x - m, y - m + 2 * s, m * 2 - 2 * s, m * 2 - 2 * s); g.DrawLines(p, new[] { new PointF(x - m + 2.5f * s, y - m), new PointF(x + m, y - m), new PointF(x + m, y + m - 2.5f * s) }); }
      if (k == "atras") g.DrawLines(p, new[] { new PointF(x + 2.5f * s, y - m), new PointF(x - 3 * s, y), new PointF(x + 2.5f * s, y + m) });
      if (k == "gira") { g.DrawArc(p, x - m, y - m, m * 2, m * 2, -30, 300); using (var b = new SolidBrush(c)) g.FillPolygon(b, new[] { new PointF(x + m + 2.6f * s, y - 1.5f * s - 3 * s), new PointF(x + m + 1.6f * s, y + 1.5f * s), new PointF(x + m - 3.6f * s, y - 1.5f * s) }); }
      if (k == "ajuste") for (int i = -1; i < 2; i++) { float yy = y + i * 4.6f * s, d = (i == 0 ? -2.6f : 2.4f) * s; g.DrawLine(p, x - 6.5f * s, yy, x + 6.5f * s, yy); using (var b = new SolidBrush(c)) g.FillEllipse(b, x + d - 2.1f * s, yy - 2.1f * s, 4.2f * s, 4.2f * s); }
    }
  }
}

// La página completa. Lo que se ve es miescuadra.com, así que siempre está al día.
class Pagina : Marco {
  WebView2 w = new WebView2(); readonly Action<string> dice; string ir; bool lista; public bool Salir; public DateTime Reloj;
  static string T(string a, string b) { return App.T(a, b); }
  public Pagina(string u, Action<string> f) {
    ir = u; dice = f; Text = "La Escuadra"; Font = new Font("Segoe UI", 11f);
    izq.Add(new Bot { g = "atras", t = T("Atrás", "Back"), a = () => { if (lista) try { if (w.CoreWebView2.CanGoBack) w.CoreWebView2.GoBack(); } catch { } } }); izq.Add(new Bot { g = "gira", t = T("Actualizar", "Refresh"), a = () => { if (lista) try { w.CoreWebView2.Reload(); } catch { } } }); izq.Add(new Bot { g = "ajuste", t = T("Ajustes y tarjetas sobre Dota 2", "Settings and cards over Dota 2"), a = () => dice("ajustes") });
    izq.Add(new Bot { x = T("Contratos", "Contracts"), t = T("Elegir los contratos de hoy", "Choose today's contracts"), a = () => Di("contratos") });
    Rectangle s = Screen.PrimaryScreen.WorkingArea; MinimumSize = new Size(App.E(420), App.E(520)); StartPosition = FormStartPosition.CenterScreen; Size = new Size(Math.Min(s.Width, Capa.Num("ancho", App.E(1280), 420, 9000)), Math.Min(s.Height, Capa.Num("alto", App.E(860), 520, 9000))); if (App.Lee("max", "") == "1") WindowState = FormWindowState.Maximized;
    w.Dock = DockStyle.Fill; w.DefaultBackgroundColor = App.Fondo; Controls.Add(w); Load += delegate { Arranca(); }; sueno.Tick += delegate { sueno.Stop(); if (!Visible || WindowState == FormWindowState.Minimized) Duerme(); };
  }
  // Si algo falla al abrir, prueba tres veces con una vista nueva antes de decirlo.
  string carpeta = App.Lee("carpeta", "") == "web-2" ? "web-2" : "web";   // la segunda es por si la primera sigue ocupada
  async void Arranca() {
    for (int i = 0; ; i++) {
      Exception mal = null; try { await Prepara(); return; } catch (Exception x) { mal = x; }
      try { File.WriteAllText(Path.Combine(App.Dir, "error.txt"), mal.ToString()); } catch { } if (IsDisposed) return; if (i > 2) { Falla(); return; } if (i > 0) App.Suelta(carpeta); if (i == 2) carpeta = carpeta == "web" ? "web-2" : "web";
      await System.Threading.Tasks.Task.Delay(1500); if (IsDisposed) return; try { Controls.Remove(w); w.Dispose(); } catch { } w = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = App.Fondo }; Controls.Add(w);
    }
  }
  async System.Threading.Tasks.Task Prepara() {
      App.Prepara();
      var e = await CoreWebView2Environment.CreateAsync(null, Path.Combine(App.Dir, carpeta), null); await w.EnsureCoreWebView2Async(e); var c = w.CoreWebView2; App.Apunta(carpeta, c.BrowserProcessId); if (carpeta != (App.Lee("carpeta", "") == "web-2" ? "web-2" : "web")) App.Pon("carpeta", carpeta);
      c.Settings.IsStatusBarEnabled = false; c.Settings.AreDevToolsEnabled = false; c.Settings.UserAgent += " LaEscuadraApp/" + App.VERSION + (App.Tienda ? " Tienda" : "");
      c.WebMessageReceived += (o, x) => { if (x.Source == App.Web || x.Source.StartsWith(App.Web + "/", StringComparison.Ordinal)) { string m = null; try { m = x.TryGetWebMessageAsString(); } catch { } if (m != null && m.Length < 400) dice(m); } };
      c.NewWindowRequested += (o, x) => { x.Handled = true; Fuera(x.Uri); };
      c.NavigationStarting += (o, x) => { if (!Dentro(x.Uri)) { x.Cancel = true; Fuera(x.Uri); } };
      // Las descargas no abren el cuadro del navegador: sale un aviso de la app al terminar.
      c.DownloadStarting += (o, x) => { x.Handled = true; var q = x.DownloadOperation; q.StateChanged += delegate { if (q.State == CoreWebView2DownloadState.Completed) dice("bajado:" + q.ResultFilePath); }; };
      c.ContainsFullScreenElementChanged += delegate { Entera(c.ContainsFullScreenElement); };
      c.ProcessFailed += (o, x) => { if (x.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || x.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessUnresponsive) try { c.Reload(); } catch { } };
      try { Directory.CreateDirectory(Grabadora.Carpeta); c.SetVirtualHostNameToFolderMapping("clips.escuadra.local", Grabadora.Carpeta, CoreWebView2HostResourceAccessKind.Allow); } catch { }
      lista = true; c.Navigate(ir);
  }
  // Dentro quedan la página, el inicio de sesión de Steam y el pago con Stripe. Lo demás se abre en el navegador.
  static bool Dentro(string u) { Uri x; if (!Uri.TryCreate(u, UriKind.Absolute, out x)) return false; if (u == "about:blank" || u.StartsWith(App.Web + "/", StringComparison.Ordinal) || u.StartsWith("blob:" + App.Web, StringComparison.Ordinal)) return true; if (x.Scheme != "https") return false; foreach (string h in new[] { "steamcommunity.com", "steampowered.com", "stripe.com" }) if (x.Host == h || x.Host.EndsWith("." + h, StringComparison.Ordinal)) return true; return false; }
  static void Fuera(string u) { if (Regex.IsMatch(u, "^(https?|steam|dota2|mailto):", RegexOptions.IgnoreCase)) App.Abre(u); }
  void Falla() {
    string hay = null; try { hay = CoreWebView2Environment.GetAvailableBrowserVersionString(); } catch { }
    if (!string.IsNullOrEmpty(hay)) {
      Controls.Clear(); var y = new Panel { Dock = DockStyle.Fill, BackColor = App.Fondo }; Controls.Add(y); y.Controls.Add(new Label { Text = T("La página no pudo abrirse aquí. Si vuelve a pasar, reinicia la PC.", "The page could not open here. If it happens again, restart your PC."), Location = new Point(24, 24), Size = new Size(560, 60) });
      var o = new Button { Text = T("Probar otra vez", "Try again"), Location = new Point(24, 92), Size = new Size(170, 40), BackColor = App.Oro, ForeColor = App.Fondo, FlatStyle = FlatStyle.Flat }; y.Controls.Add(o); o.Click += delegate { Controls.Clear(); w = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = App.Fondo }; Controls.Add(w); Arranca(); };
      var n = new Button { Text = T("Abrir en el navegador", "Open in the browser"), Location = new Point(204, 92), Size = new Size(230, 40), FlatStyle = FlatStyle.Flat }; n.Click += delegate { App.Abre(App.Web); }; y.Controls.Add(n); y.Scale(new SizeF(App.Esc, App.Esc)); return;
    }
    Controls.Clear(); var z = new Panel { Dock = DockStyle.Fill, BackColor = App.Fondo }; Controls.Add(z); z.Controls.Add(new Label { Text = T("Falta una pieza de Windows para mostrar la página aquí (Microsoft WebView2). Es gratis y se instala en un minuto. Después abre la app otra vez.", "A Windows part is missing to show the page here (Microsoft WebView2). It is free and installs in a minute. Then open the app again."), Location = new Point(24, 24), Size = new Size(560, 80) });
    var a = new Button { Text = T("Instalarla", "Install it"), Location = new Point(24, 112), Size = new Size(170, 40), BackColor = App.Oro, ForeColor = App.Fondo, FlatStyle = FlatStyle.Flat }; z.Controls.Add(a); a.Click += delegate { App.Abre("https://go.microsoft.com/fwlink/p/?LinkId=2124703"); };
    var b = new Button { Text = T("Abrir en el navegador", "Open in the browser"), Location = new Point(204, 112), Size = new Size(230, 40), FlatStyle = FlatStyle.Flat }; b.Click += delegate { App.Abre(App.Web); }; z.Controls.Add(b); z.Scale(new SizeF(App.Esc, App.Esc));
  }
  // Cuántos contratos te quedan por elegir, en el letrero del botón.
  public void Quedan(int n) { var o = izq[3]; string x = T("Contratos", "Contracts") + (n > 0 ? " (" + n + ")" : ""); if (o.x == x) return; o.x = x; izq[3] = o; Invalidate(new Rectangle(0, 0, Width, Alto)); }
  public void Ve(string u) { ir = u; if (lista) try { w.CoreWebView2.Navigate(u); } catch { } }
  public void Di(string m) { if (lista) try { w.CoreWebView2.PostWebMessageAsString(m); } catch { } }
  public void Muestra() { if (!Visible) Show(); if (WindowState == FormWindowState.Minimized) WindowState = App.Lee("max", "") == "1" ? FormWindowState.Maximized : FormWindowState.Normal; try { if (lista && !w.IsDisposed) { sueno.Stop(); w.Visible = true; } } catch { } Activate(); }
  protected override void OnFormClosing(FormClosingEventArgs e) {
    if (WindowState != FormWindowState.Minimized) { App.Pon("max", WindowState == FormWindowState.Maximized ? "1" : "0"); if (WindowState == FormWindowState.Normal) { App.Pon("ancho", Width.ToString()); App.Pon("alto", Height.ToString()); } }
    // Al cerrar queda junto al reloj. La página se duerme para no gastar, salvo que estés hablando por voz o con los relojes puestos.
    if (!Salir && e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; Esconde(); Hide(); dice("cierra"); } base.OnFormClosing(e);
  }
  // Minimizada no se ve nada: la página se esconde y deja de dibujar (fuego, héroes, videos). A los dos minutos, además, se duerme. Al volver sigue donde estaba.
  readonly System.Windows.Forms.Timer sueno = new System.Windows.Forms.Timer { Interval = 120000 };
  protected override void OnResize(EventArgs e) {
    base.OnResize(e); if (!lista || w.IsDisposed) return; bool ve = WindowState != FormWindowState.Minimized; if (w.Visible == ve && ve == !sueno.Enabled) return;
    try { sueno.Stop(); w.Visible = ve; if (!ve) { sueno.Interval = 120000; sueno.Start(); } } catch { }
  }
  // Cerrada, igual: primero se deja de dibujar y a los cinco segundos se duerme.
  void Esconde() { if (!lista || w.IsDisposed) return; try { w.Visible = false; sueno.Stop(); sueno.Interval = 5000; sueno.Start(); } catch { } }
  // Si no se pudo dormir (hablas por voz, relojes puestos o la página estaba ocupada), prueba otra vez cada medio minuto.
  async void Duerme() { bool ya = false; try { if (lista && !w.CoreWebView2.IsDocumentPlayingAudio && DateTime.Now > Reloj) ya = await w.CoreWebView2.TrySuspendAsync(); } catch { } if (!ya && !IsDisposed && (!Visible || WindowState == FormWindowState.Minimized)) { sueno.Stop(); sueno.Interval = 30000; sueno.Start(); } }
}

// Dota puede avisar varias veces por segundo. Se queda en esta PC (127.0.0.1) y a la página solo sale lo justo, por la conexión que la app ya tiene abierta: uno cada 15 segundos en partida y uno cada 5 minutos en el menú.
static class Puente {
  public const int PUERTO = 37220; public static volatile bool Vivo; public static volatile ClientWebSocket Con; static TcpListener oye; static DateTime antes = DateTime.MinValue; static string estado = "-";
  [DllImport("kernel32.dll")] static extern bool SetHandleInformation(IntPtr h, uint m, uint v);
  // Si el puerto está ocupado, Dota le habla a la página como antes.
  public static void Abre() { try { oye = new TcpListener(IPAddress.Loopback, PUERTO); oye.Start(); SetHandleInformation(oye.Server.Handle, 1, 0); Vivo = true; var h = new Thread(Escucha); h.IsBackground = true; h.Start(); } catch { Vivo = false; } }
  static void Escucha() {
    while (true) try { using (var c = oye.AcceptTcpClient()) { c.ReceiveTimeout = 3000; c.SendTimeout = 3000; var g = c.GetStream(); var m = new MemoryStream(); var b = new byte[16384]; int k, fin = -1, largo = 0;
      while (m.Length < 400000 && (k = g.Read(b, 0, b.Length)) > 0) { m.Write(b, 0, k); if (fin < 0) { string t = Encoding.ASCII.GetString(m.GetBuffer(), 0, (int)Math.Min(m.Length, 8192)); int i = t.IndexOf("\r\n\r\n", StringComparison.Ordinal); if (i >= 0) { fin = i + 4; var x = Regex.Match(t, "content-length:\\s*(\\d{1,6})", RegexOptions.IgnoreCase); largo = x.Success ? int.Parse(x.Groups[1].Value) : 0; } } if (fin >= 0 && m.Length >= fin + largo) break; }
      var z = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); g.Write(z, 0, z.Length); if (fin >= 0 && largo > 0 && m.Length >= fin + largo) Llega(Encoding.UTF8.GetString(m.GetBuffer(), fin, largo)); }
    } catch (ObjectDisposedException) { return; } catch (SocketException) { Thread.Sleep(200); } catch { }
  }
  static readonly string[] Partes = { "map", "player", "hero", "items" };
  static void Llega(string j) {
    var c = Con; if (c == null || c.State != WebSocketState.Open || App.Llave == "" || j.IndexOf(App.Llave, StringComparison.Ordinal) < 0) return;
    var e = Regex.Match(j, "\"game_state\"\\s*:\\s*\"(\\w{1,60})\""); string s = e.Groups[1].Value; double va = (DateTime.Now - antes).TotalSeconds; if (va < 4 || s == estado && va < (s == "" ? 300 : 15)) return;
    // La llave no viaja otra vez: la conexión ya dice de quién es.
    var d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(j); var o = new Dictionary<string, object>(); foreach (string p in Partes) { object v; if (d.TryGetValue(p, out v)) o[p] = v; }
    var b = Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(o)); if (b.Length > 29000) return; var fin = new CancellationTokenSource(8000); c.SendAsync(new ArraySegment<byte>(b), WebSocketMessageType.Text, true, fin.Token).Wait(); antes = DateTime.Now; estado = s;
  }
}

// Graba las jugadas. Dota avisa a esta misma PC (127.0.0.1) de cada baja; mientras juegas se guarda en memoria el último minuto y medio de la ventana de Dota, y solo se escribe un video si haces tres bajas o tres asistencias seguidas, o si mueres dos veces en un minuto.
// Está apagado hasta que cada quien lo active. Nada sale de la PC.
class Grabadora {
  public static string Carpeta { get { return Path.Combine(App.Dir, "clips"); } }
  public static readonly Regex Nombre = new Regex("^\\d{8}-\\d{6}_(3|4|5|as|mf)_\\d{1,3}_\\d{1,12}(_\\d{1,5})?\\.mp4$");
  const int PUERTO = 37219; const long TOPE = 3L * 1024 * 1024 * 1024;
  readonly Control ui; readonly Action<string, string> hecho; readonly System.Windows.Forms.Timer reloj = new System.Windows.Forms.Timer { Interval = 500 }; WebView2 w; Form f; TcpListener oye; bool lista, abriendo, va, pide; string llave = "", partida = "0"; int heroe, minuto = int.MinValue, bajas = -1, muertes = -1, asist = -1; DateTime minutoA = DateTime.MinValue, visto = DateTime.MinValue, otra = DateTime.MinValue; bool jugando, antes; long hwnd;
  readonly List<DateTime> B = new List<DateTime>(), M = new List<DateTime>(), S = new List<DateTime>();
  public string Dice = "", Fase = "", Equipo = ""; public int Heroe, Segundo = int.MinValue; public DateTime Oido = DateTime.MinValue;
  // Se oye a Dota para grabar, para que te vean o para recomendar héroe. Grabar solo se graba con las dos primeras.
  // Hay calma cuando llevas 20 segundos sin matar, morir ni asistir.
  static DateTime pelea = DateTime.MinValue; public static bool Calma { get { return (DateTime.Now - pelea).TotalSeconds > 20; } }
  public static bool Oir { get { return App.Lee("graba", "0") == "1" || Ven || Elige.Activo; } } static bool Quiere { get { return App.Lee("graba", "0") == "1" || Ven || Environment.GetEnvironmentVariable("ESCUADRA_DOTA") != null && Environment.GetEnvironmentVariable("ESCUADRA_ELIGE") == null; } }
  public Grabadora(Control c, Action<string, string> a) { ui = c; hecho = a; reloj.Tick += delegate { Tic(); }; }
  static string Cfg() { string c = App.Dota(); return c == null ? null : Path.Combine(c, "gamestate_integration", "gamestate_integration_escuadra_clips.cfg"); }
  public void Pon(bool si) {
    string c = Cfg(); if (!si) { reloj.Stop(); Para(); try { if (oye != null) oye.Stop(); } catch { } oye = null; try { if (c != null && File.Exists(c)) File.Delete(c); } catch { } return; }
    if (oye != null) return; llave = App.Lee("llaveClips", ""); if (llave == "") { var b = new byte[16]; using (var r = RandomNumberGenerator.Create()) r.GetBytes(b); llave = BitConverter.ToString(b).Replace("-", "").ToLowerInvariant(); App.Pon("llaveClips", llave); }
    try { if (c != null) { Directory.CreateDirectory(Path.GetDirectoryName(c)); string t = "\"La Escuadra clips\"\n{\n \"uri\" \"http://127.0.0.1:" + PUERTO + "/\"\n \"timeout\" \"2.0\"\n \"buffer\" \"0.1\"\n \"throttle\" \"0.5\"\n \"heartbeat\" \"10.0\"\n \"data\"\n {\n  \"map\" \"1\"\n  \"player\" \"1\"\n  \"hero\" \"1\"\n }\n \"auth\"\n {\n  \"token\" \"" + llave + "\"\n }\n}\n"; if (!File.Exists(c) || File.ReadAllText(c) != t) File.WriteAllText(c, t); } } catch { }
    Oye();
  }
  [DllImport("kernel32.dll")] static extern bool SetHandleInformation(IntPtr h, uint m, uint v);
  // Si el puerto está ocupado se prueba otra vez. El puerto no se hereda: así no se lo queda abierto el navegador de fondo.
  System.Windows.Forms.Timer luego; int veces;
  void Oye() {
    try { oye = new TcpListener(IPAddress.Loopback, PUERTO); oye.Start(); SetHandleInformation(oye.Server.Handle, 1, 0); var q = oye; var h = new Thread(() => Escucha(q)); h.IsBackground = true; h.Start(); reloj.Start(); } catch (Exception x) { oye = null; if (veces++ == 0) Apunta("puerto " + x.Message); if (luego == null) { luego = new System.Windows.Forms.Timer { Interval = 15000 }; luego.Tick += delegate { luego.Stop(); if (oye == null && Oir) Oye(); }; } luego.Start(); }
  }
  void Escucha(TcpListener q) {
    while (true) { try { using (var c = q.AcceptTcpClient()) { c.ReceiveTimeout = 3000; c.SendTimeout = 3000; var g = c.GetStream(); var m = new MemoryStream(); var b = new byte[16384]; int k, fin = -1, largo = 0;
      while (m.Length < 400000 && (k = g.Read(b, 0, b.Length)) > 0) { m.Write(b, 0, k); if (fin < 0) { string t = Encoding.ASCII.GetString(m.GetBuffer(), 0, (int)Math.Min(m.Length, 8192)); int i = t.IndexOf("\r\n\r\n", StringComparison.Ordinal); if (i >= 0) { fin = i + 4; var x = Regex.Match(t, "content-length:\\s*(\\d{1,6})", RegexOptions.IgnoreCase); largo = x.Success ? int.Parse(x.Groups[1].Value) : 0; } } if (fin >= 0 && m.Length >= fin + largo) break; }
      var z = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); g.Write(z, 0, z.Length); if (fin < 0 || largo == 0) continue; string j = Encoding.UTF8.GetString(m.GetBuffer(), fin, Math.Min(largo, (int)m.Length - fin)); ui.BeginInvoke((Action)(() => Llega(j)));
    } } catch (ObjectDisposedException) { return; } catch (SocketException) { if (oye != q) return; Thread.Sleep(200); } catch { } }
  }
  static Dictionary<string, object> D(Dictionary<string, object> d, string k) { object v; return d != null && d.TryGetValue(k, out v) ? v as Dictionary<string, object> : null; }
  static int N(Dictionary<string, object> d, string k) { object v; int n; return d != null && d.TryGetValue(k, out v) && v != null && int.TryParse(Convert.ToString(v, CultureInfo.InvariantCulture), out n) ? n : -1; }
  void Llega(string j) {
    Dictionary<string, object> d; try { d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(j); } catch { return; } object t; var au = D(d, "auth"); if (au == null || !au.TryGetValue("token", out t) || Convert.ToString(t) != llave) return;
    var m = D(d, "map"); var p = D(d, "player"); object e = null; if (m != null) m.TryGetValue("game_state", out e); visto = DateTime.Now; { object eq = null; if (p != null) p.TryGetValue("team_name", out eq); Fase = Convert.ToString(e); Equipo = Convert.ToString(eq); int hh = N(D(d, "hero"), "id"); Heroe = hh > 0 && hh < 1000 ? hh : 0; Oido = visto; Segundo = N(m, "clock_time"); } object ck; int cn; if (m != null && m.TryGetValue("clock_time", out ck) && int.TryParse(Convert.ToString(ck, CultureInfo.InvariantCulture), out cn)) { minuto = cn; minutoA = visto; } bool ju = p != null && p.ContainsKey("steamid") && Convert.ToString(e) == "DOTA_GAMERULES_STATE_GAME_IN_PROGRESS";
    antes = !ju && p != null && p.ContainsKey("steamid") && Regex.IsMatch(Convert.ToString(e), "_(WAIT_FOR_MAP_TO_LOAD|WAIT_FOR_PLAYERS_TO_LOAD|HERO_SELECTION|STRATEGY_TIME|TEAM_SHOWCASE|PRE_GAME)$");   // se empieza a grabar mientras carga: así, si la pantalla salta, no es jugando
    if (!ju) { if (jugando) Apunta("fin de partida"); jugando = false; return; } bool entra = !jugando;
    object id; string pa = m.TryGetValue("matchid", out id) ? Regex.Replace(Convert.ToString(id), "\\D", "") : "0"; if (pa == "" || pa.Length > 12) pa = "0"; if (pa != partida || !jugando) { if (pa != partida) { bajas = muertes = asist = -1; B.Clear(); M.Clear(); S.Clear(); } partida = pa; } jugando = true; if (entra && va) Emite(); int h = N(D(d, "hero"), "id"); if (h > 0 && h < 1000) heroe = h;
    int k = N(p, "kills"), q = N(p, "deaths"); if (bajas >= 0 && k != bajas || muertes >= 0 && q != muertes || asist >= 0 && N(p, "assists") != asist) pelea = DateTime.Now; if (bajas >= 0 && k > bajas) for (int i = bajas; i < k; i++) B.Add(DateTime.Now); if (muertes >= 0 && q > muertes) M.Add(DateTime.Now); int z = N(p, "assists"); if (asist >= 0 && z > asist) for (int i = asist; i < z; i++) S.Add(DateTime.Now); if (z >= 0) asist = z; if (k >= 0) bajas = k; if (q >= 0) muertes = q;
  }
  void Tic() {
    Oculta(); var a = DateTime.Now; if (jugando && (a - visto).TotalSeconds > 40) jugando = antes = false;
    // Una baja más dentro de 18 segundos sigue la cuenta, como en Dota. Al pasar ese tiempo, o al acabar la partida, se cierra.
    if (B.Count > 0 && ((a - B[B.Count - 1]).TotalSeconds > 18.5 || !jugando)) { int n = 1, mejor = 1, ini = 0, mi = 0; for (int i = 1; i < B.Count; i++) { if ((B[i] - B[i - 1]).TotalSeconds > 18.5) { n = 1; ini = i; } else n++; if (n > mejor) { mejor = n; mi = ini; } } if (mejor > 2) Corta(Math.Min(mejor, 5).ToString(), B[mi], B[mi + mejor - 1]); if (mejor > 2) S.Clear(); B.Clear(); }
    // Un support ayuda sin dar la baja: tres asistencias seguidas también se graban, si en esa pelea no hubo ya una triple tuya.
    if (B.Count == 0 && S.Count > 0 && ((a - S[S.Count - 1]).TotalSeconds > 18.5 || !jugando)) { int i = S.Count - 1; while (i > 0 && (S[i] - S[i - 1]).TotalSeconds <= 18.5) i--; if (S.Count - i > 2) Corta("as", S[i], S[S.Count - 1]); S.Clear(); }
    while (M.Count > 0 && (a - M[0]).TotalSeconds > 75) M.RemoveAt(0); if (M.Count > 1 && (a - M[M.Count - 1]).TotalSeconds > 5) { if ((M[M.Count - 1] - M[M.Count - 2]).TotalSeconds <= 60) Corta("mf", M[M.Count - 2], M[M.Count - 1]); M.Clear(); }
    if ((jugando || antes) && !va && !pide && a > otra && Quiere) Empieza(); if (!jugando && !antes && va && B.Count == 0 && S.Count == 0 && M.Count < 2 && (a - visto).TotalSeconds > 3) Para();
  }
  // Dota va primero: la grabadora trabaja con lo que le sobra a la PC.
  void Baja() { try { foreach (var x in w.CoreWebView2.Environment.GetProcessInfos()) try { using (var p = Process.GetProcessById(x.ProcessId)) if (p.PriorityClass != ProcessPriorityClass.BelowNormal) p.PriorityClass = ProcessPriorityClass.BelowNormal; } catch { } } catch (Exception x) { Apunta("prioridad " + x.Message); } }
  public static IntPtr Ventana() { string n = Environment.GetEnvironmentVariable("ESCUADRA_DOTA"); if (string.IsNullOrEmpty(n)) n = "dota2"; foreach (var x in Process.GetProcessesByName(n)) try { if (x.MainWindowHandle != IntPtr.Zero) return x.MainWindowHandle; } catch { } return IntPtr.Zero; }
  async void Empieza() {
    var h = Ventana(); if (h == IntPtr.Zero) { otra = DateTime.Now.AddSeconds(10); return; } pide = true; dije = false; hwnd = h.ToInt64(); otra = DateTime.Now.AddSeconds(30);
    try { if (!lista && !await Abre()) { pide = false; return; } bool alta = App.Lee("cal", "0") == "1"; Vigila(); Baja(); await Corre("graba.empieza(" + hwnd + ",0,null," + (alta ? "true" : "false") + "," + (Son ? "true" : "false") + ")", true); Baja(); } catch (Exception x) { Apunta("empieza " + x.Message); } pide = false;
  }
  async System.Threading.Tasks.Task Corre(string js, bool gesto) { await w.CoreWebView2.CallDevToolsProtocolMethodAsync("Runtime.evaluate", new JavaScriptSerializer().Serialize(new Dictionary<string, object> { { "expression", js }, { "userGesture", gesto } })); }
  // Una ventana sin mostrar, con su propio perfil. Windows elige sola la ventana de Dota; si entregara otra, la página la suelta sin grabar.
  async System.Threading.Tasks.Task<bool> Abre() {
    if (abriendo) return false; abriendo = true;
    try {
      App.Prepara(); string dir = Path.Combine(App.Dir, "graba"); Directory.CreateDirectory(dir); Directory.CreateDirectory(Carpeta); File.WriteAllText(Path.Combine(dir, "index.html"), PAGINA, new UTF8Encoding(false));
      f = new Form { ShowInTaskbar = false, FormBorderStyle = FormBorderStyle.None, StartPosition = FormStartPosition.Manual, Location = new Point(-4000, -4000), Size = new Size(320, 200), Opacity = 0 }; w = new WebView2 { Dock = DockStyle.Fill }; f.Controls.Add(w); f.Show();
      var o = new CoreWebView2EnvironmentOptions("--auto-select-desktop-capture-source=\"Dota 2\" --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --autoplay-policy=no-user-gesture-required"); var e = await CoreWebView2Environment.CreateAsync(null, Path.Combine(App.Dir, "web-graba"), o); await w.EnsureCoreWebView2Async(e); var c = w.CoreWebView2; App.Apunta("web-graba", c.BrowserProcessId); c.IsMuted = true;
      c.SetVirtualHostNameToFolderMapping("graba.local", dir, CoreWebView2HostResourceAccessKind.DenyCors); c.WebMessageReceived += (z, x) => { string m = null; try { m = x.TryGetWebMessageAsString(); } catch { } if (m != null) Mensaje(m); };
      c.DownloadStarting += (z, x) => { x.Handled = true; string n = Path.GetFileName(x.ResultFilePath); if (!Nombre.IsMatch(n)) { x.Cancel = true; return; } string fin = Path.Combine(Carpeta, n); x.ResultFilePath = fin; var q = x.DownloadOperation; q.StateChanged += delegate { if (q.State == CoreWebView2DownloadState.Completed) { Apunta("guardado " + n); Limpia(); hecho(n, n.Split('_')[1]); } }; };
      c.ProcessFailed += delegate { va = false; lista = false; Calla(); try { f.Dispose(); } catch { } }; var ya = new System.Threading.Tasks.TaskCompletionSource<bool>(); c.NavigationCompleted += (z, x) => ya.TrySetResult(x.IsSuccess); c.Navigate("https://graba.local/index.html"); lista = await ya.Task; return lista;
    } catch (Exception x) { Apunta("abre " + x.Message); try { if (f != null) f.Dispose(); } catch { } return false; } finally { abriendo = false; }
  }
  // Que te vean jugar: se pide un pase con la llave de la app y la grabadora se conecta. Solo si lo activaste.
  public static bool Ven { get { return App.Lee("ven", "0") == "1"; } }
  public void Cierra() { if (lista) { var t = Corre("graba.calla()", false); t.ContinueWith(x => { var y = x.Exception; }); } }
  public void Emite() {
    string ll = App.Llave; if (!va || !Ven || ll == "") return;
    ThreadPool.QueueUserWorkItem(delegate { string t = ""; try { var d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(App.Pide("/api/vivo/pase", "X-Llave", ll)); object v; if (d.TryGetValue("t", out v)) t = Convert.ToString(v); } catch (Exception x) { try { ui.BeginInvoke((Action)(() => Apunta("pase " + x.Message))); } catch { } return; }
      if (!Regex.IsMatch(t, "^[0-9a-f]{48}$")) return; string u = Regex.Replace(App.Web, "^http", "ws") + "/api/vivo?t=" + t; try { ui.BeginInvoke((Action)(() => { if (!va || !Ven) return; var q = Corre("graba.emite('" + u + "')", false); q.ContinueWith(x => { var y = x.Exception; }); })); } catch { } });
  }
  // El sonido de Dota va a la página de grabar mientras graba. Se quita en los ajustes.
  public static bool Son { get { return App.Lee("son", "1") == "1"; } } Sonido suena;
  void Suena() { Calla(); uint pid; GetWindowThreadProcessId(new IntPtr(hwnd), out pid); if (pid == 0) return; Sonido yo = null; yo = new Sonido(pid, b => { string t = "s:" + Convert.ToBase64String(b); try { ui.BeginInvoke((Action)(() => { if (suena == yo && va) try { w.CoreWebView2.PostWebMessageAsString(t); } catch { } })); } catch { } }, t => { try { ui.BeginInvoke((Action)(() => Apunta(t))); } catch { } }); suena = yo; yo.Empieza(); }
  public void Calla() { var x = suena; suena = null; if (x != null) x.Para(); }
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  void Mensaje(string m) { Apunta(m); if (m == "pase") { Emite(); return; } if (m.StartsWith("vivo:", StringComparison.Ordinal)) return; if (m.StartsWith("va:", StringComparison.Ordinal)) { va = true; Oculta(); if (m.EndsWith("| 1", StringComparison.Ordinal)) Suena(); if (jugando) Emite(); } else if (m == "fin" || m.StartsWith("no:", StringComparison.Ordinal) || m.StartsWith("otra:", StringComparison.Ordinal)) { if (!m.StartsWith("no:vacio", StringComparison.Ordinal) && !m.StartsWith("no:sin", StringComparison.Ordinal)) { va = false; Calla(); } } }
  void Corta(string c, DateTime de, DateTime a) {
    if (!va || App.Lee("graba", "0") != "1" && Environment.GetEnvironmentVariable("ESCUADRA_DOTA") == null) return; var y = DateTime.Now; double A = Math.Min(92, (y - de).TotalSeconds + 9), Z = Math.Max(0, (y - a).TotalSeconds - 5); string n = y.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture) + "_" + c + "_" + Math.Max(0, heroe) + "_" + partida + (minuto == int.MinValue ? "" : "_" + Math.Max(0, Math.Min(99999, (int)Math.Round(minuto + (a - minutoA).TotalSeconds)))) + ".mp4";   // al final, el segundo de la partida en que pasó
    var t = Corre("graba.saca('" + n + "'," + A.ToString("0.0", CultureInfo.InvariantCulture) + "," + Z.ToString("0.0", CultureInfo.InvariantCulture) + ")", true); t.ContinueWith(x => { if (x.Exception != null) Apunta("corta " + x.Exception.Message); });
  }
  // Mientras graba, el motor de Windows pone abajo «graba.local está compartiendo tu pantalla» y tapa el juego. Quien graba ya lo activó en los ajustes: se pulsa «Ocultar» por él.
  delegate bool Cada(IntPtr h, IntPtr x); [DllImport("user32.dll")] static extern bool EnumWindows(Cada c, IntPtr x); [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c); bool dije;
  void Oculta() {
    if (!va || w == null || w.CoreWebView2 == null) return; uint yo; try { yo = w.CoreWebView2.BrowserProcessId; } catch { return; } int n = 0;
    EnumWindows((h, x) => { uint q; GetWindowThreadProcessId(h, out q); if (q == yo && IsWindowVisible(h)) { ShowWindow(h, 0); n++; } return true; }, IntPtr.Zero); if (n > 0 && !dije) { dije = true; Apunta("cartel oculto " + n); }
  }
  // El cartel se quita en el instante en que nace, sin esperar a la siguiente vuelta del reloj: que aparezca encima del juego lo hace parpadear.
  delegate void Pasa(IntPtr k, uint e, IntPtr h, int o, int c, uint t, uint m); [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint a, uint z, IntPtr d, Pasa f, uint p, uint t, uint x); [DllImport("user32.dll")] static extern bool UnhookWinEvent(IntPtr k); [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint q);
  IntPtr gancho; Pasa pasa;
  void Vigila() {
    if (gancho != IntPtr.Zero) { UnhookWinEvent(gancho); gancho = IntPtr.Zero; } uint yo; try { yo = w.CoreWebView2.BrowserProcessId; } catch { return; }
    pasa = (k, e, h, o, c, t, m) => { if (o != 0 || h == IntPtr.Zero || GetAncestor(h, 2) != h) return; ShowWindow(h, 0); if (!dije) { dije = true; Apunta("cartel quitado al nacer"); } };
    gancho = SetWinEventHook(0x8002, 0x8002, IntPtr.Zero, pasa, yo, 0, 0);   // 0x8002: una ventana se muestra
  }
  async void Para() { Calla(); if (!va) return; va = false; try { await Corre("graba.para()", false); } catch { } }
  // Lo grabado no pasa de 3 GB: se borra lo más viejo.
  static void Limpia() { try { var l = new List<FileInfo>(new DirectoryInfo(Carpeta).GetFiles("*.mp4")); l.Sort((a, b) => b.Name.CompareTo(a.Name)); long n = 0; foreach (var x in l) { n += x.Length; if (n > TOPE) x.Delete(); } } catch { } }
  public static string Lista() { var l = new List<object>(); long n = 0; try { var z = new List<FileInfo>(new DirectoryInfo(Carpeta).GetFiles("*.mp4")); z.Sort((a, b) => b.Name.CompareTo(a.Name)); foreach (var x in z) if (Nombre.IsMatch(x.Name)) { n += x.Length; if (l.Count < 80) l.Add(new object[] { x.Name, x.Length }); } } catch { } return new JavaScriptSerializer().Serialize(new Dictionary<string, object> { { "on", App.Lee("graba", "0") == "1" ? 1 : 0 }, { "ven", Ven ? 1 : 0 }, { "l", l }, { "n", n } }); }
  void Apunta(string t) { Dice = t; try { string p = Path.Combine(App.Dir, "graba.txt"); if (File.Exists(p) && new FileInfo(p).Length > 200000) File.Delete(p); File.AppendAllText(p, DateTime.Now.ToString("HH:mm:ss ") + t + "\r\n"); } catch { } }
  const string PAGINA = @"<!DOCTYPE html><meta charset='utf-8'><title>Grabadora</title><body><script>
// Graba solo la ventana de Dota y guarda en memoria nada más que el último minuto y medio. Cuando la app lo pide, recorta ese trozo sin volver a comprimir y lo entrega.
(() => {
  'use strict';
  const W = window.chrome && chrome.webview, di = m => { if (W) W.postMessage(m); }, GUARDA = 95; let s = null, r = null, res = new Uint8Array(0), ini = null, F = [], TS = {}, vid = 0, cola = Promise.resolve();
  const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0, tipo = (b, i) => String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]), une = l => { let n = 0; for (const x of l) n += x.length; const o = new Uint8Array(n); n = 0; for (const x of l) { o.set(x, n); n += x.length; } return o; };
  const cajas = (b, a, z) => { const l = []; while (a + 8 <= z) { let n = u32(b, a), h = 8; if (n === 1) { n = u32(b, a + 8) * 4294967296 + u32(b, a + 12); h = 16; } if (n < 8 || a + n > z) break; l.push({t: tipo(b, a), i: a, d: a + h, f: a + n}); a += n; } return l; }, hija = (b, c, t) => cajas(b, c.d, c.f).find(x => x.t === t);
  // De la cabecera sale cuántas partes por segundo usa cada pista.
  function lee(b) { const m = cajas(b, 0, b.length).find(x => x.t === 'moov'); for (const t of cajas(b, m.d, m.f).filter(x => x.t === 'trak')) { const k = hija(b, t, 'tkhd'), md = hija(b, t, 'mdia'), h = hija(b, md, 'mdhd'), hd = hija(b, md, 'hdlr'), id = u32(b, k.d + (b[k.d] ? 20 : 12)); TS[id] = u32(b, h.d + (b[h.d] ? 20 : 12)); if (tipo(b, hd.d + 4) === 'vide') vid = id; } }
  // Las horas de un trozo: dónde está escrita cada una, para poder cambiarla.
  function horas(b) { const m = cajas(b, 0, b.length).find(x => x.t === 'moof'), l = []; for (const t of cajas(b, m.d, m.f).filter(x => x.t === 'traf')) { const h = hija(b, t, 'tfhd'), d = hija(b, t, 'tfdt'); if (!d) continue; const v = b[d.d]; l.push({id: u32(b, h.d + 4), p: d.d + 4, v, n: v ? u32(b, d.d + 4) * 4294967296 + u32(b, d.d + 8) : u32(b, d.d + 4)}); } return l; }
  function traga(b) {
    res = une([res, b]); for (;;) { const c = cajas(res, 0, res.length); if (!c.length) return; const k = c[0];
      if (!ini) { const m = c.find(x => x.t === 'moov'); if (!m) return; ini = res.slice(0, m.f); lee(ini); res = res.slice(m.f); continue; }
      if (k.t === 'moof') { const q = c[1]; if (!q || q.t !== 'mdat') return; const z = res.slice(k.i, q.f); res = res.slice(q.f); const h = horas(z), v = h.find(x => x.id === vid) || h[0]; if (v) { F.push({s: v.n / TS[v.id], b: z}); toca(); } const ul = F[F.length - 1].s; while (F.length > 2 && F[1].s < ul - GUARDA) F.shift(); continue; }
      res = res.slice(k.f); }
  }
  const espera = t => new Promise(f => setTimeout(f, t)), escribe = (b, o, x) => { const n = Math.max(0, Math.round(x)); if (o.v) { const a = Math.floor(n / 4294967296); b.set([a >>> 24, a >>> 16 & 255, a >>> 8 & 255, a & 255], o.p); } const p = o.p + (o.v ? 4 : 0), c = n % 4294967296; b.set([c >>> 24 & 255, c >>> 16 & 255, c >>> 8 & 255, c & 255], p); };
  // de y a: hace cuántos segundos empieza y termina el trozo.
  async function corta(de, a) {
    const t0 = performance.now(); r.requestData(); await espera(400); await cola; if (!F.length) return null; const ya = (performance.now() - t0) / 1000, fin = F[F.length - 1].s + (F.dura || 2), A = fin - de - ya, Z = fin - a - ya; let i = 0; while (i < F.length - 1 && F[i + 1].s <= A) i++; const l = F.slice(i).filter((x, k) => !k || x.s < Z); const base = l[0].s;
    return new Blob([ini, ...l.map(x => { const b = x.b.slice(); for (const o of horas(b)) escribe(b, o, o.n - base * TS[o.id]); return b; })], {type: 'video/mp4'});
  }
  // ---- que te vean jugar ----
  // Un solo video hacia el servidor, el mismo de las jugadas, y solo mientras alguien mira. Sale con 80 segundos de retraso para que nadie sepa dónde estás ahora.
  const RETRASO = 80; let ws = null, quiere = false, ido = -1, dije = 0, M = '', reloj = 0;
  const paq = (t, seg, b) => { const o = new Uint8Array(9 + b.length); o[0] = t; new DataView(o.buffer).setFloat64(1, seg); o.set(b, 9); return o; };
  function empuja(l, hasta) {
    if (!quiere || !ws || ws.readyState !== 1 || !ini || !l.length || ws.bufferedAmount > 9e6) return;
    if (ido < 0) { if (l[0].s > hasta) { if (Date.now() - dije > 900) { dije = Date.now(); ws.send(JSON.stringify({k: 'falta', s: Math.ceil(l[0].s - hasta)})); } return; } ws.send(JSON.stringify({k: 'mime', m: M})); ws.send(paq(0, 0, ini)); ido = hasta - 7; }
    for (const x of l) if (x.s > ido && x.s <= hasta) { ws.send(paq(1, x.s, x.b)); ido = x.s; }
  }
  const toca = () => { if (F.length) empuja(F, F[F.length - 1].s - RETRASO); };
  function calla() { clearInterval(reloj); const w = ws; ws = null; quiere = false; ido = -1; if (w) try { w.close(1000); } catch (e) {} }
  function emite(u) {
    calla(); if (!r) return; const w = ws = new WebSocket(u); w.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (d.k === 'manda') { quiere = true; ido = -1; toca(); } if (d.k === 'para') { quiere = false; ido = -1; } };
    w.onopen = () => di('vivo:si'); w.onclose = () => { if (ws !== w) return; ws = null; quiere = false; di('vivo:no'); setTimeout(() => { if (r && !ws) di('pase'); }, 15000); };
  }
  // Al acabar la partida todavía faltan por salir los últimos 80 segundos: se mandan a su paso y luego se cierra.
  function despide() { clearInterval(reloj); if (!ws) return; if (!quiere || !F.length || !ini) return calla(); const l = F.slice(), fin = l[l.length - 1].s, t0 = Date.now(), I = ini, w = ws; reloj = setInterval(() => { if (ws !== w) return clearInterval(reloj); const g = ini; ini = I; const van = (Date.now() - t0) / 1000; empuja(l, fin - RETRASO + van); ini = g; if (van > RETRASO + 3 || !quiere) calla(); }, 700); }
  function para() { despide(); try { if (r && r.state !== 'inactive') r.stop(); } catch (e) {} if (s) s.getTracks().forEach(t => t.stop()); if (ac) ac.close().catch(() => {}); ac = sale = null; s = r = ini = null; F = []; res = new Uint8Array(0); TS = {}; vid = 0; }
  // hwnd: la ventana de Dota. Si Windows entrega otra, se suelta al momento sin grabar nada.
  // Windows no da el sonido de una ventana: lo toma la app, solo el de Dota, y aquí se une a la imagen. Llega en trozos de 40 ms.
  let ac = null, sale = null, prox = 0;
  async function sonido() { try { ac = new AudioContext({sampleRate: 48000, sinkId: {type: 'none'}}); await Promise.race([ac.resume(), espera(1500)]); sale = ac.createMediaStreamDestination(); prox = 0; return sale.stream.getAudioTracks()[0]; } catch (e) { sale = null; di('sonido ' + e.message); return null; } }
  if (W) W.addEventListener('message', e => {
    if (!sale || typeof e.data !== 'string' || e.data.slice(0, 2) !== 's:') return; const t = atob(e.data.slice(2)), n = t.length >> 2; if (!n) return; const b = ac.createBuffer(2, n, 48000), i = b.getChannelData(0), d = b.getChannelData(1);
    for (let k = 0, j = 0; k < n; k++, j += 4) { i[k] = (t.charCodeAt(j) | t.charCodeAt(j + 1) << 8) << 16 >> 16; d[k] = (t.charCodeAt(j + 2) | t.charCodeAt(j + 3) << 8) << 16 >> 16; i[k] /= 32768; d[k] /= 32768; }
    const a = ac.currentTime; if (prox < a) prox = a + .08; else if (prox > a + .6) return; const o = ac.createBufferSource(); o.buffer = b; o.connect(sale); o.start(prox); prox += n / 48000;
  });
  async function empieza(hwnd, bits, prueba, alta, son) {
    calla(); para(); try {
      s = prueba || await navigator.mediaDevices.getDisplayMedia({video: {frameRate: {ideal: alta ? 30 : 24, max: alta ? 30 : 24}, width: {max: alta ? 1280 : 854}, height: {max: alta ? 720 : 480}, cursor: 'always'}, audio: false}); const v = s.getVideoTracks()[0], q = /^window:(\d+):/.exec(v.label || '');
      if (hwnd && (!q || q[1] !== String(hwnd))) { const e = v.label; para(); return di('otra:' + e); }
      if (son) { const p = await sonido(); if (p) s.addTrack(p); }
      M = ['video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,opus', 'video/mp4;codecs=avc1.42E01F,opus', 'video/mp4;codecs=avc1.4d0028', 'video/mp4;codecs=vp9,opus', 'video/mp4'].find(m => MediaRecorder.isTypeSupported(m)); if (!M) { para(); return di('no:formato'); }
      r = new MediaRecorder(s, {mimeType: M, videoBitsPerSecond: bits || (alta ? 3e6 : 15e5), audioBitsPerSecond: 96e3, videoKeyFrameIntervalDuration: 2000}); r.ondataavailable = e => { if (e.data.size) cola = cola.then(() => e.data.arrayBuffer()).then(b => traga(new Uint8Array(b))).catch(x => di('no:' + x.message)); }; r.onerror = e => di('no:' + (e.error && e.error.message)); v.onended = () => { para(); di('fin'); }; r.start(1000); di('va:' + M + ' | ' + v.label + ' | ' + s.getAudioTracks().length);
    } catch (e) { para(); di('no:' + e.name + ' ' + e.message); }
  }
  async function saca(nom, de, a) { if (!r) return di('no:sin grabar'); try { const b = await corta(de, a); if (!b) return di('no:vacio'); const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = nom; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 60000); } catch (e) { di('no:' + e.message); } }
  window.graba = {empieza, para, saca, corta, emite, calla, get vivo() { return [ws ? ws.readyState : -1, quiere, ido]; }, get n() { return [F.length, F.length ? F[0].s : 0, F.length ? F[F.length - 1].s : 0]; }};
})();
</script></body>
";
}

// El sonido de un solo programa, el de Dota: ni el micrófono ni lo que suene en otros. Necesita Windows 10 de 2020 o más nuevo; si no se puede, se graba sin sonido.
class Sonido {
  [ComImport, Guid("41D949AB-9862-444A-80F6-C261334DA5EB"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IListo { void ActivateCompleted(IPedido p); }
  [ComImport, Guid("72A22D78-CDE4-431D-B8CC-843A71199B6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IPedido { void GetActivateResult([MarshalAs(UnmanagedType.Error)] out int hr, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("94EA2B94-E9CC-49E0-C0FF-EE64CA8F5B90"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAgil { }
  [ComImport, Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ICliente {
    [PreserveSig] int Initialize(int modo, uint flags, long dura, long per, IntPtr fmt, IntPtr ses); [PreserveSig] int GetBufferSize(out uint n); [PreserveSig] int GetStreamLatency(out long n); [PreserveSig] int GetCurrentPadding(out uint n); [PreserveSig] int IsFormatSupported(int m, IntPtr f, IntPtr c); [PreserveSig] int GetMixFormat(out IntPtr f); [PreserveSig] int GetDevicePeriod(out long a, out long b); [PreserveSig] int Start(); [PreserveSig] int Stop(); [PreserveSig] int Reset(); [PreserveSig] int SetEventHandle(IntPtr h); [PreserveSig] int GetService(ref Guid id, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ICaja { [PreserveSig] int GetBuffer(out IntPtr d, out uint n, out uint f, out ulong pos, out ulong qpc); [PreserveSig] int ReleaseBuffer(uint n); [PreserveSig] int GetNextPacketSize(out uint n); }
  [DllImport("Mmdevapi.dll", ExactSpelling = true)] static extern int ActivateAudioInterfaceAsync([MarshalAs(UnmanagedType.LPWStr)] string ruta, ref Guid id, IntPtr p, IListo l, out IPedido o);
  [ComVisible(true)] class Listo : IListo, IAgil { public readonly ManualResetEvent Ya = new ManualResetEvent(false); public void ActivateCompleted(IPedido p) { Ya.Set(); } }
  readonly uint pid; readonly Action<byte[]> da; readonly Action<string> dice; volatile bool fin;
  public Sonido(uint p, Action<byte[]> d, Action<string> t) { pid = p; da = d; dice = t; }
  public void Empieza() { var h = new Thread(Corre) { IsBackground = true, Priority = ThreadPriority.AboveNormal }; h.SetApartmentState(ApartmentState.MTA); h.Start(); }
  public void Para() { fin = true; }
  static void Mal(int hr, string q) { if (hr < 0) throw new Exception(q + " 0x" + hr.ToString("X8")); }
  void Corre() {
    IntPtr par = IntPtr.Zero, va = IntPtr.Zero, fm = IntPtr.Zero; ICliente c = null; var suelta = new AutoResetEvent(false);
    try {
      par = Marshal.AllocCoTaskMem(12); Marshal.WriteInt32(par, 0, 1); Marshal.WriteInt32(par, 4, unchecked((int)pid)); Marshal.WriteInt32(par, 8, 0);
      va = Marshal.AllocCoTaskMem(24); for (int i = 0; i < 24; i += 4) Marshal.WriteInt32(va, i, 0); Marshal.WriteInt16(va, 0, 65); Marshal.WriteInt32(va, 8, 12); Marshal.WriteIntPtr(va, IntPtr.Size == 8 ? 16 : 12, par);
      var id = typeof(ICliente).GUID; var l = new Listo(); IPedido q; Mal(ActivateAudioInterfaceAsync("VAD\\Process_Loopback", ref id, va, l, out q), "pedir"); if (!l.Ya.WaitOne(8000)) throw new Exception("no contesta"); int hr; object o; q.GetActivateResult(out hr, out o); Mal(hr, "abrir"); c = (ICliente)o;
      fm = Marshal.AllocCoTaskMem(18); Marshal.WriteInt16(fm, 0, 1); Marshal.WriteInt16(fm, 2, 2); Marshal.WriteInt32(fm, 4, 48000); Marshal.WriteInt32(fm, 8, 192000); Marshal.WriteInt16(fm, 12, 4); Marshal.WriteInt16(fm, 14, 16); Marshal.WriteInt16(fm, 16, 0);
      Mal(c.Initialize(0, 0x20000u | 0x40000u | 0x80000000u | 0x08000000u, 2000000, 0, fm, IntPtr.Zero), "formato"); Mal(c.SetEventHandle(suelta.SafeWaitHandle.DangerousGetHandle()), "aviso"); var ic = typeof(ICaja).GUID; object k; Mal(c.GetService(ref ic, out k), "caja"); var j = (ICaja)k; Mal(c.Start(), "empezar"); dice("sonido:si");
      var m = new byte[7680]; int n = 0; bool algo = false;
      while (!fin) {
        suelta.WaitOne(200); uint t;
        while (!fin && j.GetNextPacketSize(out t) >= 0 && t > 0) {
          IntPtr d; uint f, x; ulong a, b; int g = j.GetBuffer(out d, out f, out x, out a, out b); Mal(g, "leer"); int z = (int)f * 4, w = 0; bool mudo = (x & 2) != 0;
          while (w < z) { int y = Math.Min(z - w, m.Length - n); if (mudo) Array.Clear(m, n, y); else { Marshal.Copy(new IntPtr(d.ToInt64() + w), m, n, y); algo = true; } n += y; w += y; if (n == m.Length) { if (algo) da((byte[])m.Clone()); n = 0; algo = false; } }
          Mal(j.ReleaseBuffer(f), "soltar");
        }
      }
      c.Stop();
    } catch (Exception x) { if (!fin) dice("sonido:no " + x.Message); }
    finally { if (c != null) try { Marshal.ReleaseComObject(c); } catch { } Marshal.FreeCoTaskMem(par); Marshal.FreeCoTaskMem(va); Marshal.FreeCoTaskMem(fm); }
  }
}
// Al elegir héroe: mira la barra de arriba de la ventana de Dota, reconoce por su foto los héroes que ya salieron y pide a la página cuáles convienen.
// Solo si lo activaste, solo en esa fase y solo esa barra. La imagen se compara aquí mismo y se tira: a la página van nada más que los números de los héroes. No lee la memoria del juego.
class Elige {
  public static bool Activo { get { return App.Lee("elige", "0") == "1"; } }
  readonly Control ui; readonly Action<string> dice; readonly Capa capa = new Capa { Clave = "esqh", Def = "3" };
  static float[][] T; static int[] Ids; static bool trae; static DateTime prueba = DateTime.MinValue; const int NU = 20, NV = 9;
  int[] ya = new int[10], antes = new int[10]; int[] mano; bool lee, pide; string firma = "", ultima = ""; DateTime otra = DateTime.MinValue, muestra = DateTime.MinValue; List<string[]> l = new List<string[]>();
  public Elige(Control c, Action<string> d) { ui = c; dice = d; }
  static float U(int i) { return .13f + .74f * i / (NU - 1); } static float V(int j) { return .08f + .48f * j / (NV - 1); }
  // Las fotos vienen de la página, reducidas a 32 x 18. Se guardan una semana.
  static void Trae() {
    if (trae || T != null || DateTime.Now < prueba) return; trae = true; prueba = DateTime.Now.AddSeconds(30);
    ThreadPool.QueueUserWorkItem(delegate {
      try {
        string f = Path.Combine(App.Dir, "retratos.json"), t = null; if (File.Exists(f) && (DateTime.Now - File.GetLastWriteTime(f)).TotalDays < 7) t = File.ReadAllText(f);
        if (t == null) try { t = App.Pide("/retratos.json", "X-App", App.VERSION.ToString()); Fotos(t); File.WriteAllText(f, t); return; } catch { if (!File.Exists(f)) throw; t = File.ReadAllText(f); } Fotos(t);
      } catch (Exception x) { Apunta("fotos " + x.Message); } finally { trae = false; }
    });
  }
  static void Fotos(string t) {
    var d = new JavaScriptSerializer { MaxJsonLength = 4000000 }.Deserialize<Dictionary<string, object>>(t); int w = Convert.ToInt32(d["w"]), h = Convert.ToInt32(d["h"]); var m = (Dictionary<string, object>)d["l"]; var ids = new List<int>(); var v = new List<float[]>();
    foreach (var x in m) { var b = Convert.FromBase64String((string)x.Value); if (b.Length != w * h * 3) continue; var p = new float[NU * NV * 3]; int k = 0; for (int j = 0; j < NV; j++) for (int i = 0; i < NU; i++) for (int c = 0; c < 3; c++) p[k++] = Punto(b, w, h, w * 3, 3, U(i) * w - .5f, V(j) * h - .5f, c); if (Iguala(p) < 1) continue; ids.Add(int.Parse(x.Key)); v.Add(p); }
    if (ids.Count < 50) throw new Exception("pocas fotos"); Ids = ids.ToArray(); T = v.ToArray();
  }
  static float Punto(byte[] b, int w, int h, int paso, int n, float x, float y, int c) {
    x = Math.Max(0, Math.Min(w - 1.001f, x)); y = Math.Max(0, Math.Min(h - 1.001f, y)); int i = (int)x, j = (int)y; float f = x - i, g = y - j; int o = j * paso + i * n + c;
    return (b[o] * (1 - f) + b[o + n] * f) * (1 - g) + (b[o + paso] * (1 - f) + b[o + paso + n] * f) * g;
  }
  // Quita brillo y contraste de cada color, y devuelve cuánto dibujo había (poco: casilla vacía o en gris).
  static float Iguala(float[] p) { double s2 = 0, t2 = 0, to = 0; int n = p.Length / 3; for (int k = 0; k < p.Length; k++) to += p[k]; to /= p.Length; for (int c = 0; c < 3; c++) { double m = 0; for (int k = c; k < p.Length; k += 3) m += p[k]; m /= n; for (int k = c; k < p.Length; k += 3) { t2 += (p[k] - to) * (p[k] - to); p[k] -= (float)m; s2 += p[k] * p[k]; } } float q = (float)Math.Sqrt(s2) + 1e-6f; for (int k = 0; k < p.Length; k++) p[k] /= q; return (float)Math.Sqrt(t2 / p.Length); }
  // La barra mide lo mismo que en 2560 x 1440, a escala de la altura. En pantallas más anchas o más cuadradas puede ir al centro o a los lados: se prueban las dos.
  static int[] Reconoce(byte[] b, int w, int h, int paso, int alto, out string nota) {
    float s = alto / 1440f; var mejor = new int[10]; float mt = -1; nota = ""; int casos = Math.Abs(w / (float)alto - 16f / 9) < .02f ? 1 : 2;
    for (int caso = 0; caso < casos; caso++) {
      var r = new int[10]; float su = 0; var no = new StringBuilder();
      for (int q = 0; q < 10; q++) {
        float x0 = q < 5 ? 130.5f + 184f * q : 1520.3f + 184f * (q - 5), X0 = caso == 0 ? w / 2f + (x0 - 1280) * s : q < 5 ? x0 * s : w - (2560 - x0) * s, Y0 = 8.5f * s, rw = 174 * s, rh = 98 * s; float a1 = -1, a2 = -1; int id = 0; if (X0 < 0 || X0 + rw > w) continue;
        for (int z = 0; z < 27; z++) {
          float dx = (z % 3 - 1) * .03f, dy = (z / 3 % 3 - 1) * .05f, es = z / 9 == 0 ? .96f : z / 9 == 1 ? 1f : 1.05f; var p = new float[NU * NV * 3]; int k = 0;
          for (int j = 0; j < NV; j++) for (int i = 0; i < NU; i++) { float x = X0 + rw * (.5f + dx + (U(i) - .5f) * es), y = Y0 + rh * (.5f + dy + (V(j) - .5f) * es); for (int c = 0; c < 3; c++) { float t = 0; for (int o = 0; o < 9; o++) t += Punto(b, w, h, paso, 4, x + (o % 3 - 1) * rw / 64, y + (o / 3 - 1) * rh / 36, 2 - c); p[k++] = t / 9; } }
          if (Iguala(p) < 21) continue;
          for (int m = 0; m < T.Length; m++) { float t = 0; var u = T[m]; for (int c = 0; c < p.Length; c++) t += p[c] * u[c]; if (Ids[m] == id) { if (t > a1) a1 = t; } else if (t > a1) { a2 = a1; a1 = t; id = Ids[m]; } else if (t > a2) a2 = t; }
        }
        bool si = a1 > .8f && a1 - a2 > .1f; if (si) { r[q] = id; su += a1; } if (a1 > 0) no.Append(q + ":" + id + "=" + a1.ToString("0.00", CultureInfo.InvariantCulture) + "/" + a2.ToString("0.00", CultureInfo.InvariantCulture) + " ");
      }
      if (su > mt) { mt = su; mejor = r; nota = no.ToString(); }
    }
    return mejor;
  }
  [StructLayout(LayoutKind.Sequential)] struct R4 { public int a, b, c, d; } [StructLayout(LayoutKind.Sequential)] struct P2 { public int x, y; }
  [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out R4 r); [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref P2 p);
  void Mira() {
    var h = Grabadora.Ventana(); R4 r; var p = new P2(); if (h == IntPtr.Zero || !GetClientRect(h, out r) || r.c < 640 || r.d < 360 || !ClientToScreen(h, ref p)) return; int an = r.c, al = r.d, ba = Math.Max(20, al * 8 / 100); lee = true;
    ThreadPool.QueueUserWorkItem(delegate {
      int[] v = null; string no = "";
      try { byte[] b; int paso; using (var m = new Bitmap(an, ba, System.Drawing.Imaging.PixelFormat.Format32bppRgb)) { using (var g = Graphics.FromImage(m)) g.CopyFromScreen(p.x, p.y, 0, 0, new Size(an, ba)); var k = m.LockBits(new Rectangle(0, 0, an, ba), System.Drawing.Imaging.ImageLockMode.ReadOnly, System.Drawing.Imaging.PixelFormat.Format32bppRgb); paso = k.Stride; b = new byte[paso * ba]; Marshal.Copy(k.Scan0, b, 0, b.Length); m.UnlockBits(k); } v = Reconoce(b, an, ba, paso, al, out no); } catch (Exception x) { no = x.Message; }
      try { ui.BeginInvoke((Action)(() => { lee = false; if (no != ultima) { ultima = no; Apunta(no); } if (v == null) return; for (int i = 0; i < 10; i++) { if (v[i] > 0 && v[i] == antes[i]) ya[i] = v[i]; antes[i] = v[i]; } })); } catch { lee = false; }
    });
  }
  // Los rivales que corriges en «Qué comprar» mandan sobre lo que se leyó, hasta la partida siguiente.
  public void Corrige(string t) { var x = new List<int>(); foreach (string y in t.Split(',')) { int n; if (int.TryParse(y, out n) && n > 0) x.Add(n); } mano = x.ToArray(); }
  public void Muestra() { muestra = DateTime.Now.AddSeconds(6); }
  static string Une(int[] v, int de) { var x = new List<string>(); for (int i = de; i < de + 5; i++) if (v[i] > 0) x.Add(v[i].ToString()); return string.Join(",", x.ToArray()); }
  public void Tic(Grabadora gr, bool delante) {
    if (Environment.GetEnvironmentVariable("ESCUADRA_ELIGE") != null) delante = true; string f = gr.Fase.Replace("DOTA_GAMERULES_STATE_", ""); bool vivo = Activo && (DateTime.Now - gr.Oido).TotalSeconds < 30, elige = vivo && f == "HERO_SELECTION", sala = vivo && (elige || f == "STRATEGY_TIME" || f == "TEAM_SHOWCASE" || f == "WAIT_FOR_MAP_TO_LOAD"), pre = vivo && (f == "PRE_GAME" || f == "GAME_IN_PROGRESS" && gr.Segundo < 45);
    if (!sala && !pre) { if (firma != "" || mano != null) { firma = ""; ya = new int[10]; antes = new int[10]; mano = null; l = new List<string[]>(); } bool mu = DateTime.Now < muestra; capa.Pon(mu ? new List<string[]> { new[] { "2", App.T("Aquí salen los héroes que te convienen", "Heroes that suit you show here") } } : l, mu); return; }
    if (App.Llave == "") return; Trae(); if (sala && delante && T != null && !lee && DateTime.Now > otra) { otra = DateTime.Now.AddSeconds(3); Mira(); }
    bool ra = gr.Equipo == "radiant", di = gr.Equipo == "dire"; string e = mano != null ? string.Join(",", Array.ConvertAll(mano, x => x.ToString())) : ra ? Une(ya, 5) : di ? Une(ya, 0) : "", a = ra ? Une(ya, 0) : di ? Une(ya, 5) : ""; int yo = gr.Heroe; string q = e + "|" + a + "|" + yo;
    if (q != firma && !pide && e != "") {
      firma = q; pide = true; dice("heroes:" + e + "|" + yo); string ll = App.Llave, u = "/api/app/heroe?e=" + e + "&a=" + a + "&y=" + yo + "&r=" + App.Lee("rol", "0") + (App.En ? "&en=1" : "");
      ThreadPool.QueueUserWorkItem(delegate { List<string[]> n = null; try { var d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(App.Pide(u, "X-Llave", ll)); object o; if (d.TryGetValue("l", out o)) { n = new List<string[]>(); foreach (object x in (System.Collections.IEnumerable)o) { var y = new List<string>(); foreach (object z in (System.Collections.IEnumerable)x) y.Add(Convert.ToString(z, CultureInfo.InvariantCulture)); if (y.Count == 2 && n.Count < 5) n.Add(y.ToArray()); } } } catch (Exception x) { Apunta("pide " + x.Message); } try { ui.BeginInvoke((Action)(() => { pide = false; if (n != null) { l = n; Apunta("consejos " + n.Count + " para " + q); } else firma = "-"; })); } catch { } });
    }
    capa.Pon(l, delante && l.Count > 0);
  }
  static void Apunta(string t) { try { string p = Path.Combine(App.Dir, "elige.txt"); if (File.Exists(p) && new FileInfo(p).Length > 100000) File.Delete(p); File.AppendAllText(p, DateTime.Now.ToString("HH:mm:ss ") + t + "\r\n"); } catch { } }
}

// Los colores del menú del icono junto al reloj.
class Tinta : ProfessionalColorTable {
  public override Color ToolStripDropDownBackground { get { return App.Fondo; } } public override Color MenuBorder { get { return App.Oro; } } public override Color MenuItemBorder { get { return App.Oro; } }
  public override Color MenuItemSelected { get { return App.Panel; } } public override Color MenuItemSelectedGradientBegin { get { return App.Panel; } } public override Color MenuItemSelectedGradientEnd { get { return App.Panel; } }
}

class Ventana : Marco {
  readonly NotifyIcon icono = new NotifyIcon(); readonly Capa capa = new Capa { Fija = true }; readonly System.Windows.Forms.Timer reloj = new System.Windows.Forms.Timer { Interval = 1000 };
  readonly Label estado; readonly Button conecta, dota; readonly CheckBox inicio; readonly ComboBox esquina;
  bool oculta = true, salir, pidiendo; Pagina pag; string reloj1 = ""; DateTime finReloj; int seg, proxima, ult = -1, fallos; string codigo = "", cuenta = "", destino = "", version = ""; DateTime finCodigo; List<string[]> datos = new List<string[]>(), sueltos = new List<string[]>(); DateTime finSueltos, finNuevo, finPrueba; string firma = ""; bool dotaDelante;
  static string T(string a, string b) { return App.T(a, b); }
  public Ventana() {
    Text = T("Ajustes de La Escuadra", "La Escuadra settings"); AutoScaleMode = AutoScaleMode.None; fija = true; FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; Size = new Size(App.E(460), App.E(458) + Alto); StartPosition = FormStartPosition.CenterScreen; Font = new Font("Segoe UI", 10.5f);
    estado = Pon(new Label(), 20, 18, 420, 46);
    conecta = Boton(T("Entrar con Steam", "Sign in with Steam"), 20, 72, 420, true); conecta.Click += delegate { Muestra(); };
    dota = Boton(T("Conectar Dota 2", "Connect Dota 2"), 20, 72, 420, false); dota.Click += delegate { Dota(); };
    Caja(T("Mostrar tarjetas encima de Dota 2", "Show cards over Dota 2"), 126, "sobre"); Caja(T("Avisarme de noticias, misiones y torneos", "Notify me about news, missions and tournaments"), 156, "avisa"); inicio = Caja(T("Iniciar con Windows", "Start with Windows"), 186, null); Caja(T("Mostrarlas solo unos segundos, cuando hay algo nuevo", "Show them only for a few seconds, when something is new"), 216, "nuevo", "0");
    inicio.Checked = Seguro(() => App.Arranque); inicio.CheckedChanged += delegate { try { App.Arranque = inicio.Checked; } catch { } };
    Pon(new Label { Text = T("Esquina de las tarjetas", "Card corner") }, 20, 255, 190, 26); esquina = Pon(new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList }, 215, 252, 225, 28);
    esquina.Items.AddRange(new object[] { T("Arriba a la izquierda", "Top left"), T("Arriba a la derecha", "Top right"), T("Abajo a la derecha", "Bottom right"), T("Abajo a la izquierda", "Bottom left") }); int n; esquina.SelectedIndex = int.TryParse(App.Lee("esquina", "1"), out n) && n >= 0 && n < 4 ? n : 1; esquina.SelectedIndexChanged += delegate { App.Pon("esquina", esquina.SelectedIndex.ToString()); Prueba(); };
    Pon(new Label { Text = T("Tamaño de las tarjetas", "Card size") }, 20, 289, 190, 26); var tam = Pon(new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList }, 215, 286, 225, 28); tam.Items.AddRange(new object[] { T("Chicas", "Small"), T("Medianas", "Medium"), T("Grandes", "Large") }); tam.SelectedIndex = Capa.Num("tam", 0, 0, 2); tam.SelectedIndexChanged += delegate { App.Pon("tam", tam.SelectedIndex.ToString()); Prueba(); };
    var lo = Pon(new Label(), 20, 324, 190, 26); var op = Pon(new TrackBar { Minimum = 20, Maximum = 100, TickStyle = TickStyle.None, SmallChange = 5, LargeChange = 10, Value = Capa.Num("ver", 65, 20, 100), BackColor = BackColor }, 208, 320, 238, 34); Action po = delegate { lo.Text = T("Se ven al ", "Visible at ") + op.Value + " %"; }; po(); op.ValueChanged += delegate { App.Pon("ver", op.Value.ToString()); po(); Prueba(); };
    Pon(new Label { ForeColor = App.Suave, Font = new Font("Segoe UI", 9.5f), Text = T("En Dota usa el modo «Ventana sin bordes» para ver las tarjetas. La app sigue junto al reloj de Windows aunque la cierres.", "Use borderless window mode in Dota to see the cards. The app stays next to the Windows clock even if you close it.") }, 20, 364, 420, 80);
    var m = new ContextMenuStrip(); m.Items.Add(T("Abrir", "Open"), null, delegate { Muestra(); }); m.Items.Add(T("Ajustes y tarjetas sobre Dota 2", "Settings and cards over Dota 2"), null, delegate { Ajustes(); }); m.Items.Add(T("Desconectar mi cuenta", "Disconnect my account"), null, delegate { App.QuitaDota(); App.Llave = ""; App.Pon("cuenta", ""); datos.Clear(); ult = -1; Pinta(null); Muestra(); }); m.Items.Add(T("Salir", "Exit"), null, delegate { salir = true; if (pag != null) { pag.Salir = true; pag.Close(); } icono.Visible = false; Application.Exit(); });
    m.Renderer = new ToolStripProfessionalRenderer(new Tinta()) { RoundedEdges = false }; m.ShowImageMargin = false; m.Font = new Font("Segoe UI", 10.5f); foreach (ToolStripItem x in m.Items) { x.ForeColor = App.Letra; x.Padding = new Padding(4, 5, 4, 5); }
    icono.Icon = Icon; icono.Text = "La Escuadra"; icono.ContextMenuStrip = m; icono.Visible = true; icono.DoubleClick += delegate { Muestra(); }; icono.BalloonTipClicked += delegate { if (destino.StartsWith(App.Web + "/", StringComparison.Ordinal)) Ve(destino.Substring(App.Web.Length + 1)); else if (destino == "") Muestra(); else App.Abre(destino); };
    var _ = Handle; Pinta(null); reloj.Tick += delegate { Tic(); }; modalReloj.Tick += delegate { Empuja(); }; gr = new Grabadora(this, Guardado); el = new Elige(this, m1 => { if (pag != null && !pag.IsDisposed) pag.Di(m1); }); if (Grabadora.Oir || Environment.GetEnvironmentVariable("ESCUADRA_DOTA") != null) gr.Pon(true); reloj.Start(); Puente.Abre(); if (App.Llave != "") App.PonDota(); var oye = new Thread(Escucha); oye.IsBackground = true; oye.Start();
    if (!string.IsNullOrEmpty(Environment.GetEnvironmentVariable("ESCUADRA_ENTRA"))) BeginInvoke((Action)Entra);
    if (Environment.GetEnvironmentVariable("ESCUADRA_CARTEL") == "1") BeginInvoke((Action)Ajustes); if (Environment.GetEnvironmentVariable("ESCUADRA_CARTEL") == "2") BeginInvoke((Action)Dota);
    if (Environment.GetEnvironmentVariable("ESCUADRA_AVISO") == "1") BeginInvoke((Action)(() => { new Tostada("Killer", T("te escribió un mensaje", "sent you a message"), T("Entra, que nos falta uno para la ranked. Ya estamos en el canal de voz.", "Come in, we need one more for ranked. We are already in the voice channel."), "1103884583", null, 90).Sale(); }));
  }
  // Una conexión abierta con la página: cuando hay algo nuevo para ti, avisa y se pide en ese momento.
  void Escucha() {
    int mal = 0; while (true) {
      string ll = App.Llave; if (ll == "") { Thread.Sleep(4000); continue; }
      try {
        using (var c = new ClientWebSocket()) {
          c.Options.SetRequestHeader("X-Llave", ll); c.Options.KeepAliveInterval = TimeSpan.FromSeconds(30); var fin = new CancellationTokenSource(20000); c.ConnectAsync(new Uri(Regex.Replace(App.Web, "^http", "ws") + "/api/aviso"), fin.Token).Wait(); mal = 0; Ya(); Puente.Con = c; var b = new ArraySegment<byte>(new byte[256]);
          while (c.State == WebSocketState.Open && App.Llave == ll) { var r = c.ReceiveAsync(b, CancellationToken.None).Result; if (r.MessageType == WebSocketMessageType.Close) break; Ya(); }
        }
      } catch { } Puente.Con = null; mal = Math.Min(mal + 1, 6); Thread.Sleep(5000 * mal * mal);
    }
  }
  bool espera, otra; void Ya() { try { BeginInvoke((Action)(() => { proxima = seg; if (pidiendo) otra = true; })); } catch { } }
  void Aviso(string[] x) {
    if (pag != null && !pag.IsDisposed && pag.Visible && Form.ActiveForm == pag) return;   // ya lo está viendo en la página
    var m = Regex.Match(x[2], "^pm(\\d{1,10})$"); string u = Regex.IsMatch(x[2], "^\\w{1,20}$") ? "#" + x[2] : ""; Action abre = delegate { Ve(u); };
    if (m.Success) new Tostada(Regex.Replace(x[0], "^(Mensaje de|Message from) ", ""), T("te escribió un mensaje", "sent you a message"), x[1], m.Groups[1].Value, abre).Sale(); else new Tostada(x[0], "La Escuadra", x[1], "", abre).Sale();
  }
  static bool Seguro(Func<bool> f) { try { return f(); } catch { return false; } }
  X Pon<X>(X c, int x, int y, int w, int h) where X : Control { c.SetBounds(App.E(x), App.E(y) + Alto, App.E(w), App.E(h)); if (c is Label && c.BackColor == BackColor) c.BackColor = Color.Transparent; Controls.Add(c); return c; }
  Button Boton(string t, int x, int y, int w, bool oro) { var b = Pon(new Button { Text = t, FlatStyle = FlatStyle.Flat, BackColor = oro ? App.Oro : App.Panel, ForeColor = oro ? App.Fondo : App.Letra, Font = new Font("Segoe UI", 10.5f, FontStyle.Bold), Cursor = Cursors.Hand }, x, y, w, 38); b.FlatAppearance.BorderSize = 0; return b; }
  // Enseña una tarjeta de muestra unos segundos mientras cambias los ajustes.
  void Prueba() { finPrueba = DateTime.Now.AddSeconds(6); Capas(); }
  CheckBox Caja(string t, int y, string k, string def = "1") { var c = Pon(new CheckBox { Text = t }, 20, y, 420, 28); if (k != null) { c.Checked = App.Lee(k, def) == "1"; c.CheckedChanged += delegate { App.Pon(k, c.Checked ? "1" : "0"); }; } return c; }
  protected override void SetVisibleCore(bool v) { if (oculta) { v = false; oculta = false; } base.SetVisibleCore(v); }
  public void Muestra() { Ve(null); }
  void Ve(string ruta) { string u = App.Web + "/" + (ruta ?? ""); if (pag == null || pag.IsDisposed) { pag = new Pagina(u, Dice); pag.Quedan(libres); } else if (ruta != null) pag.Ve(u); pag.Muestra(); proxima = seg; }
  void Ajustes() { proxima = seg; Modal("ajustes:" + Estado(), Respaldo); }
  void Respaldo() { oculta = false; Show(); WindowState = FormWindowState.Normal; Activate(); }
  // Lo que pide la página: abrir los ajustes, conectar tu cuenta o enseñar los relojes sobre el juego.
  void Dice(string m) {
    if (Regex.IsMatch(m, "^rival:(\\d{1,3}(,\\d{1,3}){0,4})?$")) { el.Corrige(m.Substring(6)); return; }
    if (m == "modal:ok") { modal = ""; return; } if (m == "dota") { Dota(); return; } var aj = Regex.Match(m, "^pon:(sobre|avisa|nuevo|inicio|esquina|tam|ver|graba|ven|cal|son|elige|esqh|rol)=(\\d{1,3})$"); if (aj.Success) { Cambia(aj.Groups[1].Value, int.Parse(aj.Groups[2].Value)); return; }
    if (m == "clips") { Clips(); return; } if (m == "clips:carpeta") { try { Directory.CreateDirectory(Grabadora.Carpeta); Process.Start("explorer.exe", "\"" + Grabadora.Carpeta + "\""); } catch { } return; } if (m.StartsWith("clips:borra:", StringComparison.Ordinal) && Grabadora.Nombre.IsMatch(m.Substring(12))) { try { File.Delete(Path.Combine(Grabadora.Carpeta, m.Substring(12))); } catch { } Clips(); return; }
    if (m == "ajustes") Ajustes(); else if (m == "actualiza") Actualiza(false); else if (m == "reinicia") Reinicia(); else if (m == "entrar") Entra(); else if (m.StartsWith("bajado:", StringComparison.Ordinal)) { string f = m.Substring(7); if (File.Exists(f)) new Tostada(T("Descarga lista", "Download ready"), "La Escuadra", Path.GetFileName(f), "", delegate { try { Process.Start("explorer.exe", "/select,\"" + f + "\""); } catch { } }).Sale(); } else if (Regex.IsMatch(m, "^quedan:\\d{1,2}$")) { libres = int.Parse(m.Substring(7)); pag.Quedan(libres); }
    else if (m == "cierra") { if (App.Lee("dicho", "") == "") { App.Pon("dicho", "1"); Globo(T("Sigo aquí", "Still here"), T("La Escuadra queda junto al reloj para avisarte.", "La Escuadra stays next to the clock to notify you."), ""); } }
    else if (Regex.IsMatch(m, "^enlaza:\\d{1,12}$")) { string id = m.Substring(7); if ((App.Llave == "" || App.Lee("cuenta", "") != id) && codigo == "") { var b = new byte[20]; using (var r = RandomNumberGenerator.Create()) r.GetBytes(b); codigo = Hex(b); cuenta = id; finCodigo = DateTime.Now.AddMinutes(2); proxima = seg + 3; string h; using (var s = SHA256.Create()) h = Hex(s.ComputeHash(Encoding.UTF8.GetBytes(codigo))).Substring(0, 40); pag.Di("h:" + h); } }
    else if (m.StartsWith("reloj:", StringComparison.Ordinal)) { reloj1 = m.Substring(6); finReloj = DateTime.Now.AddSeconds(5); if (pag != null) pag.Reloj = DateTime.Now.AddMinutes(2); }
  }
  // Entrar con la cuenta que ya está abierta en el navegador: se abre la página, tú aceptas y el pase vuelve por esta misma PC (127.0.0.1). Sin el secreto de esta app no sirve.
  TcpListener puerta;
  void Entra() {
    try { if (puerta != null) puerta.Stop(); } catch { }
    var b = new byte[20]; using (var r = RandomNumberGenerator.Create()) r.GetBytes(b); string s = Hex(b), h; using (var x = SHA256.Create()) h = Hex(x.ComputeHash(Encoding.UTF8.GetBytes(s))).Substring(0, 40);
    int puertoP; int.TryParse(Environment.GetEnvironmentVariable("ESCUADRA_ENTRA"), out puertoP);   // solo para la prueba automática
    var p = new TcpListener(IPAddress.Loopback, puertoP); try { p.Start(); } catch { return; } puerta = p; int n = ((IPEndPoint)p.LocalEndpoint).Port;
    var hilo = new Thread(() => { string t = ""; DateTime fin = DateTime.Now.AddMinutes(10);
      try {
        while (t == "" && DateTime.Now < fin) {
          if (!p.Pending()) { Thread.Sleep(150); continue; }
          using (var c = p.AcceptTcpClient()) { c.ReceiveTimeout = 4000; c.SendTimeout = 4000; try {
            var g = c.GetStream(); var q = new byte[2048]; int k = g.Read(q, 0, q.Length); var m = Regex.Match(Encoding.ASCII.GetString(q, 0, Math.Max(0, k)), "^GET /\\?t=([0-9a-f]{48}) HTTP"); if (m.Success) t = m.Groups[1].Value;
            var z = Encoding.ASCII.GetBytes("HTTP/1.1 " + (m.Success ? "302 Found\r\nLocation: " + App.Web + "/#app-lista" : "404 Not Found") + "\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); g.Write(z, 0, z.Length); g.Flush();
          } catch { } }
        }
      } catch { } try { p.Stop(); } catch { }
      if (t != "") try { BeginInvoke((Action)(() => { if (pag != null && !pag.IsDisposed) { pag.Di("entra:" + t + ":" + s); pag.Muestra(); } })); } catch { }
    }); hilo.IsBackground = true; hilo.Start(); App.Abre(App.Web + "/#entra=" + n + "." + h);
  }
  bool renovando; int libres; string nueva = "";
  // Con tu permiso baja la versión nueva y va diciendo cuánto lleva. No se cambia hasta que pulsas Reiniciar.
  public void Actualiza(bool sola) {
    if (App.Tienda || renovando) return; if (nueva != "" && File.Exists(nueva)) { Dile("listo"); if (sola) Reinicia(); return; }
    renovando = true; ThreadPool.QueueUserWorkItem(delegate { string f = null, por = ""; try { f = App.Renueva(p => { try { BeginInvoke((Action)(() => Dile(p.ToString()))); } catch { } }); } catch (Exception x) { por = x.Message; }
      if (f == null) try { File.AppendAllText(Path.Combine(App.Dir, "actualiza.txt"), DateTime.Now + " " + por + "\r\n"); } catch { }
      try { BeginInvoke((Action)(() => { renovando = false; if (f == null) { Dile("no"); return; } nueva = f; Dile("listo"); if (sola) Reinicia(); })); } catch { } });
  }
  void Dile(string m) { if (pag != null && !pag.IsDisposed) pag.Di("act:" + m); }
  // Abre la versión nueva: ella cierra esta, ocupa su sitio y se queda abierta.
  void Reinicia() { if (nueva == "" || !File.Exists(nueva)) { nueva = ""; Dile("no"); return; } try { Process.Start(new ProcessStartInfo(nueva) { UseShellExecute = false }); } catch { Dile("no"); } }
  protected override void OnFormClosing(FormClosingEventArgs e) { if (!salir && e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; Hide(); } else icono.Visible = false; base.OnFormClosing(e); }
  void Globo(string t, string b, string u) { destino = u; icono.ShowBalloonTip(8000, t, string.IsNullOrEmpty(b) ? " " : b, ToolTipIcon.None); }

  static string Hex(byte[] b) { return BitConverter.ToString(b).Replace("-", "").ToLowerInvariant(); }
  // Los carteles salen dentro de la página, con el estilo de la app (carteles.js). Si la página no abre, queda la ventana de respaldo.
  string modal = ""; int modalVan; Action modalPlan; readonly System.Windows.Forms.Timer modalReloj = new System.Windows.Forms.Timer { Interval = 400 };
  void Modal(string m, Action plan) { Muestra(); modal = m; modalVan = 0; modalPlan = plan; modalReloj.Stop(); modalReloj.Start(); }
  void Empuja() {
    if (modal == "") { modalReloj.Stop(); return; } if (++modalVan > 40) { modal = ""; modalReloj.Stop(); modalPlan(); return; }
    if (pag != null && !pag.IsDisposed) pag.Di(modal);
  }
  string Estado() {
    var d = new Dictionary<string, object>(); foreach (string k in new[] { "sobre", "avisa" }) d[k] = App.Lee(k, "1") == "1" ? 1 : 0; d["graba"] = App.Lee("graba", "0") == "1" ? 1 : 0; d["ven"] = Grabadora.Ven ? 1 : 0; d["cal"] = App.Lee("cal", "0") == "1" ? 1 : 0; d["elige"] = Elige.Activo ? 1 : 0; d["son"] = Grabadora.Son ? 1 : 0; d["esqh"] = Capa.Num("esqh", 3, 0, 3); d["nuevo"] = App.Lee("nuevo", "0") == "1" ? 1 : 0; d["inicio"] = Seguro(() => App.Arranque) ? 1 : 0;
    d["esquina"] = Capa.Num("esquina", 1, 0, 3); d["tam"] = Capa.Num("tam", 0, 0, 2); d["ver"] = Capa.Num("ver", 65, 20, 100); d["cuenta"] = App.Llave != "" ? 1 : 0; d["estado"] = estado.Text; return new JavaScriptSerializer().Serialize(d);
  }
  // Un ajuste cambiado en el cartel. Solo se aceptan estos nombres y valores.
  Elige el; Grabadora gr; void Clips() { if (pag != null && !pag.IsDisposed) pag.Di("clips:" + Grabadora.Lista()); }
  void Guardado(string n, string c) { Clips(); new Tostada(c == "as" ? T("Pelea de support", "Support fight") : c == "mf" ? T("Clip para reírse", "A clip to laugh at") : c == "5" ? "Rampage" : c == "4" ? "Ultra kill" : T("Triple baja", "Triple kill"), "La Escuadra", T("Tu jugada quedó grabada. Pulsa para verla.", "Your play was recorded. Press to watch it."), "", delegate { Ve("#clips"); }).Sale(); }
  void Cambia(string k, int v) {
    if (k == "graba") { if (v > 1) return; App.Pon("graba", v.ToString()); gr.Pon(Grabadora.Oir); Clips(); return; }
    if (k == "son") { if (v > 1) return; App.Pon("son", v.ToString()); if (v == 0) gr.Calla(); return; }
    if (k == "elige") { if (v > 1) return; App.Pon("elige", v.ToString()); gr.Pon(Grabadora.Oir); return; }
    if (k == "esqh") { if (v > 3) return; App.Pon("esqh", v.ToString()); el.Muestra(); return; }
    if (k == "rol") { if (v > 5) return; App.Pon("rol", v.ToString()); return; }
    if (k == "cal") { if (v > 1) return; App.Pon("cal", v.ToString()); return; }
    if (k == "ven") { if (v > 1) return; App.Pon("ven", v.ToString()); if (v == 1) { gr.Pon(true); gr.Emite(); } else { gr.Cierra(); gr.Pon(Grabadora.Oir); } Clips(); return; }
    if (k == "inicio") { try { App.Arranque = v == 1; } catch { } return; }
    if (k == "ver" ? v < 20 || v > 100 : v > (k == "esquina" ? 3 : k == "tam" ? 2 : 1)) return; App.Pon(k, v.ToString()); if (k != "avisa") Prueba();
  }
  void Dota() {
    bool si = App.PonDota(); if (si) try { Clipboard.SetText("-gamestateintegration"); } catch { }
    string q = si ? "ok" : App.Llave == "" ? "sin" : "no"; Modal("dota:" + q, delegate { new Tostada("Dota 2", "La Escuadra", si ? T("En Steam, propiedades de Dota 2, opciones de lanzamiento: -gamestateintegration", "In Steam, Dota 2 properties, launch options: -gamestateintegration") : q == "sin" ? T("Primero entra con Steam en la app.", "Sign in with Steam in the app first.") : T("No encontré Dota 2 en esta PC.", "Dota 2 was not found on this PC."), "", delegate { Muestra(); }).Sale(); });
  }

  void Tic() {
    seg++; if (codigo != "" && DateTime.Now > finCodigo) { codigo = ""; Pinta(null); }
    bool d = Seguro(() => capa.DotaDelante()); if (d && !dotaDelante && proxima > seg + 12) proxima = seg; dotaDelante = d; Tostada.Pendientes(); if (espera && seg % 5 == 0 && !Seguro(Capa.HayDota)) { espera = false; proxima = seg; }
    Capas(); el.Tic(gr, dotaDelante);
    if (seg >= proxima && !pidiendo && (codigo != "" || App.Llave != "")) { pidiendo = true; string co = codigo, ll = App.Llave; int n = ult; ThreadPool.QueueUserWorkItem(delegate { string r = null; int mal = 0; try { r = co != "" ? App.Pide("/api/app", "X-Codigo", co) : App.Pide("/api/app?n=" + n + (App.En ? "&en=1" : ""), "X-Llave", ll); } catch (WebException e) { var h = e.Response as HttpWebResponse; mal = h == null ? 1 : (int)h.StatusCode; } catch { mal = 1; } try { BeginInvoke((Action)(() => Llega(co != "", r, mal))); } catch { } }); }
  }
  void Capas() {
    bool muestra = DateTime.Now < finPrueba, ver = dotaDelante || Environment.GetEnvironmentVariable("ESCUADRA_CAPA") == "1"; var l = new List<string[]>(); int n = Capa.Num("tam", 0, 0, 2) == 0 ? 1 : 2;
    if (DateTime.Now < finReloj && reloj1 != "") { l.Add(new[] { "2", reloj1 }); n++; }
    if (DateTime.Now < finSueltos) l.AddRange(sueltos);
    if (App.Lee("nuevo", "0") != "1" || DateTime.Now < finNuevo) { int k = seg / 8, c = Math.Min(n - l.Count, datos.Count); for (int i = 0; i < c; i++) l.Add(datos[(k + i) % datos.Count]); }
    if (muestra && l.Count == 0) l.Add(new[] { "0", T("Así se verán encima de Dota 2", "This is how they look over Dota 2") });
    capa.Pon(l, muestra || ver && App.Lee("sobre", "1") == "1" && App.Llave != "");
  }
  static string S(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) && v != null ? Convert.ToString(v, CultureInfo.InvariantCulture) : ""; }
  static int N(Dictionary<string, object> d, string k) { int n; return int.TryParse(S(d, k), out n) ? n : 0; }
  void Llega(bool par, string r, int mal) {
    pidiendo = false; Dictionary<string, object> d = null; try { if (r != null) d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(r); } catch { }
    if (d == null) { if (mal == 403 && !par) { App.Llave = ""; datos.Clear(); Pinta(null); return; } fallos = Math.Min(fallos + 1, 6); proxima = seg + 15 * fallos * fallos; if (!par && fallos > 1) estado.Text = T("Sin conexión con miescuadra.com. Sigo intentando.", "No connection to miescuadra.com. Still trying."); return; }
    fallos = 0;
    if (par) { string t = S(d, "token"); if (t == "") { proxima = seg + 3; return; } codigo = ""; App.Llave = t; App.Pon("cuenta", cuenta); ult = -1; proxima = seg; if (App.PonDota() && App.Lee("dichoDota", "") == "") { App.Pon("dichoDota", "1"); Dota(); } return; }
    // Con Dota cerrado basta con mirar cada pocos minutos.
    proxima = seg + Math.Max(10, dotaDelante ? Math.Min(300, N(d, "cada")) : N(d, "cada")); datos.Clear(); object o;
    if (d.TryGetValue("l", out o)) foreach (object x in (System.Collections.IEnumerable)o) { var y = (System.Collections.ArrayList)x; datos.Add(new[] { Convert.ToString(y[0]), Convert.ToString(y[1]) }); }
    var fi = new StringBuilder(); foreach (var x in datos) fi.Append(x[1]).Append('\n'); if (fi.ToString() != firma) { firma = fi.ToString(); finNuevo = DateTime.Now.AddSeconds(16); }
    var nuevos = new List<string[]>(); if (d.TryGetValue("av", out o)) foreach (object x in (System.Collections.IEnumerable)o) { var y = (System.Collections.ArrayList)x; nuevos.Add(new[] { Convert.ToString(y[0]), Convert.ToString(y[1]), Convert.ToString(y[2]) }); }
    ult = N(d, "ult"); Pinta(d);
    if (nuevos.Count > 0 && App.Lee("avisa", "1") == "1") { if (dotaDelante) { sueltos.Clear(); foreach (var x in nuevos) sueltos.Add(new[] { "2", x[0] + "\n" + x[1] }); finSueltos = DateTime.Now.AddSeconds(14); } else foreach (var x in nuevos) Aviso(x); } if (otra) { otra = false; proxima = seg + 1; }
    // Con Dota abierto no se avisa de una versión nueva: se dice al cerrarlo.
    if (N(d, "ver") > App.VERSION && version != S(d, "ver")) if (Seguro(Capa.HayDota)) { if (!espera) capa.Anota("version nueva en espera, Dota abierto"); espera = true; } else { espera = false; version = S(d, "ver"); new Tostada(T("Hay una actualización", "Update available"), "La Escuadra", T("Pulsa aquí para descargarla dentro de la app.", "Press here to download it inside the app."), "", delegate { Muestra(); }).Sale(); }
  }
  void Pinta(Dictionary<string, object> d) {
    bool si = App.Llave != ""; conecta.Visible = !si; dota.Visible = si;
    if (!si) { estado.Text = T("Entra con Steam en la app para recibir avisos y ver tus puestos mientras juegas.", "Sign in with Steam in the app to get notices and see your rank while you play."); return; } if (d == null) { estado.Text = T("Conectando…", "Connecting…"); return; }
    int p = N(d, "puesto"); libres = N(d, "libres"); if (pag != null && !pag.IsDisposed) pag.Quedan(libres); estado.Text = S(d, "nombre") + (p > 0 ? T(". Puesto ", ". Place ") + p + T(" de ", " of ") + N(d, "de") : T(". Aún sin puesto", ". Not ranked yet")) + ". " + (N(d, "juega") == 1 ? T("En partida.", "In a match.") : N(d, "dota") == 1 ? T("Dota conectado.", "Dota connected.") : T("Dota sin conectar.", "Dota not connected."));
  }
}
