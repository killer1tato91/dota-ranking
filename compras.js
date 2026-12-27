// Qué comprar: según los héroes que te tocan en contra, tu rol y, si lo dices, tu héroe. Las cuentas se hacen en este navegador.
// Héroes y objetos del parche 7.42 (github.com/odota/dotaconstants). Lo que más compran con cada héroe sale de OpenDota.
(() => {
  "use strict";
  const EN = !!window.idioma?.en, T = (es, en) => EN ? en : es;
  { const o = Object.entries(VIEWS); o.forEach(([k]) => delete VIEWS[k]); o.forEach(([k, t]) => { VIEWS[k] = t; if (k === "lab") VIEWS.items = T("Qué comprar", "What to buy"); }); }
  // número, nombre, dibujo, atributo y alcance (m cerca, r lejos), y qué hace peligroso a cada uno, del 1 al 3 (ver PEL)
  const HE = "1,Anti-Mage,antimage,gm,P2V3J1;2,Axe,axe,sm,A3J2P1S1;3,Bane,bane,ur,S3X1M1;4,Bloodseeker,bloodseeker,gm,J2P2X2S2H1;5,Crystal Maiden,crystal_maiden,ir,M2X2A1;6,Drow Ranger,drow_ranger,gr,P3X2B2;7,Earthshaker,earthshaker,sm,A3M2;8,Juggernaut,juggernaut,gm,P2M1J2H1V1S2;9,Mirana,mirana,gr,A1V2I1M1;10,Morphling,morphling,gr,P2V2M1;11,Shadow Fiend,nevermore,gr,M2P2;12,Phantom Lancer,phantom_lancer,gm,L3P2V2;13,Puck,puck,ir,V3M2X2A1;14,Pudge,pudge,sm,S3J2M1K2;15,Razor,razor,gr,P2M1S1;16,Sand King,sand_king,um,A3M2I1;17,Storm Spirit,storm_spirit,ir,V3M2S1J2;18,Sven,sven,sm,P3A1S1;19,Tiny,tiny,sm,A2M2P1J1;20,Vengeful Spirit,vengefulspirit,gr,S3A1P1;21,Windranger,windrunner,ur,S2P2E3V1;22,Zeus,zuus,ir,M3;23,Kunkka,kunkka,sm,A3M1P1;25,Lina,lina,ir,M3S2A1P1;26,Lion,lion,ir,S3M3A1;27,Shadow Shaman,shadow_shaman,ir,S3M1L1;28,Slardar,slardar,sm,A2J2P2B1;29,Tidehunter,tidehunter,sm,A3K2B1;30,Witch Doctor,witch_doctor,ir,A1M1H1P1;31,Lich,lich,ir,M3S1;32,Riki,riki,gm,I3X2P2J1B1;33,Enigma,enigma,ur,A3L1S1;34,Tinker,tinker,ir,M3V1;35,Sniper,sniper,gr,P3M1B1;36,Necrophos,necrolyte,ir,H3M3S2W2;37,Warlock,warlock,ir,A2H2L1M1;38,Beastmaster,beastmaster,um,S3L1P1;39,Queen of Pain,queenofpain,ir,M3V2;40,Venomancer,venomancer,ur,M2X1;41,Faceless Void,faceless_void,gm,A3P2V2B1;42,Wraith King,skeleton_king,sm,S2P2H1L1;43,Death Prophet,death_prophet,ur,X2M1P1H1K1;44,Phantom Assassin,phantom_assassin,gm,P3E3J2B2;45,Pugna,pugna,ir,M3W1H1S1;46,Templar Assassin,templar_assassin,gr,P3V1I1;47,Viper,viper,gr,M2B2X1P1;48,Luna,luna,gr,P2M2;49,Dragon Knight,dragon_knight,sm,P1S2K2H1B1;50,Dazzle,dazzle,ur,H2W3S1;51,Clockwerk,rattletrap,sm,A2J2M1;52,Leshrac,leshrac,ir,M3A1;53,Nature's Prophet,furion,ur,P2L1X1;54,Lifestealer,life_stealer,sm,P2H2J1K1;55,Dark Seer,dark_seer,im,A2L1M1;56,Clinkz,clinkz,gr,P3I3;57,Omniknight,omniknight,sm,H3W3;58,Enchantress,enchantress,ir,H2P1L1B1;59,Huskar,huskar,sr,P2M1H2J2S1B2;60,Night Stalker,night_stalker,sm,J3X3P2;61,Broodmother,broodmother,gm,L3P2H1I1;62,Bounty Hunter,bounty_hunter,gm,I3P1M1;63,Weaver,weaver,gr,V3I2P2;64,Jakiro,jakiro,ir,M2A2;65,Batrider,batrider,ur,S3M1J2;66,Chen,chen,ir,H2L2;67,Spectre,spectre,gm,P2L1B2J2;68,Ancient Apparition,ancient_apparition,ir,M3S1;69,Doom,doom_bringer,sm,S3M2K1;70,Ursa,ursa,gm,P3J2K1;71,Spirit Breaker,spirit_breaker,sm,S2J3B1P1;72,Gyrocopter,gyrocopter,gr,M2P2;73,Alchemist,alchemist,sm,P2H3A1K1S1;74,Invoker,invoker,ir,M3V1I1A1X1;75,Silencer,silencer,ir,X3M2;76,Outworld Devourer,obsidian_destroyer,ir,M2S2P1;77,Lycan,lycan,sm,P3L2;78,Brewmaster,brewmaster,um,A2E1P1;79,Shadow Demon,shadow_demon,ir,S2W2M1;80,Lone Druid,lone_druid,gr,P2L2X1;81,Chaos Knight,chaos_knight,sm,S2L3P2;82,Meepo,meepo,um,L3X1M1;83,Treant Protector,treant,sm,A3I1H1;84,Ogre Magi,ogre_magi,sm,S2M2K1;85,Undying,undying,sm,L1H1M1K1;86,Rubick,rubick,ir,S2M2;87,Disruptor,disruptor,ir,X3A2M1;88,Nyx Assassin,nyx_assassin,um,I3S1M2A1;89,Naga Siren,naga_siren,gm,L3X1A1P1;90,Keeper of the Light,keeper_of_the_light,ir,M2;91,Io,wisp,ur,H2W1V1;92,Visage,visage,ur,L2P1M1A1;93,Slark,slark,gm,V3I2P2H2X1J1;94,Medusa,medusa,gr,P3K2A1;95,Troll Warlord,troll_warlord,gr,P3A1J1;96,Centaur Warrunner,centaur,sm,A2K2J1S1;97,Magnus,magnataur,um,A3P1;98,Timbersaw,shredder,sm,H2K2B2M2;99,Bristleback,bristleback,sm,K3B3H1P1;100,Tusk,tusk,sm,A1J2S1;101,Skywrath Mage,skywrath_mage,ir,M3X3S1;102,Abaddon,abaddon,um,H2W1X1K1;103,Elder Titan,elder_titan,sm,A2M1;104,Legion Commander,legion_commander,sm,S3J2H1P2;105,Techies,techies,ur,A1M3I1;106,Ember Spirit,ember_spirit,gm,V3M2X1;107,Earth Spirit,earth_spirit,sm,A2X2V2M1J1;108,Underlord,abyssal_underlord,sm,X2M1K2A1;109,Terrorblade,terrorblade,gm,P3L2S1;110,Phoenix,phoenix,sr,A2M2H2;111,Oracle,oracle,ir,H3W3;112,Winter Wyvern,winter_wyvern,ir,S2A2W1H1;113,Arc Warden,arc_warden,ur,P2L1M1;114,Monkey King,monkey_king,gm,P3A1V1J1;119,Dark Willow,dark_willow,ir,A2X2M2;120,Pangolier,pangolier,um,A2V2;121,Grimstroke,grimstroke,ir,X3S2M2;123,Hoodwink,hoodwink,gr,M2V1S1P1A1;126,Void Spirit,void_spirit,um,V3M2X1J2;128,Snapfire,snapfire,ur,M2A1;129,Mars,mars,sm,A3P1;131,Ring Master,ringmaster,ir,A2M1W1;135,Dawnbreaker,dawnbreaker,sm,H2A1P1J1;136,Marci,marci,um,J2A1P2S1;137,Primal Beast,primal_beast,sm,A3J2K2P1S1;138,Muerta,muerta,ir,P2M2S1W1;145,Kez,kez,gm,P2V2X2;150,Bex,bex,ir,M3S1A1;155,Largo,largo,sm,H2M1A1S1".split(";").map(l => { const [id, n, s, a, t] = l.split(","); return {id: +id, n, s, a: a[0], cerca: a[1] === "m", t: Object.fromEntries([...t.matchAll(/(\w)(\d)/g)].map(x => [x[1], +x[2]]))}; }).sort((a, b) => a.n.localeCompare(b.n));
  const POR = new Map(HE.map(h => [h.id, h])), IT = new Map("1,blink,Blink Dagger,2250;48,travel_boots,Boots of Travel,2500;50,phase_boots,Phase Boots,1450;63,power_treads,Power Treads,1400;65,hand_of_midas,Hand of Midas,2200;67,oblivion_staff,Oblivion Staff,1625;69,pers,Perseverance,1400;79,mekansm,Mekansm,1775;81,vladmir,Vladmir's Offering,2200;90,pipe,Pipe of Insight,3725;96,sheepstick,Scythe of Vyse,5200;98,orchid,Orchid Malevolence,3275;100,cyclone,Eul's Scepter of Divinity,2600;102,force_staff,Force Staff,2200;104,dagon,Dagon,3000;108,ultimate_scepter,Aghanim's Scepter,4200;110,refresher,Refresher Orb,5000;112,assault,Assault Cuirass,5125;114,heart,Heart of Tarrasque,5300;116,black_king_bar,Black King Bar,4050;119,shivas_guard,Shiva's Guard,4500;121,bloodstone,Bloodstone,4700;123,sphere,Linken's Sphere,4800;125,vanguard,Vanguard,1700;127,blade_mail,Blade Mail,2350;129,soul_booster,Soul Booster,3000;133,rapier,Divine Rapier,5600;135,monkey_king_bar,Monkey King Bar,5000;137,radiance,Radiance,4700;139,butterfly,Butterfly,5000;141,greater_crit,Daedalus,5200;143,basher,Skull Basher,2875;145,bfury,Battle Fury,3900;147,manta,Manta Style,4550;149,lesser_crit,Crystalys,2000;151,armlet,Armlet of Mordiggian,2500;152,invis_sword,Shadow Blade,3250;154,sange_and_yasha,Sange and Yasha,4000;156,satanic,Satanic,5050;158,mjollnir,Mjollnir,5500;160,skadi,Eye of Skadi,5900;162,sange,Sange,2000;164,helm_of_the_dominator,Helm of the Dominator,2550;166,maelstrom,Maelstrom,2950;168,desolator,Desolator,3500;170,yasha,Yasha,2000;172,mask_of_madness,Mask of Madness,1800;174,diffusal_blade,Diffusal Blade,2500;176,ethereal_blade,Ethereal Blade,5200;180,arcane_boots,Arcane Boots,1500;185,ancient_janggo,Drum of Endurance,1625;190,veil_of_discord,Veil of Discord,1700;206,rod_of_atos,Rod of Atos,2250;208,abyssal_blade,Abyssal Blade,6150;210,heavens_halberd,Heaven's Halberd,2400;220,travel_boots_2,Boots of Travel 2,4500;223,meteor_hammer,Meteor Hammer,2750;225,nullifier,Nullifier,4350;226,lotus_orb,Lotus Orb,3850;229,solar_crest,Solar Crest,2575;231,guardian_greaves,Guardian Greaves,4350;232,aether_lens,Aether Lens,2100;235,octarine_core,Octarine Core,5100;236,dragon_lance,Dragon Lance,2000;242,crimson_guard,Crimson Guard,3725;247,moon_shard,Moon Shard,4000;249,silver_edge,Silver Edge,5700;250,bloodthorn,Bloodthorn,6250;252,echo_sabre,Echo Sabre,2700;254,glimmer_cape,Glimmer Cape,2150;256,aeon_disk,Aeon Disk,3000;259,kaya,Kaya,2000;263,hurricane_pike,Hurricane Pike,4550;267,spirit_vessel,Spirit Vessel,2725;269,holy_locket,Holy Locket,2250;273,kaya_and_sange,Kaya and Sange,4000;277,yasha_and_kaya,Yasha and Kaya,4000;534,witch_blade,Witch Blade,2775;598,mage_slayer,Mage Slayer,3100;600,overwhelming_blink,Overwhelming Blink,6800;603,swift_blink,Swift Blink,6800;604,arcane_blink,Arcane Blink,6800;609,aghanims_shard,Aghanim's Shard,1400;610,wind_waker,Wind Waker,6800;635,helm_of_the_overlord,Helm of the Overlord,5650;692,eternal_shroud,Eternal Shroud,3900;931,boots_of_bearing,Boots of Bearing,4225;939,harpoon,Harpoon,4700;1076,specialists_array,Specialist's Array,2550;1097,disperser,Disperser,6100;1107,phylactery,Phylactery,2600;1466,gungir,Gleipnir,4650;1806,devastator,Parasma,5975;1808,angels_demise,Khanda,5600;1852,essence_distiller,Essence Distiller,1775;1854,consecrated_wraps,Consecrated Wraps,2600;1856,crellas_crozier,Crella's Crozier,4800;1858,hydras_breath,Hydra's Breath,5900;1944,ristuls_devotion,Ristul's Devotion,3800;1946,starforge,Starforge,6000;1948,skypiercer,Skypiercer,6000;1953,berserkers_sabatons,Sabatons of Mordiggian,5950;1955,caduceus,Caduceus,5400".split(";").map(l => { const [id, k, n, c] = l.split(","); return [id, {k, n, c: +c}]; })), PRE = new Map([...IT.values()].map(x => [x.k, x]));
  for (const [k, n, c] of [["magic_wand", "Magic Wand", 460], ["infused_raindrop", "Infused Raindrops", 225], ["ghost", "Ghost Scepter", 1500], ["pavise", "Pavise", 1250], ["dust", "Dust of Appearance", 80], ["ward_sentry", "Sentry Ward", 50], ["gem", "Gem of True Sight", 900]]) PRE.set(k, {k, n, c});
  const ALIAS = {am: 1, bs: 4, cm: 5, es: 7, jugg: 8, sf: 11, pl: 12, sk: 16, ss: 27, vs: 20, venge: 20, wr: 21, wd: 30, tide: 29, necro: 36, wl: 37, bm: 38, qop: 39, veno: 40, fv: 41, void: 41, wk: 42, dp: 43, pa: 44, ta: 46, dk: 49, clock: 51, np: 53, furion: 53, ls: 54, naix: 54, ds: 55, omni: 57, ench: 58, ns: 60, brood: 61, bh: 62, bat: 65, aa: 68, sb: 71, bara: 71, gyro: 72, alch: 73, od: 76, sd: 79, ld: 80, ck: 81, treant: 83, ogre: 84, naga: 89, kotl: 90, wisp: 91, troll: 95, cent: 96, mag: 97, timber: 98, bb: 99, sky: 101, aba: 102, et: 103, lc: 104, ember: 106, earth: 107, pit: 108, tb: 109, ww: 112, arc: 113, mk: 114, willow: 119, pango: 120, grim: 121, hood: 123, snap: 128, dawn: 135, pb: 137};
  const PEL = {
    M: ["Daño mágico", "Magic damage"], P: ["Golpes físicos", "Physical attacks"], A: ["Control en área", "Area stuns"], S: ["Hechizos dirigidos", "Targeted spells"], X: ["Silencios y ataduras", "Silences and roots"], J: ["Te saltan encima", "They jump on you"],
    V: ["Se escapan", "They slip away"], H: ["Se curan mucho", "Heavy healing"], K: ["Mucha vida", "Very tanky"], E: ["Esquivan golpes", "Evasion"], I: ["Invisibles", "Invisibility"], L: ["Ilusiones y criaturas", "Illusions and summons"], B: ["Pasivas fuertes", "Strong passives"], W: ["Protecciones", "Saves and buffs"], D: ["Dependen del maná", "Mana dependent"]};
  // Efectos que ni el Black King Bar frena
  const PASA = {2: "Berserker's Call", 3: "Fiend's Grip", 14: "Dismember", 20: "Nether Swap", 33: "Black Hole", 38: "Primal Roar", 41: "Chronosphere", 59: "Life Break", 65: "Flaming Lasso", 69: "Doom", 71: "Nether Strike", 75: "Global Silence", 83: "Overgrowth", 94: "Stone Gaze", 97: "Reverse Polarity", 100: "Walrus Kick", 104: "Duel", 112: "Winter's Curse", 137: "Pulverize"};
  // objeto: qué tanto le sirve a cada rol (1 a 5), contra qué, qué hace, y quién lo puede usar (m cerca, r lejos, g agilidad)
  const OB = {
    magic_wand: [[.8, .8, .9, .9, .9], {M: .5, X: .3, S: .3}, "Se carga con cada hechizo que tiran cerca y te da vida y maná.", "Charges with every spell cast nearby and gives you health and mana."],
    infused_raindrop: [[.7, .9, .7, .9, .9], {M: 1}, "Cada carga bloquea 120 de daño mágico. Muy barato al principio.", "Each charge blocks 120 magic damage. Very cheap early on."],
    dust: [[.5, .5, .8, 1.2, 1.2], {I: 1.6}, "Descubre y frena a los invisibles. Llévalo siempre encima.", "Reveals and slows invisible heroes. Always carry it."],
    ward_sentry: [[0, 0, .3, 1, 1.1], {I: 1.4}, "Deja ver invisibles en una zona durante 7 minutos.", "Reveals invisible heroes in an area for 7 minutes."],
    vanguard: [[.2, .1, .9, 0, 0], {P: .8, L: 1}, "Bloquea parte de cada golpe. Bueno para aguantar la línea.", "Blocks part of every hit. Good for surviving the lane."],
    pavise: [[0, 0, .1, .8, .9], {P: .9}, "Escudo de 250 contra golpes para un aliado. Después sube a Solar Crest.", "A 250 physical shield for an ally. Later becomes Solar Crest."],
    ghost: [[.1, .22, 0, .7, .9], {P: .9, J: .3}, "4 segundos sin recibir golpes físicos. Ojo: la magia te duele más.", "4 seconds immune to physical hits. Careful: magic hurts you more."],
    black_king_bar: [[1.15, 1.1, .85, .28, .12], {A: 1.1, M: .7, X: .5, S: .5}, "Los hechizos no te hacen efecto por unos segundos.", "Spells have no effect on you for a few seconds."],
    sphere: [[.75, .8, .3, .1, .1], {S: 1.15}, "Bloquea un hechizo dirigido cada 14 segundos.", "Blocks one targeted spell every 14 seconds."],
    lotus_orb: [[.1, .25, 1, .8, .6], {S: .85, X: .8}, "Limpia a un aliado y le devuelve los hechizos al que los tira.", "Dispels an ally and sends targeted spells back."],
    aeon_disk: [[.2, .4, .35, .5, .7], {J: .8, A: .4, M: .3}, "Si te bajan de golpe, te limpia y te hace intocable 2.5 segundos.", "When you get burst, it dispels you and makes you untouchable for 2.5 seconds."],
    pipe: [[0, .1, 1, .8, .6], {M: 1.1}, "Escudo mágico de 425 para todo el equipo.", "A 425 magic shield for the whole team."],
    eternal_shroud: [[0, .25, .75, .1, 0], {M: .95}, "Mientras más magia te tiran, más resistes, y te devuelve maná.", "The more magic you take, the more you resist, and it restores mana."],
    mage_slayer: [[.5, .15, .3, .05, 0], {M: .95}, "Al que golpeas hace 40% menos daño con hechizos.", "Whoever you hit deals 40% less spell damage."],
    consecrated_wraps: [[.2, .4, .6, .5, .5], {M: .8}, "Resistencia mágica y vida a buen precio.", "Magic resistance and health at a good price."],
    glimmer_cape: [[0, 0, 0, 1, 1.05], {M: .95, J: .3}, "Esconde a un aliado y le tapa 375 de daño mágico.", "Hides an ally and absorbs 375 magic damage."],
    force_staff: [[0, .3, .15, .85, 1], {J: .95, X: .2, P: .2}, "Te saca, o saca a un aliado, de encima del enemigo.", "Pushes you or an ally out of trouble."],
    hurricane_pike: [[.65, .7, 0, .1, .1], {J: 1.1, P: .2}, "Te separa del que te salta y le sigues pegando de lejos.", "Pushes you apart from whoever jumps you while you keep attacking.", "r"],
    cyclone: [[0, .65, .1, .75, .65], {X: .75, J: .5, S: .2}, "Te levanta 2.5 segundos: te limpia y no te pueden tocar.", "Lifts you for 2.5 seconds: dispels you and nobody can touch you."],
    heavens_halberd: [[.1, 0, 1, .55, .1], {P: 1.05}, "Le quita el arma a un enemigo por 3 segundos.", "Disarms one enemy for 3 seconds."],
    crimson_guard: [[0, 0, 1, .2, .1], {P: .75, L: .9}, "Todo el equipo bloquea parte de cada golpe por 7 segundos.", "Your whole team blocks part of every hit for 7 seconds."],
    assault: [[.5, .1, .8, 0, 0], {P: .75}, "Más armadura para los tuyos y menos para ellos.", "More armor for your team and less for theirs."],
    shivas_guard: [[0, .3, .85, .3, .1], {P: .75, L: .5}, "Armadura, y ellos golpean más lento.", "Armor, and they attack slower."],
    blade_mail: [[.15, .3, 1, .2, 0], {P: .6, M: .45, J: .3}, "Les devuelve el daño que te hacen.", "Returns the damage they deal to you."],
    solar_crest: [[0, 0, .3, .9, .85], {P: .8}, "Escudo de 350 contra golpes y velocidad para un aliado.", "A 350 physical shield and speed for an ally."],
    silver_edge: [[.85, .5, .3, .05, 0], {B: 1.15}, "El primer golpe apaga las habilidades pasivas.", "The first hit turns off passive abilities."],
    monkey_king_bar: [[1.1, .5, .05, 0, 0], {E: 1.5}, "Tus golpes no fallan aunque esquiven.", "Your attacks hit through evasion."],
    orchid: [[.4, .75, .2, .4, .1], {V: .9, H: .15}, "Silencia 5 segundos: sin hechizos no se escapan. Sube a Bloodthorn.", "Silences for 5 seconds: no spells, no escape. Upgrades to Bloodthorn."],
    nullifier: [[.7, .2, .2, .2, 0], {W: 1.3, V: .25}, "Quita las protecciones una y otra vez por 4 segundos.", "Keeps removing their buffs for 4 seconds."],
    spirit_vessel: [[0, .15, .6, 1.05, .6], {H: 1.05, K: .6}, "Les quita 70% de la curación y baja vida según la que tengan.", "Cuts healing by 70% and burns health based on how much they have."],
    skadi: [[.75, .4, .05, 0, 0], {H: .8, K: .4, V: .4}, "Cada golpe frena y corta la curación a la mitad.", "Every hit slows and halves healing."],
    crellas_crozier: [[0, .25, .15, .5, .45], {P: .5, H: .7}, "Te hace inmune a golpes y les baja la curación cerca de ti.", "Makes you immune to hits and lowers healing near you."],
    sheepstick: [[0, .9, .1, .55, .6], {V: .85, P: .4, L: .25}, "Convierte a uno en animalito: no pega, no tira nada ni escapa.", "Turns one into a critter: no attacks, no spells, no escape."],
    rod_of_atos: [[0, .25, .1, .7, .6], {V: .85}, "Ata a uno 2 segundos para que no se vaya. Sube a Gleipnir.", "Roots one for 2 seconds so they cannot leave. Upgrades to Gleipnir."],
    gungir: [[.3, .5, .05, .35, .25], {V: .8, L: .7}, "Ata a todos en un área y limpia ilusiones con rayos.", "Roots everyone in an area and helps clear illusions."],
    diffusal_blade: [[.7, .3, 0, 0, 0], {D: 1.1, V: .55}, "Quema maná con cada golpe y frena.", "Burns mana with every hit and slows.", "g"],
    abyssal_blade: [[.75, 0, .35, 0, 0], {V: .85, P: .2}, "Aturde 1.6 segundos aunque tengan Black King Bar.", "Stuns for 1.6 seconds even through Black King Bar.", "m"],
    mjollnir: [[.75, .4, 0, 0, 0], {L: 1.1, E: .3}, "Los rayos saltan entre ilusiones y no fallan.", "Lightning jumps between illusions and never misses."],
    bfury: [[.6, 0, 0, 0, 0], {L: .85}, "Tus golpes alcanzan a todos los que estén juntos.", "Your hits reach everyone standing together.", "m"],
    radiance: [[.4, .1, .3, 0, 0], {L: .9, E: .5}, "Quema a todos los que tengas cerca, ilusiones incluidas.", "Burns everyone near you, illusions included.", "m"],
    hydras_breath: [[.6, .1, 0, 0, 0], {K: .9, L: .8}, "Dispara a varios a la vez y quema según la vida máxima.", "Shoots several targets and burns by max health.", "r"],
    manta: [[.8, .2, 0, 0, 0], {X: 1, S: .15}, "Al usarlo te quitas silencios y ataduras.", "Using it removes silences and roots from you.", "g"],
    guardian_greaves: [[0, 0, .7, .2, .85], {X: .6, M: .4, L: .2}, "Cura a todo el equipo y te limpia.", "Heals the whole team and dispels you."],
    mekansm: [[0, 0, .3, .2, .8], {M: .35, P: .35, L: .3}, "Cura 250 a todos. Sube a Guardian Greaves.", "Heals everyone for 250. Upgrades to Guardian Greaves."],
    butterfly: [[.6, .1, 0, 0, 0], {P: .7}, "30% de los golpes no te dan.", "30% of attacks miss you.", "g"],
    gem: [[0, 0, .3, .4, .3], {I: .8}, "Ves a los invisibles cerca de ti, pero se cae si mueres.", "Shows invisible heroes near you, but drops when you die."]
  };
  // No se piden juntos: hacen casi lo mismo
  const PAR = [["pipe", "eternal_shroud", "mage_slayer", "consecrated_wraps"], ["rod_of_atos", "gungir"], ["ghost", "crellas_crozier"], ["pavise", "solar_crest"], ["mekansm", "guardian_greaves"], ["mjollnir", "bfury", "radiance", "hydras_breath"], ["force_staff", "hurricane_pike"], ["spirit_vessel", "crellas_crozier"], ["dust", "gem"], ["orchid", "sheepstick"], ["sphere", "lotus_orb"], ["butterfly", "assault"]];
  const TRAMO = [[0, 1500, 3, T("Al empezar", "Early")], [1501, 3400, 3, T("Tus primeros objetos grandes", "Your first big items")], [3401, 9999, 4, T("Para el final", "Late game")]];

  // ---------- la cuenta ----------
  function plan(rol, yo, ellos, pop) {
    const suma = {}; for (const h of ellos) for (const [k, v] of Object.entries(h.t)) suma[k] = (suma[k] || 0) + v;
    const queda = {...suma}, sale = [], fuera = new Set(), max = pop ? Math.max(1, ...Object.values(pop)) : 0;
    for (const t of [1, 2, 0]) {   // primero lo grande, que es lo que más pesa
      const [a, b, n] = TRAMO[t], l = [];
      while (l.length < n) {
        let mejor = null, m = 0;
        for (const [k, [r, c, , , q]] of Object.entries(OB)) {
          const o = PRE.get(k); if (!o || o.c < a || o.c > b || !r[rol - 1] || fuera.has(k)) continue;
          if (yo && q && !(q === "g" ? yo.a === "g" || yo.a === "u" : (q === "m") === yo.cerca)) continue;
          let p = 0; for (const [x, v] of Object.entries(c)) p += v * Math.min(queda[x] || 0, 7);
          p *= r[rol - 1]; if (max && o.c > 1500) { const s = (pop[k] || 0) / max; p *= s > .02 ? 1.05 + Math.min(.55, s) : rol < 4 ? .6 : .85; }
          if (p > m) { m = p; mejor = k; }
        }
        if (!mejor || m < (t ? 1.15 : .9)) break;
        l.push({k: mejor, p: m}); fuera.add(mejor); for (const g of PAR) if (g.includes(mejor)) g.forEach(x => fuera.add(x));
        for (const x of Object.keys(OB[mejor][1])) if (queda[x]) queda[x] *= 1 - Math.min(.6, OB[mejor][1][x] * .55);
      }
      sale[t] = l;
    }
    return {suma, sale};
  }
  // Contra quién sirve cada objeto: los que más pesan en lo que ese objeto resuelve.
  const contra = (k, ellos) => ellos.map(h => [h, Math.max(0, ...Object.entries(OB[k][1]).filter(([, v]) => v >= .3).map(([x, v]) => (h.t[x] || 0) * v))]).filter(x => x[1] >= .8).sort((a, b) => b[1] - a[1]).map(x => x[0]);

  // ---------- pantalla ----------
  document.head.insertAdjacentHTML("beforeend", `<style>
#qc{max-width:1000px}#qc .sit{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 26px;margin:4px 0 14px;align-items:start}#qc .sit p{margin:0 0 6px;font-weight:700}#qc .ranu{display:flex;gap:8px;flex-wrap:wrap}
#qc .hu{width:74px;padding:6px 3px;min-height:86px;display:grid;justify-items:center;align-content:center;gap:4px;font-size:13px;line-height:1.05;font-weight:500;background:var(--panel);border:2px solid var(--line);overflow-wrap:anywhere}#qc .hu img{width:42px;height:42px}#qc .hu[aria-pressed=true]{border-color:var(--gold);background:var(--panel);color:var(--text)}#qc .hu i{font:900 30px/1 "Grenze Gotisch",serif;color:var(--dim)}
#qc .bus1{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}#qc .bus1 input{flex:1 1 220px;margin:0;font-size:17px}
#qc .reja{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:4px;max-height:264px;overflow:auto;background:var(--panel);border-radius:12px;padding:8px}#qc .reja button{padding:3px;min-height:0;aspect-ratio:1;border:0;background:none;display:grid;place-items:center;font-size:11px;overflow:hidden}#qc .reja button:hover,#qc .reja button:focus-visible{background:var(--gold)}#qc .reja img{width:100%;max-width:40px;height:auto;aspect-ratio:1}#qc .reja .no{opacity:.13}#qc .reja .ya{opacity:.3}
#qc .pel{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 4px;padding:0;list-style:none}#qc .pel li{background:var(--panel);border-radius:10px;padding:7px 12px}#qc .pel b{color:var(--gold)}#qc .pel li:first-child{background:var(--gold);color:var(--ink)}#qc .pel li:first-child b{color:inherit}
#qc .obj{display:grid;gap:8px;margin:0;padding:0;list-style:none;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}#qc .obj li{background:var(--panel);border-radius:12px;padding:12px;display:grid;grid-template-columns:62px minmax(0,1fr);gap:4px 12px;align-content:start}
#qc .obj .ico{width:62px;height:45px;border-radius:6px;background:var(--line);grid-row:span 2}#qc .obj b{font-size:19px;line-height:1.1}#qc .obj .co{color:var(--gold);font-variant-numeric:tabular-nums}#qc .obj p{margin:0;grid-column:1/-1}#qc .obj .con{display:flex;gap:4px;align-items:center;flex-wrap:wrap;grid-column:1/-1;font-size:15px;color:var(--dim)}#qc .obj .con img{width:28px;height:28px}
#qc .popu{display:flex;gap:8px;flex-wrap:wrap}#qc .popu span{display:flex;gap:8px;align-items:center;background:var(--panel);border-radius:10px;padding:6px 12px 6px 6px}#qc .popu img{width:44px;height:32px;border-radius:4px}
#qc .sac{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:8px}#qc .sac li{display:grid;grid-template-columns:112px minmax(0,1fr) auto;gap:8px 14px;align-items:center;background:var(--panel);border-radius:4px 16px 16px 4px;border-left:5px solid #7bdc8b;overflow:hidden;padding:0 14px 0 0}#qc .sac img{width:112px;height:100%;min-height:76px;object-fit:cover}#qc .sac b{display:block;font-size:21px;line-height:1.15}#qc .sac div{padding:8px 0;line-height:1.25}#qc .sac small{display:block;color:var(--dim);font-size:15px}@media(max-width:560px){#qc .sac li{grid-template-columns:84px minmax(0,1fr)}#qc .sac img{width:84px;grid-row:span 2}#qc .sac div{padding:8px 0 0}#qc .sac button{justify-self:start;margin:0 0 10px;min-height:44px}}
#qc .ojo{border-left:4px solid var(--gold);padding:2px 0 2px 12px;margin:0 0 10px;max-width:70ch}
#qc .obj+.dim,#qc .popu+.dim{margin-top:12px}@media(min-width:1000px){.top #tabs button{padding:6px clamp(4px,.42vw,11px)}}
@media(max-width:700px){#qc .sit{grid-template-columns:minmax(0,1fr)}#qc .hu{width:calc((100% - 16px)/3)}#qc .sit>div:first-child .hu{width:100%;min-height:0;grid-template-columns:auto auto;justify-content:center;align-items:center}}
</style>`);
  const CDN = "https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/", cara = h => `<img loading="lazy" width="42" height="42" alt="" src="${CDN}heroes/icons/${h.s}.png">`, ico = (k, c = "ico") => `<img class="${c}" loading="lazy" width="62" height="45" alt="" src="${CDN}items/${k}.png">`;
  const ROL = EN ? ["Carry", "Mid", "Offlane", "Support", "Hard support"] : ["Carry", "Mid", "Offlane", "Soporte", "Soporte duro"], f = n => n.toLocaleString(EN ? "en" : "es"), lista = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + T(" y ", " and ") + l.at(-1);
  const g = readJson("dota-compras", {}), S = {rol: [1, 2, 3, 4, 5].includes(g.rol) ? g.rol : 0, yo: POR.has(g.yo) ? g.yo : 0, e: (Array.isArray(g.e) ? g.e : []).filter(x => POR.has(x)).slice(0, 5)};
  let pone = "e", filtro = "", pops = {}, caja = null;
  const guarda = () => keep("dota-compras", S);
  // Lo más comprado con tu héroe. Se guarda una semana.
  async function trae(id) {
    if (!id || pops[id]) return; const c = readJson("dota-pop-" + id, null); if (c?.at > Date.now() - 6048e5) { pops[id] = c.v; return; }
    pops[id] = {};
    try {
      const r = await fetch(`https://api.opendota.com/api/heroes/${id}/itemPopularity`, {signal: AbortSignal.timeout(12000)}); if (!r.ok) throw 0;
      const d = await r.json(), v = {}; for (const t of ["mid_game_items", "late_game_items"]) for (const [i, n] of Object.entries(d?.[t] || {})) { const o = IT.get(i); if (o && Number.isFinite(n)) v[o.k] = (v[o.k] || 0) + n; }
      if (Object.keys(v).length) { pops[id] = v; keep("dota-pop-" + id, {at: Date.now(), v}); pinta(); }
    } catch (e) { setTimeout(() => { delete pops[id]; }, 6e4); }
  }
  const llano1 = s => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  const busca = t => { const q = llano1(t); if (!q) return []; const a = POR.get(ALIAS[q]), l = HE.filter(h => llano1(h.n).startsWith(q) || h.n.toLowerCase().split(/[\s-]+/).some(p => llano1(p).startsWith(q))), r = HE.filter(h => llano1(h.n).includes(q)); return [...new Set([a, ...l, ...r])].filter(Boolean); };
  function mete(id) {
    if (S.yo === id || S.e.includes(id)) { if (S.yo === id) S.yo = 0; S.e = S.e.filter(x => x !== id); }
    else if (pone === "yo") { S.yo = id; pone = "e"; } else { if (S.e.length > 4) return; S.e.push(id); }
    guarda();
  }
  function resultado() {
    const ellos = S.e.map(x => POR.get(x)), yo = POR.get(S.yo), pop = pops[S.yo] && Object.keys(pops[S.yo]).length ? pops[S.yo] : null;
    if (!S.rol || !ellos.length) return `<p>${!S.rol ? T("Escoge tu rol y toca los héroes que tienes en contra.", "Choose your role and tap the heroes you are against.") : T("Ahora toca los héroes que tienes en contra. Con uno ya te recomienda algo.", "Now tap the heroes you are against. One is enough to get a recommendation.")}</p>`;
    const {suma, sale} = plan(S.rol, yo, ellos, pop), pel = Object.entries(suma).filter(([k]) => PEL[k]).sort((a, b) => b[1] - a[1]).filter(x => x[1] >= Math.min(3, ellos.length + 1)).slice(0, 4);
    const quien = k => ellos.filter(h => h.t[k]).sort((a, b) => b.t[k] - a.t[k]).slice(0, 3).map(h => h.n), h = [];
    if (pel.length) h.push(`<h2>${T("De qué te tienes que cuidar", "What to watch out for")}</h2><ul class="pel">${pel.map(([k]) => `<li><b>${PEL[k][EN ? 1 : 0]}:</b> ${esc(lista(quien(k)))}</li>`).join("")}</ul>`);
    TRAMO.forEach(([, , , t], i) => {
      if (!sale[i]?.length) return;
      h.push(`<h2>${t}</h2><ul class="obj">${sale[i].map(({k}) => { const o = PRE.get(k), c = contra(k, ellos).slice(0, 5), q = OB[k], solo = !yo && q[4], pasa = k === "black_king_bar" ? ellos.filter(x => PASA[x.id]).map(x => `${PASA[x.id]} (${x.n})`) : [];
        return `<li>${ico(k)}<b>${esc(o.n)}</b><span class="co">${f(o.c)} ${T("de oro", "gold")}</span><p>${q[EN ? 3 : 2]}${solo ? ` ${q[4] === "m" ? T("Solo si peleas de cerca.", "Melee heroes only.") : q[4] === "r" ? T("Solo si atacas de lejos.", "Ranged heroes only.") : T("Mejor en héroes de agilidad.", "Best on agility heroes.")}` : ""}${pasa.length ? ` ${T("No frena", "It does not stop")} ${esc(lista(pasa))}.` : ""}</p>${c.length ? `<div class="con">${T("Contra", "Against")} ${c.map(x => `<img loading="lazy" width="28" height="28" alt="${esc(x.n)}" title="${esc(x.n)}" src="${CDN}heroes/icons/${x.s}.png">`).join("")}</div>` : ""}</li>`; }).join("")}</ul>`);
    });
    const ojo = [], ven = ellos.filter(x => [28, 62, 22].includes(x.id)).map(x => x.n);
    if (ven.length) ojo.push(T(`No confíes en la invisibilidad: ${lista(ven)} te puede${ven.length > 1 ? "n" : ""} ver.`, `Do not rely on invisibility: ${lista(ven)} can reveal you.`));
    if (S.e.includes(68)) ojo.push(T("Ancient Apparition bloquea la curación con su definitiva. No gastes de más en objetos que curan.", "Ancient Apparition blocks healing with his ultimate. Do not overspend on healing items."));
    if (S.e.includes(7)) ojo.push(T("Earthshaker pega más mientras más unidades haya juntas. Cuidado con ilusiones y criaturas.", "Earthshaker hits harder the more units are grouped. Careful with illusions and summons."));
    if (S.e.includes(1)) ojo.push(T("Anti-Mage quema maná. No pelees contra él con el maná vacío: su definitiva te mata.", "Anti-Mage burns mana. Do not fight him with an empty mana pool: his ultimate kills you."));
    if (ojo.length) h.push(`<h2>${T("Ojo", "Careful")}</h2>${ojo.map(x => `<p class="ojo">${esc(x)}</p>`).join("")}`);
    if (yo) {
      const top = pop ? Object.entries(pop).filter(([k]) => !/boots|treads|dragon_lance|^sange$|^yasha$|^kaya$|lesser_crit|soul_booster/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 7) : [];
      if (top.length) h.push(`<h2>${T("Lo que más se compra con", "Most bought on")} ${esc(yo.n)}</h2><div class="popu">${top.map(([k]) => `<span>${ico(k, "")}${esc(PRE.get(k).n)}</span>`).join("")}</div><p class="dim">${T("Es la base de tu héroe. Mézclala con lo de arriba según cómo vaya la partida.", "This is your hero's base build. Mix it with the items above depending on the game.")}</p>`);
    }
    h.push(`<p class="dim">${T("Es una guía para el parche 7.42, no una regla. Si vas perdiendo, compra primero lo que te mantenga vivo. Las compras por héroe son de OpenDota.", "This is a guide for patch 7.42, not a rule. If you are behind, buy what keeps you alive first. Purchases by hero come from OpenDota.")}</p>`);
    return h.join("");
  }
  // ---------- qué héroe sacar ----------
  // Sale del servidor (servidor/contra.js): partidas públicas, y primero los héroes que tú juegas.
  let CO = null, pidio = "", mandado = ""; const LO = () => window.lobby, mio = () => window.perfil?.mio?.();
  function sacar() {
    if (!S.e.length || S.yo) return ""; const t = `<h2>${T("Qué héroe sacar", "Which hero to pick")}</h2>`; if (!mio()) return `${t}<p>${T("Entra con Steam y te decimos cuáles convienen, empezando por los que ya juegas.", "Sign in with Steam and we tell you which ones suit you, starting with the ones you play.")}</p><button class="go2" data-steam="1">${T("Entrar con Steam", "Sign in with Steam")}</button>`;
    const k = S.e.join(); if (k !== pidio && LO()?.listo?.()) { pidio = k; LO().manda({k: "contra", e: S.e}); } if (!CO || CO.e.join() !== k) return `${t}<p>${T("Buscando…", "Looking…")}</p>`; if (!CO.l.length) return `${t}<p>${T("No encontramos uno claro contra esos héroes.", "No clear pick against those heroes.")}</p>`;
    return `${t}<ul class="sac">${CO.l.map(x => { const h = POR.get(x.h); return h ? `<li><img alt="" loading="lazy" src="${CDN}heroes/${h.s}.png"><div><b>${esc(h.n)}</b><span>${T(`Gana el ${Math.round(x.p * 100)}% contra ellos. Le va mejor contra ${esc(x.d)}.`, `Wins ${Math.round(x.p * 100)}% against them. Does best against ${esc(x.d)}.`)}</span><small>${x.se ? T(`Tú ganaste ${x.m[1]} de ${x.m[0]} con este héroe.`, `You won ${x.m[1]} of ${x.m[0]} with this hero.`) : T("Todavía no lo juegas mucho.", "You don't play this one much yet.")}</small></div><button data-qh="${x.h}" data-qyo="1">${T("Lo saco", "Pick it")}</button></li>` : ""; }).join("")}</ul>${CO.ab ? "" : `<p>${T("Con la suscripción salen los tres mejores, y en la app de PC aparecen solos encima de Dota al elegir.", "With the subscription you see the best three, and in the PC app they show up by themselves over Dota while picking.")} <button data-qsus="1">${T("Ver la suscripción", "See the subscription")}</button></p>`}<p class="dim">${T("Con partidas públicas de los últimos días. Es una ayuda: cuenta más que sepas jugarlo.", "From public matches of the last few days. It is a hint: knowing the hero matters more.")}</p>`;
  }
  // La app dice qué héroes vio en pantalla. Si los corriges aquí mientras eligen, ella usa los tuyos.
  const W = window.chrome?.webview && /LaEscuadraApp/.test(navigator.userAgent) ? window.chrome.webview : null, V17 = W && +(/LaEscuadraApp\/(\d+)/.exec(navigator.userAgent)?.[1] || 0) >= 17; let visto = 0;
  if (V17) W.addEventListener("message", e => { const m = /^heroes:([\d,]*)\|(\d+)$/.exec(String(e.data)); if (!m) return; visto = Date.now(); const l = m[1].split(",").map(Number).filter(x => POR.has(x)).slice(0, 5); S.e = l; S.yo = POR.has(+m[2]) && !l.includes(+m[2]) ? +m[2] : 0; mandado = l.join(); guarda(); trae(S.yo); pinta(); });
  let rolD = -1; const avisaApp = () => { if (!V17) return; if (S.rol && S.rol !== rolD) { rolD = S.rol; W.postMessage("pon:rol=" + S.rol); } if (Date.now() - visto < 12e4 && S.e.join() !== mandado) { mandado = S.e.join(); W.postMessage("rival:" + mandado); } }; setTimeout(avisaApp, 6000);
  if (window.lobby?.LLEGA) lobby.LLEGA.contra = d => { CO = d; pinta(); }; else addEventListener("load", () => { if (window.lobby?.LLEGA) lobby.LLEGA.contra = d => { CO = d; pinta(); }; });
  const ranura = (id, k, i) => { const h = POR.get(id), a = !h && pone === k && (k === "yo" || i === S.e.length); return `<button class="hu" ${h ? `data-qx="${id}" aria-label="${T("Quitar", "Remove")} ${esc(h.n)}"` : `data-qp="${k}" aria-pressed="${a}" aria-label="${k === "yo" ? T("Escoger tu héroe", "Choose your hero") : T("Agregar un enemigo", "Add an enemy")}"`}>${h ? cara(h) + esc(h.n) : `<i aria-hidden="true">+</i>${k === "yo" ? T("Tu héroe", "Your hero") : T("Enemigo", "Enemy")}`}</button>`; };
  const reja = () => { const l = filtro ? new Set(busca(filtro)) : null; return HE.map(h => `<button type="button" data-qh="${h.id}" title="${esc(h.n)}" aria-label="${esc(h.n)}" class="${l && !l.has(h) ? "no" : ""}${S.yo === h.id || S.e.includes(h.id) ? " ya" : ""}">${cara(h)}</button>`).join(""); };
  function pinta() {
    if (view !== "items") return; const v = $("view");
    if (!caja || caja.parentNode !== v) {
      caja = document.createElement("div"); caja.id = "qc"; caja.dataset.es = "1"; v.replaceChildren(caja);
      caja.innerHTML = `<h2>${T("Qué comprar", "What to buy")}</h2><div class="bar" id="qrol" role="group" aria-label="${T("Tu rol", "Your role")}"></div><div class="sit"></div><form class="bus1" style="margin:0 0 10px;padding:0;border:0;background:none"><input id="qbus" autocomplete="off" enterkeyhint="done" aria-label="${T("Buscar héroe", "Search hero")}" placeholder="${T("Escribe: pudge, lion, pa…", "Type: pudge, lion, pa…")}"><button type="button" data-qv="1">${T("Empezar de nuevo", "Start over")}</button></form><div class="reja"></div><div id="qres" aria-live="polite"></div>`;
    }
    caja.querySelector("#qrol").innerHTML = ROL.map((t, i) => `<button data-qr="${i + 1}" aria-pressed="${S.rol === i + 1}">${i + 1}. ${t}</button>`).join("");
    caja.querySelector(".sit").innerHTML = `<div><p>${T("Tú", "You")}</p><div class="ranu">${ranura(S.yo, "yo", 0)}</div></div><div><p>${T("En contra", "Against")}</p><div class="ranu">${[0, 1, 2, 3, 4].map(i => ranura(S.e[i], "e", i)).join("")}</div></div>`;
    const re = caja.querySelector(".reja"), y = re.scrollTop; re.innerHTML = reja(); re.scrollTop = y; re.hidden = S.e.length > 4 && pone !== "yo"; caja.querySelector("#qres").innerHTML = sacar() + resultado(); trae(S.yo); avisaApp();
  }
  const draw1 = draw; draw = function () { draw1(); if (view === "items") { $("range").hidden = true; if (!S.rol && window.perfil?.mio?.()) S.rol = roleOf(yo.id) || 0; } pinta(); };
  document.addEventListener("click", e => {
    const b = e.target.closest?.("#qc button")?.dataset; if (!b) return;
    if (b.qsus) { view = "premios"; draw(); scrollTo(0, 0); return; } if (b.qyo) pone = "yo";
    if (b.qr) S.rol = +b.qr; else if (b.qp) { pone = b.qp; if (matchMedia("(pointer:fine)").matches) caja.querySelector("#qbus").focus(); } else if (b.qx) mete(+b.qx); else if (b.qh) { mete(+b.qh); if (filtro) { filtro = ""; caja.querySelector("#qbus").value = ""; } } else if (b.qv) { S.yo = 0; S.e = []; pone = "e"; filtro = ""; caja.querySelector("#qbus").value = ""; } else return;
    guarda(); pinta();
  });
  // Se pueden escribir varios: «pudge, lion, pa». Con Enter entran todos.
  document.addEventListener("input", e => { if (e.target.id === "qbus") { filtro = e.target.value.split(/[,;\n]/).pop(); if (filtro) caja.querySelector(".reja").hidden = false; caja.querySelector(".reja").innerHTML = reja(); } });
  document.addEventListener("submit", e => { if (!e.target.closest("#qc")) return; e.preventDefault(); const i = caja.querySelector("#qbus"); for (const t of i.value.split(/[,;\n]/)) { const h = busca(t)[0]; if (h && S.yo !== h.id && !S.e.includes(h.id)) mete(h.id); } i.value = filtro = ""; pinta(); });
  window.compras = {plan, contra, HE, OB, PRE, POR, yo(id) { if (!POR.has(id) || S.yo === id) return; S.yo = id; S.e = S.e.filter(x => x !== id); guarda(); trae(id); pinta(); }, otra() { S.e = []; S.yo = 0; pone = "e"; guarda(); pinta(); }};
  if (data) draw();
})();
