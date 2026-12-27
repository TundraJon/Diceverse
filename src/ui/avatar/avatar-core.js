// Diceverse avatar core — Stage 8 slim extraction (2026-12-26).
// Parameterized renderer + validation + DV1 codec. No DOM, no ids, no PNG.
// Art extracted verbatim from lab space emoji-svg-avatar-stage-1; do not redraw here.
export const SKIN_TONES=["#f7d56a","#f6d3b9","#e4b58f","#c4885a","#8f5a3a","#5b3a29"];
export const HAIR_COLORS={black:"#26221f",brown:"#6b4423",blond:"#e8c872",red:"#b5522a",grey:"#9aa0a6",white:"#f5f5f2"};
export const FAVORITES={blue:"#3b82f6",green:"#22a55b",red:"#e5484d",amber:"#f59e0b",purple:"#a855f7",cyan:"#06b6d4",pink:"#ec4899",white:"#e5e7eb"};
export const HAIR_LABELS={bald:"Bald",crew:"Crew",short:"Short",wavy:"Wavy",long:"Long","curl-s":"Curl (S)","curl-m":"Curl (M)","curl-l":"Curl (L)",curl:"Curl",tuft:"Tuft",bun:"Bun","space-buns":"Space Buns"};
export const BEARD_ORDER=["none","full","long","walrus","handlebar","goatee"];
export const BEARD_LABELS={none:"None",full:"Full",long:"Long",walrus:"Walrus",handlebar:"Handlebar",goatee:"Goatee"};
const HAIR_METRICS={top:31,hw:55};
export function hairOptions(age,style){
  if(age==="adult"){const l=["bald","crew","short","wavy","long","curl-s","curl-m","curl-l"];
    l.push(...(style==="male"?["tuft"]:["bun","space-buns"]));return l;}
  const l=["bald","crew","short","wavy","long","curl"];
  if(style==="female")l.push("space-buns");return l;
}
function hairForAge(hair,age,style){
  if(hairOptions(age,style).includes(hair))return hair;
  if(age==="child"&&["curl-s","curl-m","curl-l"].includes(hair))return "curl";
  if(age==="adult"&&hair==="curl")return "curl-m";
  return "crew";
}
// Normalize any input into a storable player/avatar object. Invalid age/style
// -> unchosen (none/none, all-blue person). Legacy beard "moustache" -> "walrus".
// takenFavorites: iterable of Favorite values taken by other players ("none"
// and invalid entries are ignored -- unchosen seats consume no Favorite).
// Unchosen always has favorite "none". An explicit "none" is also preserved
// on a chosen-age/style draft (picker editing before a Favorite is picked;
// displays black, consumes nothing). Any other invalid or taken favorite
// on a chosen avatar falls back to the first untaken Favorite.
export function cleanAvatar(input={},takenFavorites=[]){
  const taken=new Set([...(takenFavorites||[])].filter(f=>FAVORITES[f]));
  let age=["adult","child"].includes(input.age)?input.age:"none";
  let style=["male","female"].includes(input.style)?input.style:
    (["male","female"].includes(input.gender)?input.gender:"none");
  if(age==="none"||style==="none"){age="none";style="none";}
  const tone=Number.isInteger(input.tone)&&input.tone>=0&&input.tone<=5?input.tone:0;
  let hair=age==="none"?"bald":(hairOptions(age,style).includes(input.hair)?input.hair:"bald");
  const hairColor=HAIR_COLORS[input.hairColor]?input.hairColor:"brown";
  let beard=input.beard==="moustache"?"walrus":input.beard;
  if(!(age==="adult"&&style==="male")||!BEARD_ORDER.includes(beard))beard="none";
  let favorite=age==="none"||input.favorite==="none"?"none":
    (FAVORITES[input.favorite]?input.favorite:null);
  if(favorite!=="none"&&(!favorite||taken.has(favorite)))
    favorite=Object.keys(FAVORITES).find(f=>!taken.has(f))||"none";
  const name=typeof input.name==="string"?Array.from(input.name.trim()).slice(0,12).join(""):"";
  return {name,age,style,tone,hair,hairColor,beard,favorite};
}
// Age switch keeps what it can (Curl maps, Crew fallback, beard drops).
export function withAge(player,age,takenFavorites){
  const p=cleanAvatar(player,takenFavorites);
  if(!["adult","child"].includes(age)||p.age==="none")return cleanAvatar({...p,age},takenFavorites);
  return cleanAvatar({...p,age,hair:hairForAge(p.hair,age,p.style),beard:"none"},takenFavorites);
}
// Gender switch keeps what it can; Tuft/Bun/Space Buns/beard drop when invalid.
export function withGender(player,style,takenFavorites){
  const p=cleanAvatar(player,takenFavorites);
  if(!["male","female"].includes(style))return p;
  const hair=hairOptions(p.age==="none"?"adult":p.age,style).includes(p.hair)?p.hair:"bald";
  return cleanAvatar({...p,style,age:p.age==="none"?"adult":p.age,hair,
    beard:style==="female"?"none":p.beard},takenFavorites);
}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);
  let r=(n>>16)&255,g=(n>>8)&255,b=n&255;const t=amt<0?0:255,p=Math.abs(amt);
  r=Math.round(r+(t-r)*p);g=Math.round(g+(t-g)*p);b=Math.round(b+(t-b)*p);
  return "#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);}
function lum(hex){const n=parseInt(hex.slice(1),16);
  return (0.299*((n>>16)&255)+0.587*((n>>8)&255)+0.114*(n&255))/255;}
function num(v){return Math.round(v*10)/10;}
function smoothClosed(pts){let d="M"+num(pts[0][0])+" "+num(pts[0][1]);
  for(let i=0;i<pts.length;i++){const p0=pts[(i-1+pts.length)%pts.length],p1=pts[i],
    p2=pts[(i+1)%pts.length],p3=pts[(i+2)%pts.length];
    d+="C"+num(p1[0]+(p2[0]-p0[0])/6)+" "+num(p1[1]+(p2[1]-p0[1])/6)+
       " "+num(p2[0]-(p3[0]-p1[0])/6)+" "+num(p2[1]-(p3[1]-p1[1])/6)+
       " "+num(p2[0])+" "+num(p2[1]);}
  return d+"Z";}
const BASES={"adult-male": "<path class=\"shirt-fill\" d=\"M4 240 C6 216 16 202 40 193 C64 184 88 179 102 178 L138 178 C152 179 176 184 200 193 C224 202 234 216 236 240 Z\" fill=\"#e5484d\"/>\n          <path class=\"dv-neck skin-shadow\" d=\"M99 132 L99 176 C99 189 141 189 141 176 L141 132 C133 146 107 146 99 132 Z\" fill=\"#d9b84f\"/>\n          <path class=\"shirt-shadow\" d=\"M91 178 C103 194 137 194 149 178 L149 189 C137 203 103 203 91 189 Z\" fill=\"#c23a3f\"/>\n          <g transform=\"translate(120 84) scale(1.06) translate(-120 -84)\">\n          <ellipse class=\"skin-fill\" cx=\"68\" cy=\"112\" rx=\"10\" ry=\"14\" fill=\"#f7d56a\"/>\n          <ellipse class=\"skin-fill\" cx=\"172\" cy=\"112\" rx=\"10\" ry=\"14\" fill=\"#f7d56a\"/>\n          <ellipse class=\"skin-shadow\" cx=\"69\" cy=\"113\" rx=\"4.5\" ry=\"7.5\" fill=\"#d9b84f\"/>\n          <ellipse class=\"skin-shadow\" cx=\"171\" cy=\"113\" rx=\"4.5\" ry=\"7.5\" fill=\"#d9b84f\"/>\n          <path class=\"skin-fill\" d=\"M120 30 C145 30 163 43 168 63 C170 82 170 104 169 122 Q168 130 164 136 L147 163 Q143 170 135 172 L105 172 Q97 170 93 163 L76 136 Q72 130 71 122 C70 104 70 82 72 63 C77 43 95 30 120 30 Z\" fill=\"#f7d56a\"/>\n          <ellipse class=\"bald-shine\" cx=\"93\" cy=\"57\" rx=\"19\" ry=\"10\" fill=\"#ffffff\" opacity=\"0.20\" transform=\"rotate(-24 93 57)\"/>\n          </g>", "adult-female": "<path class=\"shirt-fill\" d=\"M30 240 C32 212 52 194 86 185 C92 183.5 96 182.6 100 182 L120 205 L140 182 C144 182.6 148 183.5 154 185 C188 194 208 212 210 240 Z\" fill=\"#e5484d\"/>\n          <path class=\"dv-neck skin-shadow\" d=\"M104 134 L104 180 L100 182 L120 205 L140 182 L136 180 L136 134 C129 147 111 147 104 134 Z\" fill=\"#d9b84f\"/>\n          <path class=\"shirt-shadow\" d=\"M100 182 L120 205 L140 182 L143 190 L120 214 L97 190 Z\" fill=\"#c23a3f\"/>\n          <g transform=\"translate(120 90) scale(1.08) translate(-120 -90)\">\n          <ellipse class=\"skin-fill\" cx=\"69\" cy=\"112\" rx=\"10\" ry=\"14\" fill=\"#f7d56a\"/>\n          <ellipse class=\"skin-fill\" cx=\"171\" cy=\"112\" rx=\"10\" ry=\"14\" fill=\"#f7d56a\"/>\n          <ellipse class=\"skin-shadow\" cx=\"70\" cy=\"113\" rx=\"4.5\" ry=\"7.5\" fill=\"#d9b84f\"/>\n          <ellipse class=\"skin-shadow\" cx=\"170\" cy=\"113\" rx=\"4.5\" ry=\"7.5\" fill=\"#d9b84f\"/>\n          <path class=\"skin-fill\" d=\"M120 32 C148 32 169 52 172 82 C173 92 172 102 170 112 C167 126 161 140 153 151 C145 160 137 167 128 171.5 Q120 175 112 171.5 C103 167 95 160 87 151 C79 140 73 126 70 112 C68 102 67 92 68 82 C71 52 92 32 120 32 Z\" fill=\"#f7d56a\"/>\n          <ellipse class=\"bald-shine\" cx=\"95\" cy=\"58\" rx=\"18\" ry=\"10\" fill=\"#ffffff\" opacity=\"0.20\" transform=\"rotate(-24 95 58)\"/>\n          </g>", "child-male": "<path class=\"shirt-fill\" d=\"M44 240 C46 212 64 196 94 188 C108 185 132 185 146 188 C176 196 194 212 196 240 Z\" fill=\"#e5484d\"/>\n          <path class=\"dv-neck skin-shadow\" d=\"M103 140 L103 186 C103 196 137 196 137 186 L137 140 C129 154 111 154 103 140 Z\" fill=\"#d9b84f\"/>\n          <path class=\"shirt-shadow\" d=\"M96 186 C107 200 133 200 144 186 L144 195 C133 207 107 207 96 195 Z\" fill=\"#c23a3f\"/>\n          <g transform=\"translate(120 104) scale(0.8333) translate(-120 -104)\">\n          <ellipse class=\"skin-fill\" cx=\"52\" cy=\"112\" rx=\"12\" ry=\"16\" fill=\"#f7d56a\"/>\n          <ellipse class=\"skin-fill\" cx=\"188\" cy=\"112\" rx=\"12\" ry=\"16\" fill=\"#f7d56a\"/>\n          <ellipse class=\"skin-shadow\" cx=\"53\" cy=\"113\" rx=\"6\" ry=\"9\" fill=\"#d9b84f\"/>\n          <ellipse class=\"skin-shadow\" cx=\"187\" cy=\"113\" rx=\"6\" ry=\"9\" fill=\"#d9b84f\"/>\n          <path class=\"skin-fill\" d=\"M120 22 C155 22 182 48 185 84 C187 107 183 128 175 146 Q172 151 168 154 C159 161 151 167 143 171.5 Q137 177 130 177 L110 177 Q103 177 97 171.5 C89 167 81 161 72 154 Q68 151 65 146 C57 128 53 107 55 84 C58 48 85 22 120 22 Z\" fill=\"#f7d56a\"/>\n          <ellipse class=\"bald-shine\" cx=\"88\" cy=\"48\" rx=\"22\" ry=\"11\" fill=\"#ffffff\" opacity=\"0.20\" transform=\"rotate(-24 88 48)\"/>\n          </g>", "child-female": "<path class=\"shirt-fill\" d=\"M50 240 C52 210 68 195 96 188 C98 187.6 100 187.3 102 187 L120 206 L138 187 C140 187.3 142 187.6 144 188 C172 195 188 210 190 240 Z\" fill=\"#e5484d\"/>\n          <path class=\"dv-neck skin-shadow\" d=\"M105 140 L105 185 L102 187 L120 206 L138 187 L135 185 L135 140 C128 153 112 153 105 140 Z\" fill=\"#d9b84f\"/>\n          <path class=\"shirt-shadow\" d=\"M102 187 L120 206 L138 187 L141 195 L120 214 L99 195 Z\" fill=\"#c23a3f\"/>\n          <g transform=\"translate(120 104) scale(0.8871) translate(-120 -104)\">\n          <ellipse class=\"skin-fill\" cx=\"56\" cy=\"112\" rx=\"11\" ry=\"15\" fill=\"#f7d56a\"/>\n          <ellipse class=\"skin-fill\" cx=\"184\" cy=\"112\" rx=\"11\" ry=\"15\" fill=\"#f7d56a\"/>\n          <ellipse class=\"skin-shadow\" cx=\"57\" cy=\"113\" rx=\"5.5\" ry=\"8.5\" fill=\"#d9b84f\"/>\n          <ellipse class=\"skin-shadow\" cx=\"183\" cy=\"113\" rx=\"5.5\" ry=\"8.5\" fill=\"#d9b84f\"/>\n          <path class=\"skin-fill\" d=\"M120 24 C152 24 178 50 181 85 C183 107 178 127 165 145 C155 160 142 170 129 173.5 Q120 177 111 173.5 C98 170 85 160 75 145 C62 127 57 107 59 85 C62 50 88 24 120 24 Z\" fill=\"#f7d56a\"/>\n          <ellipse class=\"bald-shine\" cx=\"90\" cy=\"50\" rx=\"21\" ry=\"11\" fill=\"#ffffff\" opacity=\"0.20\" transform=\"rotate(-24 90 50)\"/>\n          </g>"};
const FACE="<g class=\"dv-brows\" fill=\"none\" stroke=\"#2a1a10\" stroke-width=\"5\" stroke-linecap=\"round\">\n          <path class=\"dv-brow-l\" d=\"M85 87 Q97 80 109 86\"/>\n          <path class=\"dv-brow-r\" d=\"M131 86 Q143 80 155 87\"/>\n        </g>\n        <path class=\"dv-nose\" d=\"M121 111 Q127 120 119 125\" fill=\"none\" stroke=\"#b98a2e\" stroke-width=\"4\" stroke-linecap=\"round\"/>\n        <g class=\"dv-glance\">\n          <g class=\"dv-eyelids-l\" opacity=\"0\" stroke=\"#2a1a10\" stroke-width=\"4.5\" stroke-linecap=\"round\">\n            <line x1=\"99.25\" y1=\"99\" x2=\"109.25\" y2=\"99\"/>\n            <line x1=\"145.25\" y1=\"99\" x2=\"155.25\" y2=\"99\"/>\n          </g>\n          <g class=\"dv-eyelids-r\" opacity=\"0\" stroke=\"#2a1a10\" stroke-width=\"4.5\" stroke-linecap=\"round\">\n            <line x1=\"84.75\" y1=\"99\" x2=\"94.75\" y2=\"99\"/>\n            <line x1=\"130.75\" y1=\"99\" x2=\"140.75\" y2=\"99\"/>\n          </g>\n          <g class=\"dv-blink\" style=\"transform-box:fill-box;transform-origin:center\" fill=\"#2a1a10\">\n            <circle cx=\"97\" cy=\"104\" r=\"6.5\"/>\n            <circle cx=\"143\" cy=\"104\" r=\"6.5\"/>\n          </g>\n        </g>\n        <g class=\"dv-liner\" fill=\"none\" stroke=\"#2a1a10\" stroke-linecap=\"round\" style=\"visibility:hidden\">\n          <path d=\"M103.8 98.6 C101.0 97.7 93.0 97.7 90.4 98.5 C88.8 97.2 87.0 96.3 85.3 96.0\" stroke-width=\"2.2\"/>\n          <path d=\"M136.2 98.6 C139.0 97.7 147.0 97.7 149.6 98.5 C151.2 97.2 153.0 96.3 154.7 96.0\" stroke-width=\"2.2\"/>\n          <g stroke-width=\"1.9\">\n            <path d=\"M86.2 97.8 L82.6 99.7\"/>\n            <path d=\"M84.4 96.9 L81.0 97.7\"/>\n            <path d=\"M153.8 97.8 L157.4 99.7\"/>\n            <path d=\"M155.6 96.9 L159.0 97.7\"/>\n          </g>\n        </g>\n        <g fill=\"none\" stroke=\"#2a1a10\" stroke-width=\"5.5\" stroke-linecap=\"round\">\n          <path class=\"dv-mouth-l\" d=\"M100 136 Q110 144 120 144\"/>\n          <path class=\"dv-mouth-r\" d=\"M120 144 Q130 144 140 136\"/>\n        </g>";
function hairLayers(state){
    var m = HAIR_METRICS;
    var cx = 120, L = cx - m.hw, R = cx + m.hw, top = m.top;
    var color = HAIR_COLORS[state.hairColor];
    var edge = lum(color) < 0.16 ? shade(color, 0.30) : shade(color, -0.26);
    var detail = lum(color) < 0.16 ? shade(color, 0.38) : shade(color, -0.30);
    var fill = 'fill="' + color + '" stroke="' + edge + '" stroke-width="2.5" stroke-linejoin="round"';
    var line = 'fill="none" stroke="' + detail + '" stroke-linecap="round"';
    function cap(o, topOff, sideY, hairCenterY, hairSideY, flat){
      var ty = top - topOff;
      var d = "M" + num(L - o) + " " + sideY +
        "C" + num(L - o) + " " + num(top + 32) + " " + num(cx - m.hw * (flat ? 0.86 : 0.72)) + " " + num(ty + (flat ? 3 : 0)) + " " + cx + " " + num(ty) +
        "C" + num(cx + m.hw * (flat ? 0.86 : 0.72)) + " " + num(ty + (flat ? 3 : 0)) + " " + num(R + o) + " " + num(top + 32) + " " + num(R + o) + " " + sideY +
        "C" + num(R - 6) + " " + num(hairSideY) + " " + num(cx + m.hw * 0.5) + " " + num(hairCenterY + 4) + " " + cx + " " + num(hairCenterY) +
        "C" + num(cx - m.hw * 0.5) + " " + num(hairCenterY + 4) + " " + num(L + 6) + " " + num(hairSideY) + " " + num(L - o) + " " + sideY + "Z";
      return '<path d="' + d + '" ' + fill + '/>';
    }
    var back = "", front = "";
    var skin = SKIN_TONES[state.tone];
    function partLine(x, y, len){
      var d = "M" + num(x) + " " + num(y + 4) +
        "C" + num(x - 1.5) + " " + num(y - len * 0.4) + " " +
              num(x - 3) + " " + num(y - len * 0.75) + " " +
              num(x - 4) + " " + num(y - len);
      return '<path d="' + d + '" fill="none" stroke="' + detail + '" stroke-width="7.5" stroke-linecap="round" opacity="0.22"/>' +
             '<path d="' + d + '" fill="none" stroke="' + skin + '" stroke-width="5" stroke-linecap="round"/>';
    }
    function shortHair(){
      var hy = top + 32;          
      var sideY = 105;             
      var px = cx - m.hw * 0.46;                 
      var o = 4;
      var d = "M" + num(L + 1) + " " + sideY +
        "C" + num(L - o) + " " + num(sideY - 24) + " " + num(L - o + 2) + " " + num(top + 32) + " " + num(cx - m.hw * 0.68) + " " + num(top + 5) +
        "C" + num(cx - m.hw * 0.36) + " " + num(top - 6) + " " + num(cx + m.hw * 0.32) + " " + num(top - 7) + " " + num(cx + m.hw * 0.7) + " " + num(top + 4) +
        "C" + num(R + o - 2) + " " + num(top + 28) + " " + num(R + o) + " " + num(sideY - 26) + " " + num(R - 1) + " " + sideY +
        "C" + num(R - 7) + " " + num(sideY - 12) + " " + num(R - 11) + " " + num(hy + 15) + " " + num(R - 16) + " " + num(hy + 10) +
        "C" + num(cx + m.hw * 0.44) + " " + num(hy + 1) + " " + num(cx + m.hw * 0.06) + " " + num(hy - 3) + " " + num(px + 8) + " " + num(hy - 4) +
        "Q" + num(px) + " " + num(hy - 10) + " " + num(px - 5) + " " + num(hy - 1) +
        "C" + num(px - 13) + " " + num(hy + 5) + " " + num(L + 22) + " " + num(hy + 9) + " " + num(L + 15) + " " + num(hy + 11) +
        "C" + num(L + 8) + " " + num(hy + 19) + " " + num(L + 4) + " " + num(sideY - 13) + " " + num(L + 1) + " " + sideY + "Z";
      var strands =
        '<path d="M' + num(px + 10) + ' ' + num(hy - 13) + 'C' + num(cx + 2) + ' ' + num(hy - 17) + ' ' + num(cx + m.hw * 0.42) + ' ' + num(hy - 11) + ' ' + num(R - 24) + ' ' + num(hy - 1) + '" ' + line + ' stroke-width="3" opacity="0.32"/>' +
        '<path d="M' + num(px + 16) + ' ' + num(hy - 23) + 'C' + num(cx + 8) + ' ' + num(hy - 27) + ' ' + num(cx + m.hw * 0.44) + ' ' + num(hy - 21) + ' ' + num(R - 30) + ' ' + num(hy - 12) + '" ' + line + ' stroke-width="3" opacity="0.26"/>' +
        '<path d="M' + num(px - 6) + ' ' + num(hy - 6) + 'C' + num(px - 16) + ' ' + num(hy - 1) + ' ' + num(L + 20) + ' ' + num(hy + 4) + ' ' + num(L + 13) + ' ' + num(hy + 7) + '" ' + line + ' stroke-width="3" opacity="0.3"/>';
      return '<path d="' + d + '" ' + fill + '/>' + strands + partLine(px + 1, hy - 13, 10);
    }
    function wavyHair(){
      var crown = top - 22;       
      var flickY = 165;            
      function panel(side){
        var ex = side < 0 ? L : R;
        var outer = ex + side * 18;
        var tipX = ex + side * 26;
        var innerX = ex - side * 12;
        var d = "M" + num(ex + side * 6) + " 62" +
          "C" + num(outer + side * 3) + " 90 " + num(outer) + " 120 " + num(outer - side * 2) + " 142" +
          "C" + num(outer - side) + " 152 " + num(tipX - side * 5) + " 158 " + num(tipX) + " " + flickY +
          "Q" + num(ex + side * 5) + " " + num(flickY + 2) + " " + num(ex - side * 7) + " " + num(flickY - 13) +
          "C" + num(innerX) + " 136 " + num(innerX) + " 108 " + num(ex - side * 8) + " 80" +
          "Q" + num(ex - side * 2) + " 62 " + num(ex + side * 6) + " 62Z";
        return '<path d="' + d + '" ' + fill + '/>';
      }
      var d = "M" + num(L - 15) + " 101" +
        "C" + num(L - 23) + " 78 " + num(L - 21) + " 48 " + num(L - 7) + " 31" +
        "C" + num(L + 1) + " 22 " + num(cx - 46) + " " + num(crown + 15) + " " + num(cx - 38) + " " + num(crown + 14) +
        "C" + num(cx - 46) + " " + num(crown + 11) + " " + num(cx - 49) + " " + num(crown + 5) + " " + num(cx - 46) + " " + num(crown) +
        "C" + num(cx - 39) + " " + num(crown + 2) + " " + num(cx - 31) + " " + num(crown + 4) + " " + num(cx - 23) + " " + num(crown + 4) +
        "C" + num(cx - 2) + " " + num(crown - 5) + " " + num(cx + 28) + " " + num(crown - 3) + " " + num(cx + m.hw * 0.8) + " " + num(crown + 15) +
        "C" + num(R + 14) + " " + num(crown + 36) + " " + num(R + 15) + " 78 " + num(R + 9) + " 104" +
        "C" + num(R + 3) + " 90 " + num(R - 4) + " 74 " + num(R - 11) + " 66" +
        "C" + num(cx + 24) + " 52 " + num(cx + 2) + " 53 " + num(cx - 18) + " 60" +
        "C" + num(cx - 38) + " 68 " + num(L + 16) + " 80 " + num(L + 6) + " 92" +
        "C" + num(L - 5) + " 100 " + num(L - 11) + " 102 " + num(L - 15) + " 101Z";
      function groove(path){
        return '<path d="' + path + '" ' + line + ' stroke-width="7" opacity="0.15"/>' +
               '<path d="' + path + '" ' + line + ' stroke-width="3.2" opacity="0.34"/>';
      }
      var grooves =
        groove("M" + num(L + 5) + " 77C" + num(cx - 34) + " 63 " + num(cx - 4) + " 44 " + num(cx + 38) + " 39") +
        groove("M" + num(cx - 26) + " " + num(crown + 19) +
               "C" + num(cx + 2) + " " + num(crown + 9) + " " + num(cx + 36) + " " + num(crown + 13) + " " + num(R - 20) + " 40");
      return {
        back: panel(-1) + panel(1),
        front: '<path d="' + d + '" ' + fill + '/>' + grooves
      };
    }
    function longHair(){
      var bottom = 186;
      var partX = cx + m.hw * 0.52, partY = top + 27;
      function panel(side){
        var ix = function(half){ return cx + side * half; };
        var d = "M" + num(ix(m.hw - 14)) + " 58" +
          "C" + num(ix(m.hw + 8)) + " 56 " + num(ix(m.hw + 14)) + " 66 " + num(ix(m.hw + 15)) + " 92" +
          "L" + num(ix(m.hw + 16)) + " " + num(bottom - 7) +
          "Q" + num(ix(m.hw + 16)) + " " + bottom + " " + num(ix(m.hw + 9)) + " " + bottom +
          "L" + num(ix(25)) + " " + bottom +
          "Q" + num(ix(21)) + " " + bottom + " " + num(ix(21)) + " " + num(bottom - 9) +
          "C" + num(ix(22)) + " 168 " + num(ix(27)) + " 158 " + num(ix(m.hw - 20)) + " 148" +
          "C" + num(ix(m.hw - 13)) + " 132 " + num(ix(m.hw - 13)) + " 104 " + num(ix(m.hw - 14)) + " 58Z";
        var shadeBand = "M" + num(ix(m.hw - 14)) + " 70" +
          "C" + num(ix(m.hw - 13)) + " 104 " + num(ix(m.hw - 13)) + " 132 " + num(ix(m.hw - 20)) + " 148" +
          "C" + num(ix(27)) + " 158 " + num(ix(22)) + " 168 " + num(ix(21)) + " " + num(bottom - 9) +
          "L" + num(ix(21)) + " " + bottom + "L" + num(ix(34)) + " " + bottom +
          "C" + num(ix(36)) + " 162 " + num(ix(m.hw - 4)) + " 148 " + num(ix(m.hw + 1)) + " 128" +
          "C" + num(ix(m.hw + 2)) + " 104 " + num(ix(m.hw + 1)) + " 84 " + num(ix(m.hw - 2)) + " 70Z";
        var strand = '<path d="M' + num(ix(m.hw + 8)) + ' 102L' + num(ix(m.hw + 9)) + ' ' + num(bottom - 14) + '" ' + line + ' stroke-width="3" opacity="0.22"/>';
        return '<path d="' + d + '" ' + fill + '/>' +
          '<path d="' + shadeBand + '" fill="' + detail + '" opacity="0.15"/>' + strand;
      }
      var dome = "M" + num(L - 15) + " 92" +
        "C" + num(L - 16) + " 60 " + num(cx - m.hw * 0.8) + " " + num(top - 3) + " " + num(cx - m.hw * 0.3) + " " + num(top - 9) +
        "C" + num(cx + m.hw * 0.25) + " " + num(top - 11) + " " + num(cx + m.hw * 0.85) + " " + num(top + 2) + " " + num(R + 13) + " " + num(top + 34) +
        "C" + num(R + 15) + " 74 " + num(R + 14) + " 84 " + num(R + 14) + " 92" +
        "C" + num(R + 4) + " 88 " + num(R - 4) + " 80 " + num(partX + 9) + " " + num(partY + 7) +
        "Q" + num(partX) + " " + num(partY + 9) + " " + num(partX - 4) + " " + num(partY + 2) +
        "C" + num(cx + 14) + " " + num(top + 33) + " " + num(cx - m.hw * 0.3) + " " + num(top + 44) + " " + num(L + 14) + " " + num(top + 52) +
        "C" + num(L + 4) + " " + num(top + 58) + " " + num(L - 10) + " 88 " + num(L - 15) + " 92Z";
      var grooves =
        '<path d="M' + num(partX - 12) + ' ' + num(partY - 6) + 'C' + num(cx) + ' ' + num(top + 16) + ' ' + num(cx - m.hw * 0.5) + ' ' + num(top + 26) + ' ' + num(L + 16) + ' ' + num(top + 42) + '" ' + line + ' stroke-width="3" opacity="0.30"/>' +
        '<path d="M' + num(partX - 4) + ' ' + num(partY - 16) + 'C' + num(cx + 8) + ' ' + num(top + 4) + ' ' + num(cx - m.hw * 0.42) + ' ' + num(top + 12) + ' ' + num(L + 22) + ' ' + num(top + 28) + '" ' + line + ' stroke-width="3" opacity="0.24"/>';
      var partD = "M" + num(partX - 1) + " " + num(partY + 4) +
        "C" + num(partX + 1) + " " + num(partY - 2) + " " + num(partX + 4) + " " + num(top + 22) + " " + num(partX + 6) + " " + num(top + 19);
      var part = '<path d="' + partD + '" fill="none" stroke="' + detail + '" stroke-width="5" stroke-linecap="round" opacity="0.30"/>' +
        '<path d="' + partD + '" fill="none" stroke="' + skin + '" stroke-width="2.6" stroke-linecap="round"/>';
      return {
        back: panel(-1) + panel(1),
        front: '<path d="' + dome + '" ' + fill + '/>' + grooves + part
      };
    }
    function curlLargeHair(){
      var cy = 92, R = m.hw + 29, hairY = 61, iwL = m.hw - 9, tipY = 176;
      var prof = [[89, iwL], [105, iwL], [121, iwL - 2], [135, iwL - 6],
                  [146, iwL - 14], [156, 26], [166, 22], [176, 21]];
      function innerHalfL(y){
        if (y <= prof[0][0]) return prof[0][1];
        for (var i = 1; i < prof.length; i++){
          if (y <= prof[i][0]){
            var t = (y - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]);
            return prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * t;
          }
        }
        return 21;
      }
      var pts = [[cx - 21, tipY]];
      var aL = 112 * Math.PI / 180;
      var oL = [cx + Math.cos(aL) * R, cy + Math.sin(aL) * R];
      var oR = [cx - Math.cos(aL) * R, oL[1]];
      pts.push([(cx - 21 + oL[0]) / 2, Math.max(tipY, oL[1]) + 2]);
      for (var deg = 112; deg <= 428; deg += 9){
        var rad = deg * Math.PI / 180, off = (pts.length % 2 ? 1 : -1) * 2.9;
        pts.push([cx + Math.cos(rad) * (R + off), cy + Math.sin(rad) * (R + off)]);
      }
      pts.push([(cx + 21 + oR[0]) / 2, Math.max(tipY, oR[1]) + 2]);
      pts.push([cx + 21, tipY]);
      [166, 156, 146, 135, 121, 105, 89].forEach(function(yy, i){
        pts.push([cx + innerHalfL(yy) + (i % 2 ? 1 : -1) * (yy > 150 ? 0.6 : 1.5), yy]);
      });
      for (var i2 = 0; i2 <= 8; i2++){
        var hx = cx + iwL - i2 * (2 * iwL / 8);
        pts.push([hx, hairY + 7 * Math.pow(Math.abs(hx - cx) / iwL, 2) + (i2 % 2 ? 1.7 : -1.7)]);
      }
      [89, 105, 121, 135, 146, 156, 166].forEach(function(yy, i){
        pts.push([cx - innerHalfL(yy) + (i % 2 ? -1 : 1) * (yy > 150 ? 0.6 : 1.5), yy]);
      });
      var texFront = "", texBack = "", row = 0, x, y;
      for (y = cy - R + 16; y < 166; y += 14, row++){
        var dy = y - cy;
        if (Math.abs(dy) >= R - 8) continue;
        var half = Math.sqrt(R * R - dy * dy) - 12;
        for (x = cx - half + (row % 2 ? 8 : 0); x <= cx + half; x += 16){
          if (y > hairY - 4 && Math.abs(x - cx) < innerHalfL(Math.max(89, y)) + 9) continue;
          var a0 = ((row * 137 + Math.round(x) * 53) % 360) * Math.PI / 180;
          var a1 = a0 + Math.PI * 1.5;
          var arc = '<path d="M' + num(x + Math.cos(a0) * 8) + ' ' + num(y + Math.sin(a0) * 8) +
            'A8 8 0 1 1 ' + num(x + Math.cos(a1) * 8) + ' ' + num(y + Math.sin(a1) * 8) +
            '" ' + line + ' stroke-width="3" opacity="0.34"/>';
          if (y <= 108) texFront += arc; else texBack += arc;
        }
      }
      var capProf = [[89, iwL], [105, iwL], [115, iwL], [121, iwL + 1],
                     [126, iwL + 4], [130, iwL + 7]];
      var capPts = [];
      capProf.slice().reverse().forEach(function(p, i){
        capPts.push([cx - p[1] + (i % 2 ? -1 : 1) * 1.2, p[0]]);
      });
      for (var i3 = 0; i3 <= 8; i3++){
        var hx2 = cx - iwL + i3 * (2 * iwL / 8);
        capPts.push([hx2, hairY + 7 * Math.pow(Math.abs(hx2 - cx) / iwL, 2) + (i3 % 2 ? -1.7 : 1.7)]);
      }
      capProf.forEach(function(p, i){
        capPts.push([cx + p[1] + (i % 2 ? 1 : -1) * 1.2, p[0]]);
      });
      function outerPt(deg){
        var k = Math.round((deg - 112) / 9);
        var rad2 = deg * Math.PI / 180, off2 = (k % 2 ? 1 : -1) * 2.9;
        return [cx + Math.cos(rad2) * (R + off2), cy + Math.sin(rad2) * (R + off2)];
      }
      var oEndR = outerPt(391), oEndL = outerPt(148);
      [0.33, 0.66].forEach(function(t, i){
        capPts.push([cx + (iwL + 7) + (oEndR[0] - (cx + iwL + 7)) * t,
                     130 + (oEndR[1] - 130) * t + (i % 2 ? -1.6 : 2.2)]);
      });
      for (var deg2 = 391; deg2 >= 148; deg2 -= 9) capPts.push(outerPt(deg2));
      [0.34, 0.67].forEach(function(t, i){
        capPts.push([oEndL[0] + ((cx - iwL - 7) - oEndL[0]) * t,
                     oEndL[1] + (130 - oEndL[1]) * t + (i % 2 ? -1.6 : 2.2)]);
      });
      function neckLobe(side){
        var lp = [[cx + side * 12, 138], [cx + side * 30, 143], [cx + side * 39, 154],
                  [cx + side * 38, 165], [cx + side * 30, 173], [cx + side * 19, 177],
                  [cx + side * 13, 168]];
        return '<path d="' + smoothClosed(lp) + '" ' + fill + '/>';
      }
      return {
        back: '<path d="' + smoothClosed(pts) + '" ' + fill + '/>' + texBack +
              neckLobe(-1) + neckLobe(1),
        front: '<path d="' + smoothClosed(capPts) + '" ' + fill + '/>' + texFront
      };
    }
    function curlHair(size){
      if (size === "l") return curlLargeHair();
      var P = {
        s: { out:5,            topOff:8,            bottom:100, iw:m.hw - 9,  hairY:62, amp:3,   arcR:6 },
        m: { out:13, topOff:16, bottom:126, iw:m.hw - 11, hairY:59, amp:3.8, arcR:7 }
      }[size];
      var rx = m.hw + P.out, topY = top - P.topOff, hairY = P.hairY;
      var shoulderY = top + 34, arcRy = shoulderY - topY;
      var pts = [], x, y, a;
      function sc(scale){ return (pts.length % 2 ? 1 : -1) * P.amp * scale; }
      function taper(yy){
        var d = P.bottom - yy;
        return d < 16 ? (16 - d) * 0.32 : 0;
      }
      function innerHalf(yy){ return P.iw; }
      for (y = P.bottom; y > shoulderY + 6; y -= 11)
        pts.push([cx - rx + taper(y) + sc(0.55), y]);
      for (a = 180; a >= 0; a -= 10){
        var rad = a * Math.PI / 180, off = sc(0.55);
        pts.push([cx + Math.cos(rad) * (rx + off), shoulderY - Math.sin(rad) * (arcRy + off * 0.7)]);
      }
      for (y = shoulderY + 11; y < P.bottom; y += 11)
        pts.push([cx + rx - taper(y) + sc(0.55), y]);
      pts.push([cx + rx - taper(P.bottom), P.bottom]);
      var ibY = size === "s" ? hairY + 24 : P.bottom - 14;
      var ibX = cx + innerHalf(ibY) + (size === "s" ? 0 : 3);
      var steps = Math.max(2, Math.round((cx + rx - taper(P.bottom) - ibX) / 13));
      for (var i = 1; i <= steps; i++)
        pts.push([cx + rx - taper(P.bottom) + (ibX - (cx + rx - taper(P.bottom))) * i / steps,
                  P.bottom + (ibY - P.bottom) * i / steps + (i < steps ? sc(0.4) : 0)]);
      for (y = ibY - 12; y > hairY + 16; y -= 12)
        pts.push([cx + innerHalf(y) + sc(0.45), y]);
      for (x = cx + P.iw; x >= cx - P.iw; x -= 12)
        pts.push([x, hairY + 7 * Math.pow(Math.abs(x - cx) / P.iw, 2) + sc(0.55)]);
      for (y = hairY + 24; y < ibY; y += 12)
        pts.push([cx - innerHalf(y) + sc(0.45), y]);
      for (i = 1; i < steps; i++)
        pts.push([cx - innerHalf(ibY) - (size === "s" ? 0 : 3) + ((cx - rx + taper(P.bottom)) - (cx - innerHalf(ibY) - (size === "s" ? 0 : 3))) * i / steps,
                  ibY + (P.bottom - ibY) * i / steps + sc(0.4)]);
      var tex = "", row = 0;
      for (y = topY + 16; y < P.bottom - 9; y += 15, row++){
        var half = y < shoulderY
          ? rx * Math.sqrt(Math.max(0, 1 - Math.pow((shoulderY - y) / arcRy, 2)))
          : rx;
        half -= 11 + taper(y) * 0.8;
        for (x = cx - half + (row % 2 ? 8 : 0); x <= cx + half; x += 17){
          if (y > hairY - 4 && Math.abs(x - cx) < P.iw + 8) continue;
          if (y > P.bottom - 24 && Math.abs(x - cx) > rx - 26) continue;
          var a0 = ((row * 137 + Math.round(x) * 53) % 360) * Math.PI / 180;
          var a1 = a0 + Math.PI * 1.5;
          tex += '<path d="M' + num(x + Math.cos(a0) * P.arcR) + ' ' + num(y + Math.sin(a0) * P.arcR) +
            'A' + P.arcR + ' ' + P.arcR + ' 0 1 1 ' +
            num(x + Math.cos(a1) * P.arcR) + ' ' + num(y + Math.sin(a1) * P.arcR) +
            '" ' + line + ' stroke-width="3" opacity="0.34"/>';
        }
      }
      return { back:"", front:'<path d="' + smoothClosed(pts) + '" ' + fill + '/>' + tex };
    }
    function crewHair(){
      var tipY = 114;                  
      var d = "M" + num(L + 4) + " " + tipY +
        "C" + num(L - 1) + " 96 " + num(L - 2) + " 72 " + num(L + 3) + " " + num(top + 26) +
        "C" + num(cx - m.hw * 0.8) + " " + num(top + 7) + " " + num(cx - m.hw * 0.55) + " " + num(top - 3) + " " + cx + " " + num(top - 3) +
        "C" + num(cx + m.hw * 0.55) + " " + num(top - 3) + " " + num(cx + m.hw * 0.8) + " " + num(top + 7) + " " + num(R - 3) + " " + num(top + 26) +
        "C" + num(R + 2) + " 72 " + num(R + 1) + " 96 " + num(R - 4) + " " + tipY +
        "C" + num(R - 7) + " 96 " + num(R - 8) + " 76 " + num(R - 10) + " 64" +
        "C" + num(cx + m.hw * 0.45) + " 59 " + num(cx + 17) + " 62 " + cx + " 67" +
        "C" + num(cx - 17) + " 62 " + num(cx - m.hw * 0.45) + " 59 " + num(L + 10) + " 64" +
        "C" + num(L + 8) + " 76 " + num(L + 7) + " 96 " + num(L + 4) + " " + tipY + "Z";
      var shadeLine = '<path d="M' + num(L + 12) + ' 60' +
        'C' + num(cx - m.hw * 0.45) + ' 55 ' + num(cx - 16) + ' 58 ' + cx + ' 62.5' +
        'C' + num(cx + 16) + ' 58 ' + num(cx + m.hw * 0.45) + ' 55 ' + num(R - 12) + ' 60" ' +
        line + ' stroke-width="3.5" opacity="0.7"/>';
      return '<path d="' + d + '" ' + fill + '/>' + shadeLine;
    }
    switch (state.hair){
      case "bald":
        break;
      case "crew":
        front = crewHair();
        break;
      case "short":
        front = shortHair();
        break;
      case "wavy": {
        var wavy = wavyHair();
        back = wavy.back;
        front = wavy.front;
        break;
      }
      case "long": {
        var long = longHair();
        back = long.back;
        front = long.front;
        break;
      }
      case "curl-s":
      case "curl-m":
      case "curl-l":
      case "curl":
        var curl = curlHair(state.hair === "curl-s" ? "s" :
                            state.hair === "curl-l" ? "l" : "m");
        back = curl.back;
        front = curl.front;
        break;
      case "tuft": {
        function tuftRight(){
          var tcx = R + 1, pts = [];
          for (var a = 0; a < 360; a += 24){
            var rad = a * Math.PI / 180, bump = Math.sin(a * 5 * Math.PI / 180) * 3;
            var inner = Math.max(0, -Math.cos(rad));
            pts.push([tcx + Math.cos(rad) * (12.5 + bump - 3 * inner), 85 + Math.sin(rad) * (27 + bump)]);
          }
          return '<path d="' + smoothClosed(pts) + '" ' + fill + '/>' +
            '<path d="M' + num(tcx - 4) + ' 70q5 15 0 32" ' + line + ' stroke-width="3" opacity="0.32"/>';
        }
        var tuftBase = tuftRight();
        front = '<g transform="translate(240 0) scale(-1 1)">' + tuftBase + '</g>' + tuftBase;
        break;
      }
      case "bun": {
        var bunCy = top - 8;
        front = '<circle cx="' + cx + '" cy="' + num(bunCy) + '" r="19" ' + fill + '/>' +
          '<path d="M' + num(cx - 12) + ' ' + num(bunCy + 4) + 'q12 -13 24 0" ' + line + ' stroke-width="3" opacity="0.4"/>' +
          cap(4, 5, 102, top + 23, top + 38, false) +
          '<path d="M' + num(L + 14) + ' ' + num(top + 30) + 'Q' + cx + ' ' + num(top + 10) + ' ' + num(R - 14) + ' ' + num(top + 30) + '" ' + line + ' stroke-width="3" opacity="0.3"/>';
        break;
      }
      case "space-buns": {
        var brx = 20, bry = 49, bx = m.hw + 13, bcy = 98;
        function bunSide(side){
          var bcx = cx + side * bx;
          return '<ellipse cx="' + num(bcx) + '" cy="' + bcy + '" rx="' + brx + '" ry="' + bry + '" ' + fill + '/>' +
            '<ellipse cx="' + num(bcx) + '" cy="' + bcy + '" rx="' + num(brx * 0.62) + '" ry="' + num(bry * 0.62) + '" ' + line + ' stroke-width="3" opacity="0.4"/>' +
            '<ellipse cx="' + num(bcx) + '" cy="' + bcy + '" rx="' + num(brx * 0.3) + '" ry="' + num(bry * 0.3) + '" ' + line + ' stroke-width="3" opacity="0.4"/>';
        }
        var partCap = '<path d="M' + num(L - 4) + ' 98' +
          'C' + num(L - 4) + ' ' + num(top + 30) + ' ' + num(cx - m.hw * 0.72) + ' ' + num(top - 5) + ' ' + cx + ' ' + num(top - 5) +
          'C' + num(cx + m.hw * 0.72) + ' ' + num(top - 5) + ' ' + num(R + 4) + ' ' + num(top + 30) + ' ' + num(R + 4) + ' 98' +
          'C' + num(R - 6) + ' ' + num(top + 42) + ' ' + num(cx + m.hw * 0.42) + ' ' + num(top + 34) + ' ' + num(cx + 9) + ' ' + num(top + 27) +
          'Q' + cx + ' ' + num(top + 16) + ' ' + num(cx - 9) + ' ' + num(top + 27) +
          'C' + num(cx - m.hw * 0.42) + ' ' + num(top + 34) + ' ' + num(L + 6) + ' ' + num(top + 42) + ' ' + num(L - 4) + ' 98Z" ' + fill + '/>';
        var sweeps =
          '<path d="M' + num(cx - 5) + ' 58C' + num(cx - 20) + ' 48 ' + num(cx - 42) + ' 51 ' + num(cx - 57) + ' 68" ' + line + ' stroke-width="3" opacity="0.32"/>' +
          '<path d="M' + num(cx + 5) + ' 58C' + num(cx + 20) + ' 48 ' + num(cx + 42) + ' 51 ' + num(cx + 57) + ' 68" ' + line + ' stroke-width="3" opacity="0.32"/>';
        var centrePart =
          '<path d="M' + cx + ' 53L' + cx + ' 30" fill="none" stroke="' + detail + '" stroke-width="7" stroke-linecap="round" opacity="0.22"/>' +
          '<path d="M' + cx + ' 53L' + cx + ' 30" fill="none" stroke="' + skin + '" stroke-width="4.5" stroke-linecap="round"/>';
        front = partCap + sweeps + centrePart + bunSide(-1) + bunSide(1);
        break;
      }
    }
    return { back:back, front:front };
  }
function beardLayer(state){
    if (state.age!=="adult"||state.style!=="male"||state.beard==="none") return "";
    var color = HAIR_COLORS[state.hairColor];
    var edge = lum(color) < 0.16 ? shade(color, 0.30) : shade(color, -0.26);
    var detail = lum(color) < 0.16 ? shade(color, 0.38) : shade(color, -0.30);
    var fill = 'fill="' + color + '" stroke="' + edge + '" stroke-width="2.5" stroke-linejoin="round"';
    var line = 'fill="none" stroke="' + detail + '" stroke-linecap="round"';
    function strands(list, width, opacity){
      return list.map(function(d){
        return '<path d="' + d + '" ' + line + ' stroke-width="' + width + '" opacity="' + opacity + '"/>';
      }).join("");
    }
    function classicMoustache(){
      var d = "M120 126.8" +
        "C113 123.8 104 123.2 96 125.2C90 126.7 86.5 129.5 85 134" +
        "C90 131.8 96 130.2 104 129.8C111 129.5 116 129.8 120 130.6" +
        "C124 129.8 129 129.5 136 129.8C144 130.2 150 131.8 155 134" +
        "C153.5 129.5 150 126.7 144 125.2C136 123.2 127 123.8 120 126.8Z";
      return '<path d="' + d + '" ' + fill + '/>' +
        strands(["M100 127.6Q108 126.4 115 128.2", "M140 127.6Q132 126.4 125 128.2"], 2.6, 0.3);
    }
    function walrusMoustache(){
      var d = "M120 126.5" +
        "C127 120.5 140 118.5 150 122C158.5 125 162.5 131 161 137.5" +
        "L155 133L150 137.5L145 132.8L141 132.5L135 136L130.5 132.5" +
        "L126 136.5L120 133" +
        "L114 136.5L109.5 132.5L105 136L99 132.5L95 132.8L90 137.5" +
        "L85 133L79 137.5" +
        "C77.5 131 81.5 125 90 122" +
        "C100 118.5 113 120.5 120 126.5Z";
      return '<path d="' + d + '" ' + fill + '/>' +
        strands(["M128 126Q140 123 150 129", "M112 126Q100 123 90 129",
                 "M131 130.5Q141 129 149 134.5", "M109 130.5Q99 129 91 134.5"], 2.6, 0.3);
    }
    function handlebarMoustache(){
      var d = "M120 125.6" +
        "C123 122.8 125.5 121.2 128.5 120.9" +
        "C133 120.5 138 121.4 142 122.4" +
        "C147 123.6 151 124.2 154 124.2" +
        "C157.5 123.4 159.2 121.4 159.2 118.8" +
        "C159.2 116.9 158.2 115.8 156.9 115.9" +
        "C155.8 116 155.4 116.6 155.9 117.4" +
        "Q154.8 119.6 152.2 118.8Q150.2 118 150.5 116" +
        "C151 113.5 153.5 111 156.5 110" +
        "C160 108.9 163.5 110.8 165.2 114.5" +
        "C166.8 118 166.5 122 164.8 125.2" +
        "C162.8 128.8 159 131 154.9 131.5" +
        "C151 132 148 132.1 145.8 132" +
        "C142 131.8 139 131.4 136.5 131.2" +
        "C133 131 128 130.9 124 131.1" +
        "C122 131.2 120.8 131.3 120 130.7" +
        "C119.2 131.3 118 131.2 116 131.1" +
        "C112 130.9 107 131 103.5 131.2" +
        "C101 131.4 98 131.8 94.2 132" +
        "C92 132.1 89 132 85.1 131.5" +
        "C81 131 77.2 128.8 75.2 125.2" +
        "C73.5 122 73.2 118 74.8 114.5" +
        "C76.5 110.8 80 108.9 83.5 110" +
        "C86.5 111 89 113.5 89.5 116" +
        "Q89.8 118 87.8 118.8Q85.2 119.6 84.1 117.4" +
        "C84.6 116.6 84.2 116 83.1 115.9" +
        "C81.8 115.8 80.8 116.9 80.8 118.8" +
        "C80.8 121.4 82.5 123.4 86 124.2" +
        "C89 124.2 93 123.6 98 122.4" +
        "C102 121.4 107 120.5 111.5 120.9" +
        "C114.5 121.2 117 122.8 120 125.6Z";
      return '<path d="' + d + '" ' + fill + '/>' +
        strands(["M127 125.8Q139 124.8 150 127.2",
                 "M113 125.8Q101 124.8 90 127.2",
                 "M157.5 125.5Q161.5 121.5 160.5 116.5",
                 "M82.5 125.5Q78.5 121.5 79.5 116.5"], 2.6, 0.3);
    }
    if ((state.beard==="walrus"||state.beard==="moustache")) return walrusMoustache();
    if (state.beard === "handlebar") return handlebarMoustache();
    if (state.beard === "goatee"){
      var patch = "M109 158Q109 154 115 153.5L125 153.5Q131 154 131 158" +
        "C132 166 130 174 126 178Q120 180.5 114 178C110 174 108 166 109 158Z";
      return classicMoustache() + '<path d="' + patch + '" ' + fill + '/>' +
        strands(["M114 159C113.5 165 114 171 116 176",
                 "M120 159L120 177",
                 "M126 159C126.5 165 126 171 124 176"], 3, 0.28);
    }
    var cheekTop = "C169 111 162 117.5 154 120.5" +
      "C146 122.5 136 121.8 128 123.2Q120 127.2 112 123.2" +
      "C104 121.8 94 122.5 86 120.5C78 117.5 71 111 67 104Z";
    var mouthWindow = "M92.5 140C92.5 132.5 99 129.3 108 129.8" +
      "Q120 131.3 132 129.8C141 129.3 147.5 132.5 147.5 140" +
      "C147.5 147 140 152.5 120 152.5C100 152.5 92.5 147 92.5 140Z";
    var jawStrands = ["M74 138C74 152 80 164 90 172",
                      "M166 138C166 152 160 164 150 172"];
    if (state.beard === "full"){
      var full = "M67 104C65.5 116 63.5 128 63.5 140" +
        "C63.5 154 67 166 76 174C84 181 94 185 106 186L134 186" +
        "C146 185 156 181 164 174C173 166 176.5 154 176.5 140" +
        "C176.5 128 174.5 116 173 104" + cheekTop;
      return '<path d="' + full + mouthWindow + '" fill-rule="evenodd" ' + fill + '/>' +
        strands(jawStrands.concat([
          "M104 160C103 168 104 176 107 182",
          "M120 160C120 168 120 176 120 183",
          "M136 160C137 168 136 176 133 182"]), 3, 0.28);
    }
    var long = "M67 104C65.5 116 63.5 128 63.5 140" +
      "C63.5 156 66 170 72 182C78 196 86 210 97 219" +
      "C105 225 113 228.5 120 229.5C127 228.5 135 225 143 219" +
      "C154 210 162 196 168 182C174 170 176.5 156 176.5 140" +
      "C176.5 128 174.5 116 173 104" + cheekTop;
    return '<path d="' + long + mouthWindow + '" fill-rule="evenodd" ' + fill + '/>' +
      strands(jawStrands.concat([
        "M84 150C84 176 90 198 100 212",
        "M104 160C103 182 106 202 112 216",
        "M120 162C120 184 120 204 120 220",
        "M136 160C137 182 134 202 128 216",
        "M156 150C156 176 150 198 140 212"]), 3, 0.28);
  }
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
export function avatarLabel(p){
  if(p.age==="none")return "Unchosen avatar";
  const who=(p.age==="adult"?"Adult ":"Child ")+p.style;
  const hair=p.hair==="bald"?"bald":HAIR_LABELS[p.hair]+" "+p.hairColor+" hair";
  const beard=p.beard!=="none"?", "+BEARD_LABELS[p.beard].toLowerCase():"";
  const shirt=p.favorite==="none"?"no Favorite color yet":p.favorite+" shirt";
  return `${who} avatar, ${hair}${beard}, tone ${p.tone} skin, ${shirt}`;
}
function renderParts(p){
  const unchosen=p.age==="none";
  const baseKey=unchosen?"adult-male":p.age+"-"+p.style;
  const skin=unchosen?"#4a7dff":SKIN_TONES[p.tone];
  const fav=unchosen?"#2f5fd0":(p.favorite==="none"?"#000":FAVORITES[p.favorite]);
  let base=BASES[baseKey]
    .replace(/(class="skin-fill"[^>]*?fill=")#[0-9a-f]+(")/g,`$1${skin}$2`)
    .replace(/(class="(?:dv-neck )?skin-shadow"[^>]*?fill=")#[0-9a-f]+(")/g,`$1${shade(skin,-0.16)}$2`)
    .replace('class="shirt-fill" d=',`class="shirt-fill"${(!unchosen&&p.favorite==="white")?' stroke="#aeb6c4" stroke-width="2.5"':""} d=`)
    .replace(/(class="shirt-fill"[^>]*?fill=")#[0-9a-f]+(")/,`$1${fav}$2`)
    .replace(/(class="shirt-shadow"[^>]*?fill=")#[0-9a-f]+(")/,
      `$1${(!unchosen&&p.favorite==="white")?"#c9cfda":shade(fav,-0.18)}$2`);
  if(!(p.hair==="bald"||p.hair==="tuft"))
    base=base.replace(/<ellipse class="bald-shine"[^>]*\/>/,"");
  const layers=unchosen?{back:"",front:""}:hairLayers(p);
  const beard=unchosen?"":beardLayer(p);
  const hc=HAIR_COLORS[p.hairColor];
  const browShade=p.hairColor==="white"?-0.48:((p.hairColor==="blond"||p.hairColor==="grey")?-0.42:-0.28);
  const female=p.style==="female";
  let face=FACE
    .replace('class="dv-brows" fill="none" stroke="#2a1a10" stroke-width="5"',
      `class="dv-brows" fill="none" stroke="${shade(hc,browShade)}" stroke-width="${female?4:5}"`)
    .replace('class="dv-brow-l" d="M85 87 Q97 80 109 86"',
      `class="dv-brow-l" d="${female?"M86 87 Q97 80 108 86":"M85 87 Q97 80 109 86"}"`)
    .replace('class="dv-brow-r" d="M131 86 Q143 80 155 87"',
      `class="dv-brow-r" d="${female?"M132 86 Q143 80 154 87":"M131 86 Q143 80 155 87"}"`)
    .replace('class="dv-nose" d="M121 111 Q127 120 119 125" fill="none" stroke="#b98a2e"',
      `class="dv-nose" d="M121 111 Q127 120 119 125" fill="none" stroke="${shade(skin,p.tone===5?-0.72:-0.38)}"`);
  const adultFemale=p.age==="adult"&&p.style==="female";
  if(!adultFemale)face=face.replace(/<g class="dv-liner"[\s\S]*?<\/g>\s*(?=<!--|<g fill="none" stroke="#2a1a10" stroke-width="5.5")/,"");
  else face=face.replace('style="visibility:hidden"','');
  if(adultFemale)face=face.replaceAll('opacity="0"','opacity="0" style="visibility:hidden"');
  return {base,back:layers.back,front:layers.front,beard,face,fav};
}
// Full bust (builder / pass-the-phone). Neutral expression; animation module
// drives .dv-glance/.dv-blink/.dv-eyelids-*/.dv-mouth-* when attached.
export function avatarSVG(player,opts={}){
  const p=cleanAvatar(player,opts.takenFavorites);
  const r=renderParts(p);
  const size=opts.size?` width="${opts.size}" height="${opts.size}"`:"";
  const label=opts.label===null?' aria-hidden="true"':` role="img" aria-label="${esc(opts.label||avatarLabel(p))}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"${size}${label}>`+
    `<g class="dv-hair-back">${r.back}</g>${r.base}`+
    `<g class="dv-beard">${r.beard}</g><g class="dv-hair-front">${r.front}</g>${r.face}</svg>`;
}
// Tiny in-game tile: head/hair crop on Favorite background (black when
// unchosen / favorite "none", so Blueman isn't blue-on-blue), outline
// so white-on-white / blond-on-amber still read at ~15px.
export function avatarTinySVG(player,opts={}){
  const p=cleanAvatar(player,opts.takenFavorites);
  const r=renderParts(p);
  const base=r.base
    .replace(/<path class="shirt-(?:fill|shadow)"[^>]*\/>/g,"")
    .replace(/<path class="dv-neck skin-shadow"[^>]*\/>/,"");
  const halo=[r.back,r.beard,r.front].map(s=>
    (s.match(/<(?:path|ellipse|circle)\b[^>]*\/>/g)||[])
      .filter(t=>{const f=/fill="([^"]*)"/.exec(t);return f&&f[1]!=="none"&&!/\bopacity=/.test(t);})
      .map(t=>t.replace(/fill="[^"]*"/,'fill="#2e2a26"')
                .replace(/stroke="[^"]*"/,'stroke="#2e2a26"')
                .replace(/stroke-width="[^"]*"/,'stroke-width="11"')
                .replace(/\/?>$/,' stroke-linejoin="round" stroke-linecap="round"/>'))
      .join("")).join("");
  const size=opts.size||15;
  const label=opts.label===null?' aria-hidden="true"':` role="img" aria-label="${esc(opts.label||avatarLabel(p))}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="27 3 186 186" width="${size}" height="${size}"${label}>`+
    `<rect x="27" y="3" width="186" height="186" fill="${p.age==="none"||p.favorite==="none"?"#000":r.fav}"/>`+
    `<g aria-hidden="true">${halo}</g><g class="dv-hair-back">${r.back}</g>${base}`+
    `<g class="dv-beard">${r.beard}</g><g class="dv-hair-front">${r.front}</g>${r.face}</svg>`;
}
// DV1 codec: DV1|name|favorite|age|gender|tone|hair|hairColor|beard
export function encodeAvatar(player){
  const p=cleanAvatar(player);
  if(p.age==="none"||p.favorite==="none")
    throw new Error("Cannot encode an avatar with no Favorite color chosen");
  return ["DV1",encodeURIComponent(p.name),p.favorite,p.age,p.style,
    String(p.tone),p.hair,p.hairColor,p.beard].join("|");
}
// Strict parse. Returns {ok:true,player,favoriteTaken} or {ok:false,error}.
// Legacy beard "moustache" imports as "walrus".
export function parseAvatarCode(raw,takenFavorites=[]){
  const fail=error=>({ok:false,error});
  if(typeof raw!=="string"||!raw.trim())return fail("no code was found");
  const code=raw.trim();
  if(/\s/.test(code))return fail("the code contains spaces (the name must be URI-encoded, e.g. %20 for a space)");
  const parts=code.split("|");
  if(parts.length!==9)return fail("expected 9 |-separated parts, found "+parts.length);
  if(parts[0]!=="DV1")return fail("the code must start with DV1");
  let name;try{name=decodeURIComponent(parts[1]);}
  catch{return fail("the name is not valid URI-encoded text");}
  const canonical=parts[1].replace(/%[0-9a-fA-F]{2}/g,s=>s.toUpperCase());
  if(encodeURIComponent(name)!==canonical)
    return fail("the name must be URI-encoded (e.g. %20 for a space, %7C for a pipe)");
  if(Array.from(name).length>12)return fail("the name is longer than 12 characters");
  if(name!==name.trim()||/[\u0000-\u001f\u007f]/.test(name))
    return fail("the name has leading/trailing spaces or control characters");
  if(!FAVORITES[parts[2]])return fail('unknown Favorite color "'+parts[2].slice(0,24)+'"');
  const age=parts[3],gender=parts[4];
  if(age!=="adult"&&age!=="child")return fail("age must be adult or child");
  if(gender!=="male"&&gender!=="female")return fail("gender must be male or female");
  if(!/^[0-5]$/.test(parts[5]))return fail("tone must be a whole number from 0 to 5");
  if(!HAIR_LABELS[parts[6]])return fail('unknown hair "'+parts[6].slice(0,24)+'"');
  if(!hairOptions(age,gender).includes(parts[6]))
    return fail(HAIR_LABELS[parts[6]]+" hair isn't available for a"+(age==="adult"?"n adult ":" child ")+gender);
  if(!HAIR_COLORS[parts[7]])return fail('unknown hair color "'+parts[7].slice(0,24)+'"');
  const beard=parts[8]==="moustache"?"walrus":parts[8];
  if(!BEARD_ORDER.includes(beard))return fail('unknown beard "'+parts[8].slice(0,24)+'"');
  if(beard!=="none"&&!(age==="adult"&&gender==="male"))return fail("a beard is adult male only");
  const taken=new Set([...(takenFavorites||[])].filter(f=>FAVORITES[f]));
  return {ok:true,favoriteTaken:taken.has(parts[2]),
    player:{name,age,style:gender,tone:Number(parts[5]),hair:parts[6],
      hairColor:parts[7],beard,favorite:parts[2]}};
}
