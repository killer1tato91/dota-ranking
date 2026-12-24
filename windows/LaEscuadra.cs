// App de Windows de La Escuadra (miescuadra.com). Arranca con Windows, avisa y enseña tarjetas encima de Dota 2.
// Es una ventana aparte: no entra en el juego ni lee su memoria. Los datos llegan de miescuadra.com y del aviso oficial de Dota (Game State Integration).
// La compila GitHub con el compilador que trae Windows (ver .github/workflows/app.yml). No necesita instalar nada más.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;
[assembly: AssemblyTitle("La Escuadra")] [assembly: AssemblyProduct("La Escuadra")] [assembly: AssemblyVersion("1.0.0.0")]

static class App {
  public const int VERSION = 1;
  public static string Web = "https://miescuadra.com", Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "LaEscuadra");
  public static bool En = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "es";
  public static string T(string es, string en) { return En ? en : es; }
  public static readonly Color Fondo = Color.FromArgb(26, 16, 36), Panel = Color.FromArgb(42, 28, 54), Oro = Color.FromArgb(243, 184, 63), Verde = Color.FromArgb(143, 214, 180), Rojo = Color.FromArgb(255, 157, 128), Letra = Color.FromArgb(245, 236, 248), Suave = Color.FromArgb(185, 169, 196);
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
  public static void Abre(string u) { try { Process.Start(new ProcessStartInfo(u) { UseShellExecute = true }); } catch { } }
  const string RUN = @"Software\Microsoft\Windows\CurrentVersion\Run";
  public static bool Arranque {
    get { using (var k = Registry.CurrentUser.OpenSubKey(RUN)) return k != null && k.GetValue("LaEscuadra") != null; }
    set { using (var k = Registry.CurrentUser.CreateSubKey(RUN)) if (value) k.SetValue("LaEscuadra", "\"" + Path.Combine(Dir, "LaEscuadra.exe") + "\" --oculta"); else k.DeleteValue("LaEscuadra", false); }
  }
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
      string t = "\"La Escuadra\"\n{\n \"uri\" \"" + Web + "/api/gsi\"\n \"timeout\" \"5.0\"\n \"buffer\" \"0.5\"\n \"throttle\" \"8.0\"\n \"heartbeat\" \"30.0\"\n \"data\"\n {\n  \"provider\" \"1\"\n  \"map\" \"1\"\n  \"player\" \"1\"\n  \"hero\" \"1\"\n  \"items\" \"1\"\n }\n \"auth\"\n {\n  \"token\" \"" + Llave + "\"\n }\n}\n";
      if (!File.Exists(f) || File.ReadAllText(f) != t) File.WriteAllText(f, t); return true;
    } catch { return false; }
  }
  [STAThread] static void Main(string[] a) {
    ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; bool nueva; string prueba = Environment.GetEnvironmentVariable("ESCUADRA_WEB"); if (!string.IsNullOrEmpty(prueba)) Web = prueba;
    using (var m = new Mutex(true, "LaEscuadra-app", out nueva)) {
      var ev = new EventWaitHandle(false, EventResetMode.AutoReset, "LaEscuadra-abre"); if (!nueva) { ev.Set(); return; }   // ya está abierta: se muestra la que hay
      try { foreach (string l in File.ReadAllLines(Archivo)) { int i = l.IndexOf('='); if (i > 0) cfg[l.Substring(0, i)] = l.Substring(i + 1); } } catch { }
      // Se copia a su carpeta para que borrar la descarga no la rompa.
      try { string yo = Application.ExecutablePath, d = Path.Combine(Dir, "LaEscuadra.exe"); if (!string.Equals(yo, d, StringComparison.OrdinalIgnoreCase)) { Directory.CreateDirectory(Dir); File.Copy(yo, d, true); } } catch { }
      if (Lee("inicio", "") == "") { Pon("inicio", "1"); try { Arranque = true; } catch { } }
      Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
      var v = new Ventana(Array.IndexOf(a, "--oculta") >= 0 && Llave != ""); var h = new Thread(() => { while (true) { ev.WaitOne(); try { v.BeginInvoke((Action)v.Muestra); } catch { } } }); h.IsBackground = true; h.Start();
      Application.Run(v);
    }
  }
}

// Las tarjetas sobre el juego. No se pueden pulsar ni quitan el foco: el ratón pasa a través.
class Capa : Form {
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr d, int x, int y, int w, int a, uint f);
  public List<string[]> L = new List<string[]>(); readonly Font f = new Font("Segoe UI", 11.5f, FontStyle.Bold); IntPtr juego;
  public Capa() { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; BackColor = App.Fondo; Opacity = .9; DoubleBuffered = true; Size = new Size(330, 60); }
  protected override bool ShowWithoutActivation { get { return true; } }
  protected override CreateParams CreateParams { get { var c = base.CreateParams; c.ExStyle |= 0x20 | 0x80 | 0x8 | 0x80000 | 0x8000000; return c; } }
  public static bool HayDota() { var l = Process.GetProcessesByName("dota2"); foreach (var x in l) x.Dispose(); return l.Length > 0; }
  public bool DotaDelante() { try { juego = GetForegroundWindow(); uint p; GetWindowThreadProcessId(juego, out p); using (var x = Process.GetProcessById((int)p)) return x.ProcessName.Equals("dota2", StringComparison.OrdinalIgnoreCase); } catch { return false; } }
  public void Pon(List<string[]> l, bool ver) {
    if (!ver || l.Count == 0) { if (Visible) Hide(); return; }
    L = l; int h = 0; using (var g = CreateGraphics()) foreach (var x in L) h += Alto(g, x[1]) + 6; Rectangle s = (juego != IntPtr.Zero ? Screen.FromHandle(juego) : Screen.PrimaryScreen).Bounds;
    string e = App.Lee("esquina", "1"); int y = e == "2" || e == "3" ? s.Bottom - h - (int)(s.Height * .3) : s.Top + (int)(s.Height * .08), xx = e == "0" || e == "3" ? s.Left + 14 : s.Right - Width - 14;
    Bounds = new Rectangle(xx, y, Width, Math.Max(20, h - 6)); if (!Visible) Show(); try { SetWindowPos(Handle, new IntPtr(-1), 0, 0, 0, 0, 0x13); } catch { } Invalidate();
  }
  int Alto(Graphics g, string t) { return (int)Math.Ceiling(g.MeasureString(t, f, Width - 28).Height) + 14; }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; int y = 0; g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
    foreach (var x in L) { int h = Alto(g, x[1]); using (var b = new SolidBrush(App.Panel)) g.FillRectangle(b, 0, y, Width, h); using (var b = new SolidBrush(x[0] == "2" ? App.Oro : x[0] == "1" ? App.Rojo : App.Verde)) g.FillRectangle(b, 0, y, 4, h); using (var b = new SolidBrush(App.Letra)) g.DrawString(x[1], f, b, new RectangleF(14, y + 7, Width - 28, h)); y += h + 6; }
  }
}

class Ventana : Form {
  readonly NotifyIcon icono = new NotifyIcon(); readonly Capa capa = new Capa(); readonly System.Windows.Forms.Timer reloj = new System.Windows.Forms.Timer { Interval = 1000 };
  readonly Label estado, lineas; readonly Button conecta, web, dota; readonly CheckBox inicio; readonly ComboBox esquina;
  bool oculta, salir, pidiendo; int seg, proxima, ult = -1, fallos; string codigo = "", destino = "", version = ""; DateTime finCodigo; List<string[]> datos = new List<string[]>(), sueltos = new List<string[]>(); DateTime finSueltos; bool dotaDelante;
  static string T(string a, string b) { return App.T(a, b); }
  public Ventana(bool oc) {
    oculta = oc; Text = "La Escuadra"; AutoScaleMode = AutoScaleMode.Dpi; ClientSize = new Size(460, 590); FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen; BackColor = App.Fondo; ForeColor = App.Letra; Font = new Font("Segoe UI", 10.5f);
    try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { Icon = SystemIcons.Application; }
    Pon(new Label { Font = new Font("Georgia", 20, FontStyle.Bold), ForeColor = App.Oro, Text = "La Escuadra" }, 20, 14, 420, 40); estado = Pon(new Label(), 20, 56, 420, 46);
    conecta = Boton(T("Conectar con mi cuenta", "Connect my account"), 20, 106, 420, true); conecta.Click += delegate { Conecta(); };
    lineas = Pon(new Label { BackColor = App.Panel, Padding = new Padding(12) }, 20, 106, 420, 200);
    web = Boton(T("Elegir contratos", "Choose contracts"), 20, 316, 205, true); web.Click += delegate { App.Abre(App.Web + "/#retos"); };
    dota = Boton(T("Conectar Dota 2", "Connect Dota 2"), 235, 316, 205, false); dota.Click += delegate { Dota(); };
    Caja(T("Mostrar tarjetas encima de Dota 2", "Show cards over Dota 2"), 366, "sobre"); Caja(T("Avisarme de noticias, misiones y torneos", "Notify me about news, missions and tournaments"), 396, "avisa"); inicio = Caja(T("Iniciar con Windows", "Start with Windows"), 426, null);
    inicio.Checked = Seguro(() => App.Arranque); inicio.CheckedChanged += delegate { try { App.Arranque = inicio.Checked; } catch { } };
    Pon(new Label { Text = T("Esquina de las tarjetas", "Card corner") }, 20, 462, 190, 26); esquina = Pon(new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList }, 215, 459, 225, 28);
    esquina.Items.AddRange(new object[] { T("Arriba a la izquierda", "Top left"), T("Arriba a la derecha", "Top right"), T("Abajo a la derecha", "Bottom right"), T("Abajo a la izquierda", "Bottom left") }); int n; esquina.SelectedIndex = int.TryParse(App.Lee("esquina", "1"), out n) && n >= 0 && n < 4 ? n : 1; esquina.SelectedIndexChanged += delegate { App.Pon("esquina", esquina.SelectedIndex.ToString()); };
    Pon(new Label { ForeColor = App.Suave, Font = new Font("Segoe UI", 9.5f), Text = T("En Dota usa el modo «Ventana sin bordes» para ver las tarjetas. Al cerrar esta ventana la app sigue junto al reloj de Windows.", "Use borderless window mode in Dota to see the cards. Closing this window keeps the app next to the Windows clock.") }, 20, 500, 420, 80);
    var m = new ContextMenuStrip(); m.Items.Add(T("Abrir", "Open"), null, delegate { Muestra(); }); m.Items.Add(T("Ir a miescuadra.com", "Go to miescuadra.com"), null, delegate { App.Abre(App.Web); }); m.Items.Add(T("Desconectar mi cuenta", "Disconnect my account"), null, delegate { App.Llave = ""; datos.Clear(); ult = -1; Pinta(null); Muestra(); }); m.Items.Add(T("Salir", "Exit"), null, delegate { salir = true; Close(); });
    icono.Icon = Icon; icono.Text = "La Escuadra"; icono.ContextMenuStrip = m; icono.Visible = true; icono.DoubleClick += delegate { Muestra(); }; icono.BalloonTipClicked += delegate { App.Abre(destino == "" ? App.Web : destino); };
    var _ = Handle; Pinta(null); reloj.Tick += delegate { Tic(); }; reloj.Start(); if (App.Llave != "") App.PonDota();
  }
  static bool Seguro(Func<bool> f) { try { return f(); } catch { return false; } }
  X Pon<X>(X c, int x, int y, int w, int h) where X : Control { c.SetBounds(x, y, w, h); Controls.Add(c); return c; }
  Button Boton(string t, int x, int y, int w, bool oro) { var b = Pon(new Button { Text = t, FlatStyle = FlatStyle.Flat, BackColor = oro ? App.Oro : App.Panel, ForeColor = oro ? App.Fondo : App.Letra, Font = new Font("Segoe UI", 10.5f, FontStyle.Bold), Cursor = Cursors.Hand }, x, y, w, 38); b.FlatAppearance.BorderSize = 0; return b; }
  CheckBox Caja(string t, int y, string k) { var c = Pon(new CheckBox { Text = t }, 20, y, 420, 28); if (k != null) { c.Checked = App.Lee(k, "1") == "1"; c.CheckedChanged += delegate { App.Pon(k, c.Checked ? "1" : "0"); }; } return c; }
  protected override void SetVisibleCore(bool v) { if (oculta) { v = false; oculta = false; } base.SetVisibleCore(v); }
  public void Muestra() { oculta = false; Show(); WindowState = FormWindowState.Normal; Activate(); proxima = seg; }
  protected override void OnFormClosing(FormClosingEventArgs e) { if (!salir && e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; Hide(); if (App.Lee("dicho", "") == "") { App.Pon("dicho", "1"); Globo(T("Sigo aquí", "Still here"), T("La Escuadra queda junto al reloj para avisarte.", "La Escuadra stays next to the clock to notify you."), ""); } } else icono.Visible = false; base.OnFormClosing(e); }
  void Globo(string t, string b, string u) { destino = u; icono.ShowBalloonTip(8000, t, string.IsNullOrEmpty(b) ? " " : b, ToolTipIcon.None); }

  void Conecta() {
    var b = new byte[20]; using (var r = RandomNumberGenerator.Create()) r.GetBytes(b); codigo = Hex(b); finCodigo = DateTime.Now.AddMinutes(10); string h; using (var s = SHA256.Create()) h = Hex(s.ComputeHash(Encoding.UTF8.GetBytes(codigo))).Substring(0, 40);
    estado.Text = T("Se abrió miescuadra.com. Comprueba que el código sea ", "miescuadra.com opened. Check that the code is ") + h.Substring(0, 6).ToUpperInvariant() + T(" y pulsa Conectar.", " and press Connect."); proxima = seg + 3; App.Abre(App.Web + "/#app=" + h);
  }
  static string Hex(byte[] b) { return BitConverter.ToString(b).Replace("-", "").ToLowerInvariant(); }
  void Dota() {
    if (App.PonDota()) { try { Clipboard.SetText("-gamestateintegration"); } catch { }
      MessageBox.Show(T("Listo, el archivo ya está en la carpeta de Dota.\n\nFalta un paso, una sola vez: en Steam, clic derecho en Dota 2, Propiedades. En Opciones de lanzamiento pega esto (ya está copiado):\n\n-gamestateintegration\n\nDespués cierra Dota y ábrelo de nuevo.", "Done, the file is in the Dota folder.\n\nOne step left, only once: in Steam, right-click Dota 2, Properties. In Launch options paste this (already copied):\n\n-gamestateintegration\n\nThen close Dota and open it again."), "La Escuadra"); }
    else MessageBox.Show(App.Llave == "" ? T("Primero conecta tu cuenta.", "Connect your account first.") : T("No encontré Dota 2 en esta PC. Instálalo o abre Steam una vez y prueba de nuevo.", "Dota 2 was not found on this PC. Install it or open Steam once and try again."), "La Escuadra");
  }

  void Tic() {
    seg++; if (codigo != "" && DateTime.Now > finCodigo) { codigo = ""; Pinta(null); }
    bool d = Seguro(() => capa.DotaDelante()); if (d && !dotaDelante && proxima > seg + 12) proxima = seg; dotaDelante = d;
    var l = new List<string[]>(); if (DateTime.Now < finSueltos) l.AddRange(sueltos); if (l.Count < 2 && datos.Count > 0) { int k = seg / 8, c = Math.Min(2 - l.Count, datos.Count); for (int i = 0; i < c; i++) l.Add(datos[(k + i) % datos.Count]); }
    capa.Pon(l, (d || Environment.GetEnvironmentVariable("ESCUADRA_CAPA") == "1") && App.Lee("sobre", "1") == "1" && App.Llave != "");
    if (seg >= proxima && !pidiendo && (codigo != "" || App.Llave != "")) { pidiendo = true; string co = codigo, ll = App.Llave; int n = ult; ThreadPool.QueueUserWorkItem(delegate { string r = null; int mal = 0; try { r = co != "" ? App.Pide("/api/app", "X-Codigo", co) : App.Pide("/api/app?n=" + n + (App.En ? "&en=1" : ""), "X-Llave", ll); } catch (WebException e) { var h = e.Response as HttpWebResponse; mal = h == null ? 1 : (int)h.StatusCode; } catch { mal = 1; } try { BeginInvoke((Action)(() => Llega(co != "", r, mal))); } catch { } }); }
  }
  static string S(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) && v != null ? Convert.ToString(v, CultureInfo.InvariantCulture) : ""; }
  static int N(Dictionary<string, object> d, string k) { int n; return int.TryParse(S(d, k), out n) ? n : 0; }
  void Llega(bool par, string r, int mal) {
    pidiendo = false; Dictionary<string, object> d = null; try { if (r != null) d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(r); } catch { }
    if (d == null) { if (mal == 403 && !par) { App.Llave = ""; datos.Clear(); Pinta(null); return; } fallos = Math.Min(fallos + 1, 6); proxima = seg + 15 * fallos * fallos; if (!par && fallos > 1) estado.Text = T("Sin conexión con miescuadra.com. Sigo intentando.", "No connection to miescuadra.com. Still trying."); return; }
    fallos = 0;
    if (par) { string t = S(d, "token"); if (t == "") { proxima = seg + 3; return; } codigo = ""; App.Llave = t; ult = -1; proxima = seg; bool ok = App.PonDota(); Muestra(); if (ok) Dota(); return; }
    // Con Dota cerrado basta con mirar cada pocos minutos.
    proxima = seg + Math.Max(10, dotaDelante ? Math.Min(30, N(d, "cada")) : N(d, "cada")); datos.Clear(); object o;
    if (d.TryGetValue("l", out o)) foreach (object x in (System.Collections.IEnumerable)o) { var y = (System.Collections.ArrayList)x; datos.Add(new[] { Convert.ToString(y[0]), Convert.ToString(y[1]) }); }
    var nuevos = new List<string[]>(); if (d.TryGetValue("av", out o)) foreach (object x in (System.Collections.IEnumerable)o) { var y = (System.Collections.ArrayList)x; nuevos.Add(new[] { Convert.ToString(y[0]), Convert.ToString(y[1]), Convert.ToString(y[2]) }); }
    ult = N(d, "ult"); Pinta(d);
    if (nuevos.Count > 0 && App.Lee("avisa", "1") == "1") { var u = nuevos[nuevos.Count - 1]; if (dotaDelante) { sueltos.Clear(); foreach (var x in nuevos) sueltos.Add(new[] { "2", x[0] + "\n" + x[1] }); finSueltos = DateTime.Now.AddSeconds(14); } else Globo(nuevos.Count > 1 ? T(nuevos.Count + " avisos. ", nuevos.Count + " notices. ") + u[0] : u[0], u[1], App.Web + "/#" + (Regex.IsMatch(u[2], "^\\w{1,20}$") ? u[2] : "")); }
    if (N(d, "ver") > App.VERSION && version != S(d, "ver")) { version = S(d, "ver"); Globo(T("Hay una versión nueva", "New version available"), T("Pulsa para descargarla.", "Click to download it."), "https://github.com/killer1tato91/dota-ranking/releases/latest"); }
  }
  void Pinta(Dictionary<string, object> d) {
    bool si = App.Llave != ""; conecta.Visible = !si; lineas.Visible = web.Visible = dota.Visible = si;
    if (!si) { estado.Text = T("Conecta tu cuenta para recibir avisos y ver tus puestos mientras juegas.", "Connect your account to get notices and see your rank while you play."); return; } if (d == null) { estado.Text = T("Conectando…", "Connecting…"); return; }
    int p = N(d, "puesto"), li = N(d, "libres"); estado.Text = S(d, "nombre") + (p > 0 ? T(". Puesto ", ". Place ") + p + T(" de ", " of ") + N(d, "de") : T(". Aún sin puesto", ". Not ranked yet")) + ". " + (N(d, "juega") == 1 ? T("En partida.", "In a match.") : N(d, "dota") == 1 ? T("Dota conectado.", "Dota connected.") : T("Dota sin conectar.", "Dota not connected."));
    var s = new StringBuilder(); if (li > 0) s.AppendLine(T("Te quedan " + li + " contratos por elegir hoy.", "You have " + li + " contracts to pick today.")).AppendLine(); int c = 0; foreach (var x in datos) if (c++ < 5) s.AppendLine("• " + x[1]); lineas.Text = s.ToString();
  }
}
