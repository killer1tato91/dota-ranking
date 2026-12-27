// Lee la repetición de una partida: por dónde anduvo cada héroe, quién mató a quién, qué habilidad usó, y cómo es el terreno.
import skadistats.clarity.event.Insert; import skadistats.clarity.io.Util; import skadistats.clarity.model.*; import skadistats.clarity.processor.entities.*; import skadistats.clarity.processor.gameevents.OnCombatLogEntry; import skadistats.clarity.processor.reader.OnTickEnd; import skadistats.clarity.processor.runner.*; import skadistats.clarity.source.MappedFileSource;
import java.io.*; import java.util.*; import java.util.zip.GZIPOutputStream;
@UsesEntities
public class Repe {
  @Insert private Entities ents; @Insert private Context ctx;
  static final int N = 512; final long[] z = new long[N * N]; final int[] nz = new int[N * N], he = new int[N * N], cr = new int[N * N];
  int aT = 0; double aS = -1, cero = -1; final List<String> fijo = new ArrayList<>(), ev = new ArrayList<>(); final Set<String> visto = new HashSet<>(), neu = new HashSet<>(), clases = new TreeSet<>();
  final Entity[] H = new Entity[10]; final int[] hid = new int[10]; final List<int[]> S = new ArrayList<>(); final List<Object[]> M = new ArrayList<>();
  static <T> T p(Entity e, String k) { return e.hasProperty(k) ? e.getProperty(k) : null; }
  static double n(Object o) { return o instanceof Number ? ((Number) o).doubleValue() : 0; }
  static double[] pos(Entity e) { Object c = p(e, "CBodyComponent.m_cellX"); if (c == null) return null; String b = "CBodyComponent."; return new double[]{n(c) + n(p(e, b + "m_vecX")) / 128, n(p(e, b + "m_cellY")) + n(p(e, b + "m_vecY")) / 128, (n(p(e, b + "m_cellZ")) - 128) * 128 + n(p(e, b + "m_vecZ"))}; }
  double ahora() { return aS < 0 ? -1 : aS + (ctx.getTick() - aT) / 30.0; }
  static String limpio(String s) { return s == null ? "" : s.replace("npc_dota_", "").replaceAll("[^a-zA-Z0-9_]", ""); }
  @OnCombatLogEntry public void c(CombatLogEntry e) {
    aS = e.getTimestamp(); aT = ctx.getTick(); String t = String.valueOf(e.getType()).replace("DOTA_COMBATLOG_", ""); if (t.equals("GAME_STATE") && e.getValue() == 5) cero = aS; String a = limpio(e.getAttackerName()), b = limpio(e.getTargetName()), i = limpio(e.getInflictorName());
    boolean ha = a.startsWith("hero_"), hb = b.startsWith("hero_");
    if (t.equals("DEATH") && hb && !e.isTargetIllusion()) { ev.add("[\"m\"," + r(aS) + ",\"" + a + "\",\"" + b + "\",\"" + i + "\"]"); M.add(new Object[]{aS, a}); } else if ((t.equals("ABILITY") || t.equals("ITEM")) && ha) ev.add("[\"" + (t.equals("ITEM") ? "o" : "h") + "\"," + r(aS) + ",\"" + a + "\",\"" + b + "\",\"" + i + "\"]"); else if (t.equals("DAMAGE") && ha && hb && e.getValue() > 0) ev.add("[\"d\"," + r(aS) + ",\"" + a + "\",\"" + b + "\"," + e.getValue() + "]"); else if (t.equals("TEAM_BUILDING_KILL")) ev.add("[\"t\"," + r(aS) + ",\"" + a + "\",\"" + b + "\",\"\"]");
  }
  static String r(double v) { return String.format(Locale.ROOT, "%.2f", v); }
  @OnTickEnd public void f(boolean s) {
    int t = ctx.getTick(); if (t % 3 != 0 || aS < 0) return;
    if (t % 90 == 0) { Entity pr = ents.stream().filter(Entities.byDtName("CDOTA_PlayerResource")).findFirst().orElse(null); if (pr != null) for (int i = 0; i < 10; i++) { String k = "m_vecPlayerTeamData." + Util.arrayIdxToString(i); Object h = p(pr, k + ".m_hSelectedHero"); if (h != null) H[i] = ents.getByHandle(((Number) h).intValue()); hid[i] = (int) n(p(pr, k + ".m_nSelectedHeroID")); } }
    for (int i = 0; i < 10; i++) if (H[i] != null) { double[] q = pos(H[i]); if (q == null) continue; S.add(new int[]{(int) Math.round(ahora() * 100), i, (int) Math.round(q[0] * 100), (int) Math.round(q[1] * 100), (int) n(p(H[i], "m_iHealth")), (int) n(p(H[i], "m_iMaxHealth")), (int) n(p(H[i], "m_lifeState"))}); suma(q, he); }
    if (t % 15 == 0) { Iterator<Entity> it = ents.stream().iterator(); while (it.hasNext()) { Entity e = it.next(); String c = e.getDtClass().getDtName(); if (!c.startsWith("CDOTA")) continue;
      if (c.equals("CDOTA_BaseNPC_Creep_Lane")) { double[] q = pos(e); if (q != null) suma(q, cr); }
      else if (c.equals("CDOTA_BaseNPC_Creep_Neutral")) { double[] q = pos(e); if (q != null) { suma(q, null); neu.add(Math.round(q[0]) + "," + Math.round(q[1])); } }
      else if (visto.add(c + e.getIndex())) { clases.add(c); double[] q = pos(e); if (q != null && c.matches(".*(Tower|Barrack|Fort|Fountain|Healer|Watch|Outpost|Roshan|Rune|Miniboss|Lantern|Portal|Gate|Building|Filler|Shop|Lotus|Effigy|Tree|Unit_Twin).*")) fijo.add("[\"" + c + "\"," + r(q[0]) + "," + r(q[1]) + "," + r(q[2]) + "," + (int) n(p(e, "m_iTeamNum")) + "," + r(ahora()) + "]"); } } }
  }
  void suma(double[] q, int[] g) { int x = (int) ((q[0] - 64) * 4), y = (int) ((q[1] - 64) * 4); if (x < 0 || y < 0 || x >= N || y >= N) return; int k = y * N + x; z[k] += Math.round(q[2]); nz[k]++; if (g != null) g[k]++; }
  public static void main(String[] a) throws Exception {
    Repe o = new Repe(); try (MappedFileSource s = new MappedFileSource(a[0])) { new SimpleRunner(s).runWith(o); }
    double c = Math.max(0, o.cero); List<double[]> v = new ArrayList<>(); for (int i = 2; i < a.length - 1; i++) { double t = Double.parseDouble(a[i]) + c; v.add(new double[]{t - 30, t + 10}); }
    Map<String, List<Double>> k = new HashMap<>(); for (Object[] m : o.M) k.computeIfAbsent((String) m[1], x -> new ArrayList<>()).add((Double) m[0]); for (var e : k.entrySet()) { var l = e.getValue(); if (!e.getKey().startsWith("hero_")) continue; int i = 0; while (i < l.size()) { int j = i; while (j + 1 < l.size() && l.get(j + 1) - l.get(j) <= 18.5) j++; if (j - i >= 2) v.add(new double[]{l.get(i) - 9, l.get(j) + 5}); i = j + 1; } }
    StringBuilder b = new StringBuilder("{\"cero\":" + r(c) + ",\"heroes\":" + Arrays.toString(o.hid) + ",\"nombres\":["); for (int i = 0; i < 10; i++) b.append(i > 0 ? "," : "").append("\"").append(o.H[i] == null ? "" : o.H[i].getDtClass().getDtName()).append("\""); b.append("],\"clases\":["); int q = 0; for (String x : o.clases) b.append(q++ > 0 ? "," : "").append("\"" + x + "\""); b.append("],\"fijo\":[" + String.join(",", o.fijo) + "],\"neutrales\":["); q = 0; for (String x : o.neu) b.append(q++ > 0 ? "," : "").append("[" + x + "]");
    b.append("],\"muertes\":["); q = 0; for (String x : o.ev) if (x.startsWith("[\"m\"") || x.startsWith("[\"t\"")) b.append(q++ > 0 ? "," : "").append(x); b.append("],\"momentos\":["); q = 0;
    for (double[] w : v) { b.append(q++ > 0 ? ",\n" : "").append("{\"de\":" + r(w[0] - c) + ",\"a\":" + r(w[1] - c) + ",\"s\":["); int n = 0; for (int[] x : o.S) if (x[0] >= w[0] * 100 && x[0] <= w[1] * 100) b.append(n++ > 0 ? "," : "").append("[" + (int) (x[0] - c * 100) + "," + x[1] + "," + x[2] + "," + x[3] + "," + x[4] + "," + x[5] + "," + x[6] + "]"); b.append("],\"e\":["); n = 0; for (String x : o.ev) { double t = Double.parseDouble(x.split(",")[1]); if (t >= w[0] && t <= w[1]) b.append(n++ > 0 ? "," : "").append(x); } b.append("]}"); }
    b.append("]}"); try (Writer w = new OutputStreamWriter(new GZIPOutputStream(new FileOutputStream(a[1] + ".json.gz")), "UTF-8")) { w.write(b.toString()); }
    try (DataOutputStream w = new DataOutputStream(new BufferedOutputStream(new GZIPOutputStream(new FileOutputStream(a[1] + ".bin.gz"))))) { for (int i = 0; i < N * N; i++) { w.writeShort(o.nz[i] == 0 ? -32768 : (int) (o.z[i] / o.nz[i])); w.writeShort(Math.min(32767, o.nz[i])); w.writeShort(Math.min(32767, o.he[i])); w.writeShort(Math.min(32767, o.cr[i])); } }
    System.out.println("listo " + a[1] + " cero " + c + " muestras " + o.S.size() + " eventos " + o.ev.size() + " momentos " + v.size() + " fijo " + o.fijo.size());
  }
}
