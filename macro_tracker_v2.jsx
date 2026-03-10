import { useState, useRef, useCallback, useEffect } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const GOALS = { cal:1550, protein:120, carbs:150, fat:50, water:80 };
const STORES = ["Trader Joe's","Japanese Mart","Regular Grocery","Other"];
const MEAL_TYPES = ["Breakfast","Pre-gym","Lunch","Snack","Dinner","Treat"];
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DEFAULT_ACTIVITIES = [
  {id:"orangetheory",label:"Orangetheory",icon:"🔥",color:"#e55a2b"},
  {id:"yoga",label:"Yoga",icon:"🧘",color:"#8b5cf6"},
  {id:"walk",label:"Walk",icon:"🌿",color:"#22c55e"},
  {id:"rest",label:"Rest Day",icon:"💤",color:"#64748b"},
];

// ─── THEME ────────────────────────────────────────────────────────────────────
const C = {
  bg:"#0d1a0f",surface:"#111e12",card:"#162718",border:"#1f3821",
  borderHi:"#2d5230",green:"#4ade80",greenDim:"#22c55e",greenMuted:"#166534",
  greenGlow:"rgba(74,222,128,0.12)",text:"#e8f5e9",textMuted:"#7aad82",
  textDim:"#3d6642",amber:"#fbbf24",red:"#f87171",blue:"#60a5fa",
  purple:"#a78bfa",orange:"#fb923c",
};
const F = {display:"'Cormorant Garamond', serif",body:"'DM Sans', sans-serif"};

// ─── STATIC STYLE OBJECTS (defined outside component so they never change reference) ──
const INP = {background:C.surface,border:`1.5px solid ${C.border}`,borderRadius:10,padding:"10px 14px",fontSize:13,fontFamily:F.body,color:C.text,outline:"none",width:"100%",boxSizing:"border-box"};
const INP_SM = {...INP,fontSize:12,padding:"8px 12px"};
const BTN = (bg=C.greenMuted,color="#fff") => ({background:bg,color,border:"none",borderRadius:10,padding:"11px 18px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:F.body,transition:"all 0.15s"});
const CHIP = (color=C.green) => ({fontSize:10,background:`${color}22`,color,borderRadius:6,padding:"3px 8px",fontWeight:700,letterSpacing:"0.05em",textTransform:"uppercase",display:"inline-block"});
const CARD = (extra={}) => ({background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:16,...extra});

// ─── UTILS ────────────────────────────────────────────────────────────────────
const fmt = n => Math.round(n||0);
const todayStr = () => new Date().toISOString().split("T")[0];
const dateKey = d => d.toISOString().split("T")[0];
const parseDt = s => { const [y,m,d]=s.split("-"); return new Date(+y,+m-1,+d); };
const sumMeals = (meals=[]) => meals.reduce((a,m)=>({cal:a.cal+m.cal,protein:a.protein+m.protein,carbs:a.carbs+m.carbs,fat:a.fat+m.fat}),{cal:0,protein:0,carbs:0,fat:0});
const toTitleCase = s => s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
const lbl = text => <div style={{fontSize:10,color:C.textDim,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.07em",marginBottom:4}}>{text}</div>;

// ─── SEED: TOP MEALS LIBRARY ──────────────────────────────────────────────────
const INIT_TOP_MEALS = [
  {id:"tm1",name:"Sriracha Tuna Seaweed Wraps",cal:220,protein:32,carbs:2,fat:9,tag:"Best ratio",emoji:"🐟",serving:"5oz canned tuna (1 can) → 8 seaweed sheets",ingredients:[{item:"Canned Tuna (5oz)",amount:"1 can / 5oz",cal:150,protein:30},{item:"Kewpie Mayo",amount:"4 tsp",cal:40,protein:0},{item:"Sriracha",amount:"2 tsp",cal:10,protein:0},{item:"Seaweed Snack Sheets",amount:"8 sheets (2 packs)",cal:20,protein:1}]},
  {id:"tm2",name:"Buffalo Chicken Dip Bowl",cal:350,protein:40,carbs:5,fat:12,tag:"Top protein",emoji:"🍗",serving:"1 can canned chicken + 3 tbsp tzatziki",ingredients:[{item:"Canned Chicken",amount:"1 can (5oz)",cal:150,protein:30},{item:"Tzatziki",amount:"3 tbsp",cal:60,protein:4},{item:"Hot Sauce",amount:"1 tsp",cal:5,protein:0},{item:"Spinach",amount:"1 cup",cal:10,protein:1}]},
  {id:"tm3",name:"Shawarma Thighs + Salad Kit",cal:362,protein:32,carbs:14,fat:20,tag:"Fan fave",emoji:"🥗",serving:"5.3oz chicken (⅓ of 1lb pack) + ⅓ salad kit",ingredients:[{item:"Shawarma Chicken Thighs",amount:"5.3oz — exactly ⅓ of the 1lb pack",cal:212,protein:29},{item:"Cranberry Spinach Salad Kit",amount:"⅓ of 9oz bag + ⅓ of dressing packet",cal:150,protein:3}]},
  {id:"tm4",name:"Shawarma Tacos x3",cal:490,protein:38,carbs:36,fat:18,tag:"Post-gym",emoji:"🌮",serving:"6oz chicken (⅜ of 1lb pack) + 3 corn shells",ingredients:[{item:"Shawarma Chicken Thighs",amount:"6oz raw — ⅜ of 1lb pack",cal:240,protein:34},{item:"Corn Tostada Shells",amount:"3 shells",cal:180,protein:3},{item:"Shredded Mozzarella",amount:"2 tbsp total",cal:45,protein:3},{item:"Mango Pineapple Salsa",amount:"3 tsp",cal:15,protein:0}]},
  {id:"tm5",name:"Turkey Burger (full build)",cal:385,protein:29,carbs:32,fat:16,tag:"Filling",emoji:"🍔",serving:"1 patty (4oz / ¼ of pack) + 1 potato bun",ingredients:[{item:"Turkey Burger Patties",amount:"1 patty (4oz) — ¼ of the pack",cal:180,protein:22},{item:"Potato Bread",amount:"2 slices",cal:130,protein:6},{item:"Kewpie Mayo",amount:"1 tsp",cal:40,protein:0},{item:"Shredded Mozzarella",amount:"1 tbsp",cal:22,protein:2}]},
  {id:"tm6",name:"Kung Pao Chicken (1.5 cups)",cal:360,protein:36,carbs:25,fat:15,tag:"Easy",emoji:"🥡",serving:"1.5 cups — ⅜ of the 23oz bag",ingredients:[{item:"Kung Pao Chicken (TJ's frozen)",amount:"1.5 cups (~375g) — ⅜ of bag",cal:360,protein:36}]},
  {id:"tm7",name:"Chicken Sausage Sandwich",cal:385,protein:29,carbs:37,fat:17,tag:"Lunch",emoji:"🥪",serving:"2 sausage links (⅖ of 5-pack) + 2 bread slices",ingredients:[{item:"Spicy Jalapeño Chicken Sausage",amount:"2 links — ⅖ of the 12oz pack",cal:200,protein:22},{item:"Potato Bread",amount:"2 slices",cal:130,protein:6},{item:"Cottage Cheese or Whipped Feta",amount:"2 tbsp as spread",cal:30,protein:3}]},
  {id:"tm8",name:"Fitness Hot Pot",cal:320,protein:24,carbs:22,fat:8,tag:"Cozy",emoji:"🍲",serving:"8 fishballs + 2 cups veg + 2 cups broth",ingredients:[{item:"Fishballs",amount:"8 pieces",cal:120,protein:12},{item:"Bok Choy",amount:"1 cup",cal:20,protein:1},{item:"Mushrooms",amount:"1 cup",cal:25,protein:2},{item:"Chicken Broth",amount:"2 cups",cal:30,protein:4},{item:"Haidilao Tomato Base",amount:"2 tbsp",cal:30,protein:0},{item:"Sundubu Jjigae Base",amount:"1 tbsp",cal:20,protein:1}]},
  {id:"tm9",name:"Chobani Protein Yogurt",cal:160,protein:20,carbs:16,fat:0,tag:"Breakfast",emoji:"🌅",serving:"1 full container (5.3oz)",ingredients:[{item:"Chobani Greek Yogurt",amount:"1 container — the whole thing",cal:160,protein:20}]},
  {id:"tm10",name:"Tomato Feta Soup + Edamame",cal:350,protein:18,carbs:35,fat:8,tag:"Pre-gym",emoji:"🥣",serving:"½ container soup (10oz) + 1 cup edamame",ingredients:[{item:"Tomato Feta Soup (TJ's)",amount:"10oz — exactly half the 20oz container",cal:200,protein:8},{item:"Frozen Edamame",amount:"1 cup shelled",cal:150,protein:17}]},
];

const INIT_GROCERIES = [
  {id:1,name:"Shawarma Chicken Thighs",store:"Trader Joe's",price:6,totalServings:3,servingsLeft:3,unit:"1lb pack",mealsMade:["Shawarma Tacos x3","Shawarma Thighs + Salad Kit","Chicken Tostadas"],favorite:true,purchaseDate:"2026-03-01",notes:"3 servings of 5.3oz each — ⅓ per salad, ⅜ per taco plate"},
  {id:2,name:"Buffalo Chicken Meatballs",store:"Trader Joe's",price:6,totalServings:3,servingsLeft:2,unit:"12oz pack",mealsMade:["Buffalo Meatball Bowl"],favorite:false,purchaseDate:"2026-03-01",notes:"~4 meatballs per serving"},
  {id:3,name:"Blood Orange Mochi",store:"Trader Joe's",price:4,totalServings:6,servingsLeft:2,unit:"6.8oz box (6 pcs)",mealsMade:["Dessert treat"],favorite:true,purchaseDate:"2026-03-01",notes:"80 cal each — limit to 1-2 per night"},
  {id:4,name:"Canned Tuna (5oz)",store:"Trader Joe's",price:2,totalServings:2,servingsLeft:0,unit:"1 can = 2 servings",mealsMade:["Sriracha Tuna Seaweed Wraps"],favorite:true,purchaseDate:"2026-03-01",notes:"Best protein per dollar"},
  {id:5,name:"Cranberry Spinach Salad Kit",store:"Trader Joe's",price:4,totalServings:3,servingsLeft:0,unit:"9oz bag",mealsMade:["Shawarma Thighs + Salad Kit"],favorite:false,purchaseDate:"2026-03-01",notes:"Divide into 3 equal servings"},
  {id:6,name:"Tomato Feta Soup",store:"Trader Joe's",price:4,totalServings:2,servingsLeft:1,unit:"20oz container",mealsMade:["Tomato Feta Soup + Edamame"],favorite:false,purchaseDate:"2026-03-01",notes:"Half container per serving"},
  {id:7,name:"Spicy Jalapeño Chicken Sausage",store:"Trader Joe's",price:5,totalServings:5,servingsLeft:3,unit:"12oz pack (5 links)",mealsMade:["Chicken Sausage Sandwich"],favorite:true,purchaseDate:"2026-03-01",notes:"11g protein per link, 2 links per sandwich"},
  {id:8,name:"Unexpected Cheddar Chicken Sausage",store:"Trader Joe's",price:5,totalServings:5,servingsLeft:5,unit:"12oz pack",mealsMade:["Sandwich","Sauté"],favorite:false,purchaseDate:"2026-03-04",notes:"More flavor than regular"},
  {id:9,name:"Small Curd Cottage Cheese",store:"Trader Joe's",price:5,totalServings:8,servingsLeft:7,unit:"32oz tub",mealsMade:["Sandwich spread"],favorite:false,purchaseDate:"2026-03-04",notes:"2-3 tbsp per sandwich"},
  {id:10,name:"Whipped Feta Spread",store:"Trader Joe's",price:4,totalServings:8,servingsLeft:7,unit:"8oz tub",mealsMade:["Sandwich spread","Salad topping"],favorite:true,purchaseDate:"2026-03-04",notes:"Great mayo swap"},
  {id:11,name:"Kung Pao Chicken",store:"Trader Joe's",price:8,totalServings:4,servingsLeft:4,unit:"23oz bag",mealsMade:["Kung Pao Bowl"],favorite:false,purchaseDate:"2026-03-04",notes:"1.5 cups = ⅜ bag, high sodium"},
  {id:12,name:"Frozen Edamame",store:"Trader Joe's",price:3,totalServings:4,servingsLeft:3,unit:"16oz bag",mealsMade:["Side snack","Soup + Edamame"],favorite:true,purchaseDate:"2026-03-01",notes:"1 cup = 17g protein"},
  {id:13,name:"Sashimi Salmon",store:"Japanese Mart",price:12,totalServings:4,servingsLeft:0,unit:"varies by visit",mealsMade:["Sashimi plate","Salmon nigiri"],favorite:true,purchaseDate:"2026-03-02",notes:"Buy fresh, use same day"},
  {id:14,name:"Turkey Burger Patties",store:"Regular Grocery",price:7,totalServings:4,servingsLeft:2,unit:"4-pack",mealsMade:["Turkey Burger"],favorite:true,purchaseDate:"2026-03-04",notes:"22g protein per 4oz patty"},
];

// Days 1-5 seeded; Mar 6 (today) empty
const SEED_DAYS = {
  "2026-03-01":{closed:true,activity:"orangetheory",water:80,meals:[
    {id:101,type:"Breakfast",name:"Chobani Yogurt",cal:160,protein:20,carbs:16,fat:0,serving:"1 container (5.3oz)",ingredients:"Chobani Yogurt"},
    {id:102,type:"Snack",name:"Chocolate Honeycomb (1 pc)",cal:50,protein:0,carbs:8,fat:2,serving:"1 piece",ingredients:"Chocolate Honeycomb"},
    {id:103,type:"Dinner",name:"Shawarma Tacos x3",cal:490,protein:38,carbs:36,fat:18,serving:"6oz chicken + 3 corn shells + mozz + salsa",ingredients:"Shawarma Thighs, Corn Shells, Mozz, Mango Salsa"},
    {id:104,type:"Dinner",name:"Sushi — Sashimi, Rolls & Onigiri",cal:460,protein:25,carbs:54,fat:15.5,serving:"1 sashimi + 5 salmon avocado rolls + ½ spicy tuna onigiri",ingredients:"Japanese mart"},
    {id:105,type:"Snack",name:"Chocolate Honeycomb (2 pcs) — late night",cal:100,protein:0,carbs:16,fat:4,serving:"2 pieces",ingredients:"Chocolate Honeycomb"},
  ]},
  "2026-03-02":{closed:true,activity:"rest",water:70,meals:[
    {id:201,type:"Breakfast",name:"Chobani Yogurt",cal:160,protein:20,carbs:16,fat:0,serving:"1 container",ingredients:"Chobani Yogurt"},
    {id:202,type:"Lunch",name:"2 Chicken Tostadas",cal:375,protein:27,carbs:25,fat:17,serving:"4oz chicken per tostada, 2 shells",ingredients:"Shawarma Thighs, Corn Shells, Mozz, Mango Salsa"},
    {id:203,type:"Snack",name:"Chocolate Honeycomb + Drizzilicious",cal:170,protein:1,carbs:28,fat:6,serving:"1 honeycomb + 28 pieces Drizzilicious",ingredients:"Chocolate Honeycomb, Drizzilicious"},
    {id:204,type:"Dinner",name:"Spicy Tuna Avocado Onigiri",cal:320,protein:10,carbs:42,fat:12,serving:"1 full onigiri",ingredients:"Japanese mart"},
    {id:205,type:"Dinner",name:"1 Tostada with 6oz Chicken",cal:405,protein:38,carbs:17,fat:16,serving:"6oz chicken, 1 corn shell, mozz, salsa",ingredients:"Shawarma Thighs, Corn Shell, Mozz, Salsa"},
  ]},
  "2026-03-03":{closed:true,activity:"orangetheory",water:90,meals:[
    {id:301,type:"Breakfast",name:"Chobani Yogurt",cal:160,protein:20,carbs:16,fat:0,serving:"1 container",ingredients:"Chobani Yogurt"},
    {id:302,type:"Breakfast",name:"Cheerios + Soy Milk",cal:210,protein:12,carbs:34,fat:5.5,serving:"1 cup cheerios + 1 cup Kikkoman soy milk",ingredients:"Cheerios, Kikkoman Soy Milk"},
    {id:303,type:"Lunch",name:"2 Chicken Tostadas",cal:375,protein:27,carbs:25,fat:17,serving:"4oz chicken per tostada, 2 shells",ingredients:"Shawarma Thighs, Corn Shells, Mozz, Salsa"},
    {id:304,type:"Snack",name:"Chocolate Honeycomb (1 pc)",cal:50,protein:0,carbs:8,fat:2,serving:"1 piece",ingredients:"Chocolate Honeycomb"},
    {id:305,type:"Pre-gym",name:"Chobani Yogurt",cal:160,protein:20,carbs:16,fat:0,serving:"1 container",ingredients:"Chobani Yogurt"},
    {id:306,type:"Dinner",name:"Sriracha Tuna Seaweed Wraps (2 servings)",cal:440,protein:64,carbs:4,fat:18,serving:"10oz tuna (2 cans), 8 seaweed sheets each",ingredients:"Canned Tuna (2 cans), Kewpie Mayo, Sriracha, Seaweed Packs"},
  ]},
  "2026-03-04":{closed:true,activity:"walk",water:75,meals:[
    {id:401,type:"Breakfast",name:"Chobani Yogurt + Cheerios + Soy Milk",cal:370,protein:32,carbs:50,fat:5.5,serving:"1 yogurt + 1 cup cheerios + 1 cup soy milk",ingredients:"Chobani, Cheerios, Kikkoman Soy Milk"},
    {id:402,type:"Lunch",name:"2 Chicken Tostadas",cal:375,protein:27,carbs:25,fat:17,serving:"4oz chicken per tostada, 2 shells",ingredients:"Shawarma Thighs, Corn Shells, Mozz, Salsa"},
    {id:403,type:"Snack",name:"Mochi (1 pc) + Honeycomb (1 pc)",cal:130,protein:1,carbs:25,fat:3.5,serving:"1 blood orange mochi + 1 honeycomb",ingredients:"Blood Orange Mochi, Chocolate Honeycomb"},
    {id:404,type:"Dinner",name:"5 Salmon Nigiri + Tuna Mix + Seaweed",cal:575,protein:46,carbs:52,fat:17,serving:"5 nigiri + 5oz tuna mix + 2 seaweed packs",ingredients:"Japanese mart nigiri, Canned Tuna, Kewpie Mayo, Seaweed"},
    {id:405,type:"Snack",name:"Mochi (2 pcs) + Honeycomb (4 pcs) — late night binge",cal:360,protein:2,carbs:66,fat:11,serving:"2 mochi + 4 honeycomb pieces",ingredients:"Blood Orange Mochi, Chocolate Honeycomb"},
  ]},
  "2026-03-05":{closed:true,activity:"orangetheory",water:88,meals:[
    {id:501,type:"Breakfast",name:"Oikos Yogurt Drink",cal:140,protein:23,carbs:15,fat:0,serving:"1 bottle (140g)",ingredients:"Oikos Yogurt Drink"},
    {id:502,type:"Lunch",name:"Tuna Mix + 2 Seaweed Packs",cal:225,protein:32,carbs:2,fat:9,serving:"1 can tuna + 4 tsp kewpie + 2 tsp sriracha + 8 seaweed sheets",ingredients:"Canned Tuna, Kewpie Mayo, Sriracha, Seaweed Packs"},
    {id:503,type:"Dinner",name:"2 Turkey Burgers (full build)",cal:770,protein:58,carbs:64,fat:32,serving:"2 patties, 2 potato buns, mozz, ketchup, mustard, salsa, spinach",ingredients:"Turkey Patties, Potato Buns, Mozz, Ketchup, Mustard, Mango Salsa, Spinach"},
    {id:504,type:"Snack",name:"Soy Milk + Skinny Pop",cal:165,protein:6,carbs:19,fat:10,serving:"½ cup Kikkoman soy milk + 2 cups Skinny Pop",ingredients:"Kikkoman Soy Milk, Skinny Pop"},
    {id:505,type:"Treat",name:"Soju (½ bottle) + 1.5 Glazed Donuts",cal:720,protein:3,carbs:88,fat:18,serving:"180ml soju (~4 shots) + 1.5 glazed donuts",ingredients:"Soju, Glazed Donuts"},
  ]},
  // Mar 6 = TODAY — empty
};

// ─── PURE COMPONENTS (defined outside App — stable references) ────────────────
const MacroRing = ({value,goal,color,lbl:label}) => {
  const r=28,cx=32,cy=32,sw=5,circ=2*Math.PI*r,pct=Math.min(value/goal,1),over=value>goal;
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
      <svg width={64} height={64}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.border} strokeWidth={sw}/>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={over?C.red:color} strokeWidth={sw}
          strokeDasharray={circ} strokeDashoffset={circ*(1-pct)} strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`} style={{transition:"stroke-dashoffset 0.6s cubic-bezier(0.34,1.56,0.64,1)"}}/>
        <text x={cx} y={cy+1} textAnchor="middle" dominantBaseline="middle" fill={over?C.red:C.text} fontSize={10} fontWeight={700} fontFamily={F.body}>{fmt(value)}</text>
      </svg>
      <span style={{fontSize:10,color:C.textMuted,textTransform:"uppercase",letterSpacing:"0.08em"}}>{label}</span>
      <span style={{fontSize:9,color:C.textDim}}>/{goal}</span>
    </div>
  );
};

const Bar = ({value,goal,color}) => (
  <div style={{height:5,background:C.border,borderRadius:99,overflow:"hidden",flex:1}}>
    <div style={{height:"100%",width:`${Math.min((value/goal)*100,100)}%`,background:value>goal?C.red:color,borderRadius:99,transition:"width 0.5s ease"}}/>
  </div>
);

// AddButton with flash animation
const AddButton = ({onClick}) => {
  const [flash,setFlash] = useState(false);
  const handle = (e) => {
    e.stopPropagation();
    setFlash(true);
    setTimeout(()=>setFlash(false),600);
    onClick();
  };
  return (
    <button onClick={handle} style={{padding:0,width:36,height:36,fontSize:18,borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,cursor:"pointer",border:"none",transition:"all 0.15s",background:flash?"#4ade80":C.greenMuted,color:flash?"#0d1a0f":"#fff",transform:flash?"scale(1.25)":"scale(1)",boxShadow:flash?`0 0 16px ${C.green}`:"none"}}>
      {flash?"✓":"+"}
    </button>
  );
};

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,setTab]                       = useState("log");
  const [dayLog,setDayLog]                 = useState(SEED_DAYS);
  const [sel,setSel]                       = useState("2026-03-06");
  const [calMonth,setCalMonth]             = useState({y:2026,m:2});
  const [groceries,setGroceries]           = useState(INIT_GROCERIES);
  const [topMeals,setTopMeals]             = useState(INIT_TOP_MEALS);
  const [shoppingList,setShoppingList]     = useState([]);
  const [activities,setActivities]         = useState(DEFAULT_ACTIVITIES);
  const [expandMeal,setExpandMeal]         = useState(null);
  const [editingMeal,setEditingMeal]       = useState(null);
  const [expandGrocery,setExpandGrocery]   = useState(null);
  const [editingGrocery,setEditingGrocery] = useState(null);
  const [expandTopMeal,setExpandTopMeal]   = useState(null);
  const [editingTopMeal,setEditingTopMeal] = useState(null); // {id, fields}
  const [showAddMeal,setShowAddMeal]       = useState(false);
  const [mealLogMode,setMealLogMode]       = useState("ai"); // "ai" | "recent" | "manual"
  const [showAddGrocery,setShowAddGrocery] = useState(false);
  const [showShoppingList,setShowShoppingList] = useState(false);
  const [showReceipt,setShowReceipt]       = useState(false);
  const [showAddActivity,setShowAddActivity] = useState(false);
  const [gFilter,setGFilter]               = useState("all");
  const [receiptItems,setReceiptItems]     = useState([]);
  const [receiptLoading,setReceiptLoading] = useState(false);
  const [receiptStore,setReceiptStore]     = useState("Trader Joe's");
  const [receiptDate,setReceiptDate]       = useState(todayStr());

  // Grocery form
  const [newG,setNewG] = useState({name:"",store:"Trader Joe's",price:"",totalServings:"",unit:"",mealsMade:"",notes:"",purchaseDate:todayStr()});
  // Activity form
  const [newAct,setNewAct] = useState({label:"",icon:"⚡",color:"#60a5fa"});
  // AI meal logger
  const [aiPrompt,setAiPrompt]     = useState("");
  const [aiMealType,setAiMealType] = useState("Dinner");
  const [aiLoading,setAiLoading]   = useState(false);
  const [aiResult,setAiResult]     = useState(null);
  const [aiError,setAiError]       = useState("");
  // Recent meal quick-log (when mode = "recent")
  const [recentSelected,setRecentSelected] = useState(null); // a top-meal id for editing before log
  const [recentEdits,setRecentEdits]       = useState(null); // overrides for that meal
  // New top meal form
  const [showAddTopMeal,setShowAddTopMeal] = useState(false);
  const [newTopMeal,setNewTopMeal]         = useState({name:"",cal:"",protein:"",carbs:"",fat:"",serving:"",tag:"",emoji:"🍽️"});

  const fileRef = useRef();

  // ── DERIVED ────────────────────────────────────────────────────────────────
  const day     = dayLog[sel] || {closed:false,activity:null,water:0,meals:[]};
  const T       = sumMeals(day.meals);
  const rem     = {cal:GOALS.cal-T.cal, protein:GOALS.protein-T.protein};
  const actInfo = activities.find(a=>a.id===day.activity);
  const typeColor = {Breakfast:C.amber,"Pre-gym":C.greenDim,Lunch:C.blue,Snack:C.purple,Dinner:C.red,Treat:C.orange};

  const streak = (() => {
    let s=0, d=new Date(sel);
    while(true){
      const k=dateKey(d), e=dayLog[k];
      if(!e||!e.closed) break;
      if(sumMeals(e.meals).protein<80) break;
      s++; d.setDate(d.getDate()-1);
    }
    return s;
  })();

  // ── MUTATIONS ──────────────────────────────────────────────────────────────
  const upDay = useCallback(patch => setDayLog(p=>({...p,[sel]:{...(p[sel]||{closed:false,activity:null,water:0,meals:[]}), ...patch}})),[sel]);

  const addMealToDay = (mealObj) => {
    const meals=[...(day.meals||[]),{id:Date.now(),...mealObj}];
    upDay({meals});
  };

  const delMeal = id => upDay({meals:day.meals.filter(m=>m.id!==id)});

  const saveMealEdit = () => {
    if(!editingMeal) return;
    const f=editingMeal.fields;
    const meals=day.meals.map(m=>m.id===editingMeal.id?{...m,...f,cal:+f.cal||0,protein:+f.protein||0,carbs:+f.carbs||0,fat:+f.fat||0}:m);
    upDay({meals}); setEditingMeal(null);
  };

  // Recent meal: select → optionally edit → log
  const logRecentMeal = (tm) => {
    setRecentSelected(tm.id);
    setRecentEdits({type:aiMealType,name:tm.name,cal:tm.cal,protein:tm.protein,carbs:tm.carbs,fat:tm.fat,serving:tm.serving,ingredients:tm.ingredients.map(i=>i.item).join(", ")});
  };
  const confirmRecentMeal = () => {
    if(!recentEdits) return;
    const f=recentEdits;
    addMealToDay({type:f.type,name:f.name,cal:+f.cal||0,protein:+f.protein||0,carbs:+f.carbs||0,fat:+f.fat||0,serving:f.serving||"",ingredients:f.ingredients||""});
    setRecentSelected(null); setRecentEdits(null); setShowAddMeal(false);
  };

  // Top meals CRUD
  const delTopMeal = id => { setTopMeals(p=>p.filter(m=>m.id!==id)); if(expandTopMeal===id) setExpandTopMeal(null); };
  const saveTopMealEdit = () => {
    if(!editingTopMeal) return;
    const f=editingTopMeal.fields;
    setTopMeals(p=>p.map(m=>m.id===editingTopMeal.id?{...m,...f,cal:+f.cal||0,protein:+f.protein||0,carbs:+f.carbs||0,fat:+f.fat||0}:m));
    setEditingTopMeal(null);
  };
  const addTopMealFn = () => {
    if(!newTopMeal.name) return;
    const id="tm_"+Date.now();
    setTopMeals(p=>[...p,{id,ingredients:[],...newTopMeal,cal:+newTopMeal.cal||0,protein:+newTopMeal.protein||0,carbs:+newTopMeal.carbs||0,fat:+newTopMeal.fat||0}]);
    setNewTopMeal({name:"",cal:"",protein:"",carbs:"",fat:"",serving:"",tag:"",emoji:"🍽️"});
    setShowAddTopMeal(false);
  };

  // Grocery mutations
  const addGroceryFn = () => {
    if(!newG.name) return;
    const sv=+newG.totalServings||1;
    setGroceries(p=>[...p,{...newG,id:Date.now(),price:+newG.price||0,totalServings:sv,servingsLeft:sv,mealsMade:newG.mealsMade?newG.mealsMade.split(",").map(s=>s.trim()).filter(Boolean):[],favorite:false}]);
    setNewG({name:"",store:"Trader Joe's",price:"",totalServings:"",unit:"",mealsMade:"",notes:"",purchaseDate:todayStr()});
    setShowAddGrocery(false);
  };
  const saveGroceryEdit = () => {
    if(!editingGrocery) return;
    setGroceries(p=>p.map(g=>{
      if(g.id!==editingGrocery.id) return g;
      const f=editingGrocery.fields, sv=+f.totalServings||g.totalServings;
      const mealsArr=typeof f.mealsMade==="string"?f.mealsMade.split(",").map(s=>s.trim()).filter(Boolean):f.mealsMade;
      return {...g,...f,price:+f.price||g.price,totalServings:sv,servingsLeft:Math.min(+f.servingsLeft,sv),mealsMade:mealsArr};
    }));
    setEditingGrocery(null);
  };
  const addToShoppingList = item => {
    setShoppingList(p=>p.find(i=>i.id===item.id)?p:[...p,{id:item.id,name:item.name,store:item.store,price:item.price,unit:item.unit,checked:false}]);
    setShowShoppingList(true);
  };

  // AI meal parsing
  const parseAiMeal = async () => {
    if(!aiPrompt.trim()) return;
    setAiLoading(true); setAiError(""); setAiResult(null);
    try {
      const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:600,messages:[{role:"user",content:`You are a nutrition assistant. Estimate macros for this meal and return ONLY a JSON object — no markdown, no backticks.\n\nMeal: "${aiPrompt}"\n\nReturn:\n{"name":"short name","cal":number,"protein":number,"carbs":number,"fat":number,"serving":"serving description","ingredients":"comma list","note":"optional brief note"}\n\nUse USDA values and Trader Joe's label data where applicable.`}]})});
      const data=await res.json();
      const text=data.content.map(c=>c.text||"").join("").replace(/```json|```/g,"").trim();
      setAiResult({...JSON.parse(text),type:aiMealType});
    } catch(e) {
      setAiError("Couldn't parse — try rephrasing, or switch to manual entry.");
    }
    setAiLoading(false);
  };
  const confirmAiMeal = () => {
    if(!aiResult) return;
    addMealToDay({type:aiResult.type,name:aiResult.name,cal:+aiResult.cal||0,protein:+aiResult.protein||0,carbs:+aiResult.carbs||0,fat:+aiResult.fat||0,serving:aiResult.serving||"",ingredients:aiResult.ingredients||""});
    setAiResult(null); setAiPrompt(""); setShowAddMeal(false);
  };

  // Receipt
  const handleReceiptUpload = async e => {
    const file=e.target.files[0]; if(!file) return;
    e.target.value=""; setReceiptLoading(true); setShowReceipt(true);
    const reader=new FileReader();
    reader.onload = async ev => {
      const base64=ev.target.result.split(",")[1];
      try {
        const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:file.type,data:base64}},{type:"text",text:`Parse this grocery receipt. Return ONLY a JSON array, no markdown. Each item: {"name":string,"price":number,"quantity":number}. Title Case names. Food only.`}]}]})});
        const data=await res.json();
        const text=data.content.map(c=>c.text||"").join("").replace(/```json|```/g,"").trim();
        setReceiptItems(JSON.parse(text).map((it,i)=>({...it,id:Date.now()+i,keep:true,name:toTitleCase(it.name||"")})));
      } catch(e) { setReceiptItems([{id:Date.now(),name:"Could not parse — add manually",price:0,quantity:1,keep:false}]); }
      setReceiptLoading(false);
    };
    reader.readAsDataURL(file);
  };
  const updateReceiptItem = useCallback((id,patch)=>setReceiptItems(p=>p.map(it=>it.id===id?{...it,...patch}:it)),[]);
  const confirmReceipt = () => {
    setGroceries(p=>[...p,...receiptItems.filter(i=>i.keep).map(it=>({id:Date.now()+Math.random(),name:it.name,store:receiptStore,price:it.price||0,totalServings:1,servingsLeft:1,unit:`x${it.quantity||1}`,mealsMade:[],favorite:false,purchaseDate:receiptDate,notes:""}))]);
    setShowReceipt(false); setReceiptItems([]);
  };

  // Activity
  const addActivityFn = () => {
    if(!newAct.label.trim()) return;
    setActivities(p=>[...p,{id:"c_"+Date.now(),label:newAct.label.trim(),icon:newAct.icon||"⚡",color:newAct.color}]);
    setNewAct({label:"",icon:"⚡",color:"#60a5fa"}); setShowAddActivity(false);
  };

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER — all tabs as plain JSX inside the return, NOT as inner components
  // This is the fix for the text-field focus bug.
  // ══════════════════════════════════════════════════════════════════════════
  const TABS=[["log","📋","Log"],["calendar","📅","Cal"],["meals","🏆","Meals"],["grocery","🛒","Grocery"]];

  // ── Calendar grid ────────────────────────────────────────────────────────
  const {y:cy2,m:cm} = calMonth;
  const calDim=new Date(cy2,cm+1,0).getDate(), calFirst=new Date(cy2,cm,1).getDay();
  const calCells=[...Array(calFirst).fill(null),...Array.from({length:calDim},(_,i)=>i+1)];

  // ── Grocery filtered list ────────────────────────────────────────────────
  const filteredGroceries=groceries.filter(g=>{
    if(gFilter==="favorites") return g.favorite;
    if(gFilter==="low") return g.servingsLeft===0;
    if(!["all","favorites","low"].includes(gFilter)) return g.store===gFilter;
    return true;
  });
  const gSpent=groceries.reduce((s,g)=>s+g.price,0);
  const gLow=groceries.filter(g=>g.servingsLeft===0).length;

  return (
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:F.body,color:C.text}}>
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700;800&family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
      <style>{`*{box-sizing:border-box}input[type=number]::-webkit-inner-spin-button{opacity:.3}select option{background:#162718}textarea{font-family:'DM Sans',sans-serif;color:${C.text};background:${C.surface};}`}</style>

      {/* ── HEADER ── */}
      <div style={{background:"linear-gradient(180deg,#071008 0%,#0d1a0f 100%)",borderBottom:`1px solid ${C.border}`,padding:"18px 16px 0",position:"sticky",top:0,zIndex:100}}>
        <div style={{maxWidth:480,margin:"0 auto"}}>
          <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",marginBottom:12}}>
            <h1 style={{fontFamily:F.display,fontSize:26,color:C.text,margin:0,fontWeight:800,letterSpacing:"-0.02em"}}><span style={{color:C.green}}>Macro</span> Tracker</h1>
            <span style={{fontSize:10,color:C.textDim}}>{GOALS.cal} cal · {GOALS.protein}g pro</span>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",borderRadius:"12px 12px 0 0",overflow:"hidden",border:`1px solid ${C.border}`,borderBottom:"none"}}>
            {TABS.map(([key,icon,label])=>(
              <button key={key} onClick={()=>setTab(key)} style={{background:tab===key?C.card:"transparent",color:tab===key?C.green:C.textDim,border:"none",borderRight:`1px solid ${C.border}`,padding:"9px 4px",fontSize:10,fontWeight:tab===key?700:500,cursor:"pointer",fontFamily:F.body,display:"flex",flexDirection:"column",alignItems:"center",gap:2,transition:"all 0.15s"}}>
                <span style={{fontSize:15}}>{icon}</span>{label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{maxWidth:480,margin:"0 auto",padding:"16px 16px 80px"}}>

      {/* ════════════════════════════════════════════════════════════════════
          LOG TAB
      ════════════════════════════════════════════════════════════════════ */}
      {tab==="log" && (
        <div>
          {/* Date header */}
          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:12}}>
            <div>
              <div style={{fontFamily:F.display,fontSize:22,color:C.text,fontWeight:700,lineHeight:1.1}}>
                {parseDt(sel).toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}
              </div>
              <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
                {day.closed&&<span style={CHIP(C.blue)}>✓ Day Closed</span>}
                {actInfo&&<span style={CHIP(actInfo.color)}>{actInfo.icon} {actInfo.label}</span>}
                {streak>1&&<span style={CHIP(C.amber)}>🔥 {streak}-day streak</span>}
              </div>
            </div>
            <button onClick={()=>setTab("calendar")} style={{...BTN(C.card,C.textMuted),padding:"7px 12px",fontSize:11,border:`1px solid ${C.border}`}}>📅</button>
          </div>

          {/* Activities */}
          <div style={{display:"flex",gap:5,marginBottom:12,overflowX:"auto",paddingBottom:2,alignItems:"center"}}>
            {activities.map(a=>(
              <button key={a.id} onClick={()=>!day.closed&&upDay({activity:a.id})} style={{background:day.activity===a.id?`${a.color}30`:C.card,border:`1.5px solid ${day.activity===a.id?a.color:C.border}`,borderRadius:10,color:day.activity===a.id?a.color:C.textDim,padding:"6px 11px",fontSize:11,fontWeight:700,cursor:day.closed?"default":"pointer",whiteSpace:"nowrap",fontFamily:F.body,flexShrink:0}}>
                {a.icon} {a.label}
              </button>
            ))}
            <button onClick={()=>setShowAddActivity(v=>!v)} style={{background:C.surface,border:`1.5px dashed ${C.border}`,borderRadius:10,color:C.textDim,padding:"6px 10px",fontSize:16,cursor:"pointer",flexShrink:0,lineHeight:1}}>＋</button>
          </div>

          {showAddActivity&&(
            <div style={CARD({marginBottom:12,border:`1px solid ${C.borderHi}`})}>
              <div style={{fontFamily:F.display,fontSize:16,color:C.text,fontWeight:700,marginBottom:10}}>Add Activity Type</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 52px 52px",gap:8,marginBottom:10}}>
                <div>
                  {lbl("Name")}
                  <input value={newAct.label} onChange={e=>setNewAct(p=>({...p,label:e.target.value}))} placeholder="e.g. Pilates" style={INP_SM}/>
                </div>
                <div>
                  {lbl("Icon")}
                  <input value={newAct.icon} onChange={e=>setNewAct(p=>({...p,icon:e.target.value}))} style={{...INP_SM,textAlign:"center",fontSize:20,padding:"6px 4px"}}/>
                </div>
                <div>
                  {lbl("Color")}
                  <input type="color" value={newAct.color} onChange={e=>setNewAct(p=>({...p,color:e.target.value}))} style={{...INP_SM,padding:4,cursor:"pointer",height:40}}/>
                </div>
              </div>
              <div style={{display:"flex",gap:8}}>
                <button onClick={addActivityFn} style={{...BTN(),flex:1}}>Add</button>
                <button onClick={()=>setShowAddActivity(false)} style={{...BTN(C.card,C.textMuted),flex:1}}>Cancel</button>
              </div>
            </div>
          )}

          {/* Macro rings */}
          <div style={CARD({marginBottom:12,boxShadow:`0 0 24px ${C.greenGlow}`})}>
            <div style={{display:"flex",justifyContent:"space-around",marginBottom:14}}>
              <MacroRing value={T.cal} goal={GOALS.cal} color={C.amber} lbl="Cal"/>
              <MacroRing value={T.protein} goal={GOALS.protein} color={C.green} lbl="Protein"/>
              <MacroRing value={T.carbs} goal={GOALS.carbs} color={C.blue} lbl="Carbs"/>
              <MacroRing value={T.fat} goal={GOALS.fat} color={C.orange} lbl="Fat"/>
            </div>
            <div style={{background:C.surface,borderRadius:10,padding:"10px 14px",display:"flex",justifyContent:"space-between",marginBottom:14}}>
              {[[rem.cal<0?"+":"",fmt(Math.abs(rem.cal)),"cal",rem.cal<0?"over":"left",rem.cal<0?C.red:C.green],["",rem.protein<=0?"✓":fmt(rem.protein)+"g","protein",rem.protein<=0?"hit!":"needed",rem.protein<=0?C.green:C.amber],["",day.meals?.length||0,"meals","logged",C.blue]].map(([pre,val,l1,l2,color],i)=>(
                <>
                  {i>0&&<div key={"d"+i} style={{width:1,background:C.border}}/>}
                  <div key={l1} style={{textAlign:"center"}}>
                    <div style={{fontSize:20,fontWeight:800,color,fontFamily:F.display}}>{pre}{val}</div>
                    <div style={{fontSize:10,color:C.textDim,textTransform:"uppercase"}}>{l1} {l2}</div>
                  </div>
                </>
              ))}
            </div>
            {/* Water */}
            <div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <span style={{fontSize:11,color:C.textMuted,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em"}}>💧 Water</span>
                <span style={{fontSize:12,color:C.blue,fontWeight:700}}>{day.water||0} / {GOALS.water} oz</span>
              </div>
              <div style={{display:"flex",gap:4,marginBottom:6}}>
                {[8,16,24,32].map(oz=>(
                  <button key={oz} onClick={()=>!day.closed&&upDay({water:Math.min((day.water||0)+oz,200)})} style={{flex:1,background:"#1a2f4a",color:C.blue,border:`1px solid #2a4a6a`,borderRadius:8,padding:"7px 0",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:F.body}}>+{oz}oz</button>
                ))}
                <button onClick={()=>!day.closed&&upDay({water:0})} style={{background:C.card,color:C.textDim,border:`1px solid ${C.border}`,borderRadius:8,padding:"7px 8px",fontSize:11,cursor:"pointer",fontFamily:F.body}}>↺</button>
              </div>
              <Bar value={day.water||0} goal={GOALS.water} color={C.blue}/>
            </div>
          </div>

          {rem.protein>20&&!day.closed&&(
            <div style={{background:"#0a2010",border:`1px solid ${C.greenMuted}`,borderRadius:12,padding:"10px 14px",marginBottom:12,display:"flex",gap:10,alignItems:"center"}}>
              <span style={{fontSize:18}}>💪</span>
              <span style={{fontSize:12,color:C.green}}>Need <b>{fmt(rem.protein)}g more protein</b> — tuna wraps or shawarma thighs are your fastest options</span>
            </div>
          )}

          {/* Meals logged */}
          <div style={CARD({marginBottom:12})}>
            <div style={{fontFamily:F.display,fontSize:18,color:C.text,fontWeight:700,marginBottom:12}}>Meals Logged</div>
            {(!day.meals||day.meals.length===0)&&<div style={{textAlign:"center",padding:"20px 0",color:C.textDim,fontSize:13}}>No meals yet — log your first 🍽️</div>}
            {(day.meals||[]).map((meal,i)=>{
              const isExp=expandMeal===meal.id, isEdit=editingMeal?.id===meal.id;
              return (
                <div key={meal.id} style={{borderBottom:i<day.meals.length-1?`1px solid ${C.border}`:"none",padding:"10px 0"}}>
                  <div style={{display:"flex",gap:10,alignItems:"flex-start"}}>
                    <div style={{width:4,borderRadius:99,alignSelf:"stretch",background:typeColor[meal.type]||C.textDim,flexShrink:0,minHeight:36}}/>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                        <div style={{flex:1,minWidth:0,cursor:"pointer"}} onClick={()=>!isEdit&&setExpandMeal(isExp?null:meal.id)}>
                          <div style={{fontSize:10,color:typeColor[meal.type],fontWeight:700,textTransform:"uppercase",letterSpacing:"0.05em"}}>{meal.type}</div>
                          <div style={{fontSize:13,fontWeight:600,color:C.text}}>{meal.name} <span style={{fontSize:10,color:C.textDim}}>{isExp?"▴":"▾"}</span></div>
                        </div>
                        <div style={{textAlign:"right",flexShrink:0,marginLeft:8}}>
                          <div style={{fontSize:14,fontWeight:800,color:C.green}}>{meal.cal} cal</div>
                          <div style={{fontSize:10,color:C.textDim}}>{meal.protein}g pro</div>
                        </div>
                        {!day.closed&&(
                          <div style={{display:"flex",gap:4,marginLeft:6,flexShrink:0}}>
                            <button onClick={()=>{setEditingMeal({id:meal.id,fields:{type:meal.type,name:meal.name,cal:""+meal.cal,protein:""+meal.protein,carbs:""+meal.carbs,fat:""+meal.fat,serving:meal.serving||"",ingredients:meal.ingredients||""}});setExpandMeal(meal.id);}} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,color:C.textMuted,cursor:"pointer",fontSize:12,padding:"3px 7px",fontFamily:F.body}}>✏️</button>
                            <button onClick={()=>delMeal(meal.id)} style={{background:"none",border:"none",color:C.textDim,cursor:"pointer",fontSize:18,padding:"0 3px"}}>×</button>
                          </div>
                        )}
                      </div>
                      {isExp&&(
                        <div style={{background:C.surface,borderRadius:10,padding:10,marginTop:8}}>
                          {isEdit?(
                            <div style={{display:"grid",gap:8}}>
                              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                                <div>{lbl("Meal Type")}<select value={editingMeal.fields.type} onChange={e=>setEditingMeal(p=>({...p,fields:{...p.fields,type:e.target.value}}))} style={INP_SM}>{MEAL_TYPES.map(t=><option key={t}>{t}</option>)}</select></div>
                                <div>{lbl("Meal Name")}<input value={editingMeal.fields.name} onChange={e=>setEditingMeal(p=>({...p,fields:{...p.fields,name:e.target.value}}))} style={INP_SM}/></div>
                              </div>
                              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:6}}>
                                {[["Calories","cal"],["Protein g","protein"],["Carbs g","carbs"],["Fat g","fat"]].map(([l,k])=>(
                                  <div key={k}>{lbl(l)}<input type="number" value={editingMeal.fields[k]} onChange={e=>setEditingMeal(p=>({...p,fields:{...p.fields,[k]:e.target.value}}))} style={INP_SM}/></div>
                                ))}
                              </div>
                              <div>{lbl("Serving Size")}<input value={editingMeal.fields.serving} onChange={e=>setEditingMeal(p=>({...p,fields:{...p.fields,serving:e.target.value}}))} style={INP_SM}/></div>
                              <div>{lbl("Ingredients")}<input value={editingMeal.fields.ingredients} onChange={e=>setEditingMeal(p=>({...p,fields:{...p.fields,ingredients:e.target.value}}))} style={INP_SM}/></div>
                              <div style={{display:"flex",gap:7}}>
                                <button onClick={saveMealEdit} style={{...BTN(),flex:1,padding:"8px 0",fontSize:12}}>Save</button>
                                <button onClick={()=>setEditingMeal(null)} style={{...BTN(C.card,C.textMuted),flex:1,padding:"8px 0",fontSize:12}}>Cancel</button>
                              </div>
                            </div>
                          ):(
                            <>
                              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:5,marginBottom:8}}>
                                {[["Protein",meal.protein+"g",C.green],["Carbs",meal.carbs+"g",C.blue],["Fat",meal.fat+"g",C.orange]].map(([l,v,c])=>(
                                  <div key={l} style={{textAlign:"center",background:C.card,borderRadius:8,padding:"6px 0"}}>
                                    <div style={{fontSize:14,fontWeight:800,color:c}}>{v}</div>
                                    <div style={{fontSize:9,color:C.textDim,textTransform:"uppercase"}}>{l}</div>
                                  </div>
                                ))}
                              </div>
                              {meal.serving&&<div style={{fontSize:11,color:C.textMuted,marginBottom:4}}>🥄 <b style={{color:C.text}}>Serving:</b> {meal.serving}</div>}
                              {meal.ingredients&&<div style={{fontSize:11,color:C.textMuted}}>🛒 <b style={{color:C.text}}>Ingredients:</b> {meal.ingredients}</div>}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add meal button */}
          {!day.closed&&!showAddMeal&&(
            <button onClick={()=>setShowAddMeal(true)} style={{...BTN(),width:"100%",padding:13,fontSize:14,borderRadius:14,marginBottom:10}}>+ Log a Meal</button>
          )}

          {/* Add meal panel */}
          {showAddMeal&&(
            <div style={CARD({marginBottom:12})}>
              <div style={{fontFamily:F.display,fontSize:18,color:C.text,fontWeight:700,marginBottom:8}}>Log a Meal</div>

              {/* Mode switcher */}
              <div style={{display:"flex",gap:0,marginBottom:14,background:C.surface,borderRadius:10,padding:3}}>
                {[["ai","✨ AI Estimate"],["recent","⭐ Recent Meals"],["manual","✏️ Manual"]].map(([mode,mlbl])=>(
                  <button key={mode} onClick={()=>{setMealLogMode(mode);setAiResult(null);setRecentSelected(null);setRecentEdits(null);}} style={{flex:1,background:mealLogMode===mode?C.card:"transparent",color:mealLogMode===mode?C.green:C.textDim,border:"none",borderRadius:8,padding:"7px 4px",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:F.body,transition:"all 0.15s"}}>{mlbl}</button>
                ))}
              </div>

              {/* Meal type selector (shared) */}
              <div style={{marginBottom:10}}>
                {lbl("Meal Type")}
                <select value={aiMealType} onChange={e=>setAiMealType(e.target.value)} style={INP_SM}>{MEAL_TYPES.map(t=><option key={t}>{t}</option>)}</select>
              </div>

              {/* ── AI MODE ── */}
              {mealLogMode==="ai"&&(
                <div>
                  <div>{lbl("Describe your meal")}</div>
                  <textarea value={aiPrompt} onChange={e=>setAiPrompt(e.target.value)} placeholder="e.g. I had TJ's shawarma chicken thighs about 6oz in 3 corn shells with mozz and mango salsa" style={{...INP,fontSize:12,padding:"8px 12px",minHeight:72,resize:"vertical",lineHeight:1.5,marginBottom:8}}/>
                  <button onClick={parseAiMeal} disabled={aiLoading||!aiPrompt.trim()} style={{...BTN(),width:"100%",marginBottom:8,opacity:aiLoading||!aiPrompt.trim()?0.5:1}}>
                    {aiLoading?"🔍 Estimating...":"✨ Estimate Macros with AI"}
                  </button>
                  {aiError&&<div style={{background:"#2d1010",border:`1px solid ${C.red}44`,borderRadius:10,padding:"10px 14px",color:C.red,fontSize:12,marginBottom:8}}>{aiError}</div>}
                  {aiResult&&(
                    <div style={{background:C.surface,borderRadius:12,padding:12,border:`1px solid ${C.borderHi}`,marginBottom:8}}>
                      <div style={{fontSize:12,fontWeight:700,color:C.green,marginBottom:8}}>✅ AI Estimate — edit anything below</div>
                      <div style={{display:"grid",gap:7}}>
                        <div>{lbl("Meal Name")}<input value={aiResult.name} onChange={e=>setAiResult(p=>({...p,name:e.target.value}))} style={INP_SM}/></div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:6}}>
                          {[["Calories","cal"],["Protein g","protein"],["Carbs g","carbs"],["Fat g","fat"]].map(([l,k])=>(
                            <div key={k}>{lbl(l)}<input type="number" value={aiResult[k]} onChange={e=>setAiResult(p=>({...p,[k]:+e.target.value||0}))} style={INP_SM}/></div>
                          ))}
                        </div>
                        <div>{lbl("Serving Size")}<input value={aiResult.serving||""} onChange={e=>setAiResult(p=>({...p,serving:e.target.value}))} style={INP_SM}/></div>
                        <div>{lbl("Ingredients")}<input value={aiResult.ingredients||""} onChange={e=>setAiResult(p=>({...p,ingredients:e.target.value}))} style={INP_SM}/></div>
                      </div>
                      {aiResult.note&&<div style={{marginTop:6,fontSize:11,color:C.textDim,fontStyle:"italic"}}>💡 {aiResult.note}</div>}
                      <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
                        {[[aiResult.cal+" cal",C.amber],[aiResult.protein+"g protein",C.green],[aiResult.carbs+"g carbs",C.blue],[aiResult.fat+"g fat",C.orange]].map(([v,c])=>(
                          <div key={v} style={{background:`${c}18`,border:`1px solid ${c}33`,borderRadius:8,padding:"4px 9px",fontSize:11,color:c,fontWeight:700}}>{v}</div>
                        ))}
                      </div>
                      <div style={{display:"flex",gap:8,marginTop:10}}>
                        <button onClick={confirmAiMeal} style={{...BTN(),flex:2}}>✓ Add to Log</button>
                        <button onClick={()=>{setAiResult(null);}} style={{...BTN(C.card,C.textMuted),flex:1,fontSize:11}}>Re-try</button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── RECENT MEALS MODE ── */}
              {mealLogMode==="recent"&&(
                <div>
                  <div style={{fontSize:11,color:C.textMuted,marginBottom:10}}>Tap a meal to pre-fill it — you can edit before adding.</div>
                  {topMeals.map(tm=>(
                    <div key={tm.id} onClick={()=>logRecentMeal(tm)} style={{background:recentSelected===tm.id?C.surface:C.bg,border:`1.5px solid ${recentSelected===tm.id?C.greenDim:C.border}`,borderRadius:12,padding:"10px 12px",marginBottom:7,cursor:"pointer",transition:"all 0.15s"}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <div>
                          <div style={{fontSize:13,fontWeight:700,color:C.text}}>{tm.emoji||"🍽️"} {tm.name}</div>
                          <div style={{fontSize:11,color:C.textDim,marginTop:2}}>{tm.serving}</div>
                        </div>
                        <div style={{textAlign:"right",flexShrink:0,marginLeft:8}}>
                          <div style={{fontSize:14,fontWeight:800,color:C.green}}>{tm.cal} cal</div>
                          <div style={{fontSize:10,color:C.textDim}}>{tm.protein}g pro</div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {recentEdits&&recentSelected&&(
                    <div style={{background:C.surface,borderRadius:12,padding:12,border:`1px solid ${C.borderHi}`,marginTop:8}}>
                      <div style={{fontSize:12,fontWeight:700,color:C.greenDim,marginBottom:8}}>✏️ Edit before adding</div>
                      <div style={{display:"grid",gap:7}}>
                        <div>{lbl("Meal Name")}<input value={recentEdits.name} onChange={e=>setRecentEdits(p=>({...p,name:e.target.value}))} style={INP_SM}/></div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:6}}>
                          {[["Calories","cal"],["Protein g","protein"],["Carbs g","carbs"],["Fat g","fat"]].map(([l,k])=>(
                            <div key={k}>{lbl(l)}<input type="number" value={recentEdits[k]} onChange={e=>setRecentEdits(p=>({...p,[k]:+e.target.value||0}))} style={INP_SM}/></div>
                          ))}
                        </div>
                        <div>{lbl("Serving Size")}<input value={recentEdits.serving||""} onChange={e=>setRecentEdits(p=>({...p,serving:e.target.value}))} style={INP_SM}/></div>
                      </div>
                      <button onClick={confirmRecentMeal} style={{...BTN(),width:"100%",marginTop:10}}>✓ Add to Log</button>
                    </div>
                  )}
                </div>
              )}

              {/* ── MANUAL MODE ── */}
              {mealLogMode==="manual"&&(
                <div style={{display:"grid",gap:8}}>
                  <div>{lbl("Meal Name")}<input value={aiResult?.name||""} onChange={e=>setAiResult(p=>({...(p||{}),name:e.target.value}))} style={INP_SM} placeholder="e.g. Shawarma Tacos"/></div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:6}}>
                    {[["Calories","cal"],["Protein g","protein"],["Carbs g","carbs"],["Fat g","fat"]].map(([l,k])=>(
                      <div key={k}>{lbl(l)}<input type="number" value={aiResult?.[k]||""} onChange={e=>setAiResult(p=>({...(p||{}),type:aiMealType,[k]:+e.target.value||0}))} style={INP_SM}/></div>
                    ))}
                  </div>
                  <div>{lbl("Serving Size")}<input value={aiResult?.serving||""} onChange={e=>setAiResult(p=>({...(p||{}),serving:e.target.value}))} style={INP_SM} placeholder="e.g. 5.3oz / ⅓ of pack"/></div>
                  <div>{lbl("Ingredients")}<input value={aiResult?.ingredients||""} onChange={e=>setAiResult(p=>({...(p||{}),ingredients:e.target.value}))} style={INP_SM} placeholder="e.g. Chicken, rice, salsa"/></div>
                  <button onClick={()=>{if(!aiResult?.name)return;addMealToDay({type:aiMealType,...aiResult,cal:+aiResult.cal||0,protein:+aiResult.protein||0,carbs:+aiResult.carbs||0,fat:+aiResult.fat||0});setAiResult(null);setShowAddMeal(false);}} style={{...BTN(),width:"100%"}}>+ Add to Log</button>
                </div>
              )}

              <button onClick={()=>{setShowAddMeal(false);setAiResult(null);setAiPrompt("");setAiError("");setRecentSelected(null);setRecentEdits(null);}} style={{...BTN(C.card,C.textDim),width:"100%",fontSize:12,marginTop:8}}>Cancel</button>
            </div>
          )}

          {!day.closed
            ?<button onClick={()=>upDay({closed:true})} style={{...BTN("#0f2d12",C.green),width:"100%",padding:13,border:`1.5px solid ${C.greenMuted}`,borderRadius:14,fontSize:13}}>✓ Mark Day Complete</button>
            :<button onClick={()=>upDay({closed:false})} style={{...BTN(C.card,C.textDim),width:"100%",padding:13,border:`1px solid ${C.border}`,borderRadius:14,fontSize:13}}>↺ Reopen Day</button>
          }
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          CALENDAR TAB
      ════════════════════════════════════════════════════════════════════ */}
      {tab==="calendar" && (
        <div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
            <button onClick={()=>setCalMonth(p=>p.m===0?{y:p.y-1,m:11}:{y:p.y,m:p.m-1})} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,color:C.text,padding:"6px 14px",cursor:"pointer",fontSize:18}}>‹</button>
            <span style={{fontFamily:F.display,fontSize:24,color:C.text,fontWeight:700}}>{MONTH_NAMES[cm]} {cy2}</span>
            <button onClick={()=>setCalMonth(p=>p.m===11?{y:p.y+1,m:0}:{y:p.y,m:p.m+1})} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,color:C.text,padding:"6px 14px",cursor:"pointer",fontSize:18}}>›</button>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:4}}>
            {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=><div key={d} style={{textAlign:"center",fontSize:10,color:C.textDim,fontWeight:700,padding:"4px 0"}}>{d}</div>)}
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:3,marginBottom:20}}>
            {calCells.map((d,i)=>{
              if(!d) return <div key={i}/>;
              const key=`${cy2}-${String(cm+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
              const entry=dayLog[key], isSel=key===sel, isToday=key===todayStr();
              const t=entry?sumMeals(entry.meals):null;
              const aInfo=activities.find(a=>a.id===entry?.activity);
              return (
                <div key={i} onClick={()=>{setSel(key);setTab("log");}} style={{aspectRatio:"1",borderRadius:10,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",cursor:"pointer",background:isSel?C.greenMuted:entry?C.card:"transparent",border:`1.5px solid ${isSel?C.green:isToday?C.greenDim:entry?C.border:"transparent"}`,boxShadow:isSel?`0 0 14px ${C.greenGlow}`:"none",transition:"all 0.15s"}}>
                  <span style={{fontSize:12,fontWeight:isSel?800:600,color:isSel?"#fff":entry?C.text:C.textDim}}>{d}</span>
                  {entry&&<div style={{display:"flex",gap:2,marginTop:1}}>
                    {t&&t.protein>=GOALS.protein&&<div style={{width:4,height:4,borderRadius:"50%",background:C.green}}/>}
                    {t&&t.cal<=GOALS.cal+100&&<div style={{width:4,height:4,borderRadius:"50%",background:C.amber}}/>}
                    {entry.closed&&<div style={{width:4,height:4,borderRadius:"50%",background:C.blue}}/>}
                  </div>}
                  {aInfo&&<span style={{fontSize:8}}>{aInfo.icon}</span>}
                </div>
              );
            })}
          </div>
          <div style={CARD({padding:14})}>
            <div style={{fontSize:11,color:C.textMuted,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:8}}>Legend</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
              {[["🟢","Hit protein (120g+)"],["🟡","Within calorie goal"],["🔵","Day closed"],["Tap date","Open that day's log"]].map(([k,v])=>(
                <div key={k} style={{display:"flex",gap:5,alignItems:"center"}}>
                  <span style={{fontSize:11,color:C.text,fontWeight:600}}>{k}</span>
                  <span style={{fontSize:11,color:C.textDim}}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          TOP MEALS TAB
      ════════════════════════════════════════════════════════════════════ */}
      {tab==="meals" && (
        <div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:4}}>
            <div style={{fontFamily:F.display,fontSize:26,color:C.text,fontWeight:700}}>Top Meals</div>
            <button onClick={()=>setShowAddTopMeal(v=>!v)} style={{...BTN(C.greenMuted),padding:"7px 14px",fontSize:12}}>+ Add Meal</button>
          </div>
          <div style={{fontSize:12,color:C.textMuted,marginBottom:14}}>Your go-to meals · Tap for details · Edit or delete any · + logs to today</div>

          {showAddTopMeal&&(
            <div style={CARD({marginBottom:12,border:`1px solid ${C.borderHi}`})}>
              <div style={{fontFamily:F.display,fontSize:16,color:C.text,fontWeight:700,marginBottom:10}}>Add a Meal to the Library</div>
              <div style={{display:"grid",gap:8}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 52px",gap:8}}>
                  <div>{lbl("Meal Name")}<input value={newTopMeal.name} onChange={e=>setNewTopMeal(p=>({...p,name:e.target.value}))} style={INP_SM} placeholder="e.g. My Tuna Bowl"/></div>
                  <div>{lbl("Icon")}<input value={newTopMeal.emoji} onChange={e=>setNewTopMeal(p=>({...p,emoji:e.target.value}))} style={{...INP_SM,textAlign:"center",fontSize:20,padding:"6px 4px"}}/></div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:6}}>
                  {[["Calories","cal"],["Protein g","protein"],["Carbs g","carbs"],["Fat g","fat"]].map(([l,k])=>(
                    <div key={k}>{lbl(l)}<input type="number" value={newTopMeal[k]} onChange={e=>setNewTopMeal(p=>({...p,[k]:e.target.value}))} style={INP_SM}/></div>
                  ))}
                </div>
                <div>{lbl("Serving Size")}<input value={newTopMeal.serving} onChange={e=>setNewTopMeal(p=>({...p,serving:e.target.value}))} style={INP_SM} placeholder="e.g. 1 can + 8 seaweed sheets"/></div>
                <div>{lbl("Tag")}<input value={newTopMeal.tag} onChange={e=>setNewTopMeal(p=>({...p,tag:e.target.value}))} style={INP_SM} placeholder="e.g. Post-gym"/></div>
              </div>
              <div style={{display:"flex",gap:8,marginTop:10}}>
                <button onClick={addTopMealFn} style={{...BTN(),flex:1}}>Add to Library</button>
                <button onClick={()=>setShowAddTopMeal(false)} style={{...BTN(C.card,C.textMuted),flex:1}}>Cancel</button>
              </div>
            </div>
          )}

          {topMeals.map((meal,i)=>{
            const ratio=meal.cal>0?((meal.protein/meal.cal)*100).toFixed(1):"—";
            const isOpen=expandTopMeal===meal.id, isEdit=editingTopMeal?.id===meal.id;
            return (
              <div key={meal.id} style={CARD({marginBottom:10})}>
                <div style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer"}} onClick={()=>!isEdit&&setExpandTopMeal(isOpen?null:meal.id)}>
                  <div style={{fontSize:22,flexShrink:0}}>{["🥇","🥈","🥉"][i]||meal.emoji||"🍽️"}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                      <div>
                        <div style={{fontSize:14,fontWeight:700,color:C.text,marginBottom:3}}>{meal.name}</div>
                        {meal.tag&&<span style={CHIP(C.green)}>{meal.tag}</span>}
                      </div>
                      <div style={{textAlign:"right",flexShrink:0,marginLeft:8}}>
                        <div style={{fontSize:18,fontWeight:800,color:C.green,fontFamily:F.display}}>{ratio}g</div>
                        <div style={{fontSize:9,color:C.textDim,textTransform:"uppercase"}}>per 100cal</div>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:10,marginTop:8}}>
                      {[["Cal",meal.cal,C.amber],["Pro",meal.protein+"g",C.green],["Carbs",meal.carbs+"g",C.blue],["Fat",meal.fat+"g",C.orange]].map(([l,v,c])=>(
                        <div key={l} style={{textAlign:"center"}}>
                          <div style={{fontSize:12,fontWeight:800,color:c}}>{v}</div>
                          <div style={{fontSize:9,color:C.textDim,textTransform:"uppercase"}}>{l}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <AddButton onClick={()=>addMealToDay({type:"Dinner",name:meal.name,cal:meal.cal,protein:meal.protein,carbs:meal.carbs,fat:meal.fat,serving:meal.serving,ingredients:Array.isArray(meal.ingredients)?meal.ingredients.map(x=>x.item).join(", "):meal.ingredients||""})}/>
                </div>

                {isOpen&&(
                  <div style={{marginTop:12,borderTop:`1px solid ${C.border}`,paddingTop:12}}>
                    {isEdit?(
                      <div style={{display:"grid",gap:8}}>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 52px",gap:8}}>
                          <div>{lbl("Meal Name")}<input value={editingTopMeal.fields.name} onChange={e=>setEditingTopMeal(p=>({...p,fields:{...p.fields,name:e.target.value}}))} style={INP_SM}/></div>
                          <div>{lbl("Icon")}<input value={editingTopMeal.fields.emoji||"🍽️"} onChange={e=>setEditingTopMeal(p=>({...p,fields:{...p.fields,emoji:e.target.value}}))} style={{...INP_SM,textAlign:"center",fontSize:20,padding:"6px 4px"}}/></div>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:6}}>
                          {[["Calories","cal"],["Protein g","protein"],["Carbs g","carbs"],["Fat g","fat"]].map(([l,k])=>(
                            <div key={k}>{lbl(l)}<input type="number" value={editingTopMeal.fields[k]} onChange={e=>setEditingTopMeal(p=>({...p,fields:{...p.fields,[k]:e.target.value}}))} style={INP_SM}/></div>
                          ))}
                        </div>
                        <div>{lbl("Serving Size")}<input value={editingTopMeal.fields.serving||""} onChange={e=>setEditingTopMeal(p=>({...p,fields:{...p.fields,serving:e.target.value}}))} style={INP_SM}/></div>
                        <div>{lbl("Tag")}<input value={editingTopMeal.fields.tag||""} onChange={e=>setEditingTopMeal(p=>({...p,fields:{...p.fields,tag:e.target.value}}))} style={INP_SM}/></div>
                        <div style={{display:"flex",gap:7}}>
                          <button onClick={saveTopMealEdit} style={{...BTN(),flex:1,padding:"8px 0",fontSize:12}}>Save</button>
                          <button onClick={()=>setEditingTopMeal(null)} style={{...BTN(C.card,C.textMuted),flex:1,padding:"8px 0",fontSize:12}}>Cancel</button>
                        </div>
                      </div>
                    ):(
                      <>
                        {meal.serving&&(
                          <div style={{background:C.surface,borderRadius:10,padding:"8px 12px",marginBottom:10}}>
                            <span style={{fontSize:11,color:C.textMuted}}>🥄 <b style={{color:C.text}}>Serving: </b></span>
                            <span style={{fontSize:11,color:C.green,fontWeight:600}}>{meal.serving}</span>
                          </div>
                        )}
                        {Array.isArray(meal.ingredients)&&meal.ingredients.length>0&&(
                          <>
                            <div style={{fontSize:11,color:C.textDim,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:8,fontWeight:700}}>Ingredient Breakdown</div>
                            {meal.ingredients.map((ing,j)=>(
                              <div key={j} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:C.surface,borderRadius:8,padding:"9px 12px",marginBottom:5}}>
                                <div>
                                  <div style={{fontSize:12,fontWeight:600,color:C.text}}>{ing.item}</div>
                                  <div style={{fontSize:11,color:C.textDim}}>{ing.amount}</div>
                                </div>
                                <div style={{textAlign:"right"}}>
                                  <div style={{fontSize:12,fontWeight:700,color:C.amber}}>{ing.cal} cal</div>
                                  <div style={{fontSize:10,color:C.green}}>{ing.protein}g pro</div>
                                </div>
                              </div>
                            ))}
                          </>
                        )}
                        <div style={{display:"flex",gap:6,marginTop:10}}>
                          <button onClick={()=>setEditingTopMeal({id:meal.id,fields:{name:meal.name,emoji:meal.emoji||"🍽️",cal:""+meal.cal,protein:""+meal.protein,carbs:""+meal.carbs,fat:""+meal.fat,serving:meal.serving||"",tag:meal.tag||""}})} style={{...BTN(C.surface,C.blue),flex:1,padding:"8px 0",fontSize:11,border:`1px solid ${C.border}`}}>✏️ Edit</button>
                          <button onClick={()=>delTopMeal(meal.id)} style={{...BTN("#2d0f0f",C.red),flex:1,padding:"8px 0",fontSize:11,border:`1px solid ${C.red}33`}}>🗑 Delete</button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          GROCERY TAB
      ════════════════════════════════════════════════════════════════════ */}
      {tab==="grocery" && (
        <div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:14}}>
            {[["Items",groceries.length,C.green],["Spent","$"+fmt(gSpent),C.amber],["Out of Stock",gLow,C.red]].map(([l,v,c])=>(
              <div key={l} style={CARD({textAlign:"center",padding:"12px 8px"})}>
                <div style={{fontSize:22,fontWeight:800,color:c,fontFamily:F.display}}>{v}</div>
                <div style={{fontSize:9,color:C.textDim,textTransform:"uppercase",letterSpacing:"0.05em"}}>{l}</div>
              </div>
            ))}
          </div>

          {shoppingList.length>0&&(
            <button onClick={()=>setShowShoppingList(p=>!p)} style={{...BTN(showShoppingList?"#2d1a1a":"#1a2d1a",showShoppingList?C.red:C.green),width:"100%",marginBottom:10,border:`1px solid ${showShoppingList?C.red+"44":C.greenMuted}`,padding:10,fontSize:12}}>
              🛒 Shopping List ({shoppingList.filter(i=>!i.checked).length} items) {showShoppingList?"▴":"▾"}
            </button>
          )}
          {showShoppingList&&(
            <div style={CARD({marginBottom:12,border:`1px solid ${C.borderHi}`})}>
              <div style={{fontFamily:F.display,fontSize:16,color:C.text,fontWeight:700,marginBottom:10}}>🛒 Shopping List</div>
              {shoppingList.map(item=>(
                <div key={item.id} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",borderBottom:`1px solid ${C.border}`}}>
                  <input type="checkbox" checked={item.checked} onChange={()=>setShoppingList(p=>p.map(i=>i.id===item.id?{...i,checked:!i.checked}:i))} style={{accentColor:C.green,width:15,height:15,flexShrink:0}}/>
                  <span style={{flex:1,fontSize:13,color:item.checked?C.textDim:C.text,textDecoration:item.checked?"line-through":"none"}}>{item.name}</span>
                  <span style={{fontSize:10,color:C.textDim}}>{item.store}</span>
                  <span style={{fontSize:12,color:C.amber,fontWeight:700}}>${item.price.toFixed(2)}</span>
                  <button onClick={()=>setShoppingList(p=>p.filter(i=>i.id!==item.id))} style={{background:"none",border:"none",color:C.textDim,cursor:"pointer",fontSize:15}}>×</button>
                </div>
              ))}
              <div style={{display:"flex",gap:8,marginTop:10}}>
                <button onClick={()=>setShoppingList(p=>p.filter(i=>!i.checked))} style={{...BTN(C.surface,C.textMuted),flex:1,padding:"8px 0",fontSize:11,border:`1px solid ${C.border}`}}>Remove Checked</button>
                <button onClick={()=>setShoppingList([])} style={{...BTN("#2d0f0f",C.red),flex:1,padding:"8px 0",fontSize:11}}>Clear All</button>
              </div>
            </div>
          )}

          <div style={{display:"flex",gap:5,marginBottom:12,overflowX:"auto",paddingBottom:2}}>
            {[["all","All"],["favorites","⭐ Saved"],["low","🔴 Low"],["Trader Joe's","TJ's"],["Japanese Mart","JP Mart"],["Regular Grocery","Grocery"],["Other","Other"]].map(([key,glbl])=>(
              <button key={key} onClick={()=>setGFilter(key)} style={{background:gFilter===key?C.greenMuted:C.card,color:gFilter===key?"#fff":C.textMuted,border:`1px solid ${gFilter===key?C.greenMuted:C.border}`,borderRadius:20,padding:"6px 11px",fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",fontFamily:F.body,flexShrink:0}}>{glbl}</button>
            ))}
          </div>

          <div style={{display:"flex",gap:8,marginBottom:12}}>
            <button onClick={()=>fileRef.current?.click()} style={{...BTN("#0f2d12",C.green),flex:1,border:`1px solid ${C.greenMuted}`,padding:11,fontSize:12}}>📸 Scan Receipt</button>
            <button onClick={()=>setShowAddGrocery(v=>!v)} style={{...BTN(),flex:1,padding:11,fontSize:12}}>+ Add Item</button>
            <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleReceiptUpload}/>
          </div>

          {showReceipt&&(
            <div style={CARD({marginBottom:12,border:`1px solid ${C.borderHi}`})}>
              <div style={{fontFamily:F.display,fontSize:18,color:C.text,fontWeight:700,marginBottom:10}}>📸 Receipt Scanner</div>
              {receiptLoading?(
                <div style={{textAlign:"center",padding:"24px 0"}}>
                  <div style={{fontSize:32,marginBottom:8}}>🔍</div>
                  <div style={{color:C.green,fontSize:13,fontWeight:600}}>AI is reading your receipt...</div>
                </div>
              ):(
                <>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
                    <div>{lbl("Store")}<select value={receiptStore} onChange={e=>setReceiptStore(e.target.value)} style={INP}>{STORES.map(s=><option key={s}>{s}</option>)}</select></div>
                    <div>{lbl("Purchase Date")}<input type="date" value={receiptDate} onChange={e=>setReceiptDate(e.target.value)} style={INP}/></div>
                  </div>
                  <div style={{background:C.surface,borderRadius:8,padding:"8px 12px",marginBottom:8,fontSize:11,color:C.textMuted}}>Uncheck items you don't want · Edit names if needed</div>
                  <div style={{display:"flex",flexDirection:"column",gap:5,marginBottom:10}}>
                    {receiptItems.map(item=>(
                      <div key={item.id} style={{display:"flex",alignItems:"center",gap:8,background:item.keep?C.surface:"#2a1010",borderRadius:10,padding:"8px 12px",border:`1px solid ${item.keep?C.border:"#5a2020"}`}}>
                        <input type="checkbox" checked={item.keep} onChange={e=>updateReceiptItem(item.id,{keep:e.target.checked})} style={{accentColor:C.green,width:14,height:14,flexShrink:0}}/>
                        <input value={item.name} onChange={e=>updateReceiptItem(item.id,{name:e.target.value})} style={{...INP,flex:1,padding:"6px 10px",fontSize:12}}/>
                        <span style={{color:C.amber,fontWeight:700,fontSize:12,flexShrink:0}}>${(item.price||0).toFixed(2)}</span>
                        <button onClick={()=>setReceiptItems(p=>p.filter(i=>i.id!==item.id))} style={{background:"none",border:"none",color:C.textDim,cursor:"pointer",fontSize:16,flexShrink:0}}>×</button>
                      </div>
                    ))}
                  </div>
                  <div style={{display:"flex",gap:8}}>
                    <button onClick={confirmReceipt} style={{...BTN(),flex:1}}>Add {receiptItems.filter(i=>i.keep).length} Items ✓</button>
                    <button onClick={()=>{setShowReceipt(false);setReceiptItems([]);}} style={{...BTN(C.card,C.textMuted),flex:1}}>Cancel</button>
                  </div>
                </>
              )}
            </div>
          )}

          {showAddGrocery&&(
            <div style={CARD({marginBottom:12})}>
              <div style={{fontFamily:F.display,fontSize:18,color:C.text,fontWeight:700,marginBottom:12}}>Add Grocery Item</div>
              <div style={{display:"grid",gap:10}}>
                <div>{lbl("Item Name *")}<input value={newG.name} onChange={e=>setNewG(p=>({...p,name:e.target.value}))} style={INP_SM} placeholder="e.g. Shawarma Chicken Thighs"/></div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <div>{lbl("Store")}<select value={newG.store} onChange={e=>setNewG(p=>({...p,store:e.target.value}))} style={INP_SM}>{STORES.map(s=><option key={s}>{s}</option>)}</select></div>
                  <div>{lbl("Purchase Date")}<input type="date" value={newG.purchaseDate} onChange={e=>setNewG(p=>({...p,purchaseDate:e.target.value}))} style={INP_SM}/></div>
                  <div>{lbl("Cost of Item ($)")}<input type="number" value={newG.price} onChange={e=>setNewG(p=>({...p,price:e.target.value}))} style={INP_SM} placeholder="e.g. 6.99"/></div>
                  <div>{lbl("Total Servings")}<input type="number" value={newG.totalServings} onChange={e=>setNewG(p=>({...p,totalServings:e.target.value}))} style={INP_SM} placeholder="e.g. 3"/></div>
                </div>
                <div>{lbl("Package Unit")}<input value={newG.unit} onChange={e=>setNewG(p=>({...p,unit:e.target.value}))} style={INP_SM} placeholder="e.g. 1lb pack, 12oz bag"/></div>
                <div>{lbl("Meals You Can Make (comma separated)")}<input value={newG.mealsMade} onChange={e=>setNewG(p=>({...p,mealsMade:e.target.value}))} style={INP_SM} placeholder="e.g. Shawarma Tacos, Salad"/></div>
                <div>{lbl("Notes")}<input value={newG.notes} onChange={e=>setNewG(p=>({...p,notes:e.target.value}))} style={INP_SM} placeholder="Protein content, tips, etc."/></div>
              </div>
              <div style={{display:"flex",gap:8,marginTop:12}}>
                <button onClick={addGroceryFn} style={{...BTN(),flex:1}}>Add Item</button>
                <button onClick={()=>setShowAddGrocery(false)} style={{...BTN(C.card,C.textMuted),flex:1}}>Cancel</button>
              </div>
            </div>
          )}

          {filteredGroceries.map(item=>{
            const pct=(item.servingsLeft/item.totalServings)*100;
            const isOpen=expandGrocery===item.id, isEdit=editingGrocery?.id===item.id;
            const cpm=item.totalServings>0?(item.price/item.totalServings).toFixed(2):"—";
            const isLow=item.servingsLeft===0;
            return (
              <div key={item.id} style={CARD({marginBottom:8,border:isLow?`1px solid ${C.red}44`:undefined})}>
                <div onClick={()=>!isEdit&&setExpandGrocery(isOpen?null:item.id)} style={{cursor:"pointer"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                    <div style={{flex:1,minWidth:0,paddingRight:8}}>
                      <div style={{display:"flex",gap:5,alignItems:"center",marginBottom:3}}>
                        <span style={{fontSize:13,fontWeight:700,color:C.text}}>{item.name}</span>
                        {item.favorite&&<span style={{fontSize:12}}>⭐</span>}
                        {isLow&&<span style={CHIP(C.red)}>Out</span>}
                      </div>
                      <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                        <span style={CHIP(C.textDim)}>{item.store}</span>
                        <span style={{fontSize:10,color:C.textDim}}>{item.unit} · {item.purchaseDate}</span>
                      </div>
                    </div>
                    <div style={{textAlign:"right",flexShrink:0}}>
                      <div style={{fontSize:15,fontWeight:800,color:C.amber}}>${item.price.toFixed(2)}</div>
                      <div style={{fontSize:10,color:C.textDim}}>${cpm}/meal</div>
                    </div>
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <button onClick={e=>{e.stopPropagation();setGroceries(p=>p.map(g=>g.id===item.id?{...g,servingsLeft:Math.max(0,g.servingsLeft-1)}:g));}} style={{...BTN(isLow?C.card:"#2d1010",isLow?C.textDim:C.red),padding:"4px 10px",fontSize:14,borderRadius:8}}>−</button>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                        <span style={{fontSize:10,color:C.textDim}}>Servings left</span>
                        <span style={{fontSize:11,fontWeight:700,color:isLow?C.red:pct>50?C.green:C.amber}}>{item.servingsLeft}/{item.totalServings}</span>
                      </div>
                      <Bar value={item.servingsLeft} goal={item.totalServings} color={pct>50?C.green:pct>20?C.amber:C.red}/>
                    </div>
                    <button onClick={e=>{e.stopPropagation();setGroceries(p=>p.map(g=>g.id===item.id?{...g,servingsLeft:Math.min(g.totalServings,g.servingsLeft+1)}:g));}} style={{...BTN("#0a2010",C.green),padding:"4px 10px",fontSize:14,borderRadius:8}}>+</button>
                  </div>
                </div>
                {isOpen&&(
                  <div style={{marginTop:12,borderTop:`1px solid ${C.border}`,paddingTop:12}}>
                    {isEdit?(
                      <div style={{display:"grid",gap:10}}>
                        <div>{lbl("Item Name")}<input value={editingGrocery.fields.name} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,name:e.target.value}}))} style={INP_SM}/></div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                          <div>{lbl("Store")}<select value={editingGrocery.fields.store} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,store:e.target.value}}))} style={INP_SM}>{STORES.map(s=><option key={s}>{s}</option>)}</select></div>
                          <div>{lbl("Purchase Date")}<input type="date" value={editingGrocery.fields.purchaseDate} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,purchaseDate:e.target.value}}))} style={INP_SM}/></div>
                          <div>{lbl("Cost of Item ($)")}<input type="number" value={editingGrocery.fields.price} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,price:e.target.value}}))} style={INP_SM}/></div>
                          <div>{lbl("Total Servings")}<input type="number" value={editingGrocery.fields.totalServings} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,totalServings:e.target.value}}))} style={INP_SM}/></div>
                          <div>{lbl("Servings Left")}<input type="number" value={editingGrocery.fields.servingsLeft} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,servingsLeft:e.target.value}}))} style={INP_SM}/></div>
                          <div>{lbl("Package Unit")}<input value={editingGrocery.fields.unit} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,unit:e.target.value}}))} style={INP_SM}/></div>
                        </div>
                        <div>{lbl("Meals You Can Make (comma separated)")}<input value={Array.isArray(editingGrocery.fields.mealsMade)?editingGrocery.fields.mealsMade.join(", "):editingGrocery.fields.mealsMade||""} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,mealsMade:e.target.value}}))} style={INP_SM}/></div>
                        <div>{lbl("Notes")}<input value={editingGrocery.fields.notes||""} onChange={e=>setEditingGrocery(p=>({...p,fields:{...p.fields,notes:e.target.value}}))} style={INP_SM}/></div>
                        <div style={{display:"flex",gap:8}}>
                          <button onClick={saveGroceryEdit} style={{...BTN(),flex:1,padding:"8px 0",fontSize:12}}>Save</button>
                          <button onClick={()=>setEditingGrocery(null)} style={{...BTN(C.card,C.textMuted),flex:1,padding:"8px 0",fontSize:12}}>Cancel</button>
                        </div>
                      </div>
                    ):(
                      <>
                        {item.notes&&<div style={{fontSize:11,color:C.textMuted,marginBottom:8}}>💡 {item.notes}</div>}
                        {item.mealsMade?.length>0&&(
                          <div style={{marginBottom:10}}>
                            <div style={{fontSize:10,color:C.textDim,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:6,fontWeight:700}}>Meals You Can Make</div>
                            <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                              {(Array.isArray(item.mealsMade)?item.mealsMade:[item.mealsMade]).map((m,j)=><span key={j} style={CHIP(C.greenDim)}>{m}</span>)}
                            </div>
                          </div>
                        )}
                        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:isLow?8:0}}>
                          <button onClick={()=>setEditingGrocery({id:item.id,fields:{name:item.name,store:item.store,price:item.price,totalServings:item.totalServings,servingsLeft:item.servingsLeft,unit:item.unit,purchaseDate:item.purchaseDate,notes:item.notes||"",mealsMade:item.mealsMade||[]}})} style={{...BTN(C.surface,C.blue),flex:1,padding:"8px 0",fontSize:11,border:`1px solid ${C.border}`,minWidth:60}}>✏️ Edit</button>
                          <button onClick={()=>setGroceries(p=>p.map(g=>g.id===item.id?{...g,favorite:!g.favorite}:g))} style={{...BTN(C.surface,item.favorite?C.amber:C.textDim),flex:1,padding:"8px 0",fontSize:11,border:`1px solid ${C.border}`,minWidth:60}}>{item.favorite?"⭐":"☆ Save"}</button>
                          <button onClick={()=>setGroceries(p=>p.filter(g=>g.id!==item.id))} style={{...BTN("#2d0f0f",C.red),flex:1,padding:"8px 0",fontSize:11,border:`1px solid ${C.red}33`,minWidth:60}}>🗑</button>
                        </div>
                        {isLow&&<button onClick={()=>addToShoppingList(item)} style={{...BTN("#1a2d1a",C.green),width:"100%",padding:"9px 0",fontSize:12,border:`1px solid ${C.greenMuted}`}}>🛒 Add to Shopping List</button>}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      </div>{/* end content */}
    </div>
  );
}
