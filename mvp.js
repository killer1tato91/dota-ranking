// El MVP y las menciones honoríficas de cada partida, los mismos que da Dota (servidor/mvp.js). Salen arriba al abrir la partida.
(() => {
  if (!window.analiza || !window.avanzado) return; const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es, num = n => n.toLocaleString(EN ? "en" : "es");
  // medalla~en español (una|varias)~en inglés
  const MED = new Map(`1~baja|bajas~Kill|Kills
2~muerte|muertes~Death|Deaths
3~asistencia|asistencias~Assist|Assists
5~de oro en total~Net Worth
6~de oro en objetos~Gold In Items
7~de oro en apoyo~Support Gold
8~ward puesto|wards puestos~Ward Placed|Wards Placed
9~ward quitado|wards quitados~Deward|Dewards
10~campamento apilado|campamentos apilados~Camp Stacked|Camps Stacked
11~último golpe|últimos golpes~Last Hit|Last Hits
12~denegado|denegados~Deny|Denies
13~racha de bajas|rachas de bajas~Killing Spree|Killing Sprees
14~racha imparable|rachas imparables~Godlike Streak|Godlike Streaks
15~torre destruida|torres destruidas~Tower Destroyed|Towers Destroyed
16~baja con Sunstrike|bajas con Sunstrike~Sunstrike Kill|Sunstrike Kills
17~Culling Blade mortal|Culling Blade mortales~Cull|Culls
18~baja con Battle Hunger|bajas con Battle Hunger~Battle Hunger Kill|Battle Hunger Kills
19~baja con poca vida|bajas con poca vida~Low Health Kill|Low Health Kills
20~baja con Tornado|bajas con Tornado~Tornado Kill|Tornado Kills
21~aturdimiento doble|aturdimientos dobles~Double Stun|Double Stuns
22~asistencia con Warcry|asistencias con Warcry~Warcry Assist|Warcry Assists
23~doble baja con Great Cleave|dobles bajas con Great Cleave~Cleave Double Kill|Cleave Double Kills
24~teletransporte cortado|teletransportes cortados~Teleport Interrupt|Teleport Interrupts
25~Chronosphere a varios rivales~Multi Chrono
26~baja en Chronosphere|bajas en Chronosphere~Chrono Kill|Chrono Kills
27~Earthshock a varios rivales~Multi Shock|Multi Shocks
28~Roshan~Roshan Kill|Roshan Kills
29~baja con Finger of Death|bajas con Finger of Death~Finger Kill|Finger Kills
32~baja saliendo de Smoke|bajas saliendo de Smoke~Smoked Hero Kill|Smoked Hero Kills
33~rival descubierto con Dust|rivales descubiertos con Dust~Hero Revealed With Dust|Heroes Revealed With Dust
34~baja con Reincarnation|bajas con Reincarnation~Reincarnation Kill|Reincarnation Kills
35~baja con Mystic Flare|bajas con Mystic Flare~Flare Kill|Flare Kills
36~aturdido con Split Earth|aturdidos con Split Earth~Split Earth Stun|Split Earth Stuns
37~flecha con aturdimiento máximo|flechas con aturdimiento máximo~Max Stun Arrow|Max Stun Arrows
38~crítico de Coup de Grace|críticos de Coup de Grace~Coupde Grace Crit|Coupde Grace Crits
39~crítico con la daga|críticos con la daga~Dagger Crit|Dagger Crits
40~Earthbind acertado|Earthbind acertados~Earthbind|Earthbinds
41~baja con Rupture|bajas con Rupture~Rupture Kill|Rupture Kills
42~rival atado con Pounce|rivales atados con Pounce~Leashed Enemy|Leashed Enemies
43~Glimpse a la fuente~Fountain Glimpse|Fountain Glimpses
44~habilidad robada|habilidades robadas~Spell Stolen|Spells Stolen
45~definitiva robada|definitivas robadas~Ultimats Stolen|Ultimates Stolen
46~rival con Doom|rivales con Doom~Enemy Doomed|Enemies Doomed
47~Purification~Purification|Purifications
48~aliado con Repel|aliados con Repel~Ally Repelled|Allies Repelled
49~rival con Repel|rivales con Repel~Enemy Repelled|Enemies Repelled
50~Fatal Bond a 5 rivales~Five Hero Fatal Bond|Five Hero Fatal Bonds
51~rival congelado|rivales congelados~Frostbitten Enemy|Frostbitten Enemies
52~Crystal Nova~Crystal Nova|Crystal Novas
53~Torrent a 2 rivales~Double Hero Torrent|Double Hero Torrents
54~Ghost Ship a 3 rivales~Triple Hero Ghost Ship|Triple Hero Ghost Ships
55~rival atrapado en la red|rivales atrapados en la red~Enemy Ensnared|Enemies Ensnared
56~Rip Tide a 3 rivales~Triple Hero Rip Tide|Triple Hero Rip Tides
57~baja con Shapeshift|bajas con Shapeshift~Kill During Shapeshift|Kills During Shapeshift
58~baja con Dismember|bajas con Dismember~Dismember Kill|Dismember Kills
59~rival enganchado|rivales enganchados~Enemy Hero Hooked|Enemy Heroes Hooked
60~baja con Meat Hook|bajas con Meat Hook~Hook Kill|Hook Kills
61~rival enganchado sin verlo|rivales enganchados sin verlos~Unseen Enemy Hero Hooked|Unseen Enemy Heroes Hooked
62~rival silenciado|rivales silenciados~Enemy Silenced|Enemies Silenced
63~silencio a varios rivales|silencios a varios rivales~Multi Hero Silence|Multi Hero Silences
64~baja a un silenciado|bajas a silenciados~Silenced Kill|Silenced Kills
65~baja con Frost Arrow|bajas con Frost Arrow~Frost Arrow Kill|Frost Arrow Kills
66~baja en forma de dragón|bajas en forma de dragón~Kill In Dragon Form|Kills In Dragon Form
67~baja con Breathe Fire|bajas con Breathe Fire~Breathe Fire Kill|Breathe Fire Kills
68~baja con salpicadura|bajas con salpicadura~Splash Kill|Splash Kills
69~aturdido con Cask|aturdidos con Cask~Cask Stun|Cask Stuns
70~baja con Maledict|bajas con Maledict~Maledict Kill|Maledict Kills
71~Maledict a varios rivales~Multi Hero Maledict|Multi Hero Maledicts
72~baja con Death Ward|bajas con Death Ward~Death Ward Kill|Death Ward Kills
73~baja con Thunder Strike|bajas con Thunder Strike~Thunder Strike Kill|Thunder Strike Kills
74~rival devuelto con Glimpse|rivales devueltos con Glimpse~Hero Glimpsed|Heroes Glimpsed
75~baja con Freezing Field|bajas con Freezing Field~Freezing Field Kill|Freezing Field Kills
77~rival petrificado|rivales petrificados~Enemy Petrified|Enemies Petrified
78~baja con Fatal Bonds|bajas con Fatal Bonds~Fatal Bonds Kill|Fatal Bonds Kills
79~baja con Golem|bajas con Golem~Golem Kill|Golem Kills
80~Walrus Punch~Walrus Punch|Walrus Punches
81~aturdido con Snowball|aturdidos con Snowball~Snowball Stun|Snowball Stuns
82~aturdido con Fissure|aturdidos con Fissure~Fissure Stun|Fissure Stuns
83~Echo Slam a 3 rivales~3 Hero Echoslam|3 Hero Echoslams
84~aturdido con Burrowstrike|aturdidos con Burrowstrike~Burrowstrike Stun|Burrowstrike Stuns
85~baja con Epicenter|bajas con Epicenter~Epicenter Kill|Epicenter Kills
86~baja con Ancient Seal|bajas con Ancient Seal~Ancient Seal Kill|Ancient Seal Kills
87~baja con Concussive Shot|bajas con Concussive Shot~Concussive Shot Kill|Concussive Shot Kills
88~baja con Lucent Beam|bajas con Lucent Beam~Lucent Beam Kill|Lucent Beam Kills
89~baja con Eclipse|bajas con Eclipse~Eclipse Kill|Eclipse Kills
90~baja con Illuminate|bajas con Illuminate~Illuminate Kill|Illuminate Kills
91~aturdido con Mana Leak|aturdidos con Mana Leak~Mana Leak Stun|Mana Leak Stuns
92~compañero llamado con Recall|compañeros llamados con Recall~Teammate Recalled|Teammates Recalled
93~duelo ganado|duelos ganados~Duel Won|Duels Won
94~baja con Roar|bajas con Roar~Roar Kill|Roar Kills
95~baja múltiple con Roar|bajas múltiples con Roar~Roar Multi Kill|Roar Multi Kills
96~edificio con Focus Fire|edificios con Focus Fire~Focus Fire Building|Focus Fire Buildings
97~baja con Powershot|bajas con Powershot~Powershot Kill|Powershot Kills
98~último golpe con la daga|últimos golpes con la daga~Dagger Last Hit|Dagger Last Hits
99~baja con Phantom Strike|bajas con Phantom Strike~Phantom Strike Kill|Phantom Strike Kills
100~baja con Crypt Swarm|bajas con Crypt Swarm~Crypt Swarm Kill|Crypt Swarm Kills
101~edificio con Exorcism|edificios con Exorcism~Exorcism Building Kill|Exorcism Building Kills
102~espíritu de Exorcism|espíritus de Exorcism~Exorcism Spirit Summoned|Exorcism Spirits Summoned
103~silencio a varios rivales|silencios a varios rivales~Multi Hero Silence|Multi Hero Silences
104~baja con Mist Coil|bajas con Mist Coil~Mist Coil Kill|Mist Coil Kills
105~de vida curada con Mist Coil~Mist Coil Healed
106~baja con Aphotic Shield|bajas con Aphotic Shield~Aphotic Shield Kill|Aphotic Shield Kills
107~triple baja con Chain Frost|triples bajas con Chain Frost~Chain Frost Triple Kill|Chain Frost Triple Kills
108~baja múltiple con Chain Frost|bajas múltiples con Chain Frost~Chain Frost Multi Kill|Chain Frost Multi Kills
109~rebote de Chain Frost|rebotes de Chain Frost~Chain Frost Bounce|Chain Frost Bounces
110~baja con Enrage|bajas con Enrage~Enraged Kill|Enraged Kills
111~baja con Earthshock|bajas con Earthshock~Earthshock Kill|Earthshock Kills
112~baja con Laguna Blade|bajas con Laguna Blade~Laguna Blade Kill|Laguna Blade Kills
113~baja con Dragon Slave|bajas con Dragon Slave~Dragon Slave Kill|Dragon Slave Kills
114~aturdido con Light Strike Array|aturdidos con Light Strike Array~Light Strike Array Stun|Light Strike Array Stuns
115~barraca destruida|barracas destruidas~Barrack Destroyed|Barracks Destroyed
116~baja con Meld|bajas con Meld~Meld Kill|Meld Kills
117~rival frenado|rivales frenados~Hero Slowed|Heroes Slowed
118~baja con Assassination|bajas con Assassination~Assassination Kill|Assassination Kills
119~aturdido con Headshot|aturdidos con Headshot~Headshot Stun|Headshot Stuns
120~aturdido con Smash|aturdidos con Smash~Smash Stun|Smash Stuns
121~silenciado con Geomagnetic Grip|silenciados con Geomagnetic Grip~Grip Silence|Grip Silences
122~baja con Shackle|bajas con Shackle~Shackle Kill|Shackle Kills
123~baja con Hex|bajas con Hex~Hex Kill|Hex Kills
124~rival aturdido con Hoof Stomp|rivales aturdidos con Hoof Stomp~Enemy Stomped|Enemies Stomped
125~baja con Double Edge|bajas con Double Edge~Double Edge Kill|Double Edge Kills
126~baja con Return|bajas con Return~Return Kill|Return Kills
127~rival encadenado|rivales encadenados~Enemy Chained|Enemies Chained
128~baja múltiple con Sleight Of Fist|bajas múltiples con Sleight Of Fist~Sleight Of Fist Multi Kill|Sleight Of Fist Multi Kills
129~baja con Orb|bajas con Orb~Orb Kill|Orb Kills
130~rival aturdido|rivales aturdidos~Enemy Stunned|Enemies Stunned
131~baja con Rage|bajas con Rage~Rage Kill|Rage Kills
132~baja con Open Wounds|bajas con Open Wounds~Open Wounds Kill|Open Wounds Kills
133~baja con Infest|bajas con Infest~Infest Kill|Infest Kills
134~baja con Spirit|bajas con Spirit~Spirit Kill|Spirit Kills
135~buen Echo Stomp|buenos Echo Stomp~Good Stomp|Good Stomps
136~baja con Rocket|bajas con Rocket~Rocket Kill|Rocket Kills
137~baja con Blind Rocket|bajas con Blind Rocket~Blind Rocket Kill|Blind Rocket Kills
138~baja con Ball|bajas con Ball~Ball Kill|Ball Kills
139~baja con Double Remnant|bajas con Double Remnant~Double Remnant Kill|Double Remnant Kills
140~baja con Vortex|bajas con Vortex~Vortex Kill|Vortex Kills
141~baja con Double Missile|bajas con Double Missile~Double Missile Kill|Double Missile Kills
142~baja con Laser|bajas con Laser~Laser Kill|Laser Kills
143~baja con Blast Off|bajas con Blast Off~Suicide Kill|Suicide Kills
144~baja con Land Mine|bajas con Land Mine~Land Mine Kill|Land Mine Kills
145~aturdido con Stasis Trap|aturdidos con Stasis Trap~Stasis Trap Stun|Stasis Trap Stuns
146~baja con Remote Mine|bajas con Remote Mine~Remote Mine Kill|Remote Mine Kills
147~baja con Triple Raze|bajas con Triple Raze~Triple Raze Kill|Triple Raze Kills
148~baja múltiple con Requiem|bajas múltiples con Requiem~Requiem Multi Kill|Requiem Multi Kills
149~baja con Near Raze|bajas con Near Raze~Near Raze Kill|Near Raze Kills
150~baja con Medium Raze|bajas con Medium Raze~Medium Raze Kill|Medium Raze Kills
151~baja con Far Raze|bajas con Far Raze~Far Raze Kill|Far Raze Kills
152~baja con Fate's Edict|bajas con Fate's Edict~Fates Edict Kill|Fates Edict Kills
153~salvada con False Promise|salvadas con False Promise~False Promise Save|False Promise Saves
154~baja con Omnislash|bajas con Omnislash~Omnislash Kill|Omnislash Kills
157~baja con esqueletos|bajas con esqueletos~Skeleton Hero Kill|Skeleton Hero Kills
158~Cursed Crown a 3 rivales~Cursed Crown Triple Stun|Cursed Crown Triple Stuns
159~salvada con Shallow Grave|salvadas con Shallow Grave~Shallow Grave Save|Shallow Grave Saves
160~baja con Poison Touch|bajas con Poison Touch~Poison Touch Kill|Poison Touch Kills
161~Mekansm a 3 héroes~Three Hero Mek|Three Hero Meks
162~baja con Poison Attack|bajas con Poison Attack~Poison Attack Kill|Poison Attack Kills
163~baja con Corrosive Skin|bajas con Corrosive Skin~Corrosive Skin Kill|Corrosive Skin Kills
164~Veil of Discord a 3 héroes~Three Hero Veil|Three Hero Veils
165~baja con Viper Strike|bajas con Viper Strike~Kill During Viper Strike|Kills During Viper Strike
166~baja con Solar Crest|bajas con Solar Crest~Solar Crest Kill|Solar Crest Kills
167~baja con Tree Throw|bajas con Tree Throw~Tree Throw Kill|Tree Throw Kills
168~baja por la espalda|bajas por la espalda~Backstab Kill|Backstab Kills
169~Supernova a 3 rivales~Three Hero Supernova Stun|Three Hero Supernova Stuns
170~baja con Metamorphosis|bajas con Metamorphosis~Metamorphosis Kill|Metamorphosis Kills
171~baja con Great Finger|bajas con Great Finger~Great Finger Kill|Great Finger Kills
172~hechizo bloqueado con Aghanim's|hechizos bloqueados con Aghanim's~Spell Blocked With Aghanims|Spells Blocked With Aghanims
173~Mana Void a 3 rivales~Three Hero Mana Void|Three Hero Mana Voids
174~baja con Tempest Double|bajas con Tempest Double~Tempest Double Kill|Tempest Double Kills
175~baja con Spark Wraith|bajas con Spark Wraith~Spark Wraith Kill|Spark Wraith Kills
176~baja con Brain Sap|bajas con Brain Sap~Brain Sap Kill|Brain Sap Kills
177~baja con Fiend's Grip|bajas con Fiend's Grip~Fiends Grip Kill|Fiends Grip Kills
178~Flamebreak a 3 rivales~Triple Hero Flamebreak|Triple Hero Flamebreaks
179~Lasso a 2 rivales~Double Hero Lasso|Double Hero Lassoes
180~baja con Primal Split|bajas con Primal Split~Kill During Primal Split|Kills During Primal Split
181~baja con menos de 4 Quill Spray|bajas con menos de 4 Quill Spray~Kill Under Four Quill Stacks|Kills Under Four Quill Stacks
182~Nasal Goo a 3 rivales~Triple Hero Nasal Goo|Triple Hero Nasal Goos
183~baja con arañitas|bajas con arañitas~Spiderling Hero Kill|Spiderling Hero Kills
184~baja dentro de la telaraña|bajas dentro de la telaraña~Kill Inside Web|Kills Inside Web
185~Stampede con 3 héroes~Three Hero Stampede|Three Hero Stampedes
186~baja con Reality Rift|bajas con Reality Rift~Reality Rift Kill|Reality Rift Kills
187~baja con Penitence|bajas con Penitence~Kill With Penitence|Kills With Penitence
188~Crystal Nova a 2 rivales~Two Hero Crystal Nova|Two Hero Crystal Novas
189~Freezing Field a 3 rivales~Three Hero Freezing Field|Three Hero Freezing Fields
190~baja con Shadow Wave|bajas con Shadow Wave~Shadow Wave Kill|Shadow Wave Kills
191~baja con Siphon|bajas con Siphon~Siphon Kill|Siphon Kills
192~baja con Exorcism y Eul's|bajas con Exorcism y Eul's~Exorcism Kill During Euls|Exorcism Kills During Euls
193~Kinetic Field con Static Storm a 3 rivales~Three Hero Kinetic Field Static Storm|Three Hero Kinetic Field Static Storms
194~baja con Infernal Blade Burn|bajas con Infernal Blade Burn~Infernal Blade Burn Kill|Infernal Blade Burn Kills
195~baja de creep o torre con Precision Aura|bajas de creeps o torres con Precision Aura~Precision Aura Creep Tower Kill|Precision Aura Creep Tower Kills
196~baja con Remnant|bajas con Remnant~Remnant Kill|Remnant Kills
197~baja con Sleight Of Fist|bajas con Sleight Of Fist~Sleight Of Fist Kill|Sleight Of Fist Kills
198~combo de Midnight Pulse y Black Hole|combos de Midnight Pulse y Black Hole~Midnight Pulse Black Hole Combo|Midnight Pulse Black Hole Combos
199~Black Hole a 3 rivales~Three Hero Black Hole|Three Hero Black Holes
200~Time Dilation a varios rivales~Multi Hero Time Dilation|Multi Hero Time Dilations
201~Flak Cannon a 3 rivales~Three Hero Flak Cannon|Three Hero Flak Cannons
202~baja con Homing Missile|bajas con Homing Missile~Homing Missile Kill|Homing Missile Kills
203~baja con Rocket Barrage|bajas con Rocket Barrage~Rocket Barrage Kill|Rocket Barrage Kills
204~baja con Life Break|bajas con Life Break~Kill During Life Break|Kills During Life Break
205~baja con Burning Spear|bajas con Burning Spear~Burning Spear Kill|Burning Spear Kills
206~Ice Wall a varios rivales~Multi Hero Ice Wall|Multi Hero Ice Walls
207~EMP a 3 rivales~Three Hero EMP|Three Hero EMPs
208~Deafening Blast a 3 rivales~Three Hero Deafening Blast|Three Hero Deafening Blasts
209~Chaos Meteor a varios rivales~Multi Hero Chaos Meteor|Multi Hero Chaos Meteors
210~Dual Breath a varios rivales~Multi Hero Dual Breath|Multi Hero Dual Breaths
211~combo de Ice Path y Macropyre|combos de Ice Path y Macropyre~Ice Path Macropyre Combo|Ice Path Macropyre Combos
212~baja con Pulse Nova|bajas con Pulse Nova~Pulse Nova Kill|Pulse Nova Kills
213~Lightning Storm a 3 rivales~Three Hero Lightning Storm|Three Hero Lightning Storms
214~Finger Of Death a 3 rivales~Three Hero Finger Of Death|Three Hero Finger Of Deaths
215~baja con Poof|bajas con Poof~Poof Kill|Poof Kills
216~Earthbind a varios rivales~Multi Hero Earthbind|Multi Hero Earthbinds
217~baja de noche|bajas de noche~Nighttime Kill|Nighttime Kills
218~baja con Replicate|bajas con Replicate~Kill During Replicate|Kills During Replicate
219~baja con Fireblast|bajas con Fireblast~Fireblast Kill|Fireblast Kills
220~baja con Ignite|bajas con Ignite~Ignite Kill|Ignite Kills
221~racha dominante|rachas dominantes~Dominating Kill Streak|Dominating Kill Streaks
222~mega racha|mega rachas~Mega Kill Streak|Mega Kill Streaks
223~Aghanim's regalado|Aghanim's regalados~Aghanim's Scepter Given|Aghanim's Scepters Given
224~baja gracias a Veil|bajas gracias a Veil~Veil Leading To Kill|Veils Leading To Kills
225~baja gracias a Dust|bajas gracias a Dust~Dust Leading To Kill|Dust Leading To Kills
226~Cask a varios rivales~Multi Hero Cask Stun|Multi Hero Cask Stuns
227~baja con Shukuchi|bajas con Shukuchi~Shukuchi Kill|Shukuchi Kills
228~baja con Shackleshot y Focus Fire|bajas con Shackleshot y Focus Fire~Shackle Focus Fire Kill|Shackle Focus Fire Kills
229~baja con Vengeance Aura Illusion|bajas con Vengeance Aura Illusion~Vengeance Aura Illusion Kill|Vengeance Aura Illusion Kills
230~baja con Walrus Punch|bajas con Walrus Punch~Walrus Punch Kill|Walrus Punch Kills
231~Laser a varios rivales~Multi Hero Laser|Multi Hero Lasers
232~Psi Blade a varios rivales~Multi Hero Psi Blade|Multi Hero Psi Blades
233~baja con God's Strength|bajas con God's Strength~Kill During Gods Strength|Kills During Gods Strength
234~Shrapnel a 3 rivales~Three Hero Shrapnel|Three Hero Shrapnels
235~baja con Shadow Dance|bajas con Shadow Dance~Kill During Shadow Dance|Kills During Shadow Dance
236~Ether Shock a varios rivales~Multi Hero Ether Shock|Multi Hero Ether Shocks
237~baja con Serpent Ward Shackle|bajas con Serpent Ward Shackle~Serpent Ward Shackle Kill|Serpent Ward Shackle Kills
238~Tricks Of The Trade a 3 rivales~Three Hero Tricks Of The Trade|Three Hero Tricks Of The Trades
239~baja con Eye of the Storm|bajas con Eye of the Storm~Eye Of The Storm Kills
240~baja con Life Drain|bajas con Life Drain~Life Drain Kill|Life Drain Kills
241~baja con Sanity's Eclipse|bajas con Sanity's Eclipse~Sanitys Eclipse Kill|Sanitys Eclipse Kills
242~Fortune's End a varios rivales~Multi Hero Fortunes End|Multi Hero Fortunes Ends
243~baja con Purification|bajas con Purification~Purification Kill|Purification Kills
244~golpe fallado por Crippling Fear|golpes fallados por Crippling Fear~Enemy Miss Under Crippling Fear|Enemy Misses Under Crippling Fear
245~Fatal Bonds a 3 rivales~Three Hero Fatal Bonds
246~baja con Tricks Of The Trade|bajas con Tricks Of The Trade~Tricks Of The Trade Kill|Tricks Of The Trade Kills
247~Aftershock de 10 golpes~10-Hit Aftershock|10-Hit Aftershocks
248~Echo Slam a 5 rivales~5 Hero Echoslam|5 Hero Echoslams
249~baja con Laguna Blade|bajas con Laguna Blade~Laguna Blade Hero Kill|Laguna Blade Hero Kills
250~aturdido con Light Strike|aturdidos con Light Strike~Light Strike Hero Stun|Light Strike Hero Stuns
251~Fissure a varios rivales~Fissure Multi Stun|Fissure Multi Stuns
252~baja con Totem|bajas con Totem~Totem Kill|Totem Kills
253~baja con Swashbuckle|bajas con Swashbuckle~Swashbuckle Kill|Swashbuckle Kills
254~rival atrapado con Sprout|rivales atrapados con Sprout~Enemy Hero Trapped|Enemy Heroes Trapped
255~baja con Lucky Shot|bajas con Lucky Shot~Kill With Lucky Shot|Kills With Lucky Shot
256~Stone Gaze a varios rivales~Multi Hero Stone Gaze|Multi Hero Stone Gazes
257~baja con Split Shot|bajas con Split Shot~Split Shot Kill|Split Shot Kills
258~Starstorm a varios rivales~Multi Hero Starstorm|Multi Hero Starstorms
259~baja con Moonlight Shadow|bajas con Moonlight Shadow~Kill From Moonlight Shadow|Kills From Moonlight Shadow
260~Skewer a varios rivales~Multi Hero Skewer|Multi Hero Skewers
261~Reverse Polarity a varios rivales~Multi Hero Reverse Polarity|Multi Hero Reverse Polarities
262~rival frenado con Shockwave|rivales frenados con Shockwave~Hero Slowed With Shockwave|Heroes Slowed With Shockwave
263~Song a varios rivales~Multi Hero Song|Multi Hero Songs
264~aliado curado con Song|aliados curados con Song~Ally Healed By Song|Allies Healed By Song
265~Roar a varios rivales~Multi Hero Roars|Multi Hero Roar
266~baja con Battle Cry|bajas con Battle Cry~Battle Cry Kill|Battle Cry Kills
267~Curse a 3 rivales~Three Hero Curse|Three Hero Curses
268~hechizo bloqueado con Counterspell|hechizos bloqueados con Counterspell~Spell Blocked With Counterspell|Spells Blocked With Counterspell
269~baja dentro de Arena of Blood|bajas dentro de Arena of Blood~Enemy Killed In Arena|Enemies Killed In Arena
270~God's Rebuke a varios rivales~Multi Hero Gods Rebuke|Multi Hero Gods Rebukes
271~baja con God's Rebuke|bajas con God's Rebuke~Gods Rebuke Kill|Gods Rebuke Kills
272~baja con Lizard Blobs|bajas con Lizard Blobs~Lizard Blobs Kill|Lizard Blobs Kills
273~Cookie a 2 rivales~Two Hero Cookie Stun|Two Hero Cookie Stuns
274~bajas seguidas sin morir~Kill Streak
275~baja con Dead Shot|bajas con Dead Shot~Dead Shot Kill|Dead Shot Kills
276~baja con Pierce the Veil|bajas con Pierce the Veil~Pierce the Veil Kill|Pierce the Veil Kills
277~Dead Shot a 2 rivales~Two Hero Dead Shot|Two Hero Dead Shots
278~Dead Shot hacia The Calling~Dead Shot into The Calling|Dead Shots into The Calling
279~daga acertada de lejos|dagas acertadas de lejos~Long Range Dagger Hit|Long-Range Dagger Hits
280~Whip a varios rivales~Multi Hero Whip|Multi Hero Whips
281~Mesmerize a varios rivales~Multi Hero Mesmerize|Multi Hero Mesmerizes
282~contraataque con Parry|contraataques con Parry~Parry Counter-Attack|Parry Counter-Attacks
283~baja con Raven's Veil|bajas con Raven's Veil~Raven's Veil Kill|Raven's Veil Kills
284~de vida curada con Raptor Dance~Raptor Dance Heal|Raptor Dance Healing
285~baja con Falcon Rush|bajas con Falcon Rush~Falcon Rush Kill|Falcon Rush Kills
286~sombrero robado|sombreros robados~Hat Stolen|Hats Stolen
287~sombrero a la vez|sombreros a la vez~Hats Worn At Once
288~Frogstomp a varios rivales~Multi Hero Frogstomp|Multi-Hero Frogstomps
289~baja con Amphibian Rhapsody|bajas con Amphibian Rhapsody~Kill During Amphibian Rhapsody|Kills During Amphibian Rhapsody
290~baja con Howling Mass|bajas con Howling Mass~Kill During The Howling Mass|Kills During The Howling Mass
291~de daño a los suyos~Friendly Fire Damage
292~Engorge a varios rivales~Multi-Hero Engorge|Multi-Hero Engorges
293~Cosmic Horror a varios rivales~Multi Hero Cosmic Horror|Multi Hero Cosmic Horrors
294~baja con Madness|bajas con Madness~Madness Kill|Madness Kills`.split("\n").map(x => x.split("~")).map(([i, a, b]) => [+i, (EN ? b : a).split("|")])), YA = new Map();
  const meda = ([i, n]) => { const x = MED.get(i); return x ? `<li><b>${num(n)}</b> ${esc(n === 1 ? x[0] : x[1] || x[0])}</li>` : ""; };
  document.head.insertAdjacentHTML("beforeend", `<style>#mvp{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr);gap:10px;margin:16px 0 6px}#mvp .mv{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;align-content:start;padding:12px;border-radius:4px 16px 16px 16px;background:var(--panel);border-top:3px solid #8b7a96}#mvp .mv.uno{border-top-color:var(--gold);background:linear-gradient(160deg,#5a3a1c,var(--panel) 65%)}#mvp .mv>img{width:92px;aspect-ratio:16/9;object-fit:cover;border-radius:8px;grid-row:span 2}#mvp .mv.uno>img{width:128px}#mvp .mvq{color:var(--dim);font-size:16px;line-height:1.2}#mvp .uno .mvq{color:var(--gold);font-weight:700;font-size:18px}#mvp .mvq svg{width:20px;height:20px;vertical-align:-3px;margin-right:6px}#mvp .mvn{font:700 21px/1.15 Grenze,Georgia,serif;overflow-wrap:anywhere}#mvp .uno .mvn{font-size:27px}#mvp .mvn small{display:block;font:inherit;font-size:16px;font-weight:400;color:var(--dim)}#mvp ul{grid-column:1/-1;list-style:none;margin:6px 0 0;padding:0;display:grid;gap:2px;font-size:17px}@media(max-width:760px){#mvp{grid-template-columns:1fr}#mvp .mv>img{width:84px}#mvp .mv.uno>img{width:108px}}</style>`);
  const COR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 7l4.500 4L12 4l4.500 7L21 7l-2 11H5L3 7Zm2 13h14v2H5z"/></svg>';
  const trae = m => { const k = +m.match_id; if (!YA.has(k)) { const p = fetch(`/api/mvp?m=${k}&c=${+m.cluster || 0}&s=${+m.replay_salt || 0}`, {signal: AbortSignal.timeout(15000)}).then(r => r.ok ? r.json() : null).catch(() => null).then(r => { if (!r?.l) YA.delete(k); return r?.l || []; }); YA.set(k, p); } return YA.get(k); };
  const an = window.analiza; window.analiza = (el, m) => {
    an(el, m); if (!el || !m?.match_id) return; const caja = el.parentNode;
    trae(m).then(l => {
      if (!el.isConnected || !l.length) return; caja.querySelector("#mvp")?.remove(); const s = document.createElement("section"); s.id = "mvp"; s.dataset.es = "1"; s.setAttribute("aria-label", T("MVP de la partida", "Match MVP"));
      s.innerHTML = l.map(([pu, me], i) => { const p = m.players.find(x => x.player_slot === pu); if (!p) return ""; const mio = p.account_id && all().find(x => x[0] === p.account_id), n = mio?.[1] || (p.personaname ? censor(String(p.personaname).slice(0, 24)) : T("Anónimo", "Anonymous")), h = window.compras?.POR?.get(p.hero_id)?.s;
        return `<div class="mv${i ? "" : " uno"}">${h ? `<img src="https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/${esc(h)}.png" alt="" loading="lazy">` : "<i></i>"}<div class="mvq">${i ? T("Mención honorífica", "Honorable mention") : COR + T("MVP de la partida", "Match MVP")}</div><div class="mvn">${esc(n)}<small>${esc(heroName(p.hero_id))}</small></div><ul>${me.map(meda).join("")}</ul></div>`; }).join("");
      const p = caja.querySelector(".hd + p"); p ? p.after(s) : el.before(s);
    });
  };
})();
