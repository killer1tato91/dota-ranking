// Apodos del mazo, cartas de noticias y frases. Para agregar más, pon una línea «español|inglés» en su lista. En cartas y apodos, la tercera parte es el dibujo (carpeta arte).
(() => {
  "use strict";
  const EN = !!window.idioma?.en, L = t => t.trim().split("\n").map(x => { const p = x.trim().split("|"); return {t: EN ? p[1] : p[0], a: p[2] || ""}; }), H = s => { let h = 7; for (const c of String(s)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; return (h ^ h >>> 13) >>> 0; }, di = s => window.idioma?.di?.(s) ?? s;

  // ---------- apodos: según el puesto, o según cómo juega. Cambian cada lunes y no se repiten en la misma lista ----------
  const PUESTO = {
    corona: L(`El mejor|The best|corona
El rey del mazo|The king of the deck|corona
El jefazo|The big boss|monedas
La leyenda|The legend|fenix
El capitán|The captain|ancla
El campeón|The champion|copa
El patrón|The kingpin|cofre
El número uno|The number one|copa
El dueño de la mesa|The one who runs the table|dado
El que manda|The one in charge|campana`),
    espada: L(`El retador|The challenger|espada
El aspirante|The contender|escudo
El heredero|The heir|corona
El cazador|The hunter|diana
El ambicioso|The ambitious one|monedas
El pisatalones|The heel biter|bota
El segundo al mando|The second in command|ancla
El conspirador|The schemer|candado
El que va por la corona|The one after the crown|espada`),
    escudo: L(`El duro|The tough one|escudo
El muro|The wall|escudo
La roca|The rock|volcan
El terco|The stubborn one|ancla
El veterano|The veteran|yelmo
El blindado|The armored one|yelmo
El guerrero|The warrior|martillo
El hueso duro|The hard nut|calavera
El que no suelta|The one who holds on|iman`),
    casco: L(`El relleno|The filler|yelmo
El obrero|The worker|martillo
El suplente|The substitute|campana
El del montón|The regular guy|monedas
El discreto|The quiet one|velas
El todoterreno|The all-rounder|bota
El cumplidor|The reliable one|arena
El promedio|The average one|dado
El callado|The silent one|candado
El que ayuda y nadie ve|The unsung helper|farol`),
    maleta: L(`El turista|The tourist|torre
El pasajero|The passenger|bota
El viajero|The traveler|farol
El explorador|The explorer|farol
El distraído|The distracted one|hongo
El que pasaba por ahí|The passerby|bota
El veraneante|The vacationer|hongo
El curioso|The curious one|ojo
El que vino por la comida|The one here for the food|pocion
El paracaidista|The gatecrasher|bandera`),
    roto: L(`El caído|The fallen|calavera
El náufrago|The castaway|ancla
El mártir|The martyr|velas
El abollado|The dented one|yelmo
El malherido|The wounded one|pocion
El resbaloso|The slippery one|bota
El penúltimo|The second to last|bandera
El que casi|The almost guy|diana
El golpeado|The battered one|escudo`),
    manco: L(`El manco|The feeder|martillo
El saco de boxeo|The punching bag|diana
El colista|The tail-ender|bandera
El oxidado|The rusty one|yelmo
El de los codos|The elbow player|martillo
El monitor apagado|The monitor-off player|torre
El sótano|The basement|pala
El que sostiene la tabla|The one holding up the table|ancla
El cliente de la fuente|The fountain regular|pocion`),
    fantasma: L(`El fantasma|The ghost|orbe
El invisible|The invisible one|orbe
El misterioso|The mysterious one|ojo
El enigma|The enigma|runa
El espía|The spy|candado
El desaparecido|The missing one|farol
El caso sin resolver|The cold case|candado`),
    huevo: L(`El nuevo|The newcomer|pocion
El novato|The rookie|huevo
El recién llegado|The new arrival|bota
La promesa|The prospect|huevo
El aprendiz|The apprentice|runa
El debutante|The debutant|campana
El que está calentando|The one warming up|fenix`)
  };
  const med = (p, k) => p.n ? p.m.reduce((a, m) => a + (m[k] || 0), 0) / p.n : 0, gana = p => p.m?.[0] && won(p.m[0]);
  const JUEGO = [
    [p => gana(p) && p.streak >= 4, L(`El imparable|The unstoppable one|volcan
El encendido|The one on fire|fenix
El de la racha|The streaker of wins|bomba`)],
    [p => !gana(p) && p.streak >= 4, L(`El salado|The jinxed one|calavera
El que no se rinde|The one who never quits|martillo
El de la nube negra|The one under a dark cloud|orbe`)],
    [p => p.deaths >= 10, L(`El imán de kills|The kill magnet|iman
El donante|The donor|cofre
El kamikaze|The kamikaze|bomba
El visitante de la fuente|The fountain visitor|pocion`)],
    [p => p.deaths && p.deaths <= 4.5, L(`El intocable|The untouchable|escudo
El gato de siete vidas|The cat with nine lives|ojo
El escurridizo|The elusive one|orbe`)],
    [p => p.kda >= 5, L(`El cirujano|The surgeon|espada
El fino|The classy one|cristal
El de la puntería|The sharpshooter|diana`)],
    [p => p.gpm >= 580, L(`El banquero|The banker|monedas
El minero|The miner|pala
El millonario|The millionaire|cofre`)],
    [p => p.gpm && p.gpm < 290, L(`El humilde|The humble one|velas
El de los bolsillos vacíos|The one with empty pockets|pala`)],
    [p => med(p, "assists") >= 16, L(`El buen vecino|The good neighbor|farol
El padrino|The godfather|campana
El ángel de la guarda|The guardian angel|fenix`)],
    [p => p.td >= 4500, L(`El demoledor|The demolisher|martillo
El tumbatorres|The tower breaker|bomba`)],
    [p => p.hd >= 28000, L(`El dinamita|The dynamite|bomba
El incendiario|The arsonist|volcan
El artillero|The gunner|diana`)],
    [p => med(p, "hero_healing") >= 5000, L(`El enfermero|The nurse|pocion
El curandero|The healer|hongo`)],
    [p => p.n >= 8 && med(p, "duration") >= 2700, L(`El maratonista|The marathon runner|bota
El de las partidas eternas|The one with endless games|arena`)],
    [p => p.n >= 8 && med(p, "duration") < 1800, L(`El apurado|The one in a hurry|arena
El velocista|The sprinter|bota`)],
    [p => p.n >= days * 4, L(`El viciado|The addict|arena
El que no duerme|The one who never sleeps|farol
El trasnochador|The night owl|torre`)],
    [p => p.n >= 10 && p.heroes?.[0]?.[1].n >= p.n * .5, L(`El fiel|The loyal one|candado
El de un solo héroe|The one-hero player|runa`)],
    [p => p.n >= 14 && p.heroes?.[0]?.[1].n <= p.n * .16, L(`El indeciso|The undecided one|dado
El coleccionista|The collector|cristal`)],
    [p => p.ok && p.wr >= .6, L(`El amuleto|The lucky charm|runa
El de la buena estrella|The one with the lucky star|cristal`)]
  ];
  const sem = () => Math.floor((Date.now() / 864e5 + 3) / 7);
  window.ponApodos = s => {
    const ya = new Set(), w = sem();
    for (const p of s) {
      const h = H(p.id + "a" + w), base = PUESTO[p.badge] || PUESTO.casco, gira = (l, n) => l.map((_, i) => l[(i + n) % l.length]);
      const suyos = p.ok && p.badge !== "corona" ? JUEGO.filter(([f]) => { try { return f(p); } catch (e) { return 0; } }).map(([, l]) => l[h % l.length]) : [];
      const l = suyos.length && h % 5 < 3 ? [...gira(suyos, h % suyos.length), ...gira(base, h % base.length)] : gira(base, h % base.length);
      p.apo = l.find(x => !ya.has(x.t)) || l[0]; ya.add(p.apo.t);
    }
  };

  // ---------- cartas de las noticias: nombre y dibujo. En el carrusel no se repite ni el nombre ni el dibujo mientras alcancen ----------
  const CARTA = {
    cabeza: L(`El Descabezado|The Headless|yelmo
El Imán de Kills|The Kill Magnet|iman
Carne de Cañón|Cannon Fodder|bomba
El Blanco Fácil|The Easy Target|diana
El Donante|The Donor|cofre
La Pantalla Gris|The Gray Screen|lapida
El Cavador|The Digger|pala
La Mano Fría|The Cold Hand|dado
El Testigo Mudo|The Silent Witness|calavera`),
    lapida: L(`La Lápida|The Tombstone|lapida
El Testigo|The Witness|calavera
El Último Suspiro|The Last Breath|velas
La Bandera Blanca|The White Flag|bandera
El Naufragio|The Shipwreck|ancla
La Mala Mano|The Bad Hand|dado
Se Apagó la Luz|Lights Out|farol
La Campanada Final|The Final Bell|campana
El Abismo|The Abyss|abismo
La Montaña Rota|The Broken Mountain|volcan`),
    trofeo: L(`La Corona|The Crown|corona
La Copa|The Cup|copa
El Botín|The Loot|cofre
La Fortuna|The Fortune|monedas
El Fénix|The Phoenix|fenix
Tiro al Centro|Bullseye|diana
La Campanada|The Big Bell|campana
El Elegido|The Chosen One|orbe
La Joya|The Jewel|cristal
La Runa Dorada|The Golden Rune|runa`),
    espada: L(`La Espada Ardiente|The Burning Sword|espada
El Volcán|The Volcano|volcan
Mecha Corta|Short Fuse|bomba
Botas Veloces|Swift Boots|bota
El Martillo|The Hammer|martillo
Alas de Fuego|Wings of Fire|fenix
La Tormenta|The Storm|orbe
La Racha|The Streak|cristal`),
    escudo: L(`El Escudo Roto|The Broken Shield|escudo
El Fondo del Pozo|The Bottom of the Pit|pala
El Peso Muerto|The Dead Weight|ancla
La Rendición|The Surrender|bandera
El Candado|The Padlock|candado
Los Dados en Contra|Loaded Dice|dado
El Agujero Negro|The Black Hole|abismo
La Grieta|The Crack|huevo`),
    fantasma: L(`El Fantasma|The Ghost|orbe
El Secreto|The Secret|candado
La Bruma|The Mist|hongo
El Cofre Cerrado|The Locked Chest|cofre`),
    desvelado: L(`El Desvelado|The Sleepless|torre
El Reloj de Arena|The Hourglass|arena
El Farol|The Lantern|farol
La Vigilia|The Vigil|velas
La Alarma|The Alarm|campana
El Brebaje|The Brew|pocion
La Noche Larga|The Long Night|hongo`),
    busca: L(`Se Busca|Wanted|ojo
El Huevo sin Abrir|The Unhatched Egg|huevo
La Linterna|The Searchlight|farol
La Bota Perdida|The Lost Boot|bota
La Excavación|The Dig|pala
El Paradero|The Whereabouts|candado`),
    tiempo: L(`El Reloj de Arena|The Hourglass|arena
La Eternidad|Eternity|torre
Las Velas Gastadas|The Burnt Candles|velas
El Ancla|The Anchor|ancla`),
    rayo: L(`El Relámpago|The Lightning|orbe
Botas Veloces|Swift Boots|bota
Mecha Corta|Short Fuse|bomba`),
    oro: L(`La Fortuna|The Fortune|monedas
El Botín|The Loot|cofre
La Mina|The Mine|pala`),
    ayuda: L(`El Farol|The Lantern|farol
El Brebaje|The Brew|pocion
El Hongo de la Suerte|The Lucky Mushroom|hongo
La Mano Amiga|The Helping Hand|campana`),
    golpe: L(`El Martillo|The Hammer|martillo
La Dinamita|The Dynamite|bomba
El Volcán|The Volcano|volcan
Tiro al Centro|Bullseye|diana`),
    estreno: L(`El Huevo|The Egg|huevo
La Piedra Nueva|The New Stone|runa
Los Dados|The Dice|dado
El Cristal|The Crystal|cristal`),
    vuelta: L(`El Fénix|The Phoenix|fenix
El Regreso|The Return|bota
La Puerta Abierta|The Open Door|candado
El Despertar|The Awakening|huevo`),
    muro: L(`El Muro|The Wall|escudo
El Intocable|The Untouchable|cristal
El Yelmo|The Helm|yelmo`)
  };
  window.eligeCartas = l => {
    const na = new Set(), ar = new Set();
    return l.map(x => { const c = CARTA[x.tema] || CARTA[x.art] || CARTA.busca, n = H(x.title + (x.m?.match_id || "")) % c.length, g = c.map((_, i) => c[(i + n) % c.length]), y = g.find(q => !na.has(q.t) && !ar.has(q.a)) || g.find(q => !na.has(q.t)) || g[0]; na.add(y.t); ar.add(y.a); return y; });
  };

  // ---------- titulares: {N} jugador, {h} héroe, {k} número, {m} medalla ----------
  const TIT = {
    sube: L(`{N} subió a {m}|{N} climbed to {m}
{N} estrena medalla: {m}|New medal for {N}: {m}
{N} ya es {m}|{N} is now {m}
Abran paso, que {N} llegó a {m}|Make way, {N} reached {m}
{N} se mudó a {m}|{N} moved up to {m}`),
    baja: L(`{N} bajó a {m}|{N} dropped to {m}
{N} ahora vive en {m}|{N} now lives in {m}
{N} se resbaló hasta {m}|{N} slipped down to {m}
{N} volvió a visitar {m}|{N} is back to visit {m}
{N} pagó caro y cayó a {m}|{N} paid the price and fell to {m}`),
    gana: L(`{N} lleva {k} victorias seguidas|{N} is on a {k} win streak
Nadie para a {N}: {k} seguidas|Nobody stops {N}: {k} in a row
{k} de {k} para {N}|{k} out of {k} for {N}
{N} encadenó {k} victorias|{N} strung together {k} wins
Van {k} seguidas y {N} quiere más|{k} in a row and {N} wants more`),
    pierde: L(`{N} lleva {k} derrotas seguidas|{N} is on a {k} losing streak
{N} colecciona derrotas: ya son {k}|{N} collects losses: {k} so far
{k} seguidas en contra de {N}|{k} straight losses for {N}
{N} tropezó {k} veces con la misma piedra|{N} tripped {k} times on the same stone
Mala semana para {N}: {k} derrotas al hilo|Rough patch for {N}: {k} losses in a row`),
    manco: L(`{N} perdió la cabeza {k} veces|{N} lost their head {k} times
A {N} le salió la peor carta|{N} drew the worst card
{N} terminó con {k} muertes|{N} finished with {k} deaths
{N} visitó la fuente {k} veces|{N} visited the fountain {k} times
{N} descansa en paz, {k} veces|{N} rests in peace, {k} times
{N} donó {k} kills al rival|{N} donated {k} kills to the enemy
{k} funerales para {N}|{k} funerals for {N}
{N} y {h} no se entendieron|{N} and {h} did not get along
El rival le agradece a {N}: {k} muertes|The enemy thanks {N}: {k} deaths
{N} vio la pantalla gris {k} veces|{N} saw the gray screen {k} times
{N} murió {k} veces y pidió otra|{N} died {k} times and asked for more
Alguien paró a {N} {k} veces|Someone stopped {N} {k} times`),
    peleo: L(`{N} murió {k} veces, pero peleó|{N} died {k} times but put up a fight
{N} cayó {k} veces con la espada en la mano|{N} fell {k} times, sword in hand
{N} no se escondió: {k} muertes peleando|{N} did not hide: {k} deaths in the fight
{N} estuvo en todas con {h}|{N} was in every fight with {h}
{k} muertes y ni una queja de {N}|{k} deaths and not one complaint from {N}`),
    lucio: L(`{N} se lució con {h}|{N} shone with {h}
{N} dio cátedra con {h}|{N} gave a lesson with {h}
{h} en manos de {N} fue un abuso|{h} in the hands of {N} was unfair
{N} hizo lo que quiso con {h}|{N} did as they pleased with {h}
Partidazo de {N} con {h}|Huge match from {N} with {h}
{N} sacó brillo a {h}|{N} polished {h} to a shine`),
    gano: L(`{N} ganó con {h}|{N} won with {h}
Victoria para {N} con {h}|A win for {N} with {h}
{N} y {h} volvieron con los puntos|{N} and {h} came back with the points
{N} cumplió con {h}|{N} got the job done with {h}
{h} le trajo suerte a {N}|{h} brought {N} good luck
Otra que gana {N}, ahora con {h}|Another win for {N}, this time with {h}`),
    perdio: L(`{N} perdió con {h}|{N} lost with {h}
A {N} no le alcanzó con {h}|{h} was not enough for {N}
{h} no pudo salvar a {N}|{h} could not save {N}
{N} se fue con las manos vacías|{N} left empty-handed
Día gris para {N} con {h}|A gray day for {N} with {h}
{N} apostó por {h} y perdió|{N} bet on {h} and lost`),
    vicio: L(`{N} jugó {k} partidas en 24 horas|{N} played {k} matches in 24 hours
{N} no soltó el mouse: {k} partidas en un día|{N} never let go of the mouse: {k} matches in a day
{k} partidas en 24 horas y {N} sigue vivo|{k} matches in 24 hours and {N} is still alive
{N} vive en Dota: {k} partidas en un día|{N} lives in Dota: {k} matches in a day`),
    busca: L(`Se busca a {N}|Wanted: {N}
¿Alguien ha visto a {N}?|Has anyone seen {N}?
{N} anda perdido|{N} has gone missing
Sin noticias de {N}|No word from {N}`),
    larga: L(`{N} sobrevivió a una partida de {k} minutos|{N} survived a {k}-minute match
{k} minutos y {N} seguía ahí|{k} minutes in and {N} was still there
{N} jugó una película completa: {k} minutos|{N} played a full movie: {k} minutes`),
    corta: L(`{N} terminó en {k} minutos|{N} finished in {k} minutes
{k} minutos le bastaron a {N}|{k} minutes were enough for {N}
{N} tenía prisa: {k} minutos|{N} was in a hurry: {k} minutes`),
    limpio: L(`Nadie pudo matar a {N}|Nobody could kill {N}
{N} terminó sin morir ni una vez|{N} finished without a single death
{N} salió sin un rasguño|{N} walked away without a scratch`),
    ayuda: L(`{N} repartió {k} asistencias|{N} handed out {k} assists
{N} ayudó en {k} kills|{N} helped in {k} kills
{k} veces dijeron gracias a {N}|{k} times they said thanks to {N}`),
    rico: L(`{N} salió millonario: {k} de oro por minuto|{N} got rich: {k} gold per minute
{N} vació el mapa a {k} de oro por minuto|{N} emptied the map at {k} gold per minute
A {N} le sobraba el oro: {k} por minuto|{N} had gold to spare: {k} per minute`),
    torres: L(`{N} no dejó torre en pie|{N} left no tower standing
{N} vino a tumbar torres|{N} came to break towers
Se busca albañil: {N} pasó por aquí|Builder needed: {N} was here`),
    dano: L(`{N} repartió {k} de daño|{N} dealt {k} damage
{k} de daño salieron de {N}|{k} damage came out of {N}
{N} le pegó a todo lo que se movía|{N} hit everything that moved`),
    kills: L(`{N} sumó {k} asesinatos|{N} scored {k} kills
{k} asesinatos en la cuenta de {N}|{k} kills on {N}'s tab
{N} salió de cacería: {k} asesinatos|{N} went hunting: {k} kills`),
    cura: L(`{N} fue el hospital del equipo|{N} was the team's hospital
{N} curó a medio equipo|{N} healed half the team`),
    corta4: L(`Se acabó la sequía de {N}|{N}'s drought is over
{N} volvió a ganar después de {k} derrotas|{N} won again after {k} losses
{N} rompió la mala racha|{N} broke the losing streak`),
    corta5: L(`Se le acabó la racha a {N}|{N}'s streak is over
A {N} lo pararon en {k} victorias|{N} was stopped at {k} wins
Hasta aquí llegó la racha de {N}|This is where {N}'s streak ends`),
    fiel: L(`{N} no suelta a {h}|{N} won't let go of {h}
{N} y {h}, {k} partidas juntos|{N} and {h}, {k} matches together
{N} ya le puso anillo a {h}|{N} already put a ring on {h}`),
    estreno: L(`{N} sacó del cajón a {h}|{N} dusted off {h}
{N} se atrevió con {h}|{N} dared to pick {h}
{N} probó suerte con {h}|{N} tried their luck with {h}`),
    volvio: L(`{N} volvió después de {k} días|{N} is back after {k} days
{k} días sin Dota y {N} recayó|{k} days without Dota and {N} relapsed
Regresó {N}: faltó {k} días|{N} returns: away for {k} days`)
  };

  // ---------- más frases para las listas de diario.js ----------
  const MAS = {
    gana: L(`El Ancestro enemigo ya lo conoce por su nombre.|The enemy Ancient knows them by name.
Está pidiendo música de entrada.|Asking for entrance music.
Ya firma camisetas en la fuente.|Signing shirts at the fountain.
Lo quieren clonar.|People want to clone them.
Nadie toque esa silla ni ese mouse.|Nobody touch that chair or that mouse.
Le queda chica la ranked.|Ranked is getting too small.
Hoy le saldría hasta un Meepo.|Even Meepo would work today.
El rival pregunta si acepta alumnos.|The enemy asks if they take students.
No se ha bañado para no perder la suerte.|Has not showered, to keep the luck.
Que alguien avise a los récords.|Someone call the record keepers.`),
    pierde: L(`Ya le cambió la pila al mouse tres veces.|Changed the mouse battery three times already.
Dice que la próxima es la buena.|Says the next one is the good one.
Hasta la música de derrota se la sabe.|Knows the defeat music by heart.
El Ancestro propio le pidió la renuncia.|Their own Ancient asked them to resign.
Se le ofrece un abrazo.|A hug is on offer.
Un vaso de agua y a la cama.|A glass of water and off to bed.
Cambió de héroe, de línea y de silla. Nada.|Changed hero, lane and chair. Nothing.
Los puntos se fueron sin despedirse.|The points left without saying goodbye.
Está haciendo caridad con los rivales.|Doing charity work for the enemy.
Necesita un exorcismo, no un coach.|Needs an exorcism, not a coach.`),
    manco: L(`Tenía el pase mensual del cementerio.|Had a monthly pass to the graveyard.
Los creeps le perdieron el respeto.|The creeps lost respect.
Revivía solo para despedirse.|Respawned just to say goodbye.
El rival lo saludaba por su nombre.|The enemy greeted them by name.
Jugó al escondite y siempre lo encontraron.|Played hide and seek and always got found.
Le dieron tarjeta de cliente frecuente.|Got a frequent customer card.
Creía que el mapa era de una sola vía.|Thought the map was one way.
Hasta el courier duró más.|Even the courier lived longer.
Se tomó en serio lo de alimentar.|Took the feeding part seriously.
El locutor ya se cansó de nombrarlo.|The announcer got tired of saying the name.
Salió por pan y volvió en la pantalla gris.|Went out for bread and came back gray.
El equipo rival ya le mandó tarjeta de Navidad.|The enemy team sent a holiday card.`),
    peleo: L(`Donde había ruido, ahí estaba.|Wherever there was noise, there they were.
Nunca preguntó cuántos eran.|Never asked how many there were.
Su plan era entrar. No había más plan.|The plan was to go in. That was the plan.
Cayó, pero se llevó a varios.|Fell, but took a few along.
Le dolió más al rival.|It hurt the enemy more.
Peleó hasta con los árboles.|Fought even the trees.
Un valiente. Mal calculado, pero valiente.|Brave. Bad at math, but brave.
Dejó todo en la cancha, incluso el oro.|Left it all on the field, gold included.`),
    lucio: L(`El resto del equipo iba de adorno.|The rest of the team was decoration.
Los rivales pidieron ver su identificación.|The enemy asked to see some ID.
Que enmarquen esa partida.|Frame that match.
Fue un entrenamiento con público.|A practice session with an audience.
Hasta el rival le dio like.|Even the enemy left a like.
Le van a poner su nombre a una runa.|They will name a rune after this.
Se le vio cara de comercial.|Commercial-worthy.
No jugó, dio una clase.|That was not a match, it was a class.
El Roshan le guardó el Aegis.|Roshan saved the Aegis for them.
Pedimos control antidopaje.|We request a doping test.`),
    gano: L(`Fue, ganó y cerró la puerta.|Came, won and closed the door.
El que gana no explica.|Winners do not explain.
Tres puntos y a dormir.|Points in the bag, time to sleep.
Trabajo limpio, sin fotos.|Clean work, no photos.
Hoy el mapa estaba de su lado.|The map was on their side today.
Nadie se quejó, así que salió bien.|Nobody complained, so it went well.
La abuela estaría orgullosa.|Grandma would be proud.
Cumplió horario y se fue.|Clocked in, clocked out.`),
    perdio: L(`El plan era bueno. El resultado, no.|The plan was good. The result was not.
Culpa del parche, seguro.|Surely the patch is to blame.
Se le fue por un pelito. De Tidehunter.|Lost by a hair. A Tidehunter hair.
Hoy el Ancestro se cayó solo.|The Ancient fell on its own today.
Dice que no estaba intentando.|Says they were not even trying.
Hubo pausas, hubo gritos, no hubo victoria.|There were pauses, there was yelling, there was no win.
Le faltaron cinco minutos y un equipo.|Five more minutes and a team were missing.
Que nadie le hable en una hora.|Nobody talk to them for an hour.`),
    sube: L(`Ya pidió que le digan maestro.|Already asks to be called master.
Mandó a imprimir la medalla.|Had the medal printed.
Dice que siempre perteneció ahí.|Says they always belonged there.
Esto amerita pizza.|This calls for pizza.
Los de abajo le dicen adiós con la mano.|Those below are waving goodbye.
El espejo ya lo saluda.|The mirror salutes now.`),
    baja: L(`Está de visita, dice.|Just visiting, they say.
Se llevó la medalla vieja de recuerdo.|Kept the old medal as a souvenir.
La escalera estaba mojada.|The stairs were wet.
Tomó impulso, pero para abajo.|Took a run-up, but downwards.
Volverá. O eso le decimos.|They will be back. Or so we say.
El colchón está puesto.|The mattress is in place.`),
    vicio: L(`El mouse ya pidió vacaciones.|The mouse asked for a holiday.
Pidió comida sin quitar la partida.|Ordered food without leaving the match.
Parpadeó dos veces en todo el día.|Blinked twice all day.
Tiene el café en las venas.|Runs on coffee.
La lámpara lo confunde con un mueble.|The lamp thinks they are furniture.
Mañana trabaja. Eso dice.|Works tomorrow. Allegedly.`),
    busca: L(`Dejó la puerta abierta y la PC encendida.|Left the door open and the PC on.
Su silla ya se enfrió.|The chair has gone cold.
Sus amigos juegan de a cuatro.|Friends are playing four-man.
Si lo ven, díganle que hay partida.|If you see them, say there is a match.
Se sospecha que salió a la calle.|Suspected of going outside.
El Roshan pregunta por él.|Roshan is asking about them.`),
    camino: L(`Huele a medalla nueva.|Smells like a new medal.
Ya anda practicando el discurso.|Rehearsing the speech already.
Falta poco. No respiren.|Almost there. Do not breathe.
Va con viento a favor.|The wind is at their back.`),
    peligro: L(`Alerta amarilla en su perfil.|Yellow alert on the profile.
El paracaídas está en oferta.|Parachutes are on sale.
Una mala más y hay mudanza.|One more bad one and it is moving day.
Que juegue con los ojos abiertos.|Try it with the eyes open.`),
    oculta: L(`Ni el Sentry lo ve.|Not even a Sentry sees them.
Tiene más secretos que la jungla.|More secrets than the jungle.
Su abogado recomienda no hablar.|Their lawyer advises silence.`),
    evento: L(`Vacaciones con espada.|A holiday with a sword.
Fue a estirar los dedos.|Went to stretch the fingers.
Ahí nadie grita. Casi.|Nobody yells there. Almost.`),
    larga: L(`Afuera ya cambió la estación.|The season changed outside.
Empezó joven y terminó con canas.|Started young, finished gray-haired.
El Ancestro pidió la hora.|The Ancient asked for the time.
Cenó, durmió y seguía la partida.|Dinner, a nap, and the match went on.
Nadie recordaba quién empezó.|Nobody remembered who started it.
Hasta los creeps pidieron relevo.|Even the creeps asked for a break.`),
    corta: L(`Más rápido que cargar el juego.|Faster than loading the game.
El café todavía estaba caliente.|The coffee was still hot.
Duró menos que elegir héroe.|Shorter than the hero pick.
Ni tiempo de culpar a nadie.|No time to blame anyone.
Alguien tenía el horno encendido.|Someone left the oven on.`),
    limpio: L(`La pantalla gris lo extrañó.|The gray screen missed them.
Los rivales buscaron por todos lados.|The enemy looked everywhere.
Limpio como plato de abuela.|Clean as grandma's dishes.
El cementerio le guardó sitio para nada.|The graveyard held a spot for nothing.`),
    ayuda: L(`Nadie gana solo.|Nobody wins alone.
El soporte que todos piden y nadie agradece.|The support everyone wants and nobody thanks.
Puso la mesa para que otros comieran.|Set the table so others could eat.
Merece el primer pedazo de pizza.|Deserves the first slice of pizza.`),
    rico: L(`El tendero ya le dice don.|The shopkeeper says sir now.
Los creeps salían con miedo.|The creeps came out scared.
Podía comprar la torre y pagarla en efectivo.|Could buy the tower in cash.
La jungla quedó a su nombre.|The jungle is under their name now.`),
    golpe: L(`Los rivales todavía se están sobando.|The enemy is still sore.
Pegó primero y pegó después.|Hit first and hit last.
Pasó como un camión.|Went through like a truck.
Hubo que barrer el mapa.|The map needed sweeping.`),
    alivio: L(`Ya se le quitó el peso de encima.|The weight is off the shoulders.
Se escuchó el suspiro hasta en Roshan.|The sigh was heard all the way to Roshan.
Hoy sí se duerme.|Sleep will come tonight.
Que nadie le pregunte por las anteriores.|Nobody ask about the ones before.`),
    fin: L(`Todo lo bueno se acaba.|All good things end.
Fue lindo mientras duró.|It was nice while it lasted.
Los dioses pidieron su turno.|The gods wanted a turn.
Mañana empieza otra. Quizás.|Another one starts tomorrow. Maybe.`),
    fiel: L(`Amor del bueno.|True love.
Los otros héroes están celosos.|The other heroes are jealous.
Si lo banean, se va a casa.|If it gets banned, they go home.
Ya comparten la cuenta del banco.|They share a bank account now.`),
    estreno: L(`La curiosidad mató al gato y a veces al carry.|Curiosity killed the cat, and sometimes the carry.
Leyó las habilidades en la pantalla de carga.|Read the spells on the loading screen.
Algún día había que probar.|It had to happen someday.
El equipo se enteró en la elección.|The team found out during the pick.`),
    volvio: L(`Nadie se va de verdad.|Nobody really leaves.
La silla lo reconoció.|The chair recognized them.
Dijo que lo había dejado.|Said they had quit.
El Dota siempre deja la luz encendida.|Dota always leaves the light on.`)
  };
  window.FRASES_MAS = Object.fromEntries(Object.entries(MAS).map(([k, l]) => [k, l.map(x => x.t)]));
  // El titular de una noticia. «one» es el de diario.js: no repite uno que ya salió.
  window.titular = (one, k, seed, d) => one(TIT[k].map(x => x.t), k + seed).replace(/\{(\w)\}/g, (_, x) => x === "h" || x === "N" ? d[x] : x === "m" ? di(d.m) : d[x]);

  // Lo curioso de la última partida: como mucho una noticia más por jugador.
  window.curiosa = (r, m, k) => {
    const o = [], t = Math.round(m.duration / 60), num = n => Number(n).toLocaleString(EN ? "en" : "es"), g = won(m), pon = (c, tit, fr, tema, n, bien) => { if (c) o.push({tit, fr, tema, k: n, kind: bien ? "good" : bien === 0 ? "bad" : ""}); };
    let a = k, f = 1; while (a < r.length && won(r[a]) !== g) a++; const antes = a - k; while (f < r.length && r[f].hero_id === m.hero_id) f++; const dias = r[1] ? Math.floor((m.start_time - r[1].start_time) / 86400) : 0;
    pon(m.duration >= 3600, "larga", "larga", "tiempo", t); pon(m.duration > 600 && m.duration < 1380, "corta", "corta", "rayo", t); pon(!m.deaths && m.kills + m.assists >= 8, "limpio", "limpio", "muro", 0, 1); pon(m.assists >= 25, "ayuda", "ayuda", "ayuda", m.assists, 1);
    pon(m.gold_per_min >= 700, "rico", "rico", "oro", num(m.gold_per_min), 1); pon(m.tower_damage >= 9000, "torres", "golpe", "golpe", 0, 1); pon(m.hero_damage >= 45000, "dano", "golpe", "golpe", num(m.hero_damage), 1); pon(m.kills >= 16, "kills", "golpe", "golpe", m.kills, 1); pon(m.hero_healing >= 9000, "cura", "ayuda", "ayuda", 0, 1);
    pon(k === 1 && g && antes >= 3, "corta4", "alivio", "vuelta", antes, 1); pon(k === 1 && !g && antes >= 3, "corta5", "fin", "lapida", antes, 0); pon(f >= 4, "fiel", "fiel", "ayuda", f); pon(r.length >= 15 && !r.slice(1).some(x => x.hero_id === m.hero_id), "estreno", "estreno", "estreno", 0); pon(dias >= 7, "volvio", "volvio", "vuelta", dias);
    return o.length ? o[H(m.match_id) % o.length] : null;
  };
})();
