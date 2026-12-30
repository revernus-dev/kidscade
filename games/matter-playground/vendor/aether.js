/* =====================================================================
   AETHER SAND  —  a high-fidelity falling-sand simulator
   Vanilla JS · cellular-automata + real heat field + ballistic particles

   © 2026 Ori Iscovici (isco-tec) · https://labs.iscovici.com
   Live:    https://isco-tec.github.io/aether-sand/
   License: code is MIT; the work as a whole is CC BY 4.0.
            Free to use & remix — just credit Ori Iscovici / labs.iscovici.com.

   NOTE ON FILE SIZE: this is deliberately ONE file. The whole point is that
   index.html / style.css / script.js paste straight into CodePen's three panels
   and deploy as a plain static site — no build step, no bundler. That single-file
   constraint is intentional, so this file knowingly exceeds the usual ~800-line
   per-file guideline. It stays navigable via clearly-sectioned regions (search for
   the banner comments made of equals-signs) and a boot-time material-integrity check
   rather than by splitting into modules that would need a bundler to ship.
   ===================================================================== */

// Modified by Kidscade: separate classroom UI, expanded palette, fixed-size board and local snapshots.
(() => {
  "use strict";
  try { console.log("%cAether Sand%c — by Ori Iscovici · labs.iscovici.com",
    "font-weight:700;color:#ffb454", "color:#9aa0b5"); } catch(_) {}

  /* ============================ Material IDs ======================== */
  const EMPTY=0, WALL=1, SAND=2, RAINBOW=3, WATER=4, ICE=5, SNOW=6, SALT=7,
        OIL=8, ACID=9, LAVA=10, FIRE=11, SMOKE=12, STEAM=13, WOOD=14,
        PLANT=15, GLASS=16, STONE=17, METAL=18, GUNPOWDER=19, FIREWORK=20,
        SPARK=21, COAL=22, HEAT=23, COOL=24, CLONER=25, VOID=26,
        MERCURY=27, THERMITE=28, FUSE=29,
        GOLD=30, NITRO=31, SULFUR=32, SALTPETER=33,
        CRYSTAL=34, PHILOSOPHER=35, AQUA=36,
        OBSIDIAN=37, DIAMOND=38, HYDROGEN=39, OXYGEN=40, ASH=41,
        RUST=42, CLOUD=43, LIGHTNING=44, ANTIMATTER=45,
        SLIME=46, HONEY=47, ACIDCLOUD=48, BULB=49,
        VINE=58, MOLD=59, BRINE=60, CINNABAR=61,
        LIMESTONE=62, QUICKLIME=63, SLAKEDLIME=64, CO2=65, SEED=66,
        NIGREDO=67, ALBEDO=68, CITRINITAS=69,   // the Magnum Opus stages (rubedo = PHILOSOPHER)
        SAPLING=70,
        SODIUM=71, CHLORINE=72, MAGNESIUM=73,   // reactive chemistry: alkali metal, halogen gas, the unquenchable flame
        MOLTEN_METAL=74,                         // shared molten liquid; life[] remembers which solid it freezes back to
        COPPER=75, PATINA=76, CUPRITE=77,        // copper + its two oxides (green verdigris / brown cuprite)
        TIN=78, TINPEST=79, BRONZE=80,           // tin, its cold-rot allotrope, and the Cu+Sn alloy
        STEEL=81, SILVER=82, TARNISH=83,         // carburised iron, silver + its black sulfide
        ALUMINUM=84,                             // light metal — thermite's reducer
        URANIUM=85, PLUTONIUM=86, NEUTRON=87,    // nuclear fuel, its hungrier cousin, and the chain carrier
        FALLOUT=88, CONTROL_ROD=89,              // spent fission rubble, and the boron rod that drinks neutrons
        PLASMA=90, HELIUM=91,                    // the ionised 4th state, and the inert ash of fusion
        IRON_ORE=92, MALACHITE=93, CASSITERITE=94,   // ores: hematite (iron), malachite (copper), cassiterite (tin)
        SANDSTONE=95, SLATE=96, MARBLE=97,        // the rock cycle: sedimentary, metamorphic
        NUTRIENT=98, ALGAE=99, KRILL=100, CILIATE=101,   // the food web: substrate, producer, grazer, predator
        CORPSE=102, BACILLUS=103, GLOW_KRILL=104, GLOW_CILIATE=105,   // carrion, decomposer, and the two radiation mutants
        ALGAE_SPORE=106, KRILL_CYST=107, CILIATE_CYST=108, SOIL=109;   // refuges: submerged producer seed bank + dormant resting eggs that bridge the bust → sustained oscillation
  const GRAPHITE=110, NICKEL=111, PLATINUM=112;
  const NITROGEN=113, NEON=114, ARGON=115, SILICON=116, BRINE_ICE=117, WICK_FLAME=118, WAX=119;
  const MUD=120, WET=121, BRICK=122, PRISM=123, FLOUR=124, DOUGH=125, BREAD=126, CORN=127, POP=128, SUGAR=129, SYRUP=130, CARAMEL=131, MAGIC=132, BLOOM=133,
        BERRY=134,JUICE=135,ICEPOP=136,JAM=137,TOAST=138,MILK=139,CREAMICE=140,
        EGG=141,COOKED=142,CAKE=143,BATTER=144,STARICE=145,STARMIST=146,CLAY=147,SOFTCLAY=148,POTTERY=149,GLAZE=150, ZINC=151, COBALT=152, CUSO4=153, ZNSO4=154, COSO4=155, FESO4=156;   // refuges: submerged producer seed bank + dormant resting eggs that bridge the bust → sustained oscillation
  // (ids 50–57 retired with the old "Circuits" engineering kit — electricity is
  //  kept as a physical phenomenon only: sparks, lightning, charge, glowing bulbs)

  // cell types
  const STATIC=0, POWDER=1, LIQUID=2, GAS=3, TOOL=4;

  const AMBIENT = 20;
  const TAU = 6.2832;   // 2π — a full turn, for random-angle particle emission

  /* ============================ Material table ===================== */
  // trans: phase transitions by temperature [{c:+1 above / -1 below, t, to, p}]
  const M = {
    [ZINC]: {name:"Zinc",type:STATIC,d:1e4,c1:[182,206,221],c2:[113,154,182],k:.44},
    [COBALT]: {name:"Cobalt",type:STATIC,d:1e4,c1:[163,171,198],c2:[79,92,126],k:.42},
    [CUSO4]: {name:"Copper sulfate solution",type:LIQUID,d:108,disp:5,c1:[47,165,255],c2:[24,98,213],k:.12},
    [ZNSO4]: {name:"Zinc sulfate solution",type:LIQUID,d:108,disp:5,c1:[220,238,244],c2:[167,194,205],a:180,k:.12},
    [COSO4]: {name:"Cobalt sulfate solution",type:LIQUID,d:108,disp:5,c1:[255,175,194],c2:[216,115,146],k:.12},
    [FESO4]: {name:"Iron(II) sulfate solution",type:LIQUID,d:108,disp:5,c1:[164,222,174],c2:[109,172,133],k:.12},
    [EMPTY]:    { name:"Eraser", type:TOOL,   d:0,   c1:[0,0,0],       c2:[0,0,0] },
    [MUD]: {name:"Mud",type:POWDER,d:194,c1:[102,69,54],c2:[73,43,34],k:0.1},
    [WET]: {name:"Wet sand",type:POWDER,d:205,c1:[182,139,75],c2:[154,114,55],k:0.1},
    [BRICK]: {name:"Brick",type:STATIC,d:1e4,c1:[216,100,67],c2:[150,58,40],k:0.09},
    [PRISM]: {name:"Prism",type:STATIC,d:1e4,c1:[115,255,240],c2:[255,104,255],a:185,rainbow:true,k:0.05},
    [FLOUR]: {name:"Flour",type:POWDER,d:135,c1:[255,246,221],c2:[228,213,185],k:0.06},
    [DOUGH]: {name:"Dough",type:POWDER,d:152,c1:[244,207,140],c2:[219,175,118],k:0.08},
    [BREAD]: {name:"Bread",type:POWDER,d:90,c1:[216,132,50],c2:[176,85,31],k:0.06},
    [CORN]: {name:"Corn",type:POWDER,d:147,c1:[255,207,20],c2:[237,137,23],k:0.08},
    [POP]: {name:"Popcorn",type:POWDER,d:23,c1:[255,255,234],c2:[255,234,160],k:0.05},
    [SUGAR]: {name:"Sugar",type:POWDER,d:155,c1:[250,246,255],c2:[205,214,245],k:0.07},
    [SYRUP]: {name:"Syrup",type:LIQUID,d:113,disp:3,c1:[249,195,100],c2:[210,148,55],k:0.1},
    [CARAMEL]: {name:"Caramel",type:STATIC,d:1e4,c1:[196,87,19],c2:[126,54,15],k:0.09},
    [MAGIC]: {name:"Rainbow water",type:LIQUID,d:102,disp:6,c1:[155,118,255],c2:[65,255,202],rainbow:true,k:0.11},
    [BLOOM]: {name:"Bloom",type:STATIC,d:1e4,c1:[255,126,208],c2:[112,255,208],rainbow:true,k:0.06},
    [BERRY]: {name:"Berry",type:POWDER,d:125,c1:[249,55,110],c2:[154,20,79],k:0.08},
    [JUICE]: {name:"Juice",type:LIQUID,d:106,disp:5,c1:[253,81,133],c2:[215,38,112],k:0.13},
    [ICEPOP]: {name:"Ice pop",type:STATIC,d:1e4,c1:[255,168,208],c2:[232,91,163],k:0.11,base:-12},
    [JAM]: {name:"Jam",type:LIQUID,d:132,disp:1,c1:[169,12,70],c2:[106,6,55],k:0.07},
    [TOAST]: {name:"Jam toast",type:POWDER,d:98,c1:[254,145,96],c2:[172,22,69],k:0.07},
    [MILK]: {name:"Milk",type:LIQUID,d:103,disp:5,c1:[255,255,248],c2:[212,227,248],k:0.11},
    [CREAMICE]: {name:"Frozen milk",type:STATIC,d:1e4,c1:[229,239,255],c2:[166,196,244],k:0.1,base:-12},
    [EGG]: {name:"Egg",type:LIQUID,d:111,disp:2,c1:[255,197,35],c2:[255,142,39],k:0.1},
    [COOKED]: {name:"Cooked egg",type:STATIC,d:1e4,c1:[255,249,184],c2:[247,198,63],k:0.1},
    [CAKE]: {name:"Cake",type:POWDER,d:91,c1:[255,223,181],c2:[199,129,61],k:0.06},
    [BATTER]: {name:"Batter",type:LIQUID,d:138,disp:1,c1:[255,223,131],c2:[251,189,100],k:0.08},
    [STARICE]: {name:"Star ice",type:STATIC,d:1e4,c1:[153,245,255],c2:[159,108,255],base:-15,k:0.08},
    [STARMIST]: {name:"Star mist",type:GAS,d:1,c1:[213,167,255],c2:[97,202,246],a:175,k:0.04},
    [CLAY]: {name:"Clay",type:POWDER,d:186,c1:[221,148,106],c2:[173,110,74],k:0.09},
    [SOFTCLAY]: {name:"Wet clay",type:STATIC,d:1e4,c1:[162,89,71],c2:[133,70,47],k:0.1},
    [POTTERY]: {name:"Ceramic",type:STATIC,d:1e4,c1:[255,225,174],c2:[232,174,125],k:0.07},
    [GLAZE]: {name:"Glazed ceramic",type:STATIC,d:1e4,c1:[68,208,198],c2:[23,141,149],k:0.06},
    [SOIL]: { name:"Soil", type:POWDER, d:185, c1:[147,102,63], c2:[105,69,44], k:0.07 },
    [WALL]:     { name:"Wall",   type:STATIC, d:1e5, c1:[70,74,86],    c2:[52,56,66],  k:0.05 },
    [SAND]:     { name:"Sand",   type:POWDER, d:200, c1:[233,196,106], c2:[199,158,74], k:0.05,
                  trans:[{c:1,t:1100,to:GLASS,p:0.25}] },
    [RAINBOW]:  { name:"Rainbow",type:POWDER, d:200, c1:[255,90,90],   c2:[120,90,255], k:0.05, rainbow:true },
    [WATER]:    { name:"Water",  type:LIQUID, d:100, disp:7, c1:[56,140,224], c2:[40,108,196], a:205, k:0.13,
                  trans:[{c:1,t:100,to:STEAM},{c:-1,t:0,to:ICE,p:0.18}] },
    [ICE]:      { name:"Ice",    type:STATIC, d:1e4, c1:[176,224,246], c2:[140,196,224], a:230, k:0.10, base:-12,
                  trans:[{c:1,t:0.01,to:WATER}] },
    [SNOW]:     { name:"Snow",   type:POWDER, d:50,  c1:[245,250,255], c2:[214,226,238], k:0.08, base:-3,
                  trans:[{c:1,t:1,to:WATER,p:0.3}] },
    [SALT]:     { name:"Salt",   type:POWDER, d:190, c1:[240,240,246], c2:[206,210,222], k:0.05 },
    [OIL]:      { name:"Oil",    type:LIQUID, d:80,  disp:4, c1:[86,72,58], c2:[58,48,40], a:235, k:0.04, flam:1,
                  trans:[{c:1,t:180,to:FIRE,p:0.5}] },
    [ACID]:     { name:"Acid",   type:LIQUID, d:105, disp:4, c1:[150,240,80], c2:[110,200,40], a:220, k:0.06, emit:0.35 },
    [LAVA]:     { name:"Lava",   type:LIQUID, d:160, disp:1, c1:[255,140,40], c2:[196,52,16], k:0.012, base:1100,
                  trans:[{c:-1,t:400,to:STONE,p:0.35}] },   // low conductivity: molten rock is an insulator, so it holds heat + flows far before crusting over (instead of flash-cooling mid-air)
    [FIRE]:     { name:"Fire",   type:GAS,    d:1,   c1:[255,230,150], c2:[255,80,24], k:0.2, base:650 },
    [SMOKE]:    { name:"Smoke",  type:GAS,    d:2,   c1:[54,54,62], c2:[28,28,34], a:150, k:0.05 },
    [STEAM]:    { name:"Steam",  type:GAS,    d:3,   c1:[210,218,230], c2:[170,180,196], a:120, k:0.08, base:110,
                  trans:[{c:-1,t:95,to:WATER,p:0.08}] },   // 5°C hysteresis at the selected pressure prevents rapid switching
    [WOOD]:     { name:"Wood",   type:STATIC, d:1e4, c1:[120,79,46], c2:[92,58,32], k:0.02, flam:1,
                  trans:[{c:1,t:255,to:COAL,p:0.05},{c:1,t:250,to:FIRE,p:0.4}] },
    [PLANT]:    { name:"Plant",  type:STATIC, d:1e4, c1:[86,176,74], c2:[54,128,52], k:0.03, flam:1,
                  trans:[{c:1,t:180,to:FIRE,p:0.4}] },
    [GLASS]:    { name:"Glass",  type:STATIC, d:1e4, c1:[180,220,235], c2:[150,196,214], a:120, k:0.05,
                  trans:[{c:1,t:1450,to:LAVA,p:0.04}] },
    [STONE]:    { name:"Stone",  type:STATIC, d:1e4, c1:[128,132,142], c2:[92,96,108], k:0.06,
                  trans:[{c:1,t:1300,to:LAVA,p:0.12}] },   // only thermite-level heat remelts rock; lava just flows over it
    [METAL]:    { name:"Metal",  type:STATIC, d:1e4, c1:[150,158,176], c2:[104,112,130], k:0.45, cond:1 },   // melts via upMetalMelt → molten iron (NOT lava), preserving identity for casting
    [GUNPOWDER]:{ name:"Powder", type:POWDER, d:180, c1:[70,72,80], c2:[42,44,52], k:0.05, flam:1 },
    [FIREWORK]: { name:"Firework",type:POWDER,d:150, c1:[230,90,120], c2:[120,120,200], k:0.05 },
    [SPARK]:    { name:"Spark",  type:TOOL,   d:0,   c1:[180,240,255], c2:[120,210,255] },
    [COAL]:     { name:"Coal",   type:POWDER, d:210, c1:[58,58,64], c2:[30,30,34], k:0.06, flam:1 },
    [HEAT]:     { name:"Heat",   type:TOOL,   d:0,   c1:[255,150,60], c2:[255,80,30] },
    [COOL]:     { name:"Freeze", type:TOOL,   d:0,   c1:[160,224,255], c2:[96,174,255] },
    [CLONER]:   { name:"Cloner", type:STATIC, d:1e4, c1:[120,232,200], c2:[64,168,150], k:0.05 },
    [VOID]:     { name:"Void",   type:STATIC, d:1e5, c1:[70,34,104], c2:[26,12,46], k:0.02 },
    [MERCURY]:  { name:"Mercury",type:LIQUID, d:230, disp:6, c1:[210,216,228], c2:[150,160,180], a:255, k:0.30, cond:1,
                  trans:[{c:1,t:360,to:SMOKE,p:0.05}] },
    [THERMITE]: { name:"Thermite",type:POWDER,d:215, c1:[150,116,88], c2:[100,78,60], k:0.05 },
    [FUSE]:     { name:"Fuse",   type:STATIC, d:1e4, c1:[122,98,62], c2:[86,66,42], k:0.03, flam:1 },
    [GOLD]:     { name:"Gold",   type:POWDER, d:240, c1:[255,212,64], c2:[196,148,20], k:0.25 },
    [NITRO]:    { name:"Nitro",  type:LIQUID, d:112, disp:3, c1:[180,255,90], c2:[120,210,50], a:220, k:0.04, flam:1 },   // SG ~1.6 → sinks below water (was wrongly floating)
    [SULFUR]:   { name:"Sulfur", type:POWDER, d:180, c1:[255,228,48], c2:[210,178,24], k:0.05, flam:1, trans:[{c:1,t:250,to:FIRE,p:0.3}] },   // ignites ~250C (burns blue) — the box's classic flammable powder now actually burns
    [SALTPETER]:{ name:"Saltpeter",type:POWDER,d:170, c1:[248,248,255], c2:[210,208,228], k:0.05 },
    [CRYSTAL]:  { name:"Crystal", type:STATIC, d:1e4, c1:[190,150,255], c2:[130,96,220], a:215, k:0.08, emit:0.18 },
    [PHILOSOPHER]:{ name:"Philosopher",type:STATIC,d:1e4,c1:[255,130,210],c2:[180,70,255],k:0.06,emit:0.45 },
    [AQUA]:     { name:"Aqua Regia",type:LIQUID,d:108,disp:4,c1:[255,205,255],c2:[205,125,255],a:215,k:0.06,emit:0.38 },
    [OBSIDIAN]: { name:"Obsidian",type:STATIC, d:1e4, c1:[46,42,60], c2:[20,18,30], a:255, k:0.05,
                  trans:[{c:1,t:1200,to:LAVA,p:0.05}] },
    [DIAMOND]:  { name:"Diamond", type:STATIC, d:1e4, c1:[206,242,255], c2:[150,200,238], a:170, k:0.55, emit:0.12 },
    [HYDROGEN]: { name:"Hydrogen",type:GAS,    d:0.5, c1:[232,242,255], c2:[182,202,240], a:80,  k:0.06, flam:1 },
    [OXYGEN]:   { name:"Oxygen",  type:GAS,    d:0.8, c1:[150,200,255], c2:[110,170,240], a:64,  k:0.06 },
    [ASH]:      { name:"Ash",     type:POWDER, d:42,  c1:[112,110,120], c2:[78,76,86], k:0.04 },
    [RUST]:     { name:"Rust",    type:POWDER, d:150, c1:[156,86,46], c2:[112,56,30], k:0.06 },
    [CLOUD]:    { name:"Cloud",   type:GAS,    d:1,   c1:[126,130,148], c2:[80,84,100], a:180, k:0.04 },
    [LIGHTNING]:{ name:"Lightning",type:TOOL,  d:0,   c1:[210,230,255], c2:[150,190,255] },
    [ANTIMATTER]:{name:"Antimatter",type:STATIC,d:1e5,c1:[255,96,212], c2:[150,30,160], a:255, k:0.02, emit:0.55 },
    [SLIME]:    { name:"Slime",   type:LIQUID, d:130, disp:1, c1:[126,222,96], c2:[78,168,58], a:235, k:0.05 },
    [HONEY]:    { name:"Honey",   type:LIQUID, d:148, disp:1, c1:[236,176,52], c2:[182,120,22], a:242, k:0.04, flam:1,
                  trans:[{c:1,t:210,to:FIRE,p:0.3}] },
    [ACIDCLOUD]:{ name:"Acid Cloud",type:GAS,  d:1,   c1:[156,176,82], c2:[104,124,52], a:185, k:0.04, emit:0.12 },
    [BULB]:     { name:"Bulb",    type:STATIC, d:1e4, c1:[206,206,184], c2:[150,150,128], a:205, k:0.08 },
    [VINE]:     { name:"Vine",    type:STATIC, d:1e4, c1:[82,166,68], c2:[48,118,46], k:0.03, flam:1,
                  trans:[{c:1,t:200,to:FIRE,p:0.4}] },
    [MOLD]:     { name:"Mold",    type:STATIC, d:1e4, c1:[124,150,98], c2:[78,108,70], k:0.04, flam:1,
                  trans:[{c:1,t:165,to:FIRE,p:0.35}] },
    [BRINE]:    { name:"Brine",   type:LIQUID, d:103, disp:6, c1:[72,150,168], c2:[48,116,150], a:205, k:0.12 },
    [BRINE_ICE]:{ name:"Frozen brine",type:STATIC,d:1e4,c1:[194,244,237],c2:[134,197,206],k:0.10 },
    [CINNABAR]: { name:"Cinnabar",type:POWDER, d:216, c1:[202,42,46], c2:[150,24,30], k:0.06 },
    [LIMESTONE]:{ name:"Limestone",type:STATIC,d:1e4, c1:[216,212,198], c2:[178,174,160], k:0.05 },
    [QUICKLIME]:{ name:"Quicklime",type:POWDER, d:200, c1:[240,238,230], c2:[208,206,196], k:0.06 },
    [SLAKEDLIME]:{name:"Slaked Lime",type:POWDER,d:190, c1:[228,230,226], c2:[196,198,194], k:0.06 },
    [CO2]:      { name:"Carbon Dioxide",type:GAS,d:5, c1:[108,108,116], c2:[74,74,82], a:80, k:0.05 },
    [SEED]:     { name:"Seed",    type:POWDER, d:120, c1:[150,112,62], c2:[106,78,44], k:0.04, flam:1,
                  trans:[{c:1,t:220,to:FIRE,p:0.3}] },
    [NIGREDO]:  { name:"Nigredo", type:POWDER, d:214, c1:[36,33,40], c2:[18,16,22], k:0.05 },
    [ALBEDO]:   { name:"Albedo",  type:POWDER, d:214, c1:[238,240,246], c2:[202,206,216], k:0.05 },
    [CITRINITAS]:{name:"Citrinitas",type:POWDER,d:214, c1:[242,206,74], c2:[206,168,40], k:0.05, emit:0.25 },
    [SAPLING]:  { name:"Sapling", type:STATIC, d:1e4, c1:[120,184,86], c2:[92,150,64], k:0.04, flam:1,
                  trans:[{c:1,t:200,to:FIRE,p:0.35}] },
    [SODIUM]:   { name:"Sodium",  type:POWDER, d:95,  c1:[208,210,218], c2:[150,152,166], k:0.09 },   // soft alkali metal, just lighter than water
    [CHLORINE]: { name:"Chlorine",type:GAS,    d:6,   c1:[196,224,96],  c2:[150,182,64],  a:165, k:0.04 },   // toxic halogen gas — densest common gas (above CO2's 5), famously pools low
    [MAGNESIUM]:{ name:"Magnesium",type:POWDER, d:122, c1:[212,214,220], c2:[156,158,168], k:0.1, flam:1 },
    // — Forge & foundry: a shared molten liquid (remembers its metal via life[]) and the metals that melt into it —
    [MOLTEN_METAL]:{ name:"Molten Metal",type:LIQUID, d:235, disp:1, c1:[255,170,80], c2:[150,120,140], k:0.30, base:1600, emit:0.9, a:255 },
    [COPPER]:   { name:"Copper", type:STATIC, d:1e4, c1:[201,110,66], c2:[150,74,44], k:0.50, cond:1 },
    [PATINA]:   { name:"Patina", type:STATIC, d:1e4, c1:[86,176,150], c2:[58,140,120], k:0.30 },
    [CUPRITE]:  { name:"Cuprite",type:STATIC, d:1e4, c1:[150,60,42], c2:[104,40,28], k:0.30 },
    [TIN]:      { name:"Tin",    type:STATIC, d:1e4, c1:[222,226,232], c2:[168,174,188], k:0.46, cond:1 },
    [TINPEST]:  { name:"Tin Pest",type:POWDER, d:150, c1:[150,156,168], c2:[110,116,130], k:0.40 },   // re-anneal to tin handled in upTinPest (only once SETTLED — a trans would freeze it mid-fall)
    [BRONZE]:   { name:"Bronze", type:STATIC, d:1e4, c1:[205,127,50], c2:[156,90,34], k:0.32, cond:1 },
    [STEEL]:    { name:"Steel",  type:STATIC, d:1e4, c1:[188,196,210], c2:[120,130,150], k:0.44, cond:1 },
    [SILVER]:   { name:"Silver", type:STATIC, d:1e4, c1:[232,236,242], c2:[176,184,198], k:0.50, cond:1 },
    [TARNISH]:  { name:"Tarnish",type:STATIC, d:1e4, c1:[44,42,50], c2:[26,24,30], k:0.30,
                  trans:[{c:1,t:700,to:SILVER,p:0.05}] },   // roasting above 700°C drives off the sulfur, restoring silver
    [ALUMINUM]: { name:"Aluminum",type:POWDER, d:135, c1:[206,212,224], c2:[146,154,168], k:0.50, cond:1 },
    // — Nuclear & energy: a provably-bounded fission kit (each fission consumes one fuel cell) —
    [URANIUM]:  { name:"Uranium", type:STATIC, d:1e4, c1:[86,148,92], c2:[54,104,64], k:0.20, emit:0.10 },        // radioluminescent green; fissions only when struck by a neutron
    [PLUTONIUM]:{ name:"Plutonium",type:STATIC, d:1e4, c1:[150,120,96], c2:[104,80,64], k:0.22, emit:0.18, base:120 },  // self-warm, more fissile
    [NEUTRON]:  { name:"Neutron", type:GAS,    d:0.3, c1:[214,226,255], c2:[150,176,230], a:90, k:0.04 },         // the invisible chain carrier (finite ballistic life)
    [FALLOUT]:  { name:"Fallout", type:POWDER, d:170, c1:[120,150,110], c2:[86,112,80], k:0.06, emit:0.06, base:60 },  // fission rubble; decays to ash
    [CONTROL_ROD]:{ name:"Control Rod",type:STATIC, d:1e4, c1:[40,44,54], c2:[24,26,32], k:0.40 },                // boron — drinks neutrons, scrams the pile
    // — Fusion & plasma: the energy arc's end (fission → fusion → helium) + the ionised 4th state —
    [PLASMA]:   { name:"Plasma", type:GAS,    d:0.9,  c1:[255,245,255], c2:[150,90,255], a:235, k:0.01, emit:0.95 },  // ionised gas: violet-white glow, conductive; low k so it holds its heat + glows out its full life before recombining
    [HELIUM]:   { name:"Helium", type:GAS,    d:0.18, c1:[255,247,224], c2:[255,214,150], a:70, k:0.05 },             // the lightest gas — inert fusion ash that rises + vents away
    // — Geology: ores (smelt with coal + furnace heat → metal) and the rock cycle (no thermal trans on ores: heat alone must not free the metal) —
    [IRON_ORE]: { name:"Iron Ore",type:POWDER, d:215, c1:[142,64,58], c2:[86,46,64], k:0.10 },
    [MALACHITE]:{ name:"Malachite",type:STATIC, d:1e4, c1:[60,158,120], c2:[38,96,74], k:0.06 },
    [CASSITERITE]:{ name:"Cassiterite",type:STATIC, d:1e4, c1:[64,54,52], c2:[34,28,28], k:0.06 },
    [SANDSTONE]:{ name:"Sandstone",type:STATIC, d:1e4, c1:[198,168,122], c2:[164,132,88], k:0.05, trans:[{c:1,t:1250,to:LAVA,p:0.06}] },
    [SLATE]:    { name:"Slate",  type:STATIC, d:1e4, c1:[78,84,98], c2:[54,58,70], k:0.06, trans:[{c:1,t:1300,to:LAVA,p:0.10}] },
    [MARBLE]:   { name:"Marble", type:STATIC, d:1e4, c1:[226,224,220], c2:[196,194,190], k:0.05 },
    // — Living ecosystem: a bounded radiation-biology food web (substrate → producer → grazer → predator → carrion → decomposer) —
    [NUTRIENT]: { name:"Nutrient", type:POWDER, d:185, c1:[120,150,80], c2:[88,116,56], k:0.05 },
    [ALGAE]:    { name:"Algae",  type:STATIC, d:1e4, c1:[96,200,110], c2:[52,150,72], k:0.04, flam:1, emit:0.04, trans:[{c:1,t:160,to:FIRE,p:0.35}] },
    [KRILL]:    { name:"Krill",  type:POWDER, d:96,  c1:[226,150,120], c2:[182,104,80], k:0.05 },
    [CILIATE]:  { name:"Ciliate",type:POWDER, d:104, c1:[224,96,84], c2:[170,54,48], k:0.05 },
    [CORPSE]:   { name:"Carrion",type:POWDER, d:140, c1:[96,84,72], c2:[64,54,46], k:0.05, flam:1 },
    [BACILLUS]: { name:"Bacillus",type:STATIC,d:1e4, c1:[210,200,120], c2:[170,160,86], k:0.04, flam:1, trans:[{c:1,t:150,to:FIRE,p:0.35}] },
    [GLOW_KRILL]:  { name:"Glow Krill",  type:POWDER, d:96,  a:230, c1:[150,255,170], c2:[80,210,120], k:0.05, emit:0.3 },
    [GLOW_CILIATE]:{ name:"Glow Ciliate",type:POWDER, d:104, a:230, c1:[255,120,200], c2:[190,70,150], k:0.05, emit:0.3 },
    [ALGAE_SPORE]: { name:"Algae Spore", type:STATIC, d:1e4, c1:[120,170,110], c2:[72,120,80], k:0.04, flam:1, emit:0, trans:[{c:1,t:160,to:FIRE,p:0.35}] },   // submerged grazer-proof producer seed bank
    [KRILL_CYST]:  { name:"Krill Cyst",  type:POWDER, d:94,  c1:[150,140,96], c2:[110,100,64], k:0.05 },     // dormant resting egg (drifts, d just under krill)
    [NITROGEN]: { name:"Nitrogen",type:GAS,d:2.8,c1:[182,201,248],c2:[118,133,184],a:92,k:0.05 },
    [NEON]:     { name:"Neon",type:GAS,d:2,c1:[255,195,156],c2:[216,118,91],a:92,k:0.05 },
    [ARGON]:    { name:"Argon",type:GAS,d:4,c1:[192,168,255],c2:[126,121,224],a:92,k:0.05 },
    [SILICON]:  { name:"Silicon",type:STATIC,d:1e4,c1:[122,141,171],c2:[65,79,110],k:0.4 },
    [WICK_FLAME]:{ name:"Candle flame",type:STATIC,d:1e4,c1:[255,230,100],c2:[240,80,30],k:0.15,base:620,emit:0.85 },
    [WAX]:      { name:"Candle",type:STATIC,d:1e4,c1:[255,239,193],c2:[239,183,119],k:0.02 },
    [GRAPHITE]: { name:"Graphite",type:STATIC,d:1e4,c1:[94,98,112],c2:[47,51,66],k:0.26 },
    [NICKEL]:   { name:"Nickel",type:STATIC,d:1e4,c1:[203,215,189],c2:[125,145,119],k:0.43 },
    [PLATINUM]: { name:"Platinum",type:STATIC,d:1e4,c1:[239,229,255],c2:[177,166,199],k:0.39 },
    [CILIATE_CYST]:{ name:"Ciliate Cyst",type:POWDER, d:102, c1:[150,110,104], c2:[112,72,68], k:0.05 },     // dormant predator cyst
  };

  // fast lookup arrays
  const MAXID = Math.max(...Object.keys(M).map(Number)) + 1;   // derived from the table — no manual bump when ids are added
  const MAX_SCENE_DIM = 1024;       // reject share/save scenes larger than this (covers every real world; blocks OOM payloads)
  const SCENE_VERSION = 1;          // share/save payload format version — bump if the byte layout or id meanings change
  // flat per-material lookup arrays, derived once from M — the hot loop never touches the M dictionary
  const TYPE=new Int8Array(MAXID), DENS=new Float32Array(MAXID), COND=new Float32Array(MAXID),
        EMIT=new Float32Array(MAXID), FLAM=new Uint8Array(MAXID), BASET=new Float32Array(MAXID),
        WINDF=new Float32Array(MAXID), CHCOND=new Uint8Array(MAXID),
        DISP=new Float32Array(MAXID), HASTRANS=new Uint8Array(MAXID);
  const TRANS=new Array(MAXID);     // phase-transition rule list per id (or undefined)
  for (let id=0; id<MAXID; id++){
    const m=M[id]; if(!m) continue;
    TYPE[id]=m.type; DENS[id]=m.d||0; COND[id]=m.k!=null?m.k:0.05;
    EMIT[id]=m.emit||0; FLAM[id]=m.flam?1:0; BASET[id]=m.base!=null?m.base:AMBIENT;
    DISP[id]=m.disp||0; if(m.trans){ TRANS[id]=m.trans; HASTRANS[id]=1; }
  }
  EMIT[FIRE]=1; EMIT[LAVA]=1;
  COND[EMPTY]=0.04;
  // Equal mass per occupied cell. Representative specific heat in J/(g·K).
  // Unlisted game materials use a neutral capacity, never shown as measured data.
  const specificHeat={
    [WATER]:4.186,[BRINE]:3.7,[ICE]:2.09,[SNOW]:2.09,[BRINE_ICE]:2.2,
    [SAND]:0.83,[STONE]:0.79,[GLASS]:0.84,[WOOD]:1.7,[OIL]:2,
    [COPPER]:0.387,[METAL]:0.45,[STEEL]:0.49,[SILVER]:0.235,[GOLD]:0.129,
    [ZINC]:.39,[COBALT]:.42,[CUSO4]:3.8,[ZNSO4]:3.8,[COSO4]:3.8,[FESO4]:3.8,[NICKEL]:0.44,[PLATINUM]:0.133,[SILICON]:0.71,[TIN]:0.23
  };
  const capacity=new Float64Array(MAXID).fill(1);
  for(const id of Object.keys(specificHeat))capacity[id]=specificHeat[id];
  // Compressed conductivities for classroom time scales, not SI readings.
  COND[COPPER]=0.75;COND[WOOD]=0.018;COND[SAND]=0.06;COND[WATER]=0.14;
  const exchange=new Float64Array(MAXID*MAXID);
  for(let a=0;a<MAXID;a++)for(let b=0;b<MAXID;b++){
    const ka=COND[a],kb=COND[b];
    if(!ka||!kb)continue;
    // Harmonic mean at a shared face. A symmetric cap keeps four faces
    // within 80% of the smaller heat capacity even for light metals.
    const conductance=Math.min(2*ka*kb/(ka+kb),0.8* Math.min(capacity[a],capacity[b]));
    exchange[a*MAXID+b]=conductance/(4*capacity[a]);
  }
  WINDF[NITROGEN]=WINDF[NEON]=WINDF[ARGON]=1;
  WINDF[SMOKE]=1; WINDF[STEAM]=1; WINDF[FIRE]=1; WINDF[SNOW]=0.7;
  WINDF[WATER]=0.25; WINDF[OIL]=0.25; WINDF[ACID]=0.25;
  WINDF[SAND]=0.08; WINDF[SALT]=0.08; WINDF[GUNPOWDER]=0.08; WINDF[RAINBOW]=0.08; WINDF[COAL]=0.06;
  WINDF[THERMITE]=0.06; WINDF[MERCURY]=0.04; WINDF[NITRO]=0.2;
  WINDF[SULFUR]=0.07; WINDF[SALTPETER]=0.07; WINDF[GOLD]=0.04;
  WINDF[AQUA]=0.22;
  WINDF[HYDROGEN]=1.3; WINDF[OXYGEN]=1; WINDF[ASH]=0.15; WINDF[RUST]=0.08;   // ash settles readily (low drift) rather than hanging in any faint breeze
  WINDF[SLIME]=0.04; WINDF[HONEY]=0.02; WINDF[BRINE]=0.25; WINDF[CINNABAR]=0.04;
  WINDF[QUICKLIME]=0.07; WINDF[SLAKEDLIME]=0.07; WINDF[CO2]=0.8; WINDF[SEED]=0.1;
  WINDF[NIGREDO]=0.04; WINDF[ALBEDO]=0.04; WINDF[CITRINITAS]=0.04; WINDF[SAPLING]=0;
  WINDF[CHLORINE]=0.8; WINDF[SODIUM]=0.06; WINDF[MAGNESIUM]=0.05; WINDF[IRON_ORE]=0.05;
  WINDF[NUTRIENT]=0.08; WINDF[CORPSE]=0.06; WINDF[KRILL_CYST]=0.07; WINDF[CILIATE_CYST]=0.06;   // cysts drift, dispersing the seed bank toward the regrowing frontier
  CHCOND[METAL]=1; CHCOND[WATER]=1; CHCOND[ACID]=1; CHCOND[GUNPOWDER]=1; CHCOND[FIREWORK]=1; CHCOND[MERCURY]=1; CHCOND[AQUA]=1;
  CHCOND[GOLD]=1; CHCOND[BRINE]=1;   // gold is an excellent conductor; salt water conducts too (enables chlor-alkali electrolysis)
  CHCOND[BULB]=1;   // a bulb is an in-line circuit element — charge flows THROUGH it, so a whole multi-cell bulb lights, not just the edge touching the wire
  CHCOND[PLASMA]=1;   // an ionised arc conducts current
  BASET[PLASMA]=1100;   // a freshly-PAINTED plasma is white-hot but below IGNITE_T so it can't seed ionisation (the gate also excludes plasma outright)
  WINDF[PLASMA]=1; WINDF[HELIUM]=1.4;   // both drift on wind; helium (lightest gas) most of all
  CHCOND[ZINC]=CHCOND[COBALT]=CHCOND[CUSO4]=CHCOND[ZNSO4]=CHCOND[COSO4]=CHCOND[FESO4]=1;
  CHCOND[GRAPHITE]=CHCOND[NICKEL]=CHCOND[PLATINUM]=1;
  CHCOND[MOLTEN_METAL]=1; CHCOND[COPPER]=1; CHCOND[TIN]=1; CHCOND[BRONZE]=1; CHCOND[STEEL]=1; CHCOND[SILVER]=1; CHCOND[TINPEST]=1; CHCOND[ALUMINUM]=1;
  WINDF[TINPEST]=0.06; WINDF[ALUMINUM]=0.045;
  // Forge & foundry lookups: each solid metal's melting point, the temperature a fresh melt is seeded at,
  // and the recipe ids fired when it melts / casts. Casting back is keyed by life[] (the remembered metal).
  const MELT_PT   = {[ZINC]:420,[COBALT]:1495,[SILICON]:1414,[NICKEL]:1455,[PLATINUM]:1768,[METAL]:1538,[GOLD]:1064,[COPPER]:1085,[TIN]:232,[BRONZE]:950,[STEEL]:1390,[SILVER]:962,[ALUMINUM]:660};
  const MELT_SEED = {[ZINC]:440,[COBALT]:1520,[SILICON]:1460,[NICKEL]:1500,[PLATINUM]:1800,[METAL]:1600,[GOLD]:1200,[COPPER]:1200,[TIN]:300,[BRONZE]:1100,[STEEL]:1450,[SILVER]:1100,[ALUMINUM]:760};
  const MELT_RECIPE = {[ZINC]:"zinc_melt",[COBALT]:"cobalt_melt",[SILICON]:"silicon_melt",[NICKEL]:"nickel_melt",[PLATINUM]:"platinum_melt",[METAL]:"iron_melt",[GOLD]:"gold_melt",[COPPER]:"copper_melt",[TIN]:"tin_melt",[BRONZE]:"bronze_melt",[STEEL]:"steel_melt",[SILVER]:"silver_melt",[ALUMINUM]:"aluminum_melt"};
  const CAST_RECIPE = {[METAL]:"cast_iron",[GOLD]:"cast_gold"};   // only iron/gold showcase a cast-back recipe; the rest just resolidify
  WINDF[FALLOUT]=0.06;   // contaminated dust settles slowly (neutrons/fuel/rods ignore wind)
  // Fission tuning. Boundedness rests on the invariants (each fission consumes one fuel cell), NOT these numbers —
  // they only shift the critical mass: a small bare lump leaks neutrons and fizzles, a big dense block chains.
  // SPON_*: spontaneous-fission neutron rate PER CELL. Kept very low so an idle small/medium lump reads as STABLE
  // (you detonate it deliberately with a neutron) — only a LARGE pile coughs out enough spontaneous neutrons to
  // self-start, and plutonium stays markedly twitchier than uranium (its real hazard).
  const CAPTURE_U=0.62, CAPTURE_PU=0.85, ABSORB=0.10, SPON_U=0.000003, SPON_PU=0.00003;
  // Fusion & plasma thresholds, tuned to the temps actually reachable in-engine (a fission zone peaks ~1620,
  // molten iron 1600, burning magnesium ~1700 — well above lava 1100 / fire 650, so only genuinely extreme heat
  // triggers these). IGNITE_T: a non-plasma neighbour this hot ionises an adjacent gas → plasma. FUSE_T (higher):
  // hydrogen next to a source this hot fuses with a neighbour into helium. RECOMB_T/SET: plasma cools back to gas
  // below RECOMB_T, force-set to RECOMB_SET (well under the gates) so it can't instantly re-ionise.
  const IGNITE_T=1250, RECOMB_T=700, RECOMB_SET=400, FUSE_T=1400;
  // Geology: ores smelt above SMELT_T (with adjacent coal); sand buried under COMPACT_DEPTH cells lithifies; rock
  // buried under METAMORPH_DEPTH AND above METAMORPH_HEAT metamorphoses. overburden() scans at most BURIAL_MAX up.
  const SMELT_T=1150, COMPACT_DEPTH=12, METAMORPH_HEAT=550, METAMORPH_DEPTH=16, BURIAL_MAX=24;
  // — Living-ecosystem energy economy. life[] is a per-cell battery for consumers (gained ONLY by eating a finite food
  // cell, spent on metabolism + reproduction) and a strictly-decreasing SPREAD BUDGET for producers/decomposers. The
  // LOAD-BEARING boundedness inequalities (never tune away): CHILD_LIFE < REPRO_COST (every birth is net-energy-negative),
  // METAB ≥ 1 (unconditional decay), finite LIFE_MAX (clamp every gain), ALGAE budget only ever decreases, RECYCLE < 0.5.
  const ALGAE_BUDGET_MIN=35, ALGAE_BUDGET_RND=30, ALGAE_SPREAD_COST=2, ALGAE_GROW_P=0.08, ALGAE_CROWD=5, ALGAE_LIGHT_MIN=0.2;   // bigger budget + faster growth → grazed blooms recover, so the system oscillates rather than crashing
  const KRILL_LIFE_MAX=240, KRILL_START=90, KRILL_METAB=1, KRILL_EAT_GAIN=48, KRILL_REPRO_FLOOR=140, KRILL_REPRO_COST=110, KRILL_CHILD_LIFE=60;   // need ~2 meals to breed + costlier birth → gradual boom, more reserve through the bust (CHILD<COST still holds)
  const GLOW_KRILL_METAB=2, GLOW_KRILL_GAIN=54;
  const CIL_LIFE_MAX=300, CIL_START=120, CIL_METAB=2, CIL_EAT_GAIN=150, CIL_REPRO_FLOOR=280, CIL_REPRO_COST=180, CIL_CHILD_LIFE=100;   // raised breeding floor → predator booms slower
  const GLOW_CIL_METAB=3, GLOW_CIL_GAIN=165;
  // Refuges that turn one boom-bust into a sustained limit cycle (all 1:1 relabels — they create ZERO cells, so boundedness is untouched).
  const ALGAE_SPORE_P=0.01, ALGAE_HATCH_P=0.06;   // slow benthic seed-bank banking + germination — the low-frequency producer floor
  const ENCYST_P=0.5, CYST_DORMANT_MIN=1200, CYST_DORMANT_RND=800, HATCH_P=0.2, HATCH_LIFE=100, HATCH_FOOD_MIN=1, CYST_CROWD=2;   // half of every crash banks as mortal resting eggs, kept SPARSE so algae can regrow adjacent; a hatchling wakes with enough reserve to eat once and breed → the seed bank actually revives the swarm (still space-capped, so bounded)
  const CORPSE_MIN=20, BACILLUS_BUDGET_MIN=40, BACILLUS_BUDGET_RND=50, BACILLUS_RECYCLE=0.45;
  const RAD_SICK=3, DOSE_LETHAL=40, MUT_P=0.06, REVERT_P=0.004, STERILE_DOSE=25;

  // palette — six tabs, each split into ordered sub-sections; `mats` is DERIVED so every downstream consumer
  // (PALETTE, matsForView, validateMaterials, the booklet, shortcuts, the scripting API) keeps working unchanged.
  const grp=(label,icon,sections)=>({ label, icon, sections, mats:sections.flatMap(s=>s.mats) });
  // Report actual engine reactions once per drain; never infer discoveries from painted/restored material.
  const discoveryQueue=new Set();
  function discoverRecipe(id){discoveryQueue.add(id);}
  // Per-material brush-spawn probability (paint density). Materials ABSENT here intentionally default to 1 via the ??1
  // fallback at the lookup site (SODIUM/CHLORINE/MAGNESIUM/MOLTEN_METAL/PLASMA/HELIUM and most solids paint fully).
  const SPAWN_PROB = {
    [SAND]:0.85,[RAINBOW]:0.85,[WATER]:0.9,[SNOW]:0.7,[SALT]:0.8,[OIL]:0.9,
    [ACID]:0.8,[LAVA]:0.95,[FIRE]:0.5,[SMOKE]:0.4,[GUNPOWDER]:0.85,[COAL]:0.9,
    [ICE]:1,[WOOD]:1,[PLANT]:1,[METAL]:1,[STONE]:1,[GLASS]:1,[WALL]:1,
    [FIREWORK]:0.5,[EMPTY]:1,[MERCURY]:0.95,[THERMITE]:0.9,[FUSE]:1,
    [GOLD]:0.9,[NITRO]:0.85,[SULFUR]:0.88,[SALTPETER]:0.88,
    [CRYSTAL]:1,[PHILOSOPHER]:1,[AQUA]:0.88,
    [OBSIDIAN]:1,[DIAMOND]:1,[HYDROGEN]:0.85,[OXYGEN]:0.85,[ASH]:0.85,
    [RUST]:0.9,[CLOUD]:0.55,[ANTIMATTER]:1,
    [SLIME]:0.92,[HONEY]:0.95,[ACIDCLOUD]:0.55,[BULB]:1,
    [VINE]:1,[MOLD]:1,[BRINE]:0.9,[CINNABAR]:0.88,
    [LIMESTONE]:1,[QUICKLIME]:0.9,[SLAKEDLIME]:0.9,[CO2]:0.6,[SEED]:0.9,
    [NIGREDO]:0.92,[ALBEDO]:0.92,[CITRINITAS]:0.92,[SAPLING]:1,
    [COPPER]:1,[PATINA]:1,[CUPRITE]:1,[TIN]:1,[TINPEST]:0.9,[BRONZE]:1,[STEEL]:1,[SILVER]:1,[TARNISH]:1,[ALUMINUM]:0.9,
    [URANIUM]:1,[PLUTONIUM]:1,[NEUTRON]:0.7,[FALLOUT]:0.9,[CONTROL_ROD]:1,
    [IRON_ORE]:0.9,[MALACHITE]:1,[CASSITERITE]:1,[SANDSTONE]:1,[SLATE]:1,[MARBLE]:1,
    [NUTRIENT]:0.85,[ALGAE]:1,[KRILL]:0.85,[CILIATE]:0.85,[CORPSE]:0.85,[BACILLUS]:1,[GLOW_KRILL]:0.85,[GLOW_CILIATE]:0.85,[ALGAE_SPORE]:1,[KRILL_CYST]:0.85,[CILIATE_CYST]:0.85,
  };

  /* ============================ Canvas / state ===================== */
  const sim=document.getElementById("sim"), glow=document.getElementById("glow");
  const sctx=sim.getContext("2d"), gctx=glow.getContext("2d");
  sctx.imageSmoothingEnabled=false; gctx.imageSmoothingEnabled=false;

  let SCALE,W,H,N;
  let airO2,airSeen,airQueue,airClock=0;
  let grid,shade,life,vel,charge,moved,temp,tempB,pres,presB;
  let PLASMA_SRC;   // per-cell: the gas a plasma cell will recombine back into (0 until ionised)
  let dose;         // per-cell radiation dose (Int16; stays 0 for non-organisms) — drives mutation / sickness / sterility. NOT charge[] (propagateCharge would corrupt it)
  let simImg,sim32,glowImg,glow32;
  let LS,LW,LH,LN,lightR,lightG,lightB,lightT;
  let lighting=true, lightLevel=0.54;
  function lightFX(){ return lighting ? lightLevel : 0; }
  function syncLightUI(){
    const fx=lightFX(), out=document.getElementById("light-readout");
    if(out) out.textContent=Math.round(lightLevel*100);
    glow.style.opacity=String(fx*0.92);
    glow.style.filter="blur("+(1.5+fx*3.5)+"px) brightness("+(0.82+fx*0.42)+")";
    const btn=document.getElementById("btn-light");
    if(btn){
      btn.classList.toggle("on",lighting); btn.setAttribute("aria-pressed",String(lighting));
      const lbl=btn.querySelector("span");
      if(lbl) lbl.textContent=lighting?"Light on":"Light off";
    }
  }

  function allocate(w,h){
    const old = grid ? {grid,temp,PLASMA_SRC,dose,W,H} : null;
    W=w; H=h; N=W*H;
    N8OFF=[-W-1,-W,-W+1,-1,1,W-1,W,W+1];   // 8-neighbour linear offsets for this width (see forN8)
    CARD_OFF=[-W,W,-1,1];                   // 4-cardinal linear offsets for this width (see emptyNeighbor)
    airO2=new Uint8Array(N).fill(210);airSeen=new Uint8Array(N);airQueue=new Int32Array(N);
    grid=new Uint8Array(N); shade=new Uint8Array(N); life=new Int16Array(N);
    vel=new Float32Array(N); charge=new Int8Array(N); moved=new Uint8Array(N);
    PLASMA_SRC=new Uint8Array(N);
    dose=new Uint8Array(N);
    temp=new Float32Array(N).fill(AMBIENT); tempB=new Float32Array(N);
    pres=new Float32Array(N); presB=new Float32Array(N);
    sim.width=W; sim.height=H; glow.width=W; glow.height=H;
    simImg=sctx.createImageData(W,H); glowImg=gctx.createImageData(W,H);
    sim32=new Uint32Array(simImg.data.buffer); glow32=new Uint32Array(glowImg.data.buffer);
    LS=3; LW=Math.ceil(W/LS); LH=Math.ceil(H/LS); LN=LW*LH;   // LS = light supersample: the colour-light buffer is 1/LS the grid resolution
    lightR=new Float32Array(LN); lightG=new Float32Array(LN);
    lightB=new Float32Array(LN); lightT=new Float32Array(LN);
    if(old){
      const cw=Math.min(old.W,W),ch=Math.min(old.H,H);
      for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
        const a=y*W+x,b=y*old.W+x, m=old.grid[b];
        grid[a]=m; temp[a]=old.temp[b]; shade[a]=r255(); life[a]=defaultLife(m);  // re-init shade/life so cells render & behave
        if(old.PLASMA_SRC) PLASMA_SRC[a]=old.PLASMA_SRC[b];   // keep plasma's parent-gas tag so it recombines correctly after a resize
        if(old.dose) dose[a]=old.dose[b];   // keep accumulated radiation dose across a resize
      }
    }
    // reset active-region tracking for the new grid dimensions (full rebuild next step)
    bx0=0; by0=0; bx1=W-1; by1=H-1; boxFull=true;
    nbx0=0; nby0=0; nbx1=W-1; nby1=H-1; boxTick=BOX_REBUILD;
  }
  /* ============================ Helpers ============================ */
  const rnd=Math.random;
  const r255=()=> (rnd()*256)|0;
  const clamp=(v,a,b)=> v<a?a:v>b?b:v;

  function defaultLife(m){
    switch(m){
      case WICK_FLAME: return 2400;
      case FIRE: return 50+(rnd()*60|0);
      case SMOKE: return 110+(rnd()*150|0);
      case STEAM: return 150+(rnd()*150|0); // Keep seeded scene RNG and snapshot field stable. No expiry.
      case FIREWORK: return 18+(rnd()*36|0);
      case COAL: return 480+(rnd()*320|0);
      case HYDROGEN: return 150+(rnd()*120|0);
      case OXYGEN: return 220+(rnd()*180|0);
      case CO2: return 240+(rnd()*200|0);
      case VINE: return 24+(rnd()*18|0);  // growth energy
      case SAPLING: return 11+(rnd()*16|0);  // trunk height the tree will climb before crowning
      case STARMIST: return 1;
      case CLOUD: case ACIDCLOUD: return 6+(rnd()*9|0);  // how many times the cloud can rain before it sheds out and clears
      case CHLORINE: return 200+(rnd()*180|0);   // the toxic gas disperses over time
      case MAGNESIUM: return 90+(rnd()*70|0);     // burn budget once it ignites
      case NEUTRON: return 6+(rnd()*7|0);         // ballistic budget — a neutron travels ~6-12 cells then expires (the keystone life bound)
      case FALLOUT: return 600+(rnd()*400|0);     // fission rubble decays to plain ash after a while
      case PLASMA: return 40+(rnd()*40|0);        // a plasma cell recombines within ~40-80 ticks — the hard upper bound on its life
      case ALGAE: return ALGAE_BUDGET_MIN+(rnd()*ALGAE_BUDGET_RND|0);   // spread budget (~11 spreads), strictly decreasing
      case KRILL: case GLOW_KRILL: return KRILL_START;       // starting energy reserve
      case CILIATE: case GLOW_CILIATE: return CIL_START;
      case CORPSE: return CORPSE_MIN+(rnd()*40|0);           // residual biomass if painted
      case ALGAE_SPORE: return 0;                            // inert dormant body
      case KRILL_CYST: case CILIATE_CYST: return CYST_DORMANT_MIN+(rnd()*CYST_DORMANT_RND|0);   // dormancy countdown (mortal seed bank)
      case BACILLUS: return BACILLUS_BUDGET_MIN+(rnd()*BACILLUS_BUDGET_RND|0);   // self-rot budget (NUTRIENT default 0, inert)
      default: return 0;
    }
  }
  // Only defined material IDs may enter the board. Retired IDs remain invalid.
  function allowed(m) { return Number.isInteger(m) && Object.hasOwn(M,m); }
  function convert(i,m){ if(!allowed(m)) m=EMPTY; grid[i]=m; shade[i]=r255(); life[i]=defaultLife(m); vel[i]=0; moved[i]=1; }
  function spawn(i,m){
    convert(i,m);temp[i]=BASET[m];charge[i]=0;dose[i]=0;
    // Placing inert gas displaces background air once. Pure oxygen is also
    // tracked as a separate reactive particle, not a second ambient reservoir.
    if(m===NITROGEN||m===ARGON||m===HELIUM||m===NEON||m===CO2)airO2[i]=0;
    else if(m===OXYGEN)airO2[i]=AIR;
  }
  function clearCell(i){ grid[i]=EMPTY; charge[i]=0; vel[i]=0; dose[i]=0; }   // wipe a cell to empty (consumed reactant), zeroing its charge, velocity + radiation dose

  function swap(a,b){
    let t;
    t=grid[a];grid[a]=grid[b];grid[b]=t;
    t=shade[a];shade[a]=shade[b];shade[b]=t;
    t=life[a];life[a]=life[b];life[b]=t;
    t=vel[a];vel[a]=vel[b];vel[b]=t;
    t=temp[a];temp[a]=temp[b];temp[b]=t;
    t=charge[a];charge[a]=charge[b];charge[b]=t;
    t=dose[a];dose[a]=dose[b];dose[b]=t;   // a foraging organism carries its accumulated dose with it
    moved[a]=1; moved[b]=1;
  }
  function canDisplace(srcM,dst){
    const dm=grid[dst];
    if(dm===EMPTY) return true;
    if(TYPE[dm]===STATIC) return false;
    return DENS[dm] < DENS[srcM];
  }
  function applySrc(i,target,rate){ temp[i]+=(target-temp[i])*rate; }
  function heatN(i,amt){
    const x=i%W;
    if(i-W>=0)temp[i-W]+=amt; if(i+W<N)temp[i+W]+=amt;
    if(x>0)temp[i-1]+=amt; if(x<W-1)temp[i+1]+=amt;
  }
  // 8-neighbour scan. The offset/delta arrays are module-level constants (rebuilt on resize) rather than
  // re-allocated on every call — forN8 is the single hottest function in the engine.
  const N8DX=[-1,0,1,-1,1,-1,0,1];   // x-deltas, for the row-edge (wrap-around) guard
  let N8OFF=[-1,0,1,-1,1,-1,0,1];    // linear offsets [-W-1,-W,...]; rebuilt for the live W in allocate()
  const CARD_DX=[0,0,-1,1];          // up/down/left/right x-deltas (for emptyNeighbor)
  let CARD_OFF=[-1,1,-1,1];          // matching linear offsets [-W,W,-1,1]; rebuilt in allocate()
  function forN8(x,i,fn){
    for(let k=0;k<8;k++){
      const ni=i+N8OFF[k]; if(ni<0||ni>=N) continue;
      const nx=x+N8DX[k]; if(nx<0||nx>=W) continue;
      if(fn(ni,grid[ni])) return true;
    }
    return false;
  }
  function forCard(i,fn){
    const x=i%W;
    if(i-W>=0)fn(i-W); if(i+W<N)fn(i+W);
    if(x>0)fn(i-1); if(x<W-1)fn(i+1);
  }

  /* ============================ Gravity / wind ===================== */
  let GX=0,GY=1,zeroG=false,WIND=0;
  const GACCEL=0.45, MAXV=9;
  const LAVA_SOLIDUS=520, LAVA_COOL=0.5;   // lava crystallises to stone below the solidus, shedding only a little heat/step (so it flows + glows for a while, not a flash-freeze)
  let FALL,RISE,PERP;
  function dirOffsets(dx,dy){
    const str=[dy*W+dx,dx,dy];
    let dias;
    if(dx===0) dias=[[dy*W-1,-1,dy],[dy*W+1,1,dy]];
    else if(dy===0) dias=[[-W+dx,dx,-1],[W+dx,dx,1]];
    else dias=[[dy*W,0,dy],[dx,dx,0]];
    return {str,dias};
  }
  function setGravity(gx,gy){
    GX=gx; GY=gy; zeroG=(gx===0&&gy===0);
    FALL=dirOffsets(gx,gy); RISE=dirOffsets(-gx,-gy);
    PERP = gx===0 ? [[1,1,0],[-1,-1,0]] : [[W,0,1],[-W,0,-1]];
  }

  function applyWind(x,i,m){
    if(WIND===0) return;
    const wf=WINDF[m]; if(!wf) return;
    if(rnd()<Math.abs(WIND)*wf*0.9){
      const dir=WIND>0?1:-1, nx=x+dir;
      if(nx>=0&&nx<W && canDisplace(m,i+dir)) swap(i,i+dir);
    }
  }

  /* ============================ Movement =========================== */
  function brownian(x,y,i,m){
    if(rnd()<0.22){
      const d=rnd()*4|0, dx=[1,-1,0,0][d], dy=[0,0,1,-1][d];
      const nx=x+dx,ny=y+dy;
      if(nx>=0&&nx<W&&ny>=0&&ny<H&&canDisplace(m,i+dy*W+dx)){swap(i,i+dy*W+dx);return true;}
    }
    return false;
  }
  function moveFalling(x,y,i,m){
    if(zeroG) return brownian(x,y,i,m);
    let v=vel[i]+GACCEL; if(v>MAXV)v=MAXV; vel[i]=v;
    const steps=(v|0)||1;
    const sOff=FALL.str[0],sdx=FALL.str[1],sdy=FALL.str[2];
    let ci=i,cx=x,cy=y,did=false;
    for(let s=0;s<steps;s++){
      const nx=cx+sdx,ny=cy+sdy;
      if(nx<0||nx>=W||ny<0||ny>=H) break;
      const ni=ci+sOff;
      if(canDisplace(m,ni)){ swap(ci,ni); ci=ni;cx=nx;cy=ny;did=true; } else break;
    }
    if(did) return true;
    const dl=FALL.dias, flip=rnd()<0.5;   // try the two diagonals in random order — without allocating an array per fall
    for(let q=0;q<2;q++){
      const d=dl[flip?1-q:q];
      const nx=x+d[1],ny=y+d[2];
      if(nx<0||nx>=W||ny<0||ny>=H) continue;
      const ni=i+d[0];
      if(canDisplace(m,ni)){ swap(i,ni); vel[ni]*=0.55; return true; }
    }
    vel[i]=1; return false;
  }
  function moveLiquid(x,y,i,m,disp){
    if(moveFalling(x,y,i,m)) return true;
    if(zeroG) return false;
    const first=rnd()<0.5?0:1;
    for(let s=0;s<2;s++){
      const p=PERP[(first+s)%2];
      let target=i;
      for(let kk=1;kk<=disp;kk++){
        const nx=x+p[1]*kk,ny=y+p[2]*kk;
        if(nx<0||nx>=W||ny<0||ny>=H) break;
        const ni=i+p[0]*kk;
        if(canDisplace(m,ni)) target=ni; else break;
      }
      if(target!==i){ swap(i,target); return true; }
    }
    return false;
  }
  function moveGas(x,y,i,m){
    if(zeroG) return brownian(x,y,i,m);
    // bubble UP through a liquid directly above (every gas is lighter than every liquid, so canDisplace would never allow it) —
    // gases are spawned underwater constantly (electrolysis, boiling, slaking, photosynthesis), so they must rise out, not
    // freeze in place. Pure 1:1 swap (position-conserving → bounded). Uses the gravity-aware RISE offset so flipped-G still works.
    const up=RISE.str, ux=x+up[1], uy=y+up[2];
    if(ux>=0&&ux<W&&uy>=0&&uy<H && TYPE[grid[i+up[0]]]===LIQUID && rnd()<0.35){ swap(i,i+up[0]); return true; }
    const cand=[RISE.str];
    const dl=RISE.dias; if(rnd()<0.5){cand.push(dl[0],dl[1]);} else {cand.push(dl[1],dl[0]);}
    for(const d of cand){
      const nx=x+d[1],ny=y+d[2];
      if(nx<0||nx>=W||ny<0||ny>=H) continue;
      const ni=i+d[0];
      if(canDisplace(m,ni)){ swap(i,ni); return true; }
    }
    if(rnd()<0.6){
      const dir=rnd()<0.5?1:-1,nx=x+dir;
      if(nx>=0&&nx<W&&canDisplace(m,i+dir)){swap(i,i+dir);return true;}
    }
    return false;
  }

  /* ============================ Thermal transitions =============== */
  // Saturation temperatures rounded to whole °C, NISTIR 5078 table 2.
  // Ambient absolute pressure is independent of the unitless local force field.
  const atmospheres=Object.freeze({70:90,101.325:100,150:111,200:120});
  let ambientKPa=101.325,waterBoil=100;
  function setAtmosphere(kPa){
    ambientKPa=Number.isFinite(kPa)&&Object.hasOwn(atmospheres,kPa)?kPa:101.325;
    waterBoil=atmospheres[ambientKPa];
    return ambientKPa;
  }
  const meltingEvents={[GLASS]:'glass_lava',[STONE]:'stone_lava',[SLATE]:'slate_lava',
    [SANDSTONE]:'sandstone_lava',[OBSIDIAN]:'obsidian_lava'};
  function tryThermal(i,m){
    if(!HASTRANS[m]) return false; const tr=TRANS[m];   // flat-array gate — no M[m] dictionary hit per cell
    const t=temp[i];
    for(let k=0;k<tr.length;k++){
      const r=tr[k];
      const threshold=(m===WATER&&r.to===STEAM)||m===STEAM?r.t+waterBoil-100:r.t;
      if((r.c>0 ? t>=threshold : t<=threshold) && (r.p==null || rnd()<r.p)){
        convert(i,r.to);
        if(r.to===LAVA && meltingEvents[m])discoverRecipe(meltingEvents[m]);
        if(m===STEAM&&r.to===WATER) discoverRecipe('condense');

        if(m===ICE||m===SNOW) discoverRecipe('thaw');
        if(m===LAVA&&r.to===STONE) discoverRecipe("lava_stone");
        if(m===SAND&&r.to===GLASS) discoverRecipe("sand_glass");
        if(m===WATER&&r.to===STEAM) discoverRecipe("boil");
        if(m===WATER&&r.to===ICE) discoverRecipe("freeze");
        if(m===ICE&&r.to===WATER) discoverRecipe("melt");
        if(m===STEAM&&r.to===WATER) discoverRecipe("condense");
        if(m===WOOD&&r.to===COAL) discoverRecipe("charcoal");
        if(m===TARNISH&&r.to===SILVER) discoverRecipe("silver_roast");
        return true;
      }
    }
    return false;
  }

  /* ============================ Explosions ======================== */
  function explode(cx,cy,power){
    Snd.boom();
    const r=power, r2=r*r;
    for(let dy=-r;dy<=r;dy++){
      const ny=cy+dy; if(ny<0||ny>=H) continue;
      for(let dx=-r;dx<=r;dx++){
        const nx=cx+dx; if(nx<0||nx>=W) continue;
        const dd=dx*dx+dy*dy; if(dd>r2) continue;
        const i=ny*W+nx, m=grid[i];
        if(m===WALL) continue;
        temp[i]=Math.max(temp[i],520);
        if(dd<r2*0.32){
          if(FLAM[m]||m===GUNPOWDER||m===EMPTY) convert(i,FIRE);
          else if(TYPE[m]===POWDER||TYPE[m]===LIQUID) grid[i]=EMPTY;
        } else if(FLAM[m]||m===GUNPOWDER){ temp[i]=Math.max(temp[i],260); }
      }
    }
    const cnt=24+(rnd()*22|0);
    for(let a=0;a<cnt;a++){
      const ang=rnd()*TAU, spd=0.8+rnd()*3.2;
      addP(cx,cy,Math.cos(ang)*spd,Math.sin(ang)*spd,22+rnd()*26,255,150+(rnd()*80|0),40,KSPARK);
    }
    // pressure shockwave — spike the field, then physically shove loose matter outward
    for(let dy=-r;dy<=r;dy++){ const ny=cy+dy; if(ny<0||ny>=H)continue;
      for(let dx=-r;dx<=r;dx++){ const nx=cx+dx; if(nx<0||nx>=W)continue;
        const dd=dx*dx+dy*dy; if(dd>r2)continue;
        pres[ny*W+nx]+=power*7*(1-dd/r2);
      } }
    for(let dy=-r;dy<=r;dy++){ const ny=cy+dy; if(ny<1||ny>=H-1)continue;
      for(let dx=-r;dx<=r;dx++){ const nx=cx+dx; if(nx<1||nx>=W-1)continue;
        const dd=dx*dx+dy*dy; if(dd>r2||dd<1)continue;
        const i=ny*W+nx, mm=grid[i];
        if(mm===EMPTY||mm===WALL||TYPE[mm]===STATIC) continue;
        const sx=dx>0?1:(dx<0?-1:0), sy=dy>0?1:(dy<0?-1:0), ti=i+sy*W+sx;
        if(ti>=0&&ti<N && canDisplace(mm,ti)) swap(i,ti);
      } }
    shakeScreen(power*0.55);
    if(power>=5) spawnMushroom(cx,cy,power/6);   // a big single blast (gunpowder/nitro/antimatter) throws up a mushroom cloud
    expandActive(cx-r-1,cy-r-1,cx+r+1,cy+r+1);   // the blast (cells + pressure) needs simulating/redrawing
  }

  // Classroom edition: steady canvas, no full-screen flashes or generated audio.
  let opusCooldown=0;
  function shakeScreen() {}
  function flash() {}
  function magnumOpusCeremony() {}
  const Snd={boom(){},zap(){},pop(){}};

  /* ============================ Per-material ====================== */
  // Well-mixed classroom air, in tenths of a percent. Only a path through
  // faces to the edge vents a chamber. No diagonal leaks through glass.
  // ACS Flame Out classroom reference. Not a universal fuel-specific limit.
  const AIR=210,FLAME_LIMIT=160;
  function airSpace(m){return m===EMPTY||m===WICK_FLAME||TYPE[m]===GAS;}
  function mixAir(){
    airSeen.fill(0);
    for(let start=0;start<N;start++){
      if(airSeen[start])continue;
      const m=grid[start];
      if(m!==FIRE&&m!==WICK_FLAME&&airO2[start]===AIR)continue;
      if(!airSpace(m)){airO2[start]=AIR;continue;}
      let end=1,total=0,burning=0,vent=false;
      airQueue[0]=start;airSeen[start]=1;
      const visit=j=>{
        if(!airSeen[j]&&airSpace(grid[j])){airSeen[j]=1;airQueue[end++]=j;}
      };
      for(let k=0;k<end;k++){
        const j=airQueue[k],x=j%W;
        if(j<W||j>=N-W||x===0||x===W-1)vent=true;
        total+=airO2[j];
        if(grid[j]===FIRE||grid[j]===WICK_FLAME)burning++;
        forCard(j,visit);
      }
      const mean=total/end;
      const loss=burning&&mean>FLAME_LIMIT?Math.max(1,Math.round(85*burning/end)):0;
      const level=vent?Math.min(AIR,Math.round(mean)+10):
        Math.max(Math.min(FLAME_LIMIT,Math.round(mean)),Math.round(mean)-loss);
      for(let k=0;k<end;k++)airO2[airQueue[k]]=level;
    }
  }
  function burnRate(i){return clamp((airO2[i]-FLAME_LIMIT)/(AIR-FLAME_LIMIT),0,1);}
  function upWick(x,y,i){
    const rate=burnRate(i);
    if(!rate||--life[i]<=0){clearCell(i);return;}
    let wet=false;
    forCard(i,j=>{if(grid[j]===WATER||grid[j]===BRINE||grid[j]===CO2)wet=true;});
    if(wet){clearCell(i);return;}
    applySrc(i,260+360*rate,0.5);
  }
  function upFire(x,y,i){
    const rate=burnRate(i);
    if(!rate){clearCell(i);return;}
    applySrc(i,260+390*rate,0.5); heatN(i,18*rate);
    // wildfire contagion + combustion air-check, in one neighbour scan
    let air=false, oxy=-1, co2=false, doused=false;
    forN8(x,i,(ni,nm)=>{
      if(nm===WATER){ convert(ni,STEAM); doused=true; return false; }   // water douses the flame and flashes to steam
      if(FLAM[nm] && TYPE[nm]===STATIC){
        temp[ni]+=42*rate;
        if(temp[ni]>140 && rnd()<0.07*rate){ convert(ni,FIRE); discoverRecipe("wildfire"); }
      }
      else if(FLAM[nm] && TYPE[nm]===LIQUID){   // oil/honey: a direct flame lights a fuel pool — rnd-gated (not raw heat) so a slick spreads, doesn't flash over instantly. Bounded: each fuel cell → 1 life-limited FIRE.
        temp[ni]+=60*rate;
        if(rnd()<0.1*rate){ convert(ni,FIRE); discoverRecipe("oil_fire"); }
      }
      if(nm===CO2) co2=true;
      else if(nm===OXYGEN) oxy=ni;
      else if(nm===EMPTY||nm===FIRE) air=true;   // somewhere to draw breath / vent
      return false;
    });
    if(doused){ convert(i, rnd()<0.5?SMOKE:EMPTY); discoverRecipe("douse"); return; }   // quenched by water
    if(oxy>=0){ applySrc(i,950,0.25); if(rnd()<0.3){ convert(oxy,CO2); discoverRecipe("combust_o2"); } air=true; }
    if(!air&&!co2){clearCell(i);return;}
    // CO2 smothers; sealed (no air) suffocates; oxygen sustains; otherwise normal burn
    life[i] -= co2 ? 6 : (oxy>=0 ? 0 : 1+Math.floor(3*(1-rate)));
    if(life[i]<=0){ const r=rnd(); if(r<0.42) convert(i,SMOKE); else if(r<0.53) convert(i,ASH); else grid[i]=EMPTY; return; }  // embers leave a LITTLE ash (it later crumbles away in upAsh) — most just burn out clean
    if(applyPressure(x,y,i,FIRE)) return;
    moveGas(x,y,i,FIRE); applyWind(x,i,FIRE);
  }
  function upCO2(x,y,i){
    if(--life[i]<=0){ grid[i]=EMPTY; return; }
    if(tryIonise(x,y,i)) return;
    forN8(x,i,(ni,nm)=>{ if(nm===FIRE && life[ni]>2){ life[ni]=2; discoverRecipe("smother"); } return false; });  // snuff flames
    // a heavy gas: sinks and pools low, spreading sideways, only rarely drifting up
    if(rnd()<0.7 && y<H-1 && canDisplace(CO2,i+W)){ swap(i,i+W); return; }
    const dir=rnd()<0.5?1:-1, nx=x+dir;
    if(nx>=0&&nx<W && canDisplace(CO2,i+dir)){ swap(i,i+dir); return; }
    if(rnd()<0.08 && i-W>=0 && grid[i-W]===EMPTY){ swap(i,i-W); return; }
    applyWind(x,i,CO2);
  }
  const lavaProducts={
    [WET]:[GLASS,'lava_glass'],[SOIL]:[BRICK,'brick'],[MUD]:[BRICK,'brick'],
    [METAL]:[MOLTEN_METAL,'lava_iron'],[RAINBOW]:[PRISM,'prism']
  };
  function upLava(x,y,i){
    // heat spreads to neighbours by DIFFUSION (which caps at the lava's own temperature) rather than an
    // additive injection — so lava can't drive the rock it sits on past its melt point and eat its container
    // quench — lava meeting water flashes to obsidian (volcanic glass) and boils off steam
    let quenched=false;
    forN8(x,i,(ni,nm)=>{
      // Game rules: contact uses up heat and forms a thin crust.
      if(temp[i]>650){
        const product=lavaProducts[nm];
        if(product){
          convert(ni,product[0]); temp[ni]=410; temp[i]-=160;
          if(product[0]===MOLTEN_METAL){life[ni]=METAL;temp[ni]=1650;}
          discoverRecipe(product[1]); return true;
        }
        if(nm===ICE||nm===SNOW){
          convert(ni,STEAM); temp[ni]=130; convert(i,STONE);temp[i]=300;
          quenched=true;discoverRecipe('lava_ice');return true;
        }
      }
      if(nm===WATER && rnd()<0.16){ convert(ni,STEAM); convert(i,OBSIDIAN); temp[i]=340; quenched=true; discoverRecipe("obsidian"); return true; }
      // Classroom abstraction: very hot lava can vitrify contacting sand.
      // Spend the lava's heat on each grain; cold lava does not make glass.
      if(nm===SAND && temp[i]>=1050){
        convert(ni,GLASS); temp[ni]=temp[i]; temp[i]-=50; discoverRecipe("sand_glass"); discoverRecipe("lava_glass");
      }
      if(FLAM[nm] && rnd()<0.22){ if(TYPE[nm]===STATIC){ convert(ni,FIRE); discoverRecipe("wildfire"); } else temp[ni]+=140; }   // molten rock sets flammables alight on contact
      return false;
    });
    if(quenched) return;
    // it gives up its heat (here + via diffusion to cold neighbours) and CRYSTALLISES to stone once it cools
    // past the solidus — slow cooling → stone, a fast water-quench → obsidian (real igneous petrology)
    if(temp[i]>LAVA_SOLIDUS){ temp[i]-=LAVA_COOL; moveLiquid(x,y,i,LAVA,1); }   // flows every step like any liquid, so it pools into coherent rock instead of freezing scattered
    else { convert(i,STONE); discoverRecipe("lava_stone"); }
  }
  function upWater(x,y,i){
    let gone=false, metalCell=-1, oxy=false;
    forN8(x,i,(ni,nm)=>{
      if(nm===SALT && rnd()<0.025){ dissolve(i,ni); discoverRecipe("brine_dissolve"); gone=true; return true; }  // dissolve salt → brine
      else if(nm===METAL && temp[ni]<120) metalCell=ni;
      else if(nm===OXYGEN) oxy=true;
      return false;
    });
    if(gone) return;
    // oxidation — iron rusts in water, and a good deal FASTER when dissolved oxygen is present
    if(metalCell>=0 && rnd()<(oxy?0.005:0.0008)){ convert(metalCell,RUST); discoverRecipe("rust"); }
    moveLiquid(x,y,i,WATER,DISP[WATER]); applyWind(x,i,WATER);
  }
  function upSteam(x,y,i){
    if(y===0 && rnd()<0.08){ convert(i,EMPTY); return; }
    // the water cycle: vapour touching something cold condenses back to droplets; vapour gathered high & cool gathers into a cloud
    let cold=false, vapour=0;
    forN8(x,i,(ni,nm)=>{ if(nm===ICE||nm===SNOW||temp[ni]<6) cold=true; if(nm===STEAM||nm===CLOUD) vapour++; return false; });
    if(cold && rnd()<0.14){ convert(i,WATER); discoverRecipe("condense"); return; }
    if(y<(H*0.32) && vapour>=4 && rnd()<0.03){ convert(i,CLOUD); life[i]=1; discoverRecipe("condense"); return; } // one drop per vapour cell
    if(applyPressure(x,y,i,STEAM)) return;
    moveGas(x,y,i,STEAM); applyWind(x,i,STEAM);
  }
  function upSmoke(x,y,i){
    if(--life[i]<=0 || (y===0&&rnd()<0.08)){ grid[i]=EMPTY; return; }
    forN8(x,i,(ni,nm)=>{ if(nm===SULFUR && rnd()<0.007){ convert(ni,ACID); discoverRecipe("smoke_acid"); } return false; });
    if(applyPressure(x,y,i,SMOKE)) return;
    moveGas(x,y,i,SMOKE); applyWind(x,i,SMOKE);
  }
  function upAcid(x,y,i){
    let gone=false, phil=false;
    forN8(x,i,(ni,nm)=>{ if(nm===PHILOSOPHER) phil=true; return false; });
    forN8(x,i,(ni,nm)=>{
      // philosopher's transmutation — acid + mercury precipitates gold
      if(nm===MERCURY && rnd()<(phil?0.04:0.015)){ convert(ni,GOLD); temp[ni]=temp[i]; grid[i]=EMPTY; gone=true; discoverRecipe("acid_gold"); return true; }
      // nitric path — acid + saltpeter brews aqua regia
      if(nm===SALTPETER && rnd()<0.012){ convert(i,AQUA); grid[ni]=EMPTY; gone=true; discoverRecipe("aqua_brew"); return true; }
      // diluted by water — the acid is neutralised into it rather than devouring it
      if(nm===WATER){ if(rnd()<0.02){ grid[i]=EMPTY; gone=true; return true; } return false; }
      // carbonate rock fizzes — acid + limestone → meltwater + a puff of CO2 (vinegar on chalk)
      if(nm===LIMESTONE && rnd()<0.04){ grid[ni]=EMPTY; const e=emptyNeighbor(x,i); if(e>=0) spawn(e,CO2); convert(i,WATER); gone=true; discoverRecipe("carbonate_acid"); return true; }
      // acid eats iron and fizzes off hydrogen (the classic acid+metal reaction)
      if(nm===METAL && rnd()<0.05){ grid[ni]=EMPTY; const e=emptyNeighbor(x,i); if(e>=0) spawn(e,HYDROGEN); discoverRecipe("acid_metal"); if(rnd()<0.4){ grid[i]=EMPTY; gone=true; return true; } return false; }
      // silver + copper are noble enough to resist plain (non-oxidising) acid — they need aqua regia (upAqua handles them); base metals iron/tin/steel/aluminium stay acid-soluble
      if(nm!==EMPTY&&nm!==ACID&&nm!==WALL&&nm!==GLASS&&nm!==GOLD&&nm!==AQUA&&nm!==WATER&&nm!==BRONZE&&nm!==PATINA&&nm!==CUPRITE&&nm!==SILVER&&nm!==COPPER&&TYPE[nm]!==GAS && rnd()<0.05){
        grid[ni]=EMPTY;
        if(rnd()<0.4){ grid[i]=EMPTY; gone=true; return true; }
      }
      return false;
    });
    if(gone) return;
    moveLiquid(x,y,i,ACID,DISP[ACID]); applyWind(x,i,ACID);
  }
  function tryCraftGunpowder(x,i){
    let s=-1,n=-1,c=-1;
    forN8(x,i,(ni,nm)=>{
      if(nm===SULFUR) s=ni; else if(nm===SALTPETER) n=ni; else if(nm===COAL) c=ni;
      return false;
    });
    if(s>=0&&n>=0&&c>=0 && rnd()<0.14){
      convert(i,GUNPOWDER);
      grid[s]=EMPTY; grid[n]=EMPTY; grid[c]=EMPTY;
      discoverRecipe("gunpowder");
      return true;
    }
    return false;
  }
  function upSulfur(x,y,i){
    if(tryCraftGunpowder(x,i)) return;
    moveFalling(x,y,i,SULFUR);
  }
  function upSaltpeter(x,y,i){
    if(tryCraftGunpowder(x,i)) return;
    moveFalling(x,y,i,SALTPETER);
  }
  // One liquid cell represents a fixed water amount. A painted salt grain
  // holds four portions. Legacy snapshots used life=0 for a full grain/brine.
  // Rounded classroom bands, not a continuous phase diagram.
  const freezeAt=[0,-3,-6,-9,-13],boilAt=units=>waterBoil+units;
  function saltUnits(i){return life[i]>=1&&life[i]<=4?life[i]:4;}
  function dissolve(water,salt){
    const units=saltUnits(salt);
    convert(water,BRINE);life[water]=units;
    clearCell(salt);life[salt]=0;
  }
  function meltWithSalt(ice,salt){
    if(temp[ice]<=freezeAt[saltUnits(salt)])return false;
    dissolve(ice,salt);discoverRecipe("salt_melt");return true;
  }
  function upSalt(x,y,i){
    let used=false;
    forCard(i,ni=>{
      if(used)return;
      const nm=grid[ni];
      if(nm===WATER&&rnd()<0.03){
        dissolve(ni,i);discoverRecipe("brine_dissolve");used=true;
      }else if((nm===ICE||nm===SNOW)&&rnd()<0.05)used=meltWithSalt(ni,i);
      else if(nm===BRINE&&saltUnits(ni)<4&&rnd()<0.03){
        const left=saltUnits(i)-1;
        life[ni]=saltUnits(ni)+1;
        life[i]=left;
        if(!left)clearCell(i);
        used=true;
      }
    });
    if(!used)moveFalling(x,y,i,SALT);
  }
  function upFrozenBrine(x,y,i){
    const units=saltUnits(i);
    if(temp[i]>freezeAt[units]){
      convert(i,BRINE);life[i]=units;
    }
  }
  // Pure ice and vapour exclude salt. Distribute it into available liquid
  // first, keeping any remainder as trapped brine or a solid residue.
  function concentrateNeighbors(i,units){
    forCard(i,j=>{
      if(!units||(grid[j]!==WATER&&grid[j]!==BRINE))return;
      const held=grid[j]===WATER?0:saltUnits(j);
      const take=Math.min(units,4-held);
      if(!take)return;
      if(!held)convert(j,BRINE);
      life[j]=held+take;units-=take;
    });
    return units;
  }
  function upBrine(x,y,i){
    const units=saltUnits(i);
    if(temp[i]<=freezeAt[units]&&rnd()<0.18){
      const trapped=concentrateNeighbors(i,units);
      convert(i,trapped?BRINE_ICE:ICE);
      if(trapped)life[i]=trapped;
      return;
    }
    if(temp[i]>=boilAt(units)&&rnd()<0.05){
      const residue=concentrateNeighbors(i,units);
      if(!residue)convert(i,STEAM);
      else{
        const e=emptyNeighbor(x,i);
        if(e<0){life[i]=residue;return;}
        convert(i,SALT);life[i]=residue;spawn(e,STEAM);temp[e]=temp[i];
      }
      discoverRecipe("brine_evap");return;
    }
    if(units>1&&rnd()<0.25){
      // One random face avoids a directional bias. No salt is created.
      const side=rnd()*4|0,j=i+CARD_OFF[side];
      if(j>=0&&j<N&&x+CARD_DX[side]>=0&&x+CARD_DX[side]<W){
        const other=grid[j]===WATER?0:grid[j]===BRINE?saltUnits(j):4;
        if(units-other>=2){
          if(!other)convert(j,BRINE);
          life[j]=other+1;life[i]=units-1;
        }
      }
    }
    // salt water is brutal on iron — it corrodes adjacent metal far faster than fresh water does
    forN8(x,i,(ni,nm)=>{ if(nm===METAL && temp[ni]<120 && rnd()<0.004){ convert(ni,RUST); discoverRecipe("rust"); }
      else if(nm===STEEL && temp[ni]<120 && rnd()<0.0006){ convert(ni,RUST); discoverRecipe("steel_corrode"); }   // steel resists fresh water but salt still bites — slowly
      return false; });
    moveLiquid(x,y,i,BRINE,DISP[BRINE]); applyWind(x,i,BRINE);
  }
  function upSodium(x,y,i){
    let reacted=false;
    forN8(x,i,(ni,nm)=>{
      // alkali metal + water: violently exothermic — strips hydrogen and ignites it (an explosion)
      if(nm===WATER||nm===BRINE||nm===ICE){
        convert(ni,HYDROGEN); temp[ni]+=420; temp[i]+=600; heatN(i,44);
        convert(i, rnd()<0.55?FIRE:EMPTY);                 // the sodium is consumed in the reaction
        reacted=true; discoverRecipe("sodium_water"); return true;
      }
      if(nm===CHLORINE){ convert(i,SALT); convert(ni,SALT); reacted=true; discoverRecipe("salt_synthesis"); return true; }   // Na + Cl₂ → table salt
      return false;
    });
    if(reacted) return;
    moveFalling(x,y,i,SODIUM);
  }
  function upChlorine(x,y,i){
    if(--life[i]<=0){ grid[i]=EMPTY; return; }   // the gas disperses over time
    if(tryIonise(x,y,i)) return;
    let gone=false;
    forN8(x,i,(ni,nm)=>{
      if(nm===SODIUM){ convert(i,SALT); convert(ni,SALT); gone=true; discoverRecipe("salt_synthesis"); return true; }
      if(nm===WATER && rnd()<0.02){ convert(ni,ACID); grid[i]=EMPTY; gone=true; discoverRecipe("chlorine_acid"); return true; }   // dissolves into chlorine water / acid
      if((nm===PLANT||nm===VINE||nm===SAPLING||nm===SEED) && rnd()<0.05){ convert(ni,ASH); discoverRecipe("chlorine_kill"); }       // toxic to living things
      return false;
    });
    if(gone) return;
    // a heavy toxic gas — sinks and pools low, spreading sideways (denser than air)
    if(rnd()<0.7 && y<H-1 && canDisplace(CHLORINE,i+W)){ swap(i,i+W); return; }
    const dir=rnd()<0.5?1:-1, nx=x+dir;
    if(nx>=0&&nx<W && canDisplace(CHLORINE,i+dir)){ swap(i,i+dir); return; }
    applyWind(x,i,CHLORINE);
  }
  function upMagnesium(x,y,i){
    // ignites from moderate heat or flame, then burns BLINDING white — and it cannot be smothered: it
    // burns straight through water and CO₂ (real magnesium-fire behaviour), leaving white-hot oxide ash
    let lit = temp[i]>430;
    if(!lit) forN8(x,i,(ni,nm)=>{ if(nm===FIRE||nm===LAVA||nm===THERMITE){ lit=true; return true; } return false; });
    if(lit){
      applySrc(i,1700,0.4); heatN(i,34);                 // ferocious, blinding heat
      forN8(x,i,(ni,nm)=>{                                // the very things that would quench a fire only FEED it
        if(nm===OXYGEN) convert(ni,EMPTY);
        else if(nm===CO2) convert(ni,SMOKE);             // Mg + CO₂ → MgO + C (still burns)
        else if(nm===WATER||nm===BRINE) convert(ni,HYDROGEN);   // Mg + H₂O → MgO + H₂ (still burns underwater)
        return false;
      });
      if(--life[i]<=0){ convert(i, rnd()<0.6?ASH:SMOKE); discoverRecipe("magnesium_burn"); return; }   // → white magnesia ash
    }
    moveFalling(x,y,i,MAGNESIUM);
  }

  /* ===================== Forge & foundry: melting & casting ===================== */
  // Every solid metal melts the same way: above its melting point it becomes the shared MOLTEN_METAL and tags
  // life[] with its own id, so it freezes back into exactly what it was (cast iron stays iron, never rock).
  function meltCheck(i,m){
    if(temp[i]>=MELT_PT[m] && rnd()<0.06){
      convert(i,MOLTEN_METAL); life[i]=m;            // life MUST be set AFTER convert() (convert resets it)
      temp[i]=Math.max(temp[i],MELT_SEED[m]);
      discoverRecipe(MELT_RECIPE[m]);
      return true;
    }
    return false;
  }
  // Molten metal flows like lava, flash-casts in water, and freezes back to its remembered solid once it cools.
  function upMolten(x,y,i){
    const dst=life[i]||METAL, fp=MELT_PT[dst];
    let quenched=false;
    forN8(x,i,(ni,nm)=>{
      if(nm===WATER && rnd()<0.16){                  // plunged into water → flash to steam + cast instantly
        convert(ni,STEAM); temp[ni]=110;
        convert(i,dst); temp[i]=Math.max(temp[i]-200,AMBIENT);
        quenched=true; discoverRecipe("quench_cast"); return true;
      }
      if(FLAM[nm] && rnd()<0.22){ if(TYPE[nm]===STATIC) convert(ni,FIRE); else temp[ni]+=140; }   // white-hot metal lights fuels
      return false;
    });
    if(quenched) return;                             // CRITICAL: never run the mover on a cell that just solidified
    if(temp[i] < fp-40){                             // cooled below freezing → cast back into the remembered metal
      if(rnd()<0.5) heatN(i,2);                      // a whisper of latent heat of fusion to neighbours
      convert(i,dst); const cr=CAST_RECIPE[dst]; if(cr) discoverRecipe(cr);
      return;
    }
    temp[i]-=0.6;                                    // slowly sheds heat as it sits
    moveLiquid(x,y,i,MOLTEN_METAL,1);
  }
  function upMetalMelt(x,y,i,m){ meltCheck(i,m); }   // iron is STATIC — it only needs the melt check
  function upGold(x,y,i,m){ if(meltCheck(i,m)) return; moveFalling(x,y,i,GOLD); }
  // Copper: salt water or acid greens it to verdigris (patina); clean water slowly browns it to cuprite.
  function upCopper(x,y,i,m){
    if(meltCheck(i,m)) return;
    if(temp[i]<120){
      let wet=-1,brine=-1,acidN=-1;
      forN8(x,i,(ni,nm)=>{ if(nm===WATER)wet=ni; else if(nm===BRINE)brine=ni; else if(nm===ACID)acidN=ni; return false; });
      if(brine>=0 && rnd()<0.006){ convert(i,PATINA); discoverRecipe("patina"); return; }
      if(acidN>=0 && rnd()<0.02){ convert(i,PATINA); discoverRecipe("patina"); return; }
      if(wet>=0 && rnd()<0.0008){ convert(i,CUPRITE); discoverRecipe("cuprite"); return; }
    }
  }
  // Tin: lowest melt of any metal. Wedded to copper it forges bronze; left in deep cold it crumbles to tin pest.
  function upTin(x,y,i,m){
    // Alloying takes precedence over melting: warm tin (180°+) touching copper forges bronze BEFORE it can melt,
    // so heating tin against copper with any flame (which would otherwise just melt the tin) makes bronze.
    let alloyed=false;
    forN8(x,i,(ni,nm)=>{ if(nm===COPPER && temp[i]>=180 && rnd()<0.05){ convert(ni,BRONZE); convert(i,BRONZE); alloyed=true; discoverRecipe("bronze"); return true; } return false; });
    if(alloyed) return;
    if(meltCheck(i,m)) return;
    if(temp[i]<13){                                  // tin pest: below 13°C white tin rots to grey powder (autocatalytic)
      let seeded=false;
      forN8(x,i,(ni,nm)=>{ if(nm===TINPEST){ seeded=true; return true; } return false; });
      if(rnd()<(seeded?0.03:0.0016)){ convert(i,TINPEST); discoverRecipe("tin_pest"); }
    }
  }
  const upTinPest=(x,y,i)=>{
    // tin pest is metastable at room temperature — it stays a grey crumbly powder and only re-knits into solid
    // tin when you actively WARM it (above 40°), and only once it has SETTLED (so it never freezes mid-fall).
    if(temp[i]>40 && (y>=H-1 || !canDisplace(TINPEST,i+W)) && rnd()<0.03){ convert(i,TIN); return; }
    moveFalling(x,y,i,TINPEST);
  };
  function upBronze(x,y,i,m){ meltCheck(i,m); }          // STATIC; corrosion resistance is by omission + the upAcid guard
  // Steel: carburised iron (forged in upCoal). Here it melts (just below iron) and quench-hardens in water.
  function upSteel(x,y,i,m){
    if(meltCheck(i,m)) return;
    if(temp[i]>=727 && life[i]<=0){                  // red-hot steel quenched in water hardens — once
      let hit=false;
      forN8(x,i,(ni,nm)=>{ if(nm===WATER){ convert(ni,STEAM); temp[ni]=110; hit=true; return true; } return false; });
      if(hit){ life[i]=1; applySrc(i,AMBIENT,0.6); discoverRecipe("quench"); }
    }
  }
  // Silver: the best electrical conductor. Sulfur blackens it to tarnish; aqua regia / acid dissolve it away.
  function upSilver(x,y,i,m){
    if(meltCheck(i,m)) return;
    forN8(x,i,(ni,nm)=>{
      if(nm===AQUA && rnd()<0.06){ grid[i]=EMPTY; discoverRecipe("silver_acid"); return true; }   // silver dissolves only in aqua regia, not plain acid (noble metal)
      if(nm===SULFUR){ const p=temp[i]>120?0.02:0.006; if(rnd()<p){ grid[ni]=EMPTY; convert(i,TARNISH); discoverRecipe("silver_tarnish"); return true; } }
      return false;
    });
  }
  // Aluminum: light, oxide-sealed (shrugs off water). Packed against rust it IS thermite. Strong acid dissolves it → H₂.
  function upAluminum(x,y,i,m){
    if(meltCheck(i,m)) return;
    let ignite = charge[i]>0;
    if(!ignite) forN8(x,i,(ni,nm)=>{ if(nm===FIRE||nm===LAVA||nm===MOLTEN_METAL){ ignite=true; return true; } return false; });
    if(ignite || temp[i]>=900){
      let rustCell=-1;
      forN8(x,i,(ni,nm)=>{ if(nm===RUST){ rustCell=ni; return true; } return false; });
      if(rustCell>=0){                               // 2Al + Fe₂O₃ → 2Fe + Al₂O₃, white-hot: rust reduced to MOLTEN IRON
        applySrc(i,2200,0.5); heatN(i,40);
        convert(rustCell,MOLTEN_METAL); life[rustCell]=METAL; temp[rustCell]=1600;
        convert(i, rnd()<0.5?MOLTEN_METAL:EMPTY); if(grid[i]===MOLTEN_METAL) life[i]=METAL;
        if(rnd()<0.6) addP(x+0.5,y+0.5,(rnd()-0.5)*1.3,-(0.4+rnd()*1.7),16+rnd()*18,255,236,150,KSPARK);
        discoverRecipe("thermite_mix"); return;
      }
    }
    let acidGone=false;
    forN8(x,i,(ni,nm)=>{ if(nm===ACID && rnd()<0.01){ grid[i]=EMPTY; const e=emptyNeighbor(x,i); if(e>=0) spawn(e,HYDROGEN); acidGone=true; discoverRecipe("aluminum_acid"); return true; } return false; });
    if(acidGone) return;
    moveFalling(x,y,i,ALUMINUM); applyWind(x,i,ALUMINUM);
  }

  /* ===================== Nuclear: a provably-bounded fission chain ===================== */
  // Fuel (uranium/plutonium) is STATIC and NEVER fissions from heat — only a NEUTRON strike splits it. It hums with
  // faint self-heat and, very rarely, coughs out a spontaneous neutron that can seed a chain. Bounded: emits at most
  // one neutron per cell per step into EMPTY space, consumes no fuel, and the neutron itself has a finite life.
  function upFuel(x,y,i,m){
    const isPu=(m===PLUTONIUM);
    applySrc(i, isPu?160:60, 0.02);                              // bounded radiogenic self-heat (converges to a low target)
    if(temp[i]>200) forN8(x,i,(ni,nm)=>{ if(nm===WATER||nm===STEAM){ discoverRecipe("reactor_steam"); return true; } return false; });   // a running pile boils its coolant
    if(rnd() < (isPu?SPON_PU:SPON_U)){ const e=emptyNeighbor(x,i); if(e>=0){ spawn(e,NEUTRON); discoverRecipe("spontaneous"); } }
  }
  // The neutron: the whole chain rides on this one function. Order is load-bearing (expire → absorb → fission → drift).
  // Boundedness: every fission converts one fuel cell to FALLOUT (1:1, irreversible) and emits ≤3 neutrons into EMPTY
  // cells only; neutrons always expire (finite life), are drunk by control rods/matter, or are consumed on impact.
  function upNeutron(x,y,i){
    if(--life[i]<=0){ grid[i]=EMPTY; return; }                  // ALWAYS expires — no immortal carrier
    // absorption first: control rods drink it, uranium occasionally breeds to plutonium, ordinary matter parasitically captures it
    let absorbed=false;
    forN8(x,i,(ni,nm)=>{
      if(nm===CONTROL_ROD && rnd()<0.95){ grid[i]=EMPTY; absorbed=true; return true; }
      if(nm===URANIUM && rnd()<0.012){ convert(ni,PLUTONIUM); grid[i]=EMPTY; absorbed=true; discoverRecipe("breeding"); return true; }   // U-238 + n → Pu-239
      if(nm!==EMPTY && TYPE[nm]!==GAS && nm!==NEUTRON && nm!==WATER && nm!==BRINE && nm!==ICE && nm!==SNOW && rnd()<ABSORB){ grid[i]=EMPTY; absorbed=true; return true; }   // parasitic loss / shielding — but light water MODERATES (lets the neutron pass), it doesn't absorb. Still fuel-bounded.
      return false;
    });
    if(absorbed) return;
    // fission scan: the first fuel neighbour it captures splits
    let struck=-1, isPu=false;
    forN8(x,i,(ni,nm)=>{
      if(nm===URANIUM && rnd()<CAPTURE_U){ struck=ni; isPu=false; return true; }
      if(nm===PLUTONIUM && rnd()<CAPTURE_PU){ struck=ni; isPu=true; return true; }
      return false;
    });
    if(struck>=0){
      const sx=struck%W, sy=(struck/W)|0;
      convert(struck,FALLOUT); applySrc(struck,2200,0.6); heatN(struck,80);   // PAY one fuel cell; dump heat (clamped to 2200)
      let placed=0, nu=isPu?3:2;
      forN8(sx,struck,(ni,nm)=>{ if(placed>=nu) return true; if(nm===EMPTY){ spawn(ni,NEUTRON); placed++; } return false; });   // ≤nu prompt neutrons into EMPTY only
      explode(sx,sy,2);                                          // load-bearing: the blast clears pockets so neutrons can propagate through packed fuel (also the visible yield). LAST, so it can't clobber the fresh neutrons
      fissBoom++; fissBX+=sx; fissBY+=sy;                        // tally fissions this frame — a fierce burst throws up a mushroom cloud (see step())
      if(rnd()<0.12) convert(struck,FALLOUT);                    // re-settle a LITTLE rubble after the blast — leaves visible fallout without choking the reaction cavity (the chain is very sensitive to obstruction)
      grid[i]=EMPTY;                                             // the incident neutron is consumed
      discoverRecipe(isPu?"pu_fission":"u_fission");
      return;
    }
    moveGas(x,y,i,NEUTRON);                                      // no fuel found — drift on, ticking down
  }
  function upFallout(x,y,i){
    applySrc(i,90,0.01);                                         // faint bounded decay heat
    let wet=false;
    forN8(x,i,(ni,nm)=>{ if(nm===WATER||nm===ICE||nm===SNOW){ wet=true; return true; } return false; });
    if(wet) life[i]-=2;                                          // rain wash-out: settles faster (life only ever decreases)
    if(--life[i]<=0){ convert(i,ASH); discoverRecipe("fallout_decay"); return; }   // → inert ash; the chain ends here
    moveFalling(x,y,i,FALLOUT); applyWind(x,i,FALLOUT);
  }
  // Control rod: a pure neutron SINK — it only ever DELETES adjacent neutrons, never spawns anything. Sliding rods
  // into a pile lowers k below critical (the SCRAM); it cannot make a bounded chain unbounded.
  function upControlRod(x,y,i){
    forN8(x,i,(ni,nm)=>{ if(nm===NEUTRON && rnd()<0.92){ grid[ni]=EMPTY; life[ni]=0; vel[ni]=0; if(temp[i]<900) temp[i]+=3; discoverRecipe("control_rod"); } return false; });
  }

  /* ===================== Fusion & plasma ===================== */
  // Plasma is the ionised 4th state — created ONLY by an external hot source (the ionise gate in the gas updaters,
  // or a lightning bolt), NEVER by another plasma cell. Its own update can only COOL it and recombine it back to gas,
  // so an ionisation front can never self-sustain. (See the boundedness notes: no plasma is born inside upPlasma.)
  function upPlasma(x,y,i){
    applySrc(i,AMBIENT,0.02);   // radiates slowly toward ambient — net heat LOSS, never self-heating (slow enough to glow out its full ~40-80-tick life)
    heatN(i,5);                 // a trivial conductive leak — far too small to bootstrap an ionisation front before it expires
    if(--life[i]<=0 || temp[i]<RECOMB_T){
      const parent = PLASMA_SRC[i]||SMOKE; PLASMA_SRC[i]=0;     // recombine into the SPECIFIC gas it came from (air → smoke)
      convert(i,parent); temp[i]=RECOMB_SET; charge[i]=0; discoverRecipe("recombine"); return;   // force-cool below the gates so it can't instantly re-ionise
    }
    if(applyPressure(x,y,i,PLASMA)) return;
    moveGas(x,y,i,PLASMA); applyWind(x,i,PLASMA);
  }
  // Helium is a pure inert SINK — it reacts with nothing, spawns nothing, just drifts up and vents away.
  // Visual model only: a spark excites one connected pocket, not a circuit.
  const discharge={ [NEON]:[255,68,20], [ARGON]:[122,68,255], [NITROGEN]:[251,86,178] };
  const glowTicks=90;
  let gasQueue;
  function excitePocket(i,m){
    if(life[i]===glowTicks)return;
    if(!gasQueue||gasQueue.length<N)gasQueue=new Int32Array(N);
    let end=0;
    const visit=j=>{
      if(grid[j]!==m||life[j]===glowTicks)return;
      life[j]=glowTicks;
      gasQueue[end++]=j;
    };
    visit(i);
    for(let k=0;k<end;k++)forCard(gasQueue[k],visit);
    renderFull=true;
  }
  function upTubeGas(x,y,i,m){
    if(life[i]>0)life[i]--;
    if(y===0&&rnd()<0.1){convert(i,EMPTY);return;}
    if(applyPressure(x,y,i,m))return;
    if(zeroG)return brownian(x,y,i,m);
    // Relative to classroom air: neon rises, nitrogen diffuses, argon sinks.
    if(m===NEON){if(!moveGas(x,y,i,m))applyWind(x,i,m);return;}
    const [offset,dx,dy]=FALL.str;
    if(m===ARGON&&rnd()<0.65&&x+dx>=0&&x+dx<W&&y+dy>=0&&y+dy<H&&grid[i+offset]===EMPTY){
      swap(i,i+offset);return;
    }
    if(!brownian(x,y,i,m))applyWind(x,i,m);
  }
  function upHelium(x,y,i){
    if(y===0 && rnd()<0.25){ grid[i]=EMPTY; return; }   // the lightest gas escapes off the top of the world
    if(applyPressure(x,y,i,HELIUM)) return;
    moveGas(x,y,i,HELIUM); applyWind(x,i,HELIUM);
  }
  // shared ionisation gate, called from the ionisable-gas updaters (NEVER from upPlasma): a gas cell next to a
  // non-plasma source at/above IGNITE_T, and itself nearly that hot, tears into plasma — remembering its parent gas.
  function tryIonise(x,y,i){
    let src=-1;
    forN8(x,i,(ni,nm)=>{ if(nm!==PLASMA && temp[ni]>=IGNITE_T){ src=ni; return true; } return false; });   // a NON-plasma source this hot ionises this gas (the exclusion is what stops a self-propagating front)
    if(src>=0){ const st=temp[src]; PLASMA_SRC[i]=grid[i]; convert(i,PLASMA); temp[i]=Math.max(temp[i],st); discoverRecipe("ionise"); return true; }   // the fresh plasma inherits the ionising heat, so it glows rather than instantly recombining
    return false;
  }
  function upCinnabar(x,y,i){
    if(temp[i]>580 && rnd()<0.05){      // roasting decomposes it back to quicksilver + sulfur
      const e=emptyNeighbor(x,i);
      convert(i,MERCURY); if(e>=0) spawn(e,SULFUR);
      discoverRecipe("cinnabar_roast"); return;
    }
    moveFalling(x,y,i,CINNABAR);
  }
  function upLimestone(x,y,i){
    // calcination — fierce heat drives off CO2 (as smoke), leaving quicklime
    if(temp[i]>760 && rnd()<0.05){
      convert(i,QUICKLIME);
      const e=emptyNeighbor(x,i); if(e>=0 && rnd()<0.6) spawn(e,SMOKE);
      discoverRecipe("calcine");
    }
    // metamorphism — buried under deep, gentle heat (warm but below the calcining roast) it recrystallises to marble
    else if(temp[i]>METAMORPH_HEAT && rnd()<0.006 && overburden(x,i)>=METAMORPH_DEPTH){ convert(i,MARBLE); discoverRecipe("marble"); }
  }

  /* ===================== Geology: ores (smelting) + the rock cycle ===================== */
  // Carbothermic reduction: an ore freed ONLY by furnace heat AND an adjacent carbon (COAL) reducer — never heat
  // alone (no ore has a thermal trans). The metal pours out as MOLTEN_METAL (life-tagged) via the existing casting
  // path. Bounded: each reduction consumes one finite COAL.
  function upIronOre(x,y,i){
    if(temp[i]>=SMELT_T){
      let coal=-1;
      forN8(x,i,(ni,nm)=>{ if(nm===COAL && temp[ni]>=900){ coal=ni; return true; } return false; });   // a stoked coke bed, not a mere flame
      if(coal>=0 && rnd()<0.05){
        clearCell(coal);
        const e=emptyNeighbor(x,i);
        if(rnd()<0.25){ if(e>=0){ convert(e,MOLTEN_METAL); life[e]=METAL; temp[e]=MELT_SEED[METAL]; } convert(i,STONE); }   // ~¼: leave stone slag, pour the iron out
        else { convert(i,MOLTEN_METAL); life[i]=METAL; temp[i]=Math.max(temp[i],MELT_SEED[METAL]); if(e>=0 && rnd()<0.5) spawn(e,CO2); }   // ~¾: the ore itself becomes molten iron + breathes CO2 (keep any hotter furnace heat)
        discoverRecipe("iron_smelt"); return;
      }
    }
    moveFalling(x,y,i,IRON_ORE);
  }
  function upMalachite(x,y,i){
    if(temp[i]<700) return;
    let coal=-1;
    forN8(x,i,(ni,nm)=>{ if(nm===COAL){ coal=ni; return true; } return false; });
    if(coal>=0 && rnd()<0.05){
      const cx=coal%W, e=emptyNeighbor(cx,coal); if(e>=0) spawn(e,CO2);
      clearCell(coal);
      convert(i,MOLTEN_METAL); life[i]=COPPER; temp[i]=Math.max(temp[i],MELT_SEED[COPPER]);
      discoverRecipe("smelt_copper");
    }
  }
  function upCassiterite(x,y,i){
    if(temp[i]<600) return;
    let coal=-1;
    forN8(x,i,(ni,nm)=>{ if(nm===COAL){ coal=ni; return true; } return false; });
    if(coal>=0 && rnd()<0.06){
      const cx=coal%W, e=emptyNeighbor(cx,coal); if(e>=0) spawn(e,CO2);
      clearCell(coal);
      convert(i,MOLTEN_METAL); life[i]=TIN; temp[i]=Math.max(temp[i],MELT_SEED[TIN]);
      discoverRecipe("smelt_tin");
    }
  }
  function upSand(x,y,i){
    if(moveFalling(x,y,i,SAND)) return;
    if(rnd()<0.0008 && overburden(x,i)>=COMPACT_DEPTH){ convert(i,SANDSTONE); discoverRecipe("sandstone"); }   // buried deep under its own weight → cements into sandstone
  }
  function upStone(x,y,i){
    if(weather(x,i,0.00012,0.0006)) return;
    if(temp[i]>METAMORPH_HEAT && rnd()<0.006 && overburden(x,i)>=METAMORPH_DEPTH){ convert(i,SLATE); discoverRecipe("slate"); }   // buried + baked → foliates into slate
  }
  function upSandstone(x,y,i){
    if(weather(x,i,0.0004,0.0008)) return;   // sandstone crumbles soonest
    if(temp[i]>METAMORPH_HEAT && rnd()<0.004 && overburden(x,i)>=METAMORPH_DEPTH){ convert(i,STONE); discoverRecipe("quartzite"); }   // deeper + hotter → quartzite-hard stone
  }
  function upSlate(x,y,i){ weather(x,i,0.00012,0.0006); }
  function upMarble(x,y,i){
    if(weather(x,i,0.00018,0.004)) return;   // marble dissolves fastest in acid
    if(temp[i]>760 && rnd()<0.03){ convert(i,QUICKLIME); const e=emptyNeighbor(x,i); if(e>=0 && rnd()<0.6) spawn(e,SMOKE); discoverRecipe("calcine"); }   // still calcines like its parent, just slower
  }
  function upQuicklime(x,y,i){
    // slaking — quicklime + water reacts VIOLENTLY (strongly exothermic): it hisses and flash-boils ALL the
    // water around it to steam at once, not just one cell, then sets to slaked lime
    let slaked=false;
    forN8(x,i,(ni,nm)=>{ if(nm===WATER||nm===BRINE){ convert(ni,STEAM); slaked=true; } return false; });
    if(slaked){ convert(i,SLAKEDLIME); temp[i]+=320; heatN(i,40); discoverRecipe("slake"); return; }
    moveFalling(x,y,i,QUICKLIME);
  }
  function upSlakedlime(x,y,i){
    // neutralisation — a base meeting acid makes salt + water, with a little heat
    let reacted=false;
    forN8(x,i,(ni,nm)=>{
      if(nm===ACID||nm===AQUA){
        convert(ni,SALT); convert(i,WATER); temp[i]+=36;
        reacted=true; discoverRecipe("neutralise"); return true;
      }
      // carbonation — slaked lime slowly reabsorbs CO2 back into limestone (exactly how lime mortar sets), closing the lime cycle.
      // Bounded: consumes one finite, already-decaying CO2 cell + re-skins this cell in place 1:1 (no spawn, no spread).
      if(nm===CO2 && rnd()<0.02){ grid[ni]=EMPTY; convert(i,LIMESTONE); reacted=true; discoverRecipe("carbonation"); return true; }
      return false;
    });
    if(reacted) return;
    moveFalling(x,y,i,SLAKEDLIME);
  }
  function upSnow(x,y,i){
    forCard(i,ni=>{
      if(grid[i]===SNOW&&grid[ni]===SALT&&rnd()<0.05)meltWithSalt(i,ni);
    });
    if(grid[i]!==SNOW)return;
    if(rnd()<0.6) moveFalling(x,y,i,SNOW);
    applyWind(x,i,SNOW);
  }
  function upIce(i){
    forCard(i,ni=>{
      if(grid[i]!==ICE)return;
      if(grid[ni]===WATER&&temp[ni]<0&&rnd()<0.05){convert(ni,ICE);discoverRecipe("freeze");}
      else if(grid[ni]===SALT&&rnd()<0.05)meltWithSalt(i,ni);
    });
  }
  function upPlant(x,y,i){
    let water=-1; let lit=false, co2=-1, kin=0, salty=false; const empties=[];
    forN8(x,i,(ni,nm)=>{
      if(nm===WATER){ water=ni; lit=true; }
      else if(nm===EMPTY){ empties.push(ni); lit=true; }
      else if(nm===CO2) co2=ni;
      else if(nm===SALT||nm===BRINE) salty=true;   // salting the earth — brine no longer counts as a life source
      else {
        if(nm===PLANT||nm===WOOD||nm===VINE||nm===SAPLING) kin++;   // neighbouring foliage = shade
        // alive if it can reach air, light (through liquids/ice/glass), or its own kind — only opaque burial wilts it
        if(TYPE[nm]===GAS||TYPE[nm]===LIQUID||nm===PLANT||nm===VINE||nm===SEED||nm===ICE||nm===GLASS) lit=true;
      }
      return false;
    });
    if(salty && rnd()<0.012){ convert(i,ASH); discoverRecipe("salt_blight"); return; }   // osmotic salt stress withers it to ash (1:1, only while finite salt/brine sits adjacent)
    // photosynthesis — a plant sealed in the dark (buried, no air/light, no kin) withers to ash
    if(!lit){ if(rnd()<0.004){ convert(i,ASH); discoverRecipe("wilt"); } return; }
    // a lit, watered leaf breathes CO2 in and oxygen out (the carbon/oxygen cycle)
    if(co2>=0 && water>=0 && rnd()<0.05){ convert(co2,OXYGEN); discoverRecipe("photosynthesis"); }
    // grow SLOWLY toward the light, only when watered and NOT already crowded by a thicket (light-limited),
    // and only into a cell that leans on something solid — so foliage stays a rooted, supported mass
    // instead of shooting tendrils up through the falling rain to fill the whole sky
    if(water>=0 && empties.length && kin<5 && rnd()<0.04){
      empties.sort((a,b)=>a-b);
      const tgt = rnd()<0.7?empties[0]:empties[(rnd()*empties.length)|0];
      const tx=tgt%W; let support=0;
      forN8(tx,tgt,(nj,nmj)=>{ if(nmj===PLANT||nmj===WOOD||nmj===VINE||nmj===STONE||nmj===SAND||nmj===SLAKEDLIME||nmj===LIMESTONE||nmj===ASH) support++; return false; });
      if(support>=2){ convert(tgt,PLANT); temp[tgt]=temp[i]; grid[water]=EMPTY; discoverRecipe("plant_grow"); }
    }
  }
  function upSeed(x,y,i){
    // germinate on damp soil — sprout a sapling that will climb into a tree
    let soil=false;
    if(i+W<N){ const b=grid[i+W]; if(b===MUD||b===SOIL||b===SAND||b===LIMESTONE||b===STONE||b===PLANT||b===SLAKEDLIME||b===ASH) soil=true; }
    if(soil){
      let water=grid[i+W]===MUD, rich=false;
      forN8(x,i,(ni,nm)=>{ if(nm===WATER) water=true; else if(nm===ASH) rich=true; return false; });   // only FRESH water germinates — salting the earth (brine) blocks it
      if(water && rnd()<(rich?0.12:0.07)){ convert(i,SAPLING); discoverRecipe("germinate"); return; }  // ash-rich soil sprouts faster
    }
    moveFalling(x,y,i,SEED);
  }
  // a sapling climbs a wooden trunk toward the light, then bursts into a leafy crown
  function upSapling(x,y,i){
    const up=i-W;
    const above=(y>0)? grid[up] : WALL;
    if(above===SAPLING || above===WOOD){ convert(i,WOOD); return; }   // a lower trunk segment — just harden
    const clear = (above===EMPTY || above===WATER);   // climbs through air or fresh water — NOT brine (saltwater kills it)
    if(life[i]<=0 || y<=2 || !clear){ growCanopy(x,y,i); return; }   // the tip: budget spent, sky reached, or blocked → crown
    // climb: leave trunk behind, advance the tip upward (capture the budget BEFORE convert resets life[i])
    const budget=life[i]-1, t=temp[i];
    convert(i,WOOD);
    grid[up]=SAPLING; shade[up]=r255(); life[up]=budget; temp[up]=t; vel[up]=0; moved[up]=1;
    expandActive(x-2,y-3,x+2,y+1);
  }
  function growCanopy(x,y,i){
    convert(i,PLANT);                                        // the growing tip becomes the first leaf
    const r=4+(rnd()*4|0);
    for(let dy=-r;dy<=2;dy++){ const ny=y+dy; if(ny<0||ny>=H) continue;
      for(let dx=-r;dx<=r;dx++){ const nx=x+dx; if(nx<0||nx>=W) continue;
        if(dx*dx+dy*dy>r*r) continue;
        const j=ny*W+nx;
        if(grid[j]===EMPTY && rnd()<0.6){ grid[j]=PLANT; shade[j]=r255(); life[j]=0; temp[j]=temp[i]; vel[j]=0; moved[j]=1; } } }
    expandActive(x-r,y-r,x+r,y+2);
    discoverRecipe("tree");
  }
  // an empty cell can host a vine if it clings to any solid/powder/vine surface
  function touchesSurface(x,y){
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dy) continue;
      const nx=x+dx, ny=y+dy; if(nx<0||nx>=W||ny<0||ny>=H) continue;
      const m=grid[ny*W+nx];
      if(m!==EMPTY && TYPE[m]!==GAS && TYPE[m]!==LIQUID) return true;
    }
    return false;
  }
  function upVine(x,y,i){
    if(life[i]<=0) return;                       // tendril spent — it just clings
    if(rnd()<0.03){ let salty=false; forCard(i,(ni)=>{ const nm=grid[ni]; if(nm===SALT||nm===BRINE){ salty=true; return true; } return false; }); if(salty){ convert(i,ASH); discoverRecipe("salt_blight"); return; } }   // salt/brine osmotically withers the vine (cheap gated check)
    if(rnd()>0.06) return;
    const dirs=[[0,-1],[-1,-1],[1,-1],[-1,0],[1,0]];   // climb up & sideways
    const cands=[];
    for(const d of dirs){
      const nx=x+d[0], ny=y+d[1]; if(nx<0||nx>=W||ny<0||ny>=H) continue;
      const ni=ny*W+nx; if(grid[ni]!==EMPTY) continue;
      if(touchesSurface(nx,ny)) cands.push(ni);
    }
    if(!cands.length) return;
    const tgt=cands[(rnd()*cands.length)|0];
    convert(tgt,VINE); life[tgt]=life[i]-1; temp[tgt]=temp[i];
    life[i]-=2;
    discoverRecipe("vine_grow");
  }
  function upMold(x,y,i){
    let damp=false;
    forN8(x,i,(ni,nm)=>{ if(nm===WATER||nm===BRINE||nm===ICE||nm===SNOW) damp=true; return false; });
    forN8(x,i,(ni,nm)=>{
      // creeps readily over organic matter (which it consumes → finite); over STONE only when DAMP, so it
      // can't blanket an inexhaustible stone substrate dry
      if((nm===WOOD||nm===PLANT||nm===VINE) && rnd()<0.014){ convert(ni,MOLD); temp[ni]=temp[i]; discoverRecipe("mold_spread"); }
      else if(nm===STONE && damp && rnd()<0.01){ convert(ni,MOLD); temp[ni]=temp[i]; discoverRecipe("mold_spread"); }
      return false;
    });
    if(temp[i]>120 && rnd()<0.25){ grid[i]=EMPTY; return; }   // dries / burns off when warm
    if(rnd()<0.0016){ convert(i, rnd()<0.5?ASH:EMPTY); }      // eventually crumbles to ash
  }

  /* ===================== Living ecosystem: a bounded radiation-biology food web ===================== */
  // life[] is the per-cell battery (consumers) / spread budget (producers); dose[] is radiation exposure. BOUNDED:
  // energy rises ONLY by eating a finite food cell; every birth is net-energy-negative; producers delete a finite
  // water + empty cell to grow; the recycle loop is lossy. (Load-bearing inequalities live with the energy consts.)
  function dieToCorpse(i){ const bio=Math.max(life[i],CORPSE_MIN); convert(i,CORPSE); life[i]=bio; dose[i]=0; }   // an organism dies → carrion carrying its leftover biomass
  // STARVATION fork (metabolic life<=0 only): a strict 1:1 relabel — either bank as a dormant resting egg (the temporal
  // refuge that bridges the bust and re-arms the cycle) or die to carrion (feeding the recycle loop). Population only FALLS here.
  // NB a GLOW (irradiated) variant encysts to the plain cyst and hatches back PLAIN — intentional: the dormant egg carries
  // no radiation (dose=0 below), so dormancy "heals" the mutation, consistent with the away-from-radiation REVERT_P path.
  function starve(x, i, cystId, recipeId){
    if(rnd()<ENCYST_P){
      let crowd=0; forN8(x,i,(ni,nm)=>{ if(nm===cystId) crowd++; return false; });   // only bank where the seed bank stays SPARSE — each egg needs open water around it so algae can regrow adjacent and wake it (a packed raft never gets food)
      if(crowd<CYST_CROWD){ convert(i,cystId); dose[i]=0; discoverRecipe(cystId===KRILL_CYST?"krill_encyst":"ciliate_encyst"); return; }   // convert→defaultLife seeds the dormancy countdown
    }
    dieToCorpse(i); discoverRecipe(recipeId);
  }
  // Radiation near an organism: accumulate dose, sicken (extra metabolism), maybe mutate (re-skin IN PLACE, pop-neutral)
  // or kill (pop-negative). Called first in every consumer up-fn. Returns true if it converted/killed this cell.
  function applyRadiation(x,i,baseId,glowId,isGlow){
    if(rnd()>0.5 && dose[i]===0) return false;   // coarse gate — cheap when there's no radiation about
    let d=0;
    forN8(x,i,(ni,nm)=>{ if(nm===NEUTRON) d+=3; else if(nm===PLUTONIUM) d+=2; else if(nm===URANIUM||nm===FALLOUT) d+=1; return false; });
    if(d>0){
      dose[i]=Math.min(127, dose[i]+d);
      life[i]-=RAD_SICK;                                         // cancer: extra metabolism, loss only
      if(life[i]<=0){ dieToCorpse(i); return true; }
      if(dose[i]>=DOSE_LETHAL){ dieToCorpse(i); return true; }   // radiation death (1 cell → 1 corpse)
      if(!isGlow && rnd()<MUT_P){ const e=life[i], dz=dose[i]; convert(i,glowId); life[i]=e; dose[i]=dz; discoverRecipe(baseId===KRILL?"krill_mutate":"ciliate_mutate"); return true; }   // re-skin to mutant, preserving energy + dose
    } else if(isGlow && rnd()<REVERT_P){ const e=life[i]; convert(i,baseId); life[i]=e; dose[i]=0; return true; }   // away from radiation → slow reversion (pop-neutral)
    else if(dose[i]>0 && rnd()<0.02) dose[i]--;                  // dose slowly heals in a clean world
    return false;
  }
  // Reproduction: a strict, gated, net-energy-NEGATIVE transaction needing a verified-empty target (CHILD < COST, so
  // every birth DESTROYS energy; the emptyNeighbor gate makes density self-limit). Shared by both consumers + mutants.
  function tryBreed(x,y,i,selfId,COST,FLOOR,CHILD){
    if(dose[i]>=STERILE_DOSE) return false;            // radiation-sterilised
    if(life[i]<FLOOR) return false;                    // must be well-fed (energy earned from finite food)
    if(temp[i]<=2 || temp[i]>=70) return false;        // no breeding in torpor / heat-death range
    const e=emptyNeighbor(x,i); if(e<0) return false;  // no empty cell → no birth (space-limited)
    if(rnd()>0.35) return false;                       // rate-limit (lowered → gentler, more sustained booms)
    spawn(e,selfId); life[e]=CHILD; dose[e]=0; temp[e]=temp[i];   // child created, reserve overwritten to CHILD (< COST)
    life[i]-=COST; if(life[i]<0) life[i]=0;             // parent pays the full cost
    expandActive(x-1,y-1,x+1,y+1);
    return true;
  }
  // Forage: descend toward the food layers, then bias one step toward sniffed food — swap only (never duplicates).
  function forage(x,y,i,me,foodId){
    if(moveFalling(x,y,i,me)) return;
    let bx=0,by=0;
    forN8(x,i,(ni,nm)=>{ if(nm===foodId){ bx+=Math.sign((ni%W)-x); by+=Math.sign(((ni/W)|0)-y); } return false; });
    if((bx||by) && rnd()<0.6){
      const nx=x+Math.sign(bx), ny=y+Math.sign(by);
      if(nx>=0&&nx<W&&ny>=0&&ny<H){ const nj=ny*W+nx; if(canDisplace(me,nj)){ swap(i,nj); expandActive(nx-1,ny-1,nx+1,ny+1); return; } }
    }
    if(brownian(x,y,i,me)) expandActive(x-1,y-1,x+1,y+1);
  }
  function upNutrient(x,y,i){ moveFalling(x,y,i,NUTRIENT); }
  // ALGAE (producer): grows into ONE empty+lit+watered cell, DELETING a finite WATER cell + debiting a strictly-
  // decreasing spread budget. Never gains energy. The clearCell(water) line is the single thing keeping it bounded.
  function upAlgae(x,y,i){
    let water=-1, emptyJ=-1, kin=0, nutrient=-1, buried=true, toxin=false, waterCount=0;
    forN8(x,i,(ni,nm)=>{
      if(nm===WATER||nm===BRINE){ water=ni; buried=false; waterCount++; }
      else if(nm===EMPTY){ if(emptyJ<0) emptyJ=ni; buried=false; }
      else if(nm===NUTRIENT){ if(nutrient<0) nutrient=ni; }
      else if(nm===ALGAE){ kin++; }
      else if(nm===ACID||nm===CHLORINE){ toxin=true; }
      else if(TYPE[nm]===GAS||TYPE[nm]===LIQUID||nm===ICE||nm===GLASS){ buried=false; }
      return false;
    });
    if(toxin){ dieToCorpse(i); discoverRecipe("algae_die"); return; }
    if(buried || lightFX()<ALGAE_LIGHT_MIN){ if(rnd()<0.004) dieToCorpse(i); return; }   // dark / buried → slow wilt to carrion (shared death helper, for consistency)
    if(temp[i]<-2) return;                                  // dormant in deep cold
    // SPORULATE: a fully-submerged algae (ringed by water, no open edge) banks itself as a grazer-proof spore — the
    // benthic seed bank that survives surface overgrazing and re-greens the surface (1:1 relabel → zero net cells).
    if(waterCount>=8 && emptyJ<0 && rnd()<ALGAE_SPORE_P){ convert(i,ALGAE_SPORE); discoverRecipe("algae_spore"); expandActive(x-1,y-1,x+1,y+1); return; }
    if(life[i]>0 && water>=0 && emptyJ>=0 && kin<=ALGAE_CROWD){
      const p=(nutrient>=0)?ALGAE_GROW_P*2:ALGAE_GROW_P;    // nutrient nearby speeds growth
      if(rnd()<p){
        const budget=life[i]-1, tt=temp[i];                // capture before convert (which resets life)
        convert(emptyJ,ALGAE); life[emptyJ]=budget; temp[emptyJ]=tt;   // child budget strictly < parent
        clearCell(water);                                  // CONSUME the finite water substrate (load-bearing line)
        if(nutrient>=0) clearCell(nutrient);               // draw down nutrient too (recloses the loop)
        life[i]-=ALGAE_SPREAD_COST;                        // parent budget strictly decreasing
        discoverRecipe("algae_grow");
      }
    }
  }
  // KRILL / GLOW_KRILL (grazer): metabolism every tick, eat ALGAE for energy (removing a finite cell), breed net-negative, forage.
  function upKrill(x,y,i,me){
    const isGlow=(me===GLOW_KRILL);
    if(applyRadiation(x,i,KRILL,GLOW_KRILL,isGlow)) return;
    life[i]-=isGlow?GLOW_KRILL_METAB:KRILL_METAB;           // metabolism (unconditional, first)
    if(life[i]<=0){ starve(x, i, KRILL_CYST, "krill_die"); return; }   // starve → resting egg or carrion (NOT immortality: toxin/heat below stay lethal)
    if(temp[i]>70){ dieToCorpse(i); return; }
    let algaeTgt=-1, toxin=false;
    forN8(x,i,(ni,nm)=>{ if(nm===ACID||nm===CHLORINE){ toxin=true; return true; } if(nm===ALGAE && algaeTgt<0) algaeTgt=ni; return false; });
    if(toxin){ dieToCorpse(i); return; }
    if(algaeTgt>=0){ clearCell(algaeTgt); life[i]=Math.min(KRILL_LIFE_MAX, life[i]+(isGlow?GLOW_KRILL_GAIN:KRILL_EAT_GAIN)); discoverRecipe("krill_graze"); return; }
    if(tryBreed(x,y,i,me,KRILL_REPRO_COST,KRILL_REPRO_FLOOR,KRILL_CHILD_LIFE)){ discoverRecipe("krill_breed"); return; }
    forage(x,y,i,me,ALGAE);
  }
  // CILIATE / GLOW_CILIATE (predator): hunts KRILL; higher metabolism → naturally rarer (the Eltonian pyramid).
  function upCiliate(x,y,i,me){
    const isGlow=(me===GLOW_CILIATE);
    if(applyRadiation(x,i,CILIATE,GLOW_CILIATE,isGlow)) return;
    life[i]-=isGlow?GLOW_CIL_METAB:CIL_METAB;
    if(life[i]<=0){ starve(x, i, CILIATE_CYST, "ciliate_die"); return; }   // starve → predator cyst or carrion
    if(temp[i]>70){ dieToCorpse(i); return; }
    let preyTgt=-1, toxin=false;
    forN8(x,i,(ni,nm)=>{ if(nm===ACID||nm===CHLORINE){ toxin=true; return true; } if((nm===KRILL||nm===GLOW_KRILL) && preyTgt<0) preyTgt=ni; return false; });
    if(toxin){ dieToCorpse(i); return; }
    if(preyTgt>=0){ clearCell(preyTgt); life[i]=Math.min(CIL_LIFE_MAX, life[i]+(isGlow?GLOW_CIL_GAIN:CIL_EAT_GAIN)); discoverRecipe("ciliate_hunt"); return; }
    if(tryBreed(x,y,i,me,CIL_REPRO_COST,CIL_REPRO_FLOOR,CIL_CHILD_LIFE)){ discoverRecipe("ciliate_breed"); return; }
    forage(x,y,i,me,KRILL);
  }
  function upCorpse(x,y,i){
    if(--life[i]<=0){ convert(i,ASH); return; }   // uneaten biomass → inert ash (a guaranteed exit, independent of decomposers)
    moveFalling(x,y,i,CORPSE);
  }
  // BACILLUS (decomposer): converts an adjacent CORPSE → NUTRIENT at a LOSS, in place; NEVER self-spreads; mortal self-rot budget.
  function upBacillus(x,y,i){
    forN8(x,i,(ni,nm)=>{ if(nm===CORPSE && rnd()<0.03){ convert(ni, rnd()<BACILLUS_RECYCLE?NUTRIENT:EMPTY); temp[ni]=temp[i]; discoverRecipe("decompose"); return true; } return false; });
    if(temp[i]>120 && rnd()<0.25){ grid[i]=EMPTY; return; }   // dries / burns off
    if(--life[i]<=0){ convert(i, rnd()<0.5?NUTRIENT:EMPTY); }   // self-rot: mortal, can't blanket the board
  }
  // ALGAE_SPORE (the submerged producer refuge): dormant + ungrazable below the waterline; germinates 1:1 back to algae
  // when light AND an open edge return, re-greening the surface. Mortal (toxin/heat) so it cannot hoard biomass forever.
  function upSpore(x,y,i){
    if(temp[i]>120){ if(rnd()<0.1) convert(i,ASH); return; }          // burns off like organic matter (life is 0 → ASH, not a phantom corpse)
    if(lightFX()<ALGAE_LIGHT_MIN){ if(rnd()<0.001) convert(i,ASH); return; }   // dark → mostly dormant, but slowly perishes (no light, no future) so it's not an immortal slot
    let toxin=false, hasEmpty=false;
    forN8(x,i,(ni,nm)=>{ if(nm===ACID||nm===CHLORINE){ toxin=true; return true; } if(nm===EMPTY) hasEmpty=true; return false; });
    if(toxin){ convert(i,ASH); return; }                             // life is 0 → ASH (mirror the heat path; dieToCorpse would mint 20 biomass from an energyless cell)
    if(hasEmpty && rnd()<ALGAE_HATCH_P){ convert(i,ALGAE); discoverRecipe("spore_hatch"); expandActive(x-1,y-1,x+1,y+1); }   // wake at a lit open edge
  }
  // Resting CYST (the temporal consumer refuge): zero metabolism while dormant; hatches 1:1 back to the organism when food
  // + light + warmth return adjacent (does NOT eat it — the normal next tick does, guarded by moved[i]=1). Mortal: toxin, heat, timeout.
  function upCyst(x,y,i, organismId, foodA, foodB, recipeHatch){
    if(temp[i]>70){ life[i]=0; dieToCorpse(i); return; }              // life=0 first so the dormancy countdown isn't read as biomass
    let food=0, toxin=false;
    forN8(x,i,(ni,nm)=>{ if(nm===ACID||nm===CHLORINE){ toxin=true; return true; } if(nm===foodA||nm===foodB) food++; return false; });
    if(toxin){ life[i]=0; dieToCorpse(i); return; }
    const lit = lightFX()>=ALGAE_LIGHT_MIN, warm = temp[i]>2 && temp[i]<70;
    // HATCH only into real food (a rebuilt bloom, not a lone creeping cell) → the seed bank wakes into a recovering bloom.
    if(food>=HATCH_FOOD_MIN && lit && warm && rnd()<HATCH_P){         // 1:1 relabel back to the organism, with a hatchling reserve big enough to eat & breed
      convert(i, organismId); life[i]=HATCH_LIFE; dose[i]=0; discoverRecipe(recipeHatch); expandActive(x-1,y-1,x+1,y+1); return;
    }
    if(--life[i]<=0){ dieToCorpse(i); return; }                      // dormancy clock ALWAYS ticks → unconditionally mortal (a cyst that can never hatch, e.g. perpetual dark, still perishes)
    moveFalling(x,y,i, grid[i]);                                      // drift passively, carrying the seed bank toward the regrowing frontier
  }
  function upGunpowder(x,y,i){
    if(temp[i]>=200){ explode(x,y,6); grid[i]=EMPTY; discoverRecipe("gunpowder_boom"); return; }
    let lit=false;
    forN8(x,i,(ni,nm)=>{ if(nm===FIRE||nm===LAVA){ lit=true; return true;} return false; });
    if(lit){ explode(x,y,6); grid[i]=EMPTY; discoverRecipe("gunpowder_boom"); return; }
    moveFalling(x,y,i,GUNPOWDER);
  }
  function upCoal(x,y,i){
    // CARBURIZATION: red-hot iron held against charcoal at forge heat (800+, from lava/thermite/fire) drinks
    // in carbon and hardens to STEEL. Hoisted ABOVE the burn/gunpowder paths so coal carburizes before it ashes.
    if(temp[i]>=800){
      let made=false;
      forN8(x,i,(ni,nm)=>{ if(nm===METAL && temp[ni]>=800 && rnd()<0.04){ convert(ni,STEEL); temp[ni]=temp[i]; grid[i]=EMPTY; made=true; discoverRecipe("steel"); return true; } return false; });
      if(made) return;   // this lump of coal was spent carburizing one iron cell
    }
    if(tryCraftGunpowder(x,i)) return;
    // furious heat crystallises carbon into diamond
    if(temp[i]>1400 && rnd()<0.004){ convert(i,DIAMOND); discoverRecipe("diamond"); return; }
    if(temp[i]>320){
      // combustion needs oxygen: sealed away from air the embers just smoulder and die (snuff coals by
      // cutting off air); a pure-oxygen feed makes them blaze hotter and burn to CO2
      let air=false, oxy=-1;
      forN8(x,i,(ni,nm)=>{ if(nm===OXYGEN) oxy=ni; else if((nm===EMPTY||nm===FIRE)&&airO2[ni]>FLAME_LIMIT) air=true; return false; });
      if(oxy>=0) air=true;
      if(air){
        applySrc(i, oxy>=0?780:640, 0.18); heatN(i, oxy>=0?16:12);
        if(oxy>=0 && rnd()<0.2){ convert(oxy,CO2); discoverRecipe("combust_o2"); }
        if(rnd()<0.05){ const e=emptyNeighbor(x,i); if(e>=0) convert(e,FIRE); }
        if(--life[i]<=0){
          const r=rnd();
          convert(i, r<0.4?ASH:(r<0.7?SMOKE:EMPTY));
          if(grid[i]===ASH) discoverRecipe("ash");
          return;
        }
      }
      // sealed (no air): no applySrc, so it cools and the smoulder goes out
    }
    moveFalling(x,y,i,COAL);
  }
  function upFirework(x,y,i){
    if(--life[i]<=0 || temp[i]>120){ launchRocket(x,y); grid[i]=EMPTY; return; }
    moveFalling(x,y,i,FIREWORK);
  }
  function upCloner(x,y,i){
    let src=life[i];
    if(src<=0){
      forN8(x,i,(ni,nm)=>{
        // duplicates whatever touches it — but refuses self-amplifying matter (clouds/fire) so it can't be
        // turned into a runaway weather/wildfire engine while the player is elsewhere
        if(nm!==EMPTY&&nm!==CLONER&&nm!==VOID&&nm!==WALL&&nm!==CLOUD&&nm!==ACIDCLOUD&&nm!==FIRE&&TYPE[nm]!==TOOL){ src=nm; return true; }
        return false;
      });
      if(src>0) life[i]=src;
    }
    if(src>0 && rnd()<0.5){ const e=emptyNeighbor(x,i); if(e>=0){ spawn(e,src); discoverRecipe("cloner_copy"); } }
  }
  function upVoid(x,y,i){
    forN8(x,i,(ni,nm)=>{
      if(nm!==EMPTY&&nm!==VOID&&nm!==WALL&&nm!==CLONER){ grid[ni]=EMPTY; charge[ni]=0; vel[ni]=0; discoverRecipe("void_hunger"); }
      return false;
    });
  }
  function upMercury(x,y,i){
    let phil=false, sul=-1, sal=-1;
    forN8(x,i,(ni,nm)=>{ if(nm===PHILOSOPHER) phil=true; else if(nm===SULFUR) sul=ni; else if(nm===SALT) sal=ni; return false; });
    // Magnum Opus, stage I — the tria prima (mercury + sulfur + salt), put to the fire, blacken into the prima materia
    if(sul>=0 && sal>=0 && temp[i]>110 && rnd()<0.06){
      convert(i,NIGREDO); grid[sul]=EMPTY; discoverRecipe("nigredo"); return;   // sulfur is consumed; salt persists as the fixed medium that keeps the Work pure
    }
    // amalgamation — quicksilver slowly transmutes touching metal into more mercury
    forN8(x,i,(ni,nm)=>{
      if(nm===ACID && rnd()<(phil?0.035:0.01)){ convert(i,GOLD); discoverRecipe("acid_gold"); return true; }
      if(nm===SULFUR && sal<0 && rnd()<0.02){ convert(i,CINNABAR); grid[ni]=EMPTY; discoverRecipe("cinnabar"); return true; }   // Hg + S → cinnabar (but salt present means the Great Work — leave it for nigredo)
      if(nm===METAL && rnd()<(phil?0.012:0.0035)){ convert(ni,MERCURY); temp[ni]=temp[i]; discoverRecipe("mercury_amalgam"); }
      return false;
    });
    moveLiquid(x,y,i,MERCURY,DISP[MERCURY]); applyWind(x,i,MERCURY);
  }
  // Magnum Opus, stages II–IV — black → white → yellow → the red Stone (rubedo = Philosopher's Stone)
  function upNigredo(x,y,i){
    let washed=false, merc=-1, sulf=-1, cinn=-1;
    forN8(x,i,(ni,nm)=>{
      if(nm===WATER||nm===BRINE){ convert(i,ALBEDO); grid[ni]=EMPTY; washed=true; discoverRecipe("albedo"); return true; }
      if(nm===MERCURY) merc=ni; else if(nm===SULFUR) sulf=ni; else if(nm===CINNABAR) cinn=ni;
      return false;
    });
    if(washed) return;
    // the putrefaction spreads: it blackens neighbouring quicksilver (eating sulfur) and reclaims any premature cinnabar
    if(merc>=0 && sulf>=0 && rnd()<0.09){ convert(merc,NIGREDO); grid[sulf]=EMPTY; discoverRecipe("nigredo"); return; }
    if(cinn>=0 && rnd()<0.08){ convert(cinn,NIGREDO); return; }
    moveFalling(x,y,i,NIGREDO);
  }
  function upAlbedo(x,y,i){
    let fire=false;
    forN8(x,i,(ni,nm)=>{ if(nm===FIRE||nm===LAVA) fire=true; return false; });
    if((fire||temp[i]>260) && rnd()<0.06){ convert(i,CITRINITAS); discoverRecipe("citrinitas"); return; }
    moveFalling(x,y,i,ALBEDO);
  }
  function upCitrinitas(x,y,i){
    let gold=-1;
    forN8(x,i,(ni,nm)=>{ if(nm===GOLD) gold=ni; return false; });
    if(gold>=0 && rnd()<0.05){            // perfected with gold — the matter reddens into the Stone
      convert(i,PHILOSOPHER); discoverRecipe("rubedo");
      for(let a=0;a<12;a++){ const ang=rnd()*TAU, sp=0.5+rnd()*2.2;
        addP(x+0.5,y+0.5,Math.cos(ang)*sp,Math.sin(ang)*sp,16+rnd()*18,255,210,120,KSPARK); }
      if(opusCooldown<=0){ magnumOpusCeremony(x,y); opusCooldown=150; }   // one ceremony per birth, not per cell
      return;
    }
    moveFalling(x,y,i,CITRINITAS);
  }
  function upNitro(x,y,i){
    if(charge[i]>0 || temp[i]>85){
      explode(x,y,8); grid[i]=EMPTY; discoverRecipe("nitro_blast"); return;
    }
    let boom=false;
    forN8(x,i,(ni,nm)=>{ if(nm===FIRE||nm===LAVA||(charge[ni]>0&&CHCOND[nm])){ boom=true; return true; } return false; });
    if(boom){ explode(x,y,8); grid[i]=EMPTY; discoverRecipe("nitro_blast"); return; }
    const v=vel[i];
    const hit=!moveLiquid(x,y,i,NITRO,DISP[NITRO]);
    if(hit && v>5){ explode(x,y,7); grid[i]=EMPTY; discoverRecipe("nitro_blast"); return; }
    applyWind(x,i,NITRO);
  }
  function upThermite(x,y,i){
    if(life[i]>0){
      // burning — ferociously hot, melts metal/stone/glass/sand into molten slag
      applySrc(i,2200,0.5); heatN(i,40);
      forN8(x,i,(ni,nm)=>{
        if(nm===METAL||nm===STONE||nm===GLASS||nm===SAND){ temp[ni]+=120; if(rnd()<0.06){ convert(ni,LAVA); discoverRecipe("thermite_slag"); } }
        else if(nm===THERMITE && life[ni]<=0 && rnd()<0.5){ life[ni]=46+(rnd()*30|0); }
        else if(FLAM[nm]) temp[ni]+=70;
        return false;
      });
      if(rnd()<0.6) addP(x+0.5,y+0.5,(rnd()-0.5)*1.3,-(0.4+rnd()*1.7),16+rnd()*18,255,236,150,KSPARK);
      if(--life[i]<=0) convert(i,LAVA);
      return;
    }
    let ignite = temp[i]>=800 || charge[i]>0;
    if(!ignite) forN8(x,i,(ni,nm)=>{ if(nm===FIRE||nm===LAVA||(nm===THERMITE&&life[ni]>0)){ ignite=true; return true; } return false; });
    if(ignite){ life[i]=50+(rnd()*30|0); discoverRecipe("thermite_slag"); return; }
    moveFalling(x,y,i,THERMITE);
  }
  function upFuse(x,y,i){
    if(life[i]>0){
      applySrc(i,680,0.4); heatN(i,8);
      if(rnd()<0.4) addP(x+0.5,y+0.5,(rnd()-0.5)*0.6,-(0.4+rnd()*0.9),10+rnd()*10,255,196,96,KSPARK);
      if(life[i]===1){
        forN8(x,i,(ni,nm)=>{
          if(nm===FUSE && life[ni]<=0) life[ni]=18+(rnd()*8|0);
          else if(nm===GUNPOWDER||nm===THERMITE||nm===NITRO||FLAM[nm]) temp[ni]+=220;
          return false;
        });
        discoverRecipe("fuse_chain");
        convert(i, rnd()<0.5?SMOKE:EMPTY);
        return;
      }
      life[i]--; return;
    }
    let ignite = temp[i]>=160 || charge[i]>0;
    if(!ignite) forN8(x,i,(ni,nm)=>{ if(nm===FIRE||nm===LAVA||(nm===FUSE&&life[ni]>0)){ ignite=true; return true; } return false; });
    if(ignite) life[i]=18+(rnd()*8|0);
  }
  function upCrystal(x,y,i){
    // crystals drink water to spread — growth is gated on (and consumes) a water cell, so one water in
    // makes one crystal out (mass-conserving; can't tile the world from a single seed in dry air)
    let drank=-1;
    forN8(x,i,(ni,nm)=>{ if(nm===WATER && rnd()<0.05){ drank=ni; return true; } return false; });
    if(drank>=0){ convert(drank,CRYSTAL); discoverRecipe("crystal_grow"); }
  }
  function upPhilosopher(x,y,i){
    forN8(x,i,(ni,nm)=>{
      if(nm===MERCURY && rnd()<0.03){ convert(ni,GOLD); temp[ni]=temp[i]+40; discoverRecipe("philosopher_gold"); }
      else if(nm===METAL && rnd()<0.012){ convert(ni,MERCURY); temp[ni]=temp[i]; discoverRecipe("philosopher_mercury"); }
      else if(nm===SAND && rnd()<0.005){ convert(ni,GOLD); discoverRecipe("philosopher_sand"); }
      // projection — the Stone's true power: it perfects common base matter into gold
      else if((nm===STONE||nm===RUST||nm===COAL||nm===LIMESTONE) && rnd()<0.0045){ convert(ni,GOLD); discoverRecipe("projection"); }
      return false;
    });
  }
  function upAqua(x,y,i){
    let gone=false;
    forN8(x,i,(ni,nm)=>{
      if(nm===GOLD && rnd()<0.09){ convert(ni,MERCURY); temp[ni]=temp[i]; discoverRecipe("aqua_dissolve"); }
      else if(nm===METAL && rnd()<0.07){ grid[ni]=EMPTY; const e=emptyNeighbor(x,i); if(e>=0) spawn(e,HYDROGEN); discoverRecipe("aqua_metal"); }   // even ordinary iron dissolves in royal water, fizzing off hydrogen
      else if(nm!==EMPTY&&nm!==AQUA&&nm!==WALL&&nm!==GLASS&&TYPE[nm]!==GAS && rnd()<0.08){
        grid[ni]=EMPTY;
        if(nm===COPPER||nm===SILVER) discoverRecipe("copper_acid");   // noble copper/silver yield only to royal water (plain acid can't touch them)
        if(rnd()<0.35){ grid[i]=EMPTY; gone=true; return true; }
      }
      return false;
    });
    if(gone) return;
    moveLiquid(x,y,i,AQUA,DISP[AQUA]); applyWind(x,i,AQUA);
  }
  function upHydrogen(x,y,i){
    if(--life[i]<=0){ grid[i]=EMPTY; return; }
    // FUSION — hydrogen pressed against fusion-grade heat (its own OR a neighbour's temp ≥ FUSE_T, ~1400°, which only
    // a real extreme source reaches: a fission blast, thermite, molten metal) fuses with a neighbouring hydrogen into
    // helium and emits a furious 2200°-class energy burst (the applySrc below — that 2200 is the OUTPUT, not the
    // trigger). The staged H-bomb. Neighbour-gated so the blast fuses it BEFORE its own temp ramps through the 180°
    // burn point; checked before the chemical-ignite block so it fuses rather than merely igniting.
    {
      let partner=-1, fusionHot=temp[i]>=FUSE_T;
      forN8(x,i,(ni,nm)=>{
        if(nm===HYDROGEN){ if(partner<0) partner=ni; }
        else if(temp[ni]>=FUSE_T) fusionHot=true;
        return false;
      });
      if(fusionHot && partner>=0){
        grid[partner]=EMPTY;                                    // consume the second nucleus (2 → 1 contraction)
        convert(i,HELIUM); applySrc(i,2200,0.5); heatN(i,40); explode(x,y,3);
        for(let a=0;a<10;a++){ const ang=rnd()*TAU, sp=1.5+rnd()*3; addP(x+0.5,y+0.5,Math.cos(ang)*sp,Math.sin(ang)*sp,18+rnd()*20,255,250,210,KSPARK); }
        discoverRecipe("fusion"); return;
      }
    }
    if(tryIonise(x,y,i)) return;   // very hot hydrogen next to a hotter source ionises into plasma
    let ignite = temp[i]>180 || charge[i]>0, oxy=-1, chl=-1;
    forN8(x,i,(ni,nm)=>{
      if(nm===FIRE||nm===LAVA||(charge[ni]>0&&CHCOND[nm])) ignite=true;
      if(nm===OXYGEN) oxy=ni;
      else if(nm===CHLORINE) chl=ni;
      return false;
    });
    if(ignite){
      if(chl>=0 && grid[chl]===CHLORINE){ grid[chl]=EMPTY; convert(i,ACID); explode(x,y,2); discoverRecipe("hydrogen_chloride"); return; }   // H2 + Cl2 → 2 HCl (light/spark-triggered); dissolved HCl is acid. ATOMIC 2→1: only fires if the Cl2 is still there (else falls through to the normal H2 burn), so the reaction always consumes a real chlorine cell.
      discoverRecipe("hydrogen_boom");
      if(oxy>=0){ explode(x,y,4); if(grid[oxy]===OXYGEN) convert(oxy,STEAM); } // oxy-hydrogen detonation → water vapor
      else { convert(i,FIRE); temp[i]=Math.max(temp[i],460); }
      return;
    }
    if(applyPressure(x,y,i,HYDROGEN)) return;
    moveGas(x,y,i,HYDROGEN); applyWind(x,i,HYDROGEN);
  }
  function upOxygen(x,y,i){
    // Resolve contact before ionisation, independent of which cell updates first.
    // Simplified model: one hot carbon cell + one oxygen cell -> one CO2 cell.
    if(forN8(x,i,(ni,nm)=>{
      if(nm!==GRAPHITE||temp[ni]<700)return false;
      convert(i,CO2);
      temp[i]=temp[ni];
      convert(ni,EMPTY);
      return true;
    }))return;
    if(--life[i]<=0){ grid[i]=EMPTY; return; }
    if(tryIonise(x,y,i)) return;
    forN8(x,i,(ni,nm)=>{
      if(nm===FIRE){ if(life[ni]<90) life[ni]+=4; temp[ni]+=6; discoverRecipe("oxy_fire"); }
      else if(FLAM[nm] && temp[ni]>120 && rnd()<0.04){ temp[ni]+=60; }
      return false;
    });
    if(applyPressure(x,y,i,OXYGEN)) return;
    moveGas(x,y,i,OXYGEN); applyWind(x,i,OXYGEN);
  }
  function cloudBehavior(x,y,i,m,rainMat){
    // shed rain into open air below — each drop SPENDS the cloud's water; when it runs dry the cloud clears
    // (a finite cloud, like in nature — not an infinite faucet)
    if(rnd()<0.010){
      for(let dy=1;dy<=3;dy++){ const ny=y+dy; if(ny>=H) break; const bi=ny*W+x;
        if(grid[bi]===EMPTY){ spawn(bi,rainMat); discoverRecipe(rainMat===MAGIC?'star_rain':rainMat===SNOW?'snowfall':rainMat===ACID?"acid_rain":"rain");
          if(--life[i]<=0){ grid[i]=EMPTY; return; }   // rained out → the cloud thins away
          break; } }
    }
    // add this cell to a uniform reservoir of the whole cloud — the storm trigger in step() will
    // strike from a random one of these, so bolts come from anywhere across the cloud, one at a time
    if(m!==STARMIST){
      stormCount++; if(rnd()*stormCount<1){ stormPX=x; stormPY=y; }   // uniform reservoir → a strike point anywhere in the cloud
      stormQ+=STORM_CHARGE_RATE;
    }
    // heavy smoke pollution can slowly sour a storm cloud into an acid cloud.
    // Only real smoke counts (no acid-cloud chain reaction), and it needs a proper
    // plume around it, so it stays a deliberate, rare event rather than a sweep.
    if(m===CLOUD){
      let smoke=0;
      forN8(x,i,(ni,nm)=>{ if(nm===SMOKE) smoke++; return false; });
      if(smoke>=3 && rnd()<0.004){ convert(i,ACIDCLOUD); discoverRecipe("acid_rain"); return; }
    }
    // drift COHERENTLY with the wind; only a gentle wander when calm — so a cloud travels as a clump
    // instead of diffusing all over the sky
    const wind = WIND>0?1:(WIND<0?-1:0);
    if(wind!==0){ if(rnd()<0.35){ const nx=x+wind; if(nx>0&&nx<W-1 && grid[i+wind]===EMPTY){ swap(i,i+wind); return; } } }
    else if(rnd()<0.10){ const d=rnd()<0.5?1:-1, nx=x+d; if(nx>0&&nx<W-1 && grid[i+d]===EMPTY){ swap(i,i+d); return; } }
    // buoyancy — clouds belong HIGH; lift firmly toward an upper band (rise diagonally if capped, so a clump
    // climbs without first smearing flat) and never drift down past it onto the land
    const band=(H*0.22)|0;
    if(y>band){
      if(rnd()<0.16){
        if(i-W>=0 && grid[i-W]===EMPTY){ swap(i,i-W); return; }
        const d=rnd()<0.5?1:-1, nx=x+d;                       // capped above → climb diagonally
        if(nx>0 && nx<W-1 && i-W+d>=0 && grid[i-W+d]===EMPTY){ swap(i,i-W+d); return; }
      }
    } else if(y<band-2 && rnd()<0.03){ if(i+W<N && grid[i+W]===EMPTY) swap(i,i+W); }
  }
  function moveViscous(x,y,i,m,p,disp){ if(rnd()>p) return false; return moveLiquid(x,y,i,m,disp); }
  function upSlime(x,y,i){ moveViscous(x,y,i,SLIME,0.5,1); applyWind(x,i,SLIME); }
  function upHoney(x,y,i){ moveViscous(x,y,i,HONEY,0.16,1); }
  // Resistance relative to a unit load. Ratios are compressed for visibility.
  // Ambient-temperature example samples of equal geometry, not SI values.
  const resistance={silver:.04,copper:.06,gold:.14,metal:.65,zinc:.35,cobalt:.38,cuso4:3,znso4:3,coso4:3,feso4:3,nickel:.48,steel:1.1,
    tin:.8,bronze:.55,graphite:2.2,water:40,wood:Infinity,rubber:Infinity,glass:Infinity};
  const brineResistance=[40,9,5,3,1.8];
  function electrical(key,salt=4){
    const value=key==='brine'?brineResistance[clamp(salt|0,0,4)]:resistance[key];
    if(typeof value!=='number')return null;
    return {resistance:value,magnetic:key==='metal'||key==='steel'||key==='cobalt'||key==='nickel'};
  }
  function resistanceAt(i){
    return grid[i]===BRINE?brineResistance[saltUnits(i)]:resistance[probeKeys.get(grid[i])]??.06;
  }
  function upBulb(x,y,i){
    let strength=Math.max(0,charge[i]);
    forCard(i,ni=>{if(charge[ni]>strength)strength=charge[ni];});
    if(strength){ life[i]=Math.max(life[i]-1,Math.min(24,4*strength)); discoverRecipe("bulb_light"); }
    else if(life[i]>0) life[i]--;
  }
  function upAntimatter(x,y,i){
    let reacted=false;
    forN8(x,i,(ni,nm)=>{
      if(nm!==EMPTY&&nm!==ANTIMATTER&&nm!==WALL){ grid[ni]=EMPTY; charge[ni]=0; vel[ni]=0; reacted=true; return true; }
      return false;
    });
    if(reacted){ explode(x,y,5); grid[i]=EMPTY; shakeScreen(5); discoverRecipe("antimatter"); }
  }
  // fulgurite — fuse a little blob of sand into glass (real lightning makes glass tubes)
  function fuseSand(cx,cy,r){
    let made=false;
    forDisc(cx,cy,r,(i)=>{ if(grid[i]===SAND){ convert(i,GLASS); shade[i]=r255(); made=true; } });
    if(made) discoverRecipe("fulgurite");
    return made;
  }
  function strikeLightning(cx,cy,silent){
    if(!silent) Snd.zap();
    let x=clamp(cx|0,0,W-1), y=clamp(cy|0,0,H-1), steps=0;
    let bminx=x,bmaxx=x,bminy=y;
    while(y<H-1 && steps<H){
      const i=y*W+x;
      temp[i]=Math.max(temp[i], TYPE[grid[i]]===LIQUID?Math.min(99,waterBoil-1):420);   // only a flash on water (below boiling) — superheating it flash-boils a steam surge that drives a cloud→lightning→steam feedback which evaporates a whole lake
      if((grid[i]===EMPTY || TYPE[grid[i]]===GAS) && rnd()<0.5){   // the bolt tears the air/gas it passes through into a glowing plasma channel
        PLASMA_SRC[i]=(grid[i]===EMPTY?SMOKE:grid[i]); spawn(i,PLASMA); temp[i]=2000; discoverRecipe("lightning_plasma");
      }
      if(CHCOND[grid[i]] && grid[i]!==WATER && grid[i]!==BRINE){ charge[i]=6; markChargeDirty(); }   // energise wires/metal, but don't electrolyse whole lakes
      if(FLAM[grid[i]]) temp[i]+=180;
      if(grid[i]===SAND) fuseSand(x,y,2);   // passing through sand fuses it
      addP(x+0.5,y+0.5,(rnd()-0.5)*0.8,0.6+rnd()*1.4,8+rnd()*8,200,228,255,KSPARK);
      if(x<bminx)bminx=x; if(x>bmaxx)bmaxx=x;
      if(rnd()<0.28) x += rnd()<0.5?-1:1;   // a straighter, more aimable bolt
      if(x<0)x=0; else if(x>=W)x=W-1;
      y++; steps++;
      const gi=y*W+x, gm=grid[gi];
      if(gm!==EMPTY && TYPE[gm]!==GAS){
        temp[gi]=Math.max(temp[gi], TYPE[gm]===LIQUID?Math.min(99,waterBoil-1):700);   // a struck water surface flashes, it does NOT flash-boil (the FLAM bonus below still ignites oil; lava stays molten via Math.max)
        if((gm===WATER||gm===BRINE) && rnd()<0.3) convert(gi,STEAM);   // a single steam-puff sizzle where the bolt hits water — bounded 1:1, NOT a heat-chain (so it can't feed the cloud→lightning→steam runaway)
        if(FLAM[gm]) temp[gi]+=320;
        if(CHCOND[gm] && gm!==WATER && gm!==BRINE){ charge[gi]=6; markChargeDirty(); }
        fuseSand(x,y,3);                     // a glass blob where the bolt lands (incl. nearby sand)
        for(let a=0;a<14;a++){ const ang=rnd()*TAU, sp=0.6+rnd()*2.4;
          addP(x+0.5,y+0.5,Math.cos(ang)*sp,Math.sin(ang)*sp,12+rnd()*16,210,232,255,KSPARK); }
        break;
      }
    }
    expandActive(bminx-2, bminy-2, bmaxx+2, y+2);   // the bolt's scorched path
    discoverRecipe("lightning");
  }
  function emptyNeighbor(x,i){
    const s=rnd()*4|0;
    for(let k=0;k<4;k++){
      const j=(s+k)&3, nx=x+CARD_DX[j];
      if(nx<0||nx>=W) continue; const ni=i+CARD_OFF[j];
      if(ni>=0&&ni<N&&grid[ni]===EMPTY) return ni;
    }
    return -1;
  }
  // how many solid cells are stacked directly above this one — a cheap lithostatic-depth proxy (capped, no alloc)
  function overburden(x,i){
    let d=0, j=i;
    for(let k=0;k<BURIAL_MAX;k++){ j-=W; if(j<0) break; const m=grid[j]; if(m===EMPTY || TYPE[m]===GAS || TYPE[m]===LIQUID) break; d++; }
    return d;
  }
  // a rock cell with an EXPOSED (empty) face and a liquid touching it slowly crumbles back to loose SAND; acid eats
  // it faster (and fizzes CO2 off carbonate marble). The slowest leg of the rock cycle. Returns true if it weathered.
  function weather(x,i,softP,acidP){
    if(rnd()>=acidP) return false;   // cheap coarse gate — skip the neighbour scan on the vast majority of ticks
    let exposed=false, wet=false, acidN=false;
    forN8(x,i,(ni,nm)=>{ if(nm===EMPTY) exposed=true; else if(nm===WATER||nm===BRINE) wet=true; else if(nm===ACID){ wet=true; acidN=true; } return false; });
    if(!(exposed && wet)) return false;
    if(!acidN && rnd()*acidP>=softP) return false;   // non-acid faces erode at the softer rate
    if(acidN && grid[i]===MARBLE){ const e=emptyNeighbor(x,i); if(e>=0 && rnd()<0.3) spawn(e,CO2); }   // carbonate fizz
    convert(i,SAND); discoverRecipe("weather"); return true;
  }

  /* ============================ Charge (electricity) ============== */
  // Electricity travels as a constant-strength pulse leaving a brief
  // refractory trail (charge<0) so a current can run the full length of a wire.
  let chargeDirty=false;   // true while any charge/refractory cell exists — lets us skip the scan when idle
  let cbx0=0,cby0=0,cbx1=-1,cby1=-1;   // charge bounding box: reset to full grid on each new charge, then self-shrinks as it dissipates
  function markChargeDirty(){ chargeDirty=true; cbx0=0; cby0=0; cbx1=W-1; cby1=H-1; }   // a fresh charge: scan everything once, then the box tightens
  function propagateCharge(){
    if(!chargeDirty) return;          // the common case: nothing is energised
    let any=false, nx0=W,ny0=H,nx1=-1,ny1=-1;   // tight footprint of live charge this pass → next frame's scan box
    const x0=Math.max(0,cbx0), x1=Math.min(W-1,cbx1), y0=Math.max(0,cby0), y1=Math.min(H-1,cby1);
    for(let y=y0;y<=y1;y++){ const row=y*W;
      for(let x=x0;x<=x1;x++){
        const i=row+x;
        const c=charge[i];
        if(c===0) continue;
        any=true;
        if(x<nx0)nx0=x; if(x>nx1)nx1=x; if(y<ny0)ny0=y; if(y>ny1)ny1=y;
        if(c<0){ charge[i]=c+1; continue; }
        const m=grid[i];
        // A spark represents a brief pulse, not the closed-loop bench.
        const r=resistanceAt(i);
        if(Number.isFinite(r))temp[i]=Math.min(2200,temp[i]+12*r/((1+r)*(1+r)));
        if(m===GUNPOWDER){ explode(x,y,6); grid[i]=EMPTY; charge[i]=0; continue; }
        if(m===NITRO){ explode(x,y,8); grid[i]=EMPTY; charge[i]=0; continue; }
        if(m===FIREWORK){ life[i]=0; }
        if(FLAM[m]){ heatN(i,26); temp[i]+=16; }
        if(m===WATER && rnd()<0.06){            // electrolysis — current splits water into hydrogen (here) + oxygen (a neighbour)
          convert(i,HYDROGEN); charge[i]=0;
          const e=emptyNeighbor(x,i); if(e>=0) spawn(e,OXYGEN);
          discoverRecipe("electrolysis"); continue;
        }
        if(m===BRINE && rnd()<0.06){            // chlor-alkali — electrolysing SALT water gives hydrogen + chlorine
          convert(i,HYDROGEN); charge[i]=0;
          const e=emptyNeighbor(x,i); if(e>=0) spawn(e,CHLORINE);
          discoverRecipe("chlor_alkali"); continue;
        }
        forCard(i,(ni)=>{ const nm=grid[ni]; if(charge[ni]===0 && CHCOND[nm]){
          const strength=Math.max(1,Math.round(6/(1+Math.max(r,resistanceAt(ni)))));
          charge[ni]=Math.min(c,strength);
        } else if(FLAM[nm] && !CHCOND[nm] && TYPE[nm]!==GAS) temp[ni]+=70; });   // also ARC: a live conductor heats an adjacent fuel (oil) to its ignition point in a few ticks. Bounded: a fixed temp bump from finite, self-decaying charge — spawns/converts nothing.
        const nc=c-1;
        charge[i]= nc>0 ? nc : -3;
      }
    }
    chargeDirty=any;   // once all charge has dissipated, the scan switches itself off until re-energised
    if(any){ cbx0=nx0-1; cby0=ny0-1; cbx1=nx1+1; cby1=ny1+1; }   // pad by 1 to catch this pass's spread to cardinal neighbours
  }

  /* ============================ Particle system =================== */
  const MAXP=4500, KSPARK=0, KEMBER=1, KROCKET=2, KSMOKE=3, KCAP=4;   // KSMOKE: buoyant smoke (stem). KCAP: ~zero-buoyancy vortex-ring tracer (the rolling cap) — coasts its scripted launch velocity
  const PX=new Float32Array(MAXP),PY=new Float32Array(MAXP),
        PVX=new Float32Array(MAXP),PVY=new Float32Array(MAXP),
        PL=new Float32Array(MAXP),PM=new Float32Array(MAXP),
        PR=new Uint8Array(MAXP),PG=new Uint8Array(MAXP),PB=new Uint8Array(MAXP),
        PK=new Uint8Array(MAXP);
  let pn=0;
  // Mushroom clouds: a list of active plume events + a per-frame fission accumulator that fires one for big chains
  const mushrooms=[], MUSH_MAX=4;
  let capActive=false;   // true while any mushroom is alive → softens KSMOKE buoyancy so the stem reads gentler
  let fissBoom=0, fissBX=0, fissBY=0, mushCD=0, fissTotal=0, nextMush=100, fissIdle=0;   // fissBoom/centroid: this frame; fissTotal: cumulative (framerate-independent mushroom trigger), reset when the chain goes cold
  function addP(x,y,vx,vy,life,r,g,b,kind){
    if(pn>=MAXP) return;
    const k=pn++; PX[k]=x;PY[k]=y;PVX[k]=vx;PVY[k]=vy;PL[k]=life;PM[k]=life;
    PR[k]=r;PG[k]=g;PB[k]=b;PK[k]=kind;
  }
  function killP(k){ pn--; if(k!==pn){ PX[k]=PX[pn];PY[k]=PY[pn];PVX[k]=PVX[pn];PVY[k]=PVY[pn];
    PL[k]=PL[pn];PM[k]=PM[pn];PR[k]=PR[pn];PG[k]=PG[pn];PB[k]=PB[pn];PK[k]=PK[pn]; } }
  function launchRocket(x,y){
    const sp=2.0+rnd()*1.2;
    addP(x,y, -GX*sp+(rnd()-0.5)*0.8, -GY*sp+(rnd()-0.5)*0.8, 36+rnd()*22, 255,210,150, KROCKET);
  }
  function burst(x,y){
    Snd.pop();
    const rainbow=rnd()<0.45, baseH=rnd()*360, count=70+(rnd()*60|0);
    for(let a=0;a<count;a++){
      const ang=rnd()*TAU, spd=0.5+rnd()*2.6;
      const h=(rainbow?rnd()*360:baseH+(rnd()-0.5)*46)/360;
      const c=hsl(h,1,0.62);
      addP(x,y,Math.cos(ang)*spd,Math.sin(ang)*spd,28+rnd()*42,c[0],c[1],c[2],KSPARK);
    }
    const gi=((y|0)*W+(x|0)); if(gi>=0&&gi<N){ temp[gi]+=60; expandActive((x|0)-2,(y|0)-2,(x|0)+2,(y|0)+2); }
  }
  function updateParticles(){
    const wpx=WIND*0.06;
    for(let k=0;k<pn;){
      const kind=PK[k];
      if(kind===KSMOKE){
        PVY[k]-=GY*(capActive?0.018:0.03); PVX[k]+=wpx-GX*0.03;   // buoyant — rises against gravity, gentler while a cap is feeding above it
        PVX[k]*=0.95; PVY[k]*=0.95;             // heavy drag, so it billows and slows as it climbs
        PX[k]+=PVX[k]; PY[k]+=PVY[k]; PL[k]--;
        if(PL[k]<=0 || PX[k]<0 || PX[k]>=W || PY[k]<0){ killP(k); continue; }   // floats through matter; only dies of age or off the top
        k++; continue;
      }
      if(kind===KCAP){   // vortex-ring tracer: coast the scripted poloidal launch velocity, ~zero net buoyancy so the ROLL survives
        PVX[k]*=0.985; PVY[k]*=0.985;            // light drag — it glides its short arc
        PVY[k]-=GY*0.004;                        // a hair of residual lift so it never settles below the burst
        PVX[k]+=wpx*0.4;                         // mild wind sway
        PX[k]+=PVX[k]; PY[k]+=PVY[k]; PL[k]--;
        if(PL[k]<=0 || PX[k]<0 || PX[k]>=W || PY[k]<0){ killP(k); continue; }
        k++; continue;
      }
      PVX[k]+=GX*0.05+wpx; PVY[k]+=GY*0.05;
      PVX[k]*=0.992; PVY[k]*=0.992;
      PX[k]+=PVX[k]; PY[k]+=PVY[k];
      PL[k]--;
      if(kind===KROCKET){
        if(rnd()<0.85) addP(PX[k],PY[k],(rnd()-0.5)*0.3,(rnd()-0.5)*0.3,8+rnd()*8,255,170,70,KEMBER);
        const moving=(PVX[k]*GX+PVY[k]*GY);
        if(PL[k]<=0 || moving>=-0.15){ burst(PX[k],PY[k]); killP(k); continue; }
      } else {
        const gx=PX[k]|0, gy=PY[k]|0;
        if(gx<0||gx>=W||gy<0||gy>=H){ killP(k); continue; }
        const ci=gy*W+gx, cell=grid[ci];
        if(cell!==EMPTY){
          if(cell===SLIME){ PVY[k]=-PVY[k]*0.6; PVX[k]*=0.55; PX[k]+=PVX[k]; PY[k]+=PVY[k]; }
          else {
            if(FLAM[cell] || TYPE[cell]===STATIC || TYPE[cell]===POWDER) expandActive(gx-1,gy-1,gx+1,gy+1);   // a heating ember must wake its cell
            if(FLAM[cell]) temp[ci]+=34;
            if(TYPE[cell]===STATIC || TYPE[cell]===POWDER){ temp[ci]+=8; killP(k); continue; }
          }
        }
      }
      if(PL[k]<=0){ killP(k); continue; }
      k++;
    }
  }

  // MUSHROOM CLOUD — a physically-grounded vortex-ring model. The cap is a buoyant thermal that has rolled into a
  // TORUS; seen edge-on in 2D it is two counter-rotating cores at x=cx±R. We seed short-lived tracer puffs (KCAP) on
  // the tube each tick, launched along the analytic POLOIDAL velocity (up the central hole, over the top, down the
  // outer flank, tuck back under) — so the cap visibly ROLLS. Bulk rise decelerates; the ring radius expands ~√t; a
  // narrower KSMOKE stem feeds the underside. Pure particles — never touches the grid — and strictly bounded.
  const M_HRISE=64, M_KRISE=2.4, M_RISE_DENOM=1-Math.exp(-2.4), M_RISE_SHARE=0.35;   // decelerating buoyant rise
  const M_R0=7, M_RMAX=30, M_TUBE=0.42, M_HOLE=0.8, M_EXP_MAX=0.06, M_GAMMA0=1.05;   // cap geometry + poloidal roll strength
  const M_CAP_PER=6, M_STEM_PER=3, M_FIRE_PER=5, M_CAP_START=4, M_FIRE_T=16, M_CAP_JIT=0.15;
  const M_CAP_L0=16, M_CAP_LR=10;   // cap tracer life 16..26 — SHORT, so each puff renders a short chord of the loop (a long life flies off tangentially + blurs the ring)
  const M_STEM_W0=4.5, M_STEM_NECK=0.4, M_STEM_CONV=0.12, M_STEM_END=0.72, M_STEM_VY0=0.45, M_STEM_VYR=0.4, M_STEM_L0=40, M_STEM_LR=28;
  // Poloidal roll velocity at a sample point — bounded Rankine twin-core field. Sign HAND-VERIFIED for a BUOYANT
  // rising ring (both cores: inner flank UP, crest OUT/over, outer flank DOWN, base IN/tuck-under). Do NOT "simplify"
  // the two `sig` multiplications away — the single-sigma shortcut fails the left-core mirror test.
  function ringRoll(px,py,cx,Cy,R,rt,Gamma){
    const sig=px>=cx?1:-1, dx=px-(cx+sig*R), dy=py-Cy;
    let rho=Math.sqrt(dx*dx+dy*dy); if(rho<1e-3) rho=1e-3;
    const vth=Gamma*(rho<rt?rho/rt:rt/rho);   // Rankine: solid-body inside the tube, 1/ρ outside, |v| ≤ Gamma everywhere
    return [vth*sig*(-dy/rho), vth*sig*(dx/rho)];
  }
  function spawnMushroom(cx,cy,scale){
    if(mushrooms.length>=MUSH_MAX) return;
    mushrooms.push({cx,cy,age:0,life:76,scale:clamp(scale,0.6,2.4)});   // longer life so the decelerating, broadening tail reads
    shakeScreen(7*scale);
    flash(255,236,205, Math.min(0.5, 0.16+scale*0.16));   // the blinding detonation flash
  }
  function updateMushrooms(){
    capActive = mushrooms.length>0;
    for(let mi=mushrooms.length-1;mi>=0;mi--){
      const m=mushrooms[mi], t=m.age++, T=m.life, s=m.scale, cx=m.cx, cy=m.cy;
      if(t>T){ mushrooms.splice(mi,1); continue; }
      const tau=t/T;
      // bulk laws: decelerating rise (saturating exponential) + √t-expanding ring
      const Zmax=Math.min(M_HRISE*s, cy*0.85), ez=Math.exp(-M_KRISE*tau);
      const z=Zmax*(1-ez)/M_RISE_DENOM, riseV=(Zmax*M_KRISE/T)*ez/M_RISE_DENOM, Cy=cy-z;
      const R=M_R0*s+(M_RMAX-M_R0)*s*Math.sqrt(tau), rt=Math.min(M_TUBE*R, M_HOLE*R), Gamma=M_GAMMA0*s;
      const lit=Math.max(0,1-1.6*tau);
      let EXP=(M_RMAX-M_R0)*s/(2*T*Math.max(R,1)*Math.sqrt(Math.max(tau,0.02))); if(EXP>M_EXP_MAX) EXP=M_EXP_MAX;
      // FIREBALL — the hot head, anchored at the ring underside, cooling white→orange→red
      if(t<M_FIRE_T){
        const fy=Cy+rt;
        for(let n=0;n<M_FIRE_PER;n++){ const ang=rnd()*TAU, spd=(0.5+rnd()*1.8)*s;
          addP(cx+Math.cos(ang)*4*s, fy, Math.cos(ang)*spd, Math.sin(ang)*spd-0.9, 12+rnd()*14, 255, 205-(t*8|0), 70+(rnd()*40|0), KEMBER); }
      }
      // STEM — a narrow, necking, convergent dust column (the afterwind) feeding the cap; buoyant KSMOKE
      if(tau<M_STEM_END){
        const Wstem=M_STEM_W0*s*(1-M_STEM_NECK*tau), invW=1/Math.max(Wstem,1);
        for(let n=0;n<M_STEM_PER;n++){ const jx=(rnd()+rnd()+rnd()-1.5)*Wstem;   // cheap ~gaussian
          addP(cx+jx, cy-rnd()*8, -M_STEM_CONV*jx*invW, -(M_STEM_VY0+rnd()*M_STEM_VYR), M_STEM_L0+rnd()*M_STEM_LR, 118+(rnd()*22|0),106+(rnd()*20|0),94+(rnd()*18|0), KSMOKE); }
      }
      // CAP — vortex-ring tracers seeded on the tube of a random core, launched along the poloidal roll + expansion drift
      if(t>=M_CAP_START){
        for(let n=0;n<M_CAP_PER;n++){
          const sig=(rnd()<0.5)?-1:1, phi=rnd()*TAU;
          let rr=rt*(0.35+0.65*rnd()); rr*=1+0.25*(rnd()-0.5);   // band within the tube + Rayleigh-Taylor lumpiness
          const px=cx+sig*R+Math.cos(phi)*rr, py=Cy+Math.sin(phi)*rr*0.82;   // 0.82 = flattened (oblate) cap
          const rv=ringRoll(px,py,cx,Cy,R,rt,Gamma);
          const vx=rv[0]+(px-cx)*EXP+(rnd()-0.5)*M_CAP_JIT;
          const vy=rv[1]-riseV*M_RISE_SHARE+(rnd()-0.5)*M_CAP_JIT;
          const under=Math.max(0,Math.sin(phi)), L=lit*(0.5+0.5*under), jn=(rnd()*22-11)|0;   // underside fireball-lit, crest greyer
          addP(px, py, vx, vy, M_CAP_L0+rnd()*M_CAP_LR, 150+(L*95|0)+jn, 120+(L*70|0)+jn, 95+(L*20|0)+jn, KCAP);
        }
      }
    }
  }

  /* ============================ Heat diffusion ==================== */
  // ---- incremental active-region tracking ---------------------------
  // The region that needs the heavy passes is tracked as a bounding box,
  // grown each frame as a BY-PRODUCT of the diffuse pass (which already visits
  // every box cell) plus explicit hooks at the few points activity enters from
  // outside (painting, explosions, lightning, particles, attract). No full-grid
  // scan per frame. A rare full rebuild (every BOX_REBUILD frames) is the safety
  // net against any missed hook, so nothing can stay frozen.
  let bx0=0,by0=0,bx1=0,by1=0,boxFull=true;      // current frame's active box
  let nbx0=0,nby0=0,nbx1=-1,nby1=-1, boxTick=0;  // accumulator → next frame's box
  const BOX_MARGIN=10, TEMP_EPS=0.6, PRES_EPS=0.6, BOX_REBUILD=180;
  // grow the accumulator (and, for current-frame effects, the live box) to a rect
  function expandActive(x0,y0,x1,y1){
    if(x0<0)x0=0; if(y0<0)y0=0; if(x1>W-1)x1=W-1; if(y1>H-1)y1=H-1;
    if(x1<x0||y1<y0) return;
    if(bx1<bx0||by1<by0){ bx0=x0;by0=y0;bx1=x1;by1=y1; }
    else { if(x0<bx0)bx0=x0; if(y0<by0)by0=y0; if(x1>bx1)bx1=x1; if(y1>by1)by1=y1; }
    if(nbx1<nbx0||nby1<nby0){ nbx0=x0;nby0=y0;nbx1=x1;nby1=y1; }
    else { if(x0<nbx0)nbx0=x0; if(y0<nby0)nby0=y0; if(x1>nbx1)nbx1=x1; if(y1>nby1)nby1=y1; }
  }
  // single-cell accumulate, used by the diffuse by-product (accumulator only)
  function accumCell(x,y){
    if(x<nbx0)nbx0=x; if(x>nbx1)nbx1=x; if(y<nby0)nby0=y; if(y>nby1)nby1=y;
  }
  // turn the accumulator into this frame's box (called at the top of step)
  function finalizeBox(){
    if(--boxTick<=0){                              // periodic safety rebuild
      bx0=0;by0=0;bx1=W-1;by1=H-1; boxFull=true; boxTick=BOX_REBUILD;
    } else if(nbx1<nbx0||nby1<nby0){               // nothing active
      bx0=0;by0=0;bx1=-1;by1=-1; boxFull=false;
    } else {
      bx0=nbx0-BOX_MARGIN; if(bx0<0)bx0=0;
      by0=nby0-BOX_MARGIN; if(by0<0)by0=0;
      bx1=nbx1+BOX_MARGIN; if(bx1>W-1)bx1=W-1;
      by1=nby1+BOX_MARGIN; if(by1>H-1)by1=H-1;
      boxFull = ((bx1-bx0+1)*(by1-by0+1)) > N*0.72;
    }
    nbx0=W;nby0=H;nbx1=-1;nby1=-1;                  // reset accumulator for this frame
  }
  function diffuseCell(x,y,i){
    const t=temp[i],row=grid[i]*MAXID;
    let nt=t;
    if(y>0)nt+=(temp[i-W]-t)*exchange[row+grid[i-W]];
    if(y<H-1)nt+=(temp[i+W]-t)*exchange[row+grid[i+W]];
    if(x>0)nt+=(temp[i-1]-t)*exchange[row+grid[i-1]];
    if(x<W-1)nt+=(temp[i+1]-t)*exchange[row+grid[i+1]];
    if(grid[i]===EMPTY) nt+=(AMBIENT-nt)*0.02;
    if(nt!==nt) return AMBIENT;                       // NaN-safe: one bad value must not poison the whole field
    return nt<-60?-60: nt>2200?2200: nt;
  }
  function diffuse(){
    const lo=AMBIENT-TEMP_EPS, hi=AMBIENT+TEMP_EPS;
    if(boxFull){
      for(let y=0;y<H;y++){ const row=y*W;
        for(let x=0;x<W;x++){ const i=row+x; const nt=tempB[i]=diffuseCell(x,y,i);
          if(grid[i]!==EMPTY||nt>hi||nt<lo||pres[i]>PRES_EPS||pres[i]<-PRES_EPS) accumCell(x,y); } }
      const tmp=temp; temp=tempB; tempB=tmp;
      return;
    }
    if(bx1<bx0) return;                       // nothing active
    for(let y=by0;y<=by1;y++){ const row=y*W;
      for(let x=bx0;x<=bx1;x++){ const i=row+x; const nt=tempB[i]=diffuseCell(x,y,i);
        if(grid[i]!==EMPTY||nt>hi||nt<lo||pres[i]>PRES_EPS||pres[i]<-PRES_EPS) accumCell(x,y); } }
    for(let y=by0;y<=by1;y++){ const row=y*W;   // copy back only the box (rest is ambient, untouched)
      for(let x=bx0;x<=bx1;x++){ const i=row+x; temp[i]=tempB[i]; } }
  }

  /* ============================ Pressure ========================== */
  // A coarse pressure field: gases generate pressure, open space bleeds it,
  // and it diffuses into gradients so confined gas jets out through any gap.
  function pressureCell(x,y,i){
    const m=grid[i];
    let sum=0,cnt=0;
    if(y>0){sum+=pres[i-W];cnt++;}
    if(y<H-1){sum+=pres[i+W];cnt++;}
    if(x>0){sum+=pres[i-1];cnt++;}
    if(x<W-1){sum+=pres[i+1];cnt++;}
    let np = pres[i] + (sum/cnt - pres[i])*0.28;
    if(m===EMPTY) np*=0.84;            // open space relieves pressure
    else if(TYPE[m]===GAS) np+=0.9;     // gases push outward
    else np*=0.97;                      // solids/liquids hold, then decay
    np = (np!==np) ? 0 : (np<-40?-40: np>600?600: np);   // NaN-safe
    // a strong pressure wave (a blast, or an over-pressured vessel) shatters glass back to sand
    if(m===GLASS && np>90 && rnd()<0.06){ grid[i]=SAND; shade[i]=r255(); discoverRecipe("glass_shatter"); }
    return np;
  }
  function pressureStep(){
    if(boxFull){
      for(let y=0;y<H;y++){ const row=y*W;
        for(let x=0;x<W;x++){ const i=row+x; presB[i]=pressureCell(x,y,i); } }
      const tmp=pres; pres=presB; presB=tmp;
      return;
    }
    if(bx1<bx0) return;
    for(let y=by0;y<=by1;y++){ const row=y*W;
      for(let x=bx0;x<=bx1;x++){ const i=row+x; presB[i]=pressureCell(x,y,i); } }
    for(let y=by0;y<=by1;y++){ const row=y*W;
      for(let x=bx0;x<=bx1;x++){ const i=row+x; pres[i]=presB[i]; } }
  }
  function applyPressure(x,y,i,m){
    const p=pres[i];
    if(p<10) return false;
    let best=-1,bestP=p;
    if(i-W>=0 && canDisplace(m,i-W) && pres[i-W]<bestP){ bestP=pres[i-W]; best=i-W; }
    if(i+W<N  && canDisplace(m,i+W) && pres[i+W]<bestP){ bestP=pres[i+W]; best=i+W; }
    if(x>0    && canDisplace(m,i-1) && pres[i-1]<bestP){ bestP=pres[i-1]; best=i-1; }
    if(x<W-1  && canDisplace(m,i+1) && pres[i+1]<bestP){ bestP=pres[i+1]; best=i+1; }
    if(best>=0 && (p-bestP)>5){ swap(i,best); return true; }
    return false;
  }

  /* ============================ Simulation step =================== */
  // Per-material dispatch table (indexed by id) — replaces a giant switch. A new material registers its
  // behaviour here and nowhere else in the step. Movement-only materials get a tiny wrapper; materials with
  // no entry (WOOD/GLASS/STONE/METAL/OBSIDIAN/DIAMOND) are inert except for thermal/conduction.
  const upFall =(x,y,i,m)=>moveFalling(x,y,i,m);
  const upDrift=(x,y,i,m)=>{ moveFalling(x,y,i,m); applyWind(x,i,m); };
  // Ash drifts like a powder but, unlike rust, slowly CRUMBLES back to nothing so it never piles up forever — and a
  // splash of water washes it away faster (a soaked heap clears). ASH_DECAY≈0.0035 ⇒ a ~3s half-life at 60fps.
  const ASH_DECAY=0.0035;
  const upAsh=(x,y,i)=>{
    if(rnd()<ASH_DECAY){ grid[i]=EMPTY; return; }
    if(rnd()<0.04){ let wet=false; forN8(x,i,(ni,nm)=>{ if(nm===WATER||nm===BRINE){ wet=true; return true; } return false; }); if(wet){ grid[i]=EMPTY; return; } }
    moveFalling(x,y,i,ASH); applyWind(x,i,ASH);
  };
  const upOil  =(x,y,i)=>{ const onWater=(y<H-1 && grid[i+W]===WATER);   // oil floats and spreads into a thin slick on a water surface
    moveLiquid(x,y,i,OIL, onWater?3:DISP[OIL]); applyWind(x,i,OIL); };
  const upCloudRain    =(x,y,i)=>cloudBehavior(x,y,i,CLOUD,temp[i]<=0?SNOW:WATER);
  const upAcidCloudRain=(x,y,i)=>cloudBehavior(x,y,i,ACIDCLOUD,ACID);
  const upIceCell=(x,y,i)=>upIce(i);
  const UPDATE=new Array(MAXID);
  const reg=(fn,...ids)=>ids.forEach(id=>{ UPDATE[id]=fn; });
  // A recipe consumes one adjacent ingredient. Only the first matching pair reacts.
  const pairs={
    [BERRY]:{[WATER]:[JUICE,'juice'],[SUGAR]:[JAM,'jam',80]},
    [JAM]:{[BREAD]:[TOAST,'toast']},
    [EGG]:{[FLOUR]:[BATTER,'batter']},
    [MILK]:{[FLOUR]:[DOUGH,'milk_dough']},
    [JUICE]:{[SUGAR]:[JAM,'jam',80]}
  };
  const phases={
    [JUICE]:[-4,ICEPOP,'icepop'],[ICEPOP]:[3,JUICE,'juice_thaw'],
    [MILK]:[-2,CREAMICE,'milk_ice'],[CREAMICE]:[3,MILK,'milk_thaw'],
    [EGG]:[72,COOKED,'egg_cook'],[BATTER]:[150,CAKE,'cake'],
    [STARICE]:[5,MAGIC,'star_thaw']
  };
  function changePhase(i,m){
    const rule=phases[m];
    if(!rule || (rule[0]<0?temp[i]>rule[0]:temp[i]<rule[0]))return false;
    convert(i,rule[1]);discoverRecipe(rule[2]);return true;
  }
  function kitchen(x,y,i,m){
    if(changePhase(i,m))return;
    const options=pairs[m];
    if(options){
      let reacted=false;
      forN8(x,i,(j,n)=>{
        const p=options[n];
        if(!p || (p[2] && temp[i]<p[2]))return false;
        convert(i,p[0]);clearCell(j);discoverRecipe(p[1]);reacted=true;return true;
      });
      if(reacted)return;
    }
    if(m===BERRY){
      if(temp[i]>=100){convert(i,JUICE);discoverRecipe('berry_heat');return;}
      moveFalling(x,y,i,m);
    }else if(TYPE[m]===LIQUID)moveLiquid(x,y,i,m,M[m].disp);
  }
  reg(kitchen,BERRY,JUICE,JAM,ICEPOP,MILK,CREAMICE,EGG,BATTER,STARICE);
  reg(upFall,TOAST,CAKE);
  reg((x,y,i)=>cloudBehavior(x,y,i,STARMIST,MAGIC),STARMIST);
  // One water cell hydrates one grain. Wet ground supports germination.
  const soaking={
    [CLAY]:[SOFTCLAY,'wet_clay'],[SOIL]:[MUD,'mud'],[SAND]:[WET,'wet'],[FLOUR]:[DOUGH,'dough'],
    [SUGAR]:[SYRUP,'syrup'],[RAINBOW]:[MAGIC,'magic']
  };
  function hydrate(x,y,i,m){
    if(m===CLAY && temp[i]>=700){convert(i,POTTERY);discoverRecipe('fire_clay');return;}
    if(m===SUGAR && temp[i]>=160){convert(i,CARAMEL);discoverRecipe('caramel');return;}
    if(grid[i-1]===WATER||grid[i+1]===WATER||grid[i-W]===WATER||grid[i+W]===WATER){
      let hit=false;
      forN8(x,i,(j,n)=>{
        if(n!==WATER)return false;
        const [out,id]=soaking[m];
        convert(i,out); clearCell(j);discoverRecipe(id);hit=true;return true;
      });
      if(hit)return;
    }
    if(m===SAND)upSand(x,y,i);else moveFalling(x,y,i,m);
  }
  reg(hydrate,RAINBOW,SOIL,SAND,FLOUR,SUGAR,CLAY);
  reg((x,y,i)=>{
    if(temp[i]>=100){convert(i,CLAY);discoverRecipe('dry_clay');}
  },SOFTCLAY);
  reg((x,y,i)=>{
    if(temp[i]<500)return;
    forN8(x,i,(j,n)=>{
      if(n!==RAINBOW)return false;
      clearCell(j);convert(i,GLAZE);discoverRecipe('glaze');return true;
    });
  },POTTERY);
  reg((x,y,i,m)=>{
    if(temp[i]>=100){
      convert(i,m===MUD?SOIL:WET===m?SAND:SUGAR);
      discoverRecipe(m===MUD?'dry_mud':m===WET?'dry_sand':'crystal');
      if(i>=W && grid[i-W]===EMPTY)spawn(i-W,STEAM);
    }else if(m===SYRUP)moveLiquid(x,y,i,m,3);
    else moveFalling(x,y,i,m);
  },MUD,WET,SYRUP);
  reg((x,y,i,m)=>{
    if(m===DOUGH && temp[i]>=145){convert(i,BREAD);discoverRecipe('bread');}
    else if(m===CORN && temp[i]>=180){
      convert(i,POP);discoverRecipe('pop');
      forN8(x,i,(j,n)=>{if(n===EMPTY && j<i)spawn(j,POP);return false;});
    }else if((m===BREAD||m===POP)&&temp[i]>=310){convert(i,ASH);discoverRecipe('burn');}
    else moveFalling(x,y,i,m);
  },DOUGH,BREAD,CORN,POP);
  reg((x,y,i)=>{
    if(temp[i]<=-5){convert(i,STARICE);discoverRecipe('star_freeze');return;}
    if(temp[i]>=100){convert(i,STARMIST);temp[i]=35;life[i]=1;discoverRecipe('star_mist');return;}
    forN8(x,i,(j,n)=>{
      if(n!==SEED)return false;
      convert(j,BLOOM);discoverRecipe('bloom');
      for(let h=1;h<=10 && j>=W;h++){
        j-=W;if(grid[j]!==EMPTY && grid[j]!==MAGIC)break;
        spawn(j,BLOOM);
        if(h>=7)forN8(j%W,j,(k,b)=>{if(b===EMPTY && k>=j)spawn(k,BLOOM);return false;});
      }
      return true;
    });
    moveLiquid(x,y,i,MAGIC,6);
  },MAGIC);
  reg(upDrift, RUST); reg(upAsh, ASH);   // ash decays (upAsh); rust is permanent (upDrift)
  reg(upOil, OIL); reg(upSalt, SALT); reg(upSnow, SNOW); reg(upWater, WATER); reg(upAcid, ACID);
  reg(upWick,WICK_FLAME);
  reg(upLava, LAVA); reg(upFire, FIRE); reg(upSmoke, SMOKE); reg(upSteam, STEAM); reg(upPlant, PLANT);
  reg(upIceCell, ICE); reg(upGunpowder, GUNPOWDER); reg(upCoal, COAL); reg(upFirework, FIREWORK);
  reg(upCloner, CLONER); reg(upVoid, VOID); reg(upMercury, MERCURY); reg(upThermite, THERMITE);
  reg(upFuse, FUSE); reg(upNitro, NITRO); reg(upSulfur, SULFUR); reg(upSaltpeter, SALTPETER);
  reg(upCrystal, CRYSTAL); reg(upPhilosopher, PHILOSOPHER); reg(upAqua, AQUA); reg(upHydrogen, HYDROGEN);
  reg(upOxygen, OXYGEN); reg(upCloudRain, CLOUD); reg(upAcidCloudRain, ACIDCLOUD); reg(upAntimatter, ANTIMATTER);
  reg(upSlime, SLIME); reg(upHoney, HONEY); reg(upBulb, BULB); reg(upVine, VINE); reg(upMold, MOLD);
  reg(upFrozenBrine, BRINE_ICE); reg(upBrine, BRINE); reg(upCinnabar, CINNABAR); reg(upLimestone, LIMESTONE); reg(upQuicklime, QUICKLIME);
  reg(upSlakedlime, SLAKEDLIME); reg(upCO2, CO2); reg(upSeed, SEED); reg(upSapling, SAPLING);
  reg(upNigredo, NIGREDO); reg(upAlbedo, ALBEDO); reg(upCitrinitas, CITRINITAS);
  reg(upSodium, SODIUM); reg(upChlorine, CHLORINE); reg(upMagnesium, MAGNESIUM);
  // A cell represents one reacting portion. Preserve a liquid cell and a
  // solid surface cell. A copper coating stops reaction at that site.
  const deposits={
    [ZINC]:[ZNSO4,'zinc_copper'],[METAL]:[FESO4,'iron_copper'],[COBALT]:[COSO4,'cobalt_copper']
  };
  reg((x,y,i,m)=>{
    if(m===CUSO4 && temp[i]>=0 && temp[i]<100){
      forCard(i,j=>{
        if(grid[i]!==CUSO4)return;
        const solid=grid[j];
        const pair=deposits[solid];
        if(!pair || temp[j]<0 || temp[j]>=100 || rnd()>.15)return false;
        convert(j,COPPER); convert(i,pair[0]);
        discoverRecipe(pair[1]);return true;
      });
      if(grid[i]!==m)return;
    }
    moveLiquid(x,y,i,m,5);
  },CUSO4,ZNSO4,COSO4,FESO4);
  reg(upMolten, MOLTEN_METAL); reg(upMetalMelt, METAL, NICKEL, PLATINUM, SILICON, ZINC, COBALT);
  reg(upTubeGas, NITROGEN, NEON, ARGON); reg(upGold, GOLD);
  reg(upCopper, COPPER); reg(upTin, TIN); reg(upTinPest, TINPEST); reg(upBronze, BRONZE);
  reg(upSteel, STEEL); reg(upSilver, SILVER); reg(upAluminum, ALUMINUM);
  reg(upFuel, URANIUM, PLUTONIUM); reg(upNeutron, NEUTRON); reg(upFallout, FALLOUT); reg(upControlRod, CONTROL_ROD);
  reg(upPlasma, PLASMA); reg(upHelium, HELIUM);
  reg(upIronOre, IRON_ORE); reg(upMalachite, MALACHITE); reg(upCassiterite, CASSITERITE);
  reg(upSandstone, SANDSTONE); reg(upSlate, SLATE); reg(upMarble, MARBLE); reg(upStone, STONE);
  reg(upNutrient, NUTRIENT); reg(upAlgae, ALGAE); reg(upCorpse, CORPSE); reg(upBacillus, BACILLUS);
  reg(upSpore, ALGAE_SPORE);
  reg((x,y,i)=>upCyst(x,y,i, KRILL, ALGAE, ALGAE, "krill_hatch"), KRILL_CYST);
  reg((x,y,i)=>upCyst(x,y,i, CILIATE, KRILL, KRILL_CYST, "ciliate_hatch"), CILIATE_CYST);   // predator hatches on prey OR prey-cyst → trophic levels re-couple
  reg((x,y,i)=>upKrill(x,y,i,KRILL), KRILL); reg((x,y,i)=>upKrill(x,y,i,GLOW_KRILL), GLOW_KRILL);
  reg((x,y,i)=>upCiliate(x,y,i,CILIATE), CILIATE); reg((x,y,i)=>upCiliate(x,y,i,GLOW_CILIATE), GLOW_CILIATE);
  // integrity check — turn the material system's SILENT failures (a material with no dispatch, no blurb, or
  // missing from the palette; a recipe/group pointing at a non-existent id) into a LOUD boot-time warning
  function step(){
    // CHARGE-DRIVEN STORM (physics-faithful): each step the cloud accrued charge proportional to its size
    // (in cloudBehavior); the storm DISCHARGES only once that charge crosses the breakdown field, then drops
    // and recharges. So strike frequency emerges from the storm's vigour — a vast storm crackles, a wisp
    // barely sparks — with a real build-and-release rhythm. Timers tick on the SIM step, so it's fps-independent.
    if(fireworkCooldown>0) fireworkCooldown--;
    if(stormCooldown>0) stormCooldown--;
    if(stormThunderCD>0) stormThunderCD--;
    finalizeBox();
    if((airClock++&7)===0)mixAir();
    moved.fill(0);
    if(stormCount===0 && stormQ>0) stormQ*=0.96;                  // no cloud → the charge slowly leaks away
    else if(stormCount>0) stormQ+=STORM_BASE;                     // a size-independent floor so even a wisp eventually sparks
    if(stormQ>=STORM_BREAKDOWN && stormCooldown<=0 && stormCount>0){
      const loud = stormThunderCD<=0;
      strikeLightning(stormPX, stormPY, !loud);                  // strike from a random cell of the charged cloud
      if(loud) stormThunderCD=90+(rnd()*100|0);                  // thunder kept on its own slow cadence (sound never piles up)
      stormQ-=STORM_DISCHARGE; if(stormQ<0) stormQ=0;            // the discharge releases the built-up charge → recharge
      stormCooldown=6;                                           // a short hard floor so an enormous storm can't strike every frame
    }
    stormCount=0;                                                // begin a fresh reservoir for this step
    const ltr = rnd()<0.5;
    const yLo = boxFull?0:by0, yHi = boxFull?H-1:by1;
    const xLo = boxFull?0:bx0, xHi = boxFull?W-1:bx1;
    for(let y=yHi;y>=yLo;y--){
      const row=y*W;
      const w=xHi-xLo+1;
      for(let n=0;n<w;n++){
        const x=ltr?xLo+n:xHi-n;
        const i=row+x, m=grid[i];
        if(m===EMPTY||m===WALL||moved[i]) continue;
        if(tryThermal(i,m)) continue;
        const fn=UPDATE[m]; if(fn) fn(x,y,i,m);
      }
    }
    propagateCharge();
    diffuse();
    pressureStep();
    if(mushCD>0) mushCD--;
    fissTotal+=fissBoom;
    // each time cumulative fissions cross the next boundary (and the reaction is still active), throw up a plume at
    // the live fission centroid — cumulative, so it's framerate-independent; cooldown so a chain yields a column of
    // plumes, not a wall of them. A fizzle that never reaches 100 total fissions gets none.
    if(fissBoom>0 && fissTotal>=nextMush && mushCD<=0){
      spawnMushroom(fissBX/fissBoom, fissBY/fissBoom, Math.min(2.3, 0.9+fissBoom/12));
      nextMush=fissTotal+180; mushCD=64;
    }
    if(fissBoom>0) fissIdle=0; else if(++fissIdle>90 && fissTotal>0){ fissTotal=0; nextMush=100; }   // once a chain goes fully cold, forget its tally so the next reaction earns its own mushroom from scratch
    fissBoom=0; fissBX=0; fissBY=0;
    updateMushrooms();
    updateParticles();
  }

  /* ============================ Rendering ========================= */
  const lerp=(a,b,t)=>(a+(b-a)*t)|0;
  function hsl(h,s,l){
    let r,g,b;
    if(s===0){r=g=b=l;}
    else{
      const q=l<0.5?l*(1+s):l+s-l*s, p=2*l-q;
      const f=(t)=>{ if(t<0)t+=1; if(t>1)t-=1;
        if(t<1/6)return p+(q-p)*6*t; if(t<1/2)return q;
        if(t<2/3)return p+(q-p)*(2/3-t)*6; return p; };
      r=f(h+1/3);g=f(h);b=f(h-1/3);
    }
    return [r*255|0,g*255|0,b*255|0];
  }
  // sample a piecewise-linear colour gradient (an array of [value, [r,g,b]] stops) at v
  function sampleGradient(stops, v){
    if(v<=stops[0][0]) return stops[0][1];
    for(let k=1;k<stops.length;k++){
      if(v<=stops[k][0]){
        const a=stops[k-1],b=stops[k],f=(v-a[0])/(b[0]-a[0]);
        return [lerp(a[1][0],b[1][0],f),lerp(a[1][1],b[1][1],f),lerp(a[1][2],b[1][2],f)];
      }
    }
    return stops[stops.length-1][1];
  }
  const HEAT_STOPS=[[-40,[40,90,255]],[0,[0,200,255]],[20,[10,16,34]],
    [120,[70,230,120]],[320,[255,210,50]],[640,[255,90,20]],[1100,[255,245,210]]];
  const PRES_STOPS=[[-30,[30,60,200]],[0,[10,14,26]],[40,[60,180,130]],
    [120,[255,205,60]],[300,[255,90,40]],[600,[255,250,235]]];
  const heatRGB=(t)=>sampleGradient(HEAT_STOPS,t);
  const presRGB=(p)=>sampleGradient(PRES_STOPS,p);

  /* ============================ Dynamic lighting ================== */
  // Emissive cells/particles splat colour into a coarse buffer that is
  // blurred and added back onto nearby matter — real coloured light.
  function blurChan(buf,tmp,r){
    for(let y=0;y<LH;y++){ const row=y*LW;
      for(let x=0;x<LW;x++){ let s=0,c=0;
        for(let k=-r;k<=r;k++){ const xx=x+k; if(xx<0||xx>=LW)continue; s+=buf[row+xx]; c++; }
        tmp[row+x]=s/c; } }
    for(let x=0;x<LW;x++){
      for(let y=0;y<LH;y++){ let s=0,c=0;
        for(let k=-r;k<=r;k++){ const yy=y+k; if(yy<0||yy>=LH)continue; s+=tmp[yy*LW+x]; c++; }
        buf[y*LW+x]=s/c; } }
  }
  // soft coloured light = a few box-blur passes over the 3×-downsampled light buffer. 2 passes reads
  // visually the same as 4 on this low-res grid but halves the per-frame lighting cost (it runs every frame
  // the lights are on, regardless of how many emitters exist).
  const LIGHT_BLUR_PASSES=2;
  function blurLight(){
    for(let p=0;p<LIGHT_BLUR_PASSES;p++){ blurChan(lightR,lightT,2); blurChan(lightG,lightT,2); blurChan(lightB,lightT,2); }
  }
  function applyLight(x0,y0,x1,y1){
    const GAIN=0.62*lightLevel;
    for(let y=y0;y<=y1;y++){ const row=y*W;
      for(let x=x0;x<=x1;x++){ const i=row+x;
        if(grid[i]===EMPTY) continue;
        const li=((((i/W)|0)/LS|0)*LW)+(((i%W)/LS)|0);
        const lr=lightR[li]*GAIN, lg=lightG[li]*GAIN, lb=lightB[li]*GAIN;
        if(lr<0.8&&lg<0.8&&lb<0.8) continue;
        const px=sim32[i];
        let r=(px&255)+lr, g=((px>>8)&255)+lg, b=((px>>16)&255)+lb;
        if(r>255)r=255; if(g>255)g=255; if(b>255)b=255;
        sim32[i]=(px&0xff000000)|((b|0)<<16)|((g|0)<<8)|(r|0);
      }
    }
  }

  let heatMap=false, pressureMap=false;
  // render-region tracking: only the active box (plus the particle cloud) is
  // recomputed and re-uploaded each frame; the rest of the canvas is untouched.
  let renderFull=true, _pHeat=false,_pPres=false,_pLit=false,_pLL=-1;
  let ppx0=0,ppy0=0,ppx1=-1,ppy1=-1;   // previous frame's particle bounding box
  function markRenderFull(){ renderFull=true; }
  // wipe every field to its empty/ambient default (the canonical "blank canvas" — one source of truth)
  function clearWorld(){ fireworkCooldown=0;airO2.fill(AIR);airClock=0;grid.fill(EMPTY); life.fill(0); charge.fill(0); temp.fill(AMBIENT); vel.fill(0); pres.fill(0); dose.fill(0); PLASMA_SRC.fill(0); pn=0; markRenderFull(); }
  function scaleGlow(ge,lf){
    if(!ge||lf>=0.999) return ge;
    if(lf<=0) return 0;
    return (((ge>>>24)*lf|0)<<24)|(ge&0xffffff);
  }
  function render(now){
    const t=now*0.012;
    const shimmer=0.72+0.28*Math.sin(now*0.0047);   // slow magical pulse for the alchemy stages
    const lf=lightFX();
    const lit = lf>0.01 && !heatMap && !pressureMap;
    // any global mode flip repaints the whole canvas once
    if(heatMap!==_pHeat||pressureMap!==_pPres||lit!==_pLit||lightLevel!==_pLL) renderFull=true;
    _pHeat=heatMap; _pPres=pressureMap; _pLit=lit; _pLL=lightLevel;
    let rx0,ry0,rx1,ry1;
    if(renderFull||boxFull||bx1<bx0){ rx0=0;ry0=0;rx1=W-1;ry1=H-1; }
    else { rx0=bx0;ry0=by0;rx1=bx1;ry1=by1; }
    let glowSeen=false;   // skip the whole light-blur pass on frames with no emitters (a quiet scene shouldn't pay LW*LH blur ops)
    if(lit){ lightR.fill(0); lightG.fill(0); lightB.fill(0); }
    for(let yy=ry0;yy<=ry1;yy++){
     const rrow=yy*W;
     for(let xx=rx0;xx<=rx1;xx++){
      const i=rrow+xx;
      const m=grid[i];
      if(m===EMPTY){
        if(pressureMap){
          const p=pres[i], mag=clamp(Math.abs(p)/120,0,1);
          if(mag>0.03){ const c=presRGB(p); sim32[i]=((mag*150|0)<<24)|(c[2]<<16)|(c[1]<<8)|c[0]; }
          else sim32[i]=0;
        } else if(heatMap){
          const d=temp[i]-AMBIENT, mag=clamp(Math.abs(d)/60,0,1);
          if(mag>0.02){ const c=heatRGB(temp[i]); sim32[i]=((mag*150|0)<<24)|(c[2]<<16)|(c[1]<<8)|c[0]; }
          else sim32[i]=0;
        } else sim32[i]=0;
        glow32[i]=0; continue;
      }
      const mat=M[m], sh=shade[i]/255;
      let r,g,b,a=mat.a||255;

      if(pressureMap){
        const c=presRGB(pres[i]); r=c[0];g=c[1];b=c[2];
      } else if(heatMap){
        const c=heatRGB(temp[i]); r=c[0];g=c[1];b=c[2];
      } else if(m===BRINE){
        const u=saltUnits(i)/4;
        r=lerp(56,52,u)|0;g=lerp(140,188,u)|0;b=lerp(224,155,u)|0;
      } else if(discharge[m]&&life[i]>0){
        const c=discharge[m],u=Math.min(1,life[i]/24);
        r=lerp(mat.c1[0],c[0],u)|0;g=lerp(mat.c1[1],c[1],u)|0;b=lerp(mat.c1[2],c[2],u)|0;
        a=lerp(a,255,u)|0;
      } else if(m===RAINBOW||m===MAGIC||m===BLOOM||m===PRISM||m===STARMIST){
        const h=((shade[i]*1.4 + t*40 + i*0.15)%360)/360;
        const c=hsl(h,0.95,0.6); r=c[0];g=c[1];b=c[2];
      } else if(m===WICK_FLAME){
        const u=burnRate(i),pulse=0.9+0.1*Math.sin(t*2+yy);
        r=255;g=(75+155*u*pulse)|0;b=(18+85*u)|0;a=(60+195*u)|0;
      } else if(m===FIRE){
        const lt=clamp(life[i]/100,0,1)*burnRate(i), fl=0.85+0.15*Math.sin(t*3+i);
        r=(255*fl)|0; g=(lerp(50,235,lt)*fl)|0; b=lerp(8,130,lt*lt);
      } else if(m===PLASMA){
        const fl=0.5+0.5*Math.sin(t*6+i*0.8);   // a fast violet ⇄ white-pink flicker — an electric, ionised look (not white-hot rock)
        r=lerp(150,255,fl)|0; g=lerp(70,225,fl)|0; b=255;
      } else if(m===LAVA){
        const fl=0.78+0.22*Math.sin(t+i*0.7)*0.5+sh*0.18;
        r=Math.min(255,lerp(mat.c2[0],mat.c1[0],sh)*(0.9+fl*0.2))|0;
        g=Math.min(255,lerp(mat.c2[1],mat.c1[1],sh)*(0.7+fl*0.4))|0;
        b=lerp(mat.c2[2],mat.c1[2],sh);
      } else if(m===MERCURY){
        const sp=(0.5+0.5*Math.sin(t*2.2+i*0.45))*34|0;
        r=Math.min(255,lerp(mat.c2[0],mat.c1[0],sh)+sp);
        g=Math.min(255,lerp(mat.c2[1],mat.c1[1],sh)+sp);
        b=Math.min(255,lerp(mat.c2[2],mat.c1[2],sh)+sp+4);
      } else if(m===GOLD){
        const sp=(0.5+0.5*Math.sin(t*1.6+i*0.35))*32|0;
        r=Math.min(255,lerp(mat.c2[0],mat.c1[0],sh)+sp);
        g=Math.min(255,lerp(mat.c2[1],mat.c1[1],sh)+sp*0.75);
        b=Math.max(0,lerp(mat.c2[2],mat.c1[2],sh)-sp*0.4);
      } else if(m===NITRO){
        const pulse=0.88+0.12*Math.sin(t*4.5+i*0.6);
        r=(lerp(mat.c2[0],mat.c1[0],sh)*pulse)|0;
        g=(lerp(mat.c2[1],mat.c1[1],sh)*pulse)|0;
        b=(lerp(mat.c2[2],mat.c1[2],sh)*pulse)|0;
      } else if(m===CRYSTAL){
        const h=((shade[i]*2+t*25+i*0.12)%360)/360;
        const c=hsl(h,0.78,0.64); r=c[0];g=c[1];b=c[2];
      } else if(m===PHILOSOPHER){
        const pulse=0.72+0.28*Math.sin(t*2.4+i*0.55);
        r=(lerp(mat.c2[0],mat.c1[0],sh)*pulse)|0;
        g=(lerp(mat.c2[1],mat.c1[1],sh)*pulse)|0;
        b=(lerp(mat.c2[2],mat.c1[2],sh)*pulse)|0;
      } else if(m===AQUA){
        const pulse=0.9+0.1*Math.sin(t*3.2+i*0.4);
        r=(lerp(mat.c2[0],mat.c1[0],sh)*pulse)|0;
        g=(lerp(mat.c2[1],mat.c1[1],sh)*pulse)|0;
        b=(lerp(mat.c2[2],mat.c1[2],sh)*pulse)|0;
      } else if(m===DIAMOND){
        const sp=(0.5+0.5*Math.sin(t*4+i*0.9))*64|0;
        r=Math.min(255,lerp(mat.c2[0],mat.c1[0],sh)+sp);
        g=Math.min(255,lerp(mat.c2[1],mat.c1[1],sh)+sp);
        b=Math.min(255,lerp(mat.c2[2],mat.c1[2],sh)+sp);
      } else if(m===ANTIMATTER){
        const pulse=0.6+0.4*Math.sin(t*6+i*0.5);
        r=Math.min(255,(lerp(mat.c2[0],mat.c1[0],sh)*pulse)|0);
        g=(lerp(mat.c2[1],mat.c1[1],sh)*pulse)|0;
        b=Math.min(255,(lerp(mat.c2[2],mat.c1[2],sh)*pulse)|0);
      } else if(m===BULB){
        if(life[i]>0){ const u=clamp(life[i]/24,0,1); r=255; g=lerp(232,253,u)|0; b=lerp(186,238,u)|0; }   // bright, clean warm-white filament glow — reads as an electric light, not hot rock
        else { r=lerp(mat.c1[0],mat.c2[0],sh); g=lerp(mat.c1[1],mat.c2[1],sh); b=lerp(mat.c1[2],mat.c2[2],sh); }
      } else {
        r=lerp(mat.c1[0],mat.c2[0],sh); g=lerp(mat.c1[1],mat.c2[1],sh); b=lerp(mat.c1[2],mat.c2[2],sh);
        if(charge[i]>0){ const u=clamp(charge[i]/10,0,1);
          r=lerp(r,170,u); g=lerp(g,235,u); b=lerp(b,255,u); }
        // depth shading — surfaces exposed to empty above catch a soft rim light
        if(TYPE[m]!==GAS && i>=W && grid[i-W]===EMPTY){
          r+=((255-r)*0.12)|0; g+=((255-g)*0.12)|0; b+=((255-b)*0.12)|0;
        }
        // incandescence — hot matter glows like a heated blackbody
        const T=temp[i];
        if(T>500){
          const u=clamp((T-500)/950,0,1);
          const ig=clamp(55+u*200,0,255)|0, ib=clamp((u-0.42)*460,0,255)|0;
          const mix=clamp(u*1.05,0,0.94);
          r=lerp(r,255,mix); g=lerp(g,ig,mix); b=lerp(b,ib,mix);
        }
      }
      sim32[i]=(a<<24)|(b<<16)|(g<<8)|r;

      let ge=0;
      if(!heatMap && !pressureMap){
        if(discharge[m]&&life[i]>0)ge=(Math.min(108,life[i]*4)<<24)|(b<<16)|(g<<8)|r;
        else if(EMIT[m]){ let gw=EMIT[m]; if(m===CITRINITAS) gw*=shimmer; ge=(255<<24)|(((b*gw)|0)<<16)|(((g*gw)|0)<<8)|((r*gw)|0); }
        else if(temp[i]>560){ const gi=clamp((temp[i]-560)/640,0,1); ge=((gi*235|0)<<24)|(b<<16)|(g<<8)|r; }
        else if(charge[i]>0){ const u=(clamp(charge[i]/8,0,1)*255)|0; ge=(u<<24)|(255<<16)|(235<<8)|120; }
        else if(m===ACID){ ge=(120<<24)|(40<<16)|(220<<8)|110; }
        else if(m===AQUA){ ge=(130<<24)|(180<<16)|(120<<8)|255; }
        else if(m===GOLD){ ge=(70<<24)|(50<<16)|(170<<8)|255; }
        else if(m===CRYSTAL){ ge=(100<<24)|(b<<16)|(g<<8)|r; }
        else if(m===PHILOSOPHER){ ge=(((150*shimmer)|0)<<24)|(120<<16)|(200<<8)|255; }
        else if(m===BULB && life[i]>0){ const u=clamp(life[i]/24,0,1); ge=(((140+u*115)|0)<<24)|(205<<16)|(244<<8)|255; }   // strong, steady warm-white halo — a bulb casts light all around it
        else if(m===NITRO && vel[i]>4){ const u=clamp((vel[i]-4)/5,0,1); ge=((u*170|0)<<24)|(50<<16)|(220<<8)|160; }
        ge=scaleGlow(ge,lf);
      }
      glow32[i]=ge;
      if(lit && ge){
        const a=(ge>>>24)*0.00392*lightLevel, li=((((i/W)|0)/LS|0)*LW)+(((i%W)/LS)|0);
        lightR[li]+=(ge&255)*a; lightG[li]+=((ge>>8)&255)*a; lightB[li]+=((ge>>16)&255)*a;
        glowSeen=true;
      }
     }
    }
    if(lit){
      for(let k=0;k<pn;k++){
        const lx=(PX[k]/LS)|0, ly=(PY[k]/LS)|0;
        if(lx<0||lx>=LW||ly<0||ly>=LH) continue;
        const li=ly*LW+lx, a=clamp(PL[k]/PM[k],0,1)*0.6*lightLevel;
        lightR[li]+=PR[k]*a; lightG[li]+=PG[k]*a; lightB[li]+=PB[k]*a;
        glowSeen=true;
      }
      if(glowSeen){ blurLight(); applyLight(rx0,ry0,rx1,ry1); }   // nothing emitting → no blur, visuals identical
    }
    // upload only the dirty rect: render region ∪ this & last frame's particle clouds
    let ux0=rx0,uy0=ry0,ux1=rx1,uy1=ry1;
    let cpx0=W,cpy0=H,cpx1=-1,cpy1=-1;
    for(let k=0;k<pn;k++){ const px=PX[k]|0,py=PY[k]|0;
      if(px<cpx0)cpx0=px; if(px>cpx1)cpx1=px; if(py<cpy0)cpy0=py; if(py>cpy1)cpy1=py; }
    if(cpx1>=cpx0){ if(cpx0-2<ux0)ux0=cpx0-2; if(cpy0-2<uy0)uy0=cpy0-2; if(cpx1+2>ux1)ux1=cpx1+2; if(cpy1+2>uy1)uy1=cpy1+2; }
    if(ppx1>=ppx0){ if(ppx0<ux0)ux0=ppx0; if(ppy0<uy0)uy0=ppy0; if(ppx1>ux1)ux1=ppx1; if(ppy1>uy1)uy1=ppy1; }
    ux0=ux0<0?0:ux0; uy0=uy0<0?0:uy0; ux1=ux1>W-1?W-1:ux1; uy1=uy1>H-1?H-1:uy1;
    const dw=ux1-ux0+1, dh=uy1-uy0+1;
    if(dw>0&&dh>0){ sctx.putImageData(simImg,0,0,ux0,uy0,dw,dh); gctx.putImageData(glowImg,0,0,ux0,uy0,dw,dh); }
    drawParticles();
    if(cpx1>=cpx0){ ppx0=cpx0-2<0?0:cpx0-2; ppy0=cpy0-2<0?0:cpy0-2; ppx1=cpx1+2>W-1?W-1:cpx1+2; ppy1=cpy1+2>H-1?H-1:cpy1+2; }
    else { ppx0=0;ppy0=0;ppx1=-1;ppy1=-1; }
    renderFull=false;
  }
  function drawParticles(){
    if(pn===0) return;
    const lf=lightFX();
    if(lf>0) gctx.save(), gctx.globalCompositeOperation="lighter";
    for(let k=0;k<pn;k++){
      const a=clamp(PL[k]/PM[k],0,1), r=PR[k],g=PG[k],b=PB[k], kind=PK[k], isSmoke=(kind===KSMOKE||kind===KCAP);
      const sz=kind===KROCKET?1.7:(isSmoke?4.6:1.2);
      const vx=PVX[k], vy=PVY[k], sp=vx*vx+vy*vy;
      // motion trail — a fading streak behind fast particles (long-exposure light); smoke must not streak (it billows, not zips)
      if(sp>1 && !isSmoke){
        const tl=Math.min(3.4, Math.sqrt(sp)*0.95);
        sctx.strokeStyle="rgba("+r+","+g+","+b+","+(a*0.42)+")"; sctx.lineWidth=sz*0.85;
        sctx.beginPath(); sctx.moveTo(PX[k],PY[k]); sctx.lineTo(PX[k]-vx*tl,PY[k]-vy*tl); sctx.stroke();
        if(lf>0){ gctx.strokeStyle="rgba("+r+","+g+","+b+","+(a*0.3*lf)+")"; gctx.lineWidth=sz*1.5;
          gctx.beginPath(); gctx.moveTo(PX[k],PY[k]); gctx.lineTo(PX[k]-vx*tl,PY[k]-vy*tl); gctx.stroke(); }
      }
      sctx.fillStyle="rgba("+r+","+g+","+b+","+(isSmoke?a*0.55:a)+")";   // smoke is soft + semi-transparent so puffs layer into a billow
      sctx.fillRect(PX[k]-sz*0.5,PY[k]-sz*0.5,sz,sz);
      if(lf>0 && !isSmoke){   // only the bright stuff glows — grey smoke must not add light
        gctx.fillStyle="rgba("+r+","+g+","+b+","+(a*0.85*lf)+")";
        gctx.fillRect(PX[k]-sz,PY[k]-sz,sz*2,sz*2);
      }
    }
    if(lf>0) gctx.restore();
  }

  /* ============================ Painting ========================== */
  let currentMat=SAND, brush=10, painting=false, eraseBtn=false;
  let lastPx=null,lastPy=null;
  let pointerInside=false,pointerX=0,pointerY=0;
  let fireworkCooldown=0, lightningCooldown=0, stormCooldown=0, stormThunderCD=0;
  let stormCount=0, stormPX=0, stormPY=0, stormQ=0;   // stormQ = accumulated storm charge (the field that drives lightning)
  const STORM_CHARGE_RATE=0.008, STORM_BASE=1.5, STORM_BREAKDOWN=1000, STORM_DISCHARGE=750;   // per-cell + per-storm charge/step, breakdown field, charge per bolt

  // iterate the grid cells inside a filled disc of radius rad around (cx,cy), then mark the region active.
  // The callback receives (i, x, y, dd) where dd is the squared distance from the centre. (One brush skeleton.)
  function forDisc(cx,cy,rad,fn){
    const r2=rad*rad;
    const x0=Math.max(0,(cx-rad)|0),x1=Math.min(W-1,(cx+rad)|0);
    const y0=Math.max(0,(cy-rad)|0),y1=Math.min(H-1,(cy+rad)|0);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x-cx,dy=y-cy,dd=dx*dx+dy*dy; if(dd>r2) continue;
      fn(y*W+x,x,y,dd);
    }
    expandActive(x0,y0,x1,y1);
  }
  function paintTemp(cx,cy,sign){
    const rad=Math.max(2,brush);
    forDisc(cx,cy,rad,(i,x,y,dd)=>{
      const f=1-Math.sqrt(dd)/(rad+0.001);
      const delta=(sign>0?36:-32)*f/capacity[grid[i]];
      if(sign>0)temp[i]=Math.max(temp[i],Math.min(1800,temp[i]+delta));
      else temp[i]=Math.min(temp[i],Math.max(-50,temp[i]+delta));
    });
  }
  function paintDisc(cx,cy,mat){
    if(mat===FIREWORK){ if(fireworkCooldown<=0){ launchRocket(cx,cy); fireworkCooldown=6; discoverRecipe('rocket_show'); } return; }
    if(mat===SPARK){ paintSpark(cx,cy); return; }
    if(mat===LIGHTNING){ if(lightningCooldown<=0){ strikeLightning(cx,cy); lightningCooldown=10; } return; }
    if(mat===HEAT){ paintTemp(cx,cy,1); return; }
    if(mat===COOL){ paintTemp(cx,cy,-1); return; }
    const prob=SPAWN_PROB[mat]??1;
    forDisc(cx,cy,brush,(i)=>{
      if(mat===EMPTY){ clearCell(i); life[i]=0; pres[i]=0; PLASMA_SRC[i]=0; temp[i]=AMBIENT; return; }
      if(rnd()>prob) return;
      const cur=grid[i];
      if((mat===KRILL || mat===CILIATE) && cur===WATER){ if(rnd()<.17)spawn(i,mat); return; }
      if(cur===EMPTY || TYPE[cur]===GAS || TYPE[mat]===STATIC) spawn(i,mat);
    });
  }
  function paintSpark(cx,cy){
    let hit=false;
    forDisc(cx,cy,Math.max(2,brush*0.6),(i)=>{ const m=grid[i];
      if(discharge[m]){excitePocket(i,m);hit=true;}
      else if(CHCOND[m]){ charge[i]=6; hit=true; markChargeDirty(); }
      else if(FLAM[m]){ temp[i]+=120; hit=true; }
    });
    if(!hit){ for(let a=0;a<5;a++){ const ang=rnd()*6.28; addP(cx,cy,Math.cos(ang)*1.2,Math.sin(ang)*1.2,14,180,240,255,KSPARK);} }
  }
  function paintLine(x0,y0,x1,y1,mat){
    const dist=Math.hypot(x1-x0,y1-y0);
    const steps=Math.max(1,Math.floor(dist/Math.max(1,brush*0.4)));
    for(let s=0;s<=steps;s++){ const t=s/steps;
      paintDisc(Math.round(x0+(x1-x0)*t),Math.round(y0+(y1-y0)*t),mat); }
  }




  // Kidscade adapter: only a curated set is paintable; derived materials remain
  // inspectable. Fixed dimensions keep a rotated screen from changing the world.
  SCALE=1;
  allocate(288,180);
  setGravity(0,1);
  syncLightUI();
  const keys={mold:MOLD,krillCyst:KRILL_CYST,ciliateCyst:CILIATE_CYST,corpse:CORPSE,glowKrill:GLOW_KRILL,glowCiliate:GLOW_CILIATE,
    sodium:SODIUM,magnesium:MAGNESIUM,aluminum:ALUMINUM,chlorine:CHLORINE,mercury:MERCURY,saltpeter:SALTPETER,aqua:AQUA,cinnabar:CINNABAR,
    firework:FIREWORK,gunpowder:GUNPOWDER,thermite:THERMITE,fuse:FUSE,nitro:NITRO,
    slime:SLIME,antimatter:ANTIMATTER,nigredo:NIGREDO,albedo:ALBEDO,citrinitas:CITRINITAS,philosopher:PHILOSOPHER,
    eraser:EMPTY,wall:WALL,sand:SAND,rainbow:RAINBOW,soil:SOIL,water:WATER,
    berry:BERRY,juice:JUICE,icepop:ICEPOP,jam:JAM,toast:TOAST,milk:MILK,creamice:CREAMICE,
    egg:EGG,cooked:COOKED,cake:CAKE,batter:BATTER,starice:STARICE,starmist:STARMIST,
    clay:CLAY,softclay:SOFTCLAY,pottery:POTTERY,glaze:GLAZE,spore:ALGAE_SPORE,
    malachite:MALACHITE,cassiterite:CASSITERITE,quicklime:QUICKLIME,slaked:SLAKEDLIME,cuprite:CUPRITE,tinpest:TINPEST,
    mud:MUD,wet:WET,brick:BRICK,prism:PRISM,flour:FLOUR,dough:DOUGH,bread:BREAD,corn:CORN,pop:POP,
    sugar:SUGAR,syrup:SYRUP,caramel:CARAMEL,magic:MAGIC,bloom:BLOOM,diamond:DIAMOND,patina:PATINA,
    ice:ICE,snow:SNOW,salt:SALT,oil:OIL,lava:LAVA,fire:FIRE,smoke:SMOKE,steam:STEAM,
    wood:WOOD,plant:PLANT,glass:GLASS,stone:STONE,metal:METAL,spark:SPARK,
    heat:HEAT,cool:COOL,cloud:CLOUD,honey:HONEY,bulb:BULB,copper:COPPER,
    seed:SEED,nutrient:NUTRIENT,algae:ALGAE,krill:KRILL,ciliate:CILIATE,
    bacillus:BACILLUS,brine:BRINE,obsidian:OBSIDIAN,rust:RUST,ash:ASH,
    vine:VINE,sapling:SAPLING,limestone:LIMESTONE,slate:SLATE,marble:MARBLE,
    tin:TIN,bronze:BRONZE,steel:STEEL,coal:COAL,gold:GOLD,silver:SILVER,
    ironOre:IRON_ORE,sandstone:SANDSTONE,co2:CO2,oxygen:OXYGEN,
    uranium:URANIUM,plutonium:PLUTONIUM,neutron:NEUTRON,fallout:FALLOUT,controlRod:CONTROL_ROD,
    zinc:ZINC,cobalt:COBALT,cuso4:CUSO4,znso4:ZNSO4,coso4:COSO4,feso4:FESO4,
    graphite:GRAPHITE,nickel:NICKEL,platinum:PLATINUM,helium:HELIUM,
    nitrogen:NITROGEN,neon:NEON,argon:ARGON,silicon:SILICON};
  // Probe-only names never expand the classroom painting allowlist.
  const probeKeys=new Map(Object.entries(keys).map(([key,id])=>[id,key]));
  const byproductNames=new Map([[ZNSO4,'황산 아연 수용액'],[COSO4,'황산 코발트(II) 수용액'],[FESO4,'황산 철(II) 수용액'],[HYDROGEN,'수소'],[HELIUM,'헬륨'],[PLASMA,'플라스마'],
    [GLOW_KRILL,'빛나는 크릴(상상)'],[GLOW_CILIATE,'빛나는 섬모충(상상)'],[PATINA,'녹청'],[CUPRITE,'산화 구리(I)'],[TARNISH,'변색된 은'],[QUICKLIME,'생석회'],
    [SLAKEDLIME,'소석회'],[ALGAE_SPORE,'조류 포자'],[CORPSE,'생물의 잔해']]);
  const fields=()=>[grid,shade,life,vel,charge,temp,pres,PLASMA_SRC,airO2,dose];
  const pack=arr=>{
    const bytes=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);
    let s='';
    for(let i=0;i<bytes.length;i+=16384) s+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(s);
  };
  const unpack=(s,ref)=>{
    if(typeof s!=='string'||s.length!==4*Math.ceil(ref.byteLength/3)) throw Error('size');
    const str=atob(s);
    if(str.length!==ref.byteLength) throw Error('bytes');
    return new ref.constructor(Uint8Array.from(str,c=>c.charCodeAt(0)).buffer);
  };
  Object.defineProperty(window,'MatterGrid',{value:Object.freeze({
    width:W,height:H,atmospheres,setAtmosphere,electrical,
    peekDiscoveries(){return discoveryQueue.size?[...discoveryQueue]:null;},
    color(key){const c=M[keys[key]]?.c1;return c?'rgb('+c.join(',')+')':'#aebfff';},
    paint(key,r,a,b,c=a,d=b){
      if(!Object.hasOwn(keys,key)||![a,b,c,d,r].every(Number.isFinite)) return;
      const x=v=>clamp(v|0,0,W-1), y=v=>clamp(v|0,0,H-1);
      brush=clamp(r|0,1,15);
      paintLine(x(a),y(b),x(c),y(d),keys[key]);
    },
    seedCandle(x,y){
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<10||x>=W-10||y<54||y>=H)return;
      for(let dy=0;dy<34;dy++)for(let dx=-9;dx<=9;dx++)spawn((y-dy)*W+x+dx,WAX);
      for(let dy=34;dy<39;dy++)spawn((y-dy)*W+x,WALL);
      for(let dy=0;dy<14;dy++){
        const radius=dy<3?dy+2:Math.floor((14-dy)*0.42);
        for(let dx=-radius;dx<=radius;dx++)spawn((y-39-dy)*W+x+dx,WICK_FLAME);
      }
      expandActive(x-10,y-54,x+10,y);
    },
    // Exact fills only for small, built-in procedural example scenes.
    seedRect(key,x,y,w,h,units=4,initialTemp){if(!Object.hasOwn(keys,key))return;
      const x0=clamp(x|0,0,W), y0=clamp(y|0,0,H),x1=clamp((x+w)|0,x0,W), y1=clamp((y+h)|0,y0,H);
      for(let j=y0;j<y1;j++) for(let i=x0;i<x1;i++){
        const slot=j*W+i;
        spawn(slot,keys[key]);
        if(key==='brine'&&Number.isInteger(units))life[slot]=clamp(units,1,4);
        if((key==='brine'||key==='water'||key==='wood'||key==='copper')&&Number.isFinite(initialTemp))temp[slot]=clamp(initialTemp,-50,150);
      }
      expandActive(x0,y0,x1-1,y1-1);
    },
    clear(){clearWorld(); discoveryQueue.clear(); stormQ=0; stormCount=0; markChargeDirty();},
    drainDiscoveries(){const ids=Array.from(discoveryQueue);discoveryQueue.clear();return ids;},
    wind(v){WIND=clamp(Number(v)||0,-1,1);},
    sun(v){lightLevel=clamp(Number(v)||0,0,1); syncLightUI();},
    gravity(g){const dirs={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0],none:[0,0]}; if(Object.hasOwn(dirs,g))setGravity(...dirs[g]);},
    view(v){heatMap=v==='heat';pressureMap=v==='pressure';},
    draw(t){render(t);},
    advance(n=1){for(let i=0;i<Math.min(n,8);i++)step();},
    read(x,y){
      if(x<0||x>=W||y<0||y>=H)return null;
      const i=(y|0)*W+(x|0);
      const id=grid[i],molten=id===MOLTEN_METAL;
      const metal=molten?life[i]:id;
      const saline=id===BRINE||id===BRINE_ICE,units=saline||id===SALT?saltUnits(i):0;
      return { id,exposure:id===KRILL||id===CILIATE||id===GLOW_KRILL||id===GLOW_CILIATE?dose[i]:null,brightness:id===BULB?clamp(life[i]/24,0,1):null,airPercent:airSpace(id)?airO2[i]/10:null,candleLit:id===WICK_FLAME,ambientKPa,specificHeat:specificHeat[id],saltUnits:units,freezeAt:saline||id===WATER?freezeAt[units]:null,
        boilAt:saline||id===WATER||id===STEAM?boilAt(units):null,glowing:!!discharge[id]&&life[i]>0,key:probeKeys.get(id),name:id===WICK_FLAME?"촛불":id===WAX?"양초":id===BRINE_ICE?"얼음과 소금물":byproductNames.get(id),molten,
        metalKey:MELT_PT[metal]?probeKeys.get(metal):undefined,meltPoint:MELT_PT[metal],
        phase:id===WICK_FLAME||id===EMPTY||id===CLOUD||id===FIRE||id===SMOKE?'':id===PLASMA?'플라스마':['고체','고체','액체','기체'][TYPE[id]],
        temp:Math.round(temp[i]), pressure:Math.round(pres[i]),charge:charge[i] };
    },
    // Kidscade generator terminal: reuse the engine's existing charge field.
    energizeCopper(x,y){
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=W||y<0||y>=H)return false;
      const i=y*W+x;
      if(grid[i]!==COPPER)return false;
      charge[i]=6;markChargeDirty();expandActive(x,y,x,y);return true;
    },
    moveWater(x,y,n,accept){
      const hits=[];
      for(let j=y+3;j>=y-3&&hits.length<n;j--){
        if(j<0||j>=H)continue;
        for(let dx=0;dx<=12&&hits.length<n;dx++){
          for(const k of dx?[x-dx,x+dx]:[x]){
            if(k<0||k>=W)continue;
            const i=j*W+k;
            if(grid[i]===WATER)hits.push(i);
            if(hits.length===n)break;
          }
        }
      }
      if(hits.length!==n||!accept())return false;
      for(const i of hits){
        clearCell(i);life[i]=0;temp[i]=AMBIENT;pres[i]=0;PLASMA_SRC[i]=0;
      }
      expandActive(x-12,y-3,x+12,y+3);markRenderFull();
      return true;
    },
    count(key){let c=0;for(const m of grid)if(m===keys[key])c++;return c;},
    snapshot(){return fields().map(pack);},
    validateAndRead(data){
      const refs=fields();
      if(!Array.isArray(data)||(![8,9,refs.length].includes(data.length)))throw Error('format');
      const values=refs.map((f,i)=>i<data.length?unpack(data[i],f):new Uint8Array(N).fill(i===8?AIR:0));
      if(values[9].some(v=>v>127))throw Error('exposure');
      if(values[8].some(v=>v>AIR))throw Error('oxygen');
      if(values[0].some(m=>!allowed(m)||[HEAT,COOL,SPARK].includes(m)) ||
         values[7].some(m=>!allowed(m)) ||
         values[3].some(v=>!Number.isFinite(v)||Math.abs(v)>100) ||
         values[5].some(v=>!Number.isFinite(v)||Math.abs(v)>1000000) ||
         values[6].some(v=>!Number.isFinite(v)||Math.abs(v)>10000)) throw Error('value');
      return values;
    },
    restore(data){
      const values=this.validateAndRead(data),refs=fields();
      clearWorld();discoveryQueue.clear();
      values.forEach((v,i)=>refs[i].set(v));
      stormQ=0;stormCount=0;boxTick=BOX_REBUILD; markChargeDirty();markRenderFull();
    }
  })});
})();
