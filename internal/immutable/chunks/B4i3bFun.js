import"./DsnmJJEf.js";import{p as W,c as z,f as y,n as j,a as u,b as F,d as v,T as h,q as K,Q as T,R as V,m as d,o as c,j as R,V as k}from"./CJHuM8Ef.js";import{s as J,d as X,a as C}from"./BitwT7C2.js";import{s as Q,r as Z,p as w,i as aa}from"./iOOmO1_N.js";import{I as ea,a as O}from"./DxH46onC.js";import{C as sa}from"./xidj9FV1.js";import{r as ta}from"./DwnrHbXz.js";function ra(a,e){W(e,!0);let s=Z(e,["$$slots","$$events","$$legacy"]);const t=[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]];ea(a,Q({name:"copy"},()=>s,{get iconNode(){return t},children:(r,n)=>{var p=z(),o=y(p);J(o,()=>e.children??j),u(r,p)},$$slots:{default:!0}})),F()}var na=v("<!> Copied",1),oa=v("<!> Copy",1),ia=v('<figure><figcaption class="code-block-head"><span class="legend truncate text-[0.8125rem]! tracking-[0.04em]! normal-case!"> </span> <button type="button" class="key key-sm min-h-8! px-2.5!"><span aria-hidden="true"></span> <!></button></figcaption> <pre class="lcd"><code> </code></pre></figure>');function Da(a,e){let s=w(e,"title",3,""),t=w(e,"class",3,""),r=V(!1),n;async function p(){try{await navigator.clipboard.writeText(e.code),T(r,!0),clearTimeout(n),n=setTimeout(()=>T(r,!1),1600)}catch{}}var o=ia(),m=d(o),g=d(m),$=d(g,!0);c(g);var _=h(g,2);_.__click=p;var E=d(_),G=h(E,2);{var H=i=>{var l=na(),f=y(l);sa(f,{class:"size-3.5","aria-hidden":"true"}),k(),u(i,l)},Y=i=>{var l=oa(),f=y(l);ra(f,{class:"size-3.5","aria-hidden":"true"}),k(),u(i,l)};aa(G,i=>{R(r)?i(H):i(Y,!1)})}c(_),c(m);var b=h(m,2),D=d(b),q=d(D,!0);c(D),c(b),c(o),K(()=>{O(o,1,`code-block ${t()??""}`),C($,s()),O(E,1,`led ${R(r)?"ok":""}`),C(q,e.code)}),u(a,o)}X(["click"]);const Ta=[{id:"stable",label:"Stable"},{id:"dev",label:"Dev"}];function Ra(a){return a.searchParams.get("channel")==="dev"?"dev":"stable"}function ka(a){const e=new URL(window.location.href);a==="dev"?e.searchParams.set("channel","dev"):e.searchParams.delete("channel"),e.href!==window.location.href&&ta(e,{})}const da="ghcr.io/dertyp7214/synara",L=!1;function P(a){return a==="stable"&&L?"latest":"latest-dev"}function Ca(a){return`${da}:${P(a)}`}function wa(a){return a==="stable"&&!L}const ca=`services:
  synara:
    image: ghcr.io/dertyp7214/synara:latest-dev
    ports:
      - "8080:8080"
    environment:
      CLIENT_ID: admin                          # initial admin user (first run)
      CLIENT_SECRET: change-me                  # initial admin password
      JWT_SECRET: change-me-to-a-long-random-string
      DB_URL: jdbc:sqlite:/data/synara.db           # SQLite database file inside the data volume
      # CREDENTIALS_ENCRYPTION_KEY: ""          # openssl rand -base64 32
    volumes:
      - synara_data:/data
      - synara_config:/home/appuser/.config
      - synara_tiddl:/home/appuser/.tiddl
      - synara_backups:/backups
    restart: unless-stopped

volumes:
  synara_data:
  synara_config:
  synara_tiddl:
  synara_backups:
`,la=`services:
  synara:
    image: ghcr.io/dertyp7214/synara:latest-dev
    ports:
      - "8080:8080"
    environment:
      CLIENT_ID: admin                          # initial admin user (first run)
      CLIENT_SECRET: change-me                  # initial admin password
      JWT_SECRET: change-me-to-a-long-random-string
      DB_DRIVER: org.postgresql.Driver
      DB_URL: jdbc:postgresql://db:5432/synara
      DB_USER: postgres
      DB_PASSWORD: change-me-db-password
      # CREDENTIALS_ENCRYPTION_KEY: ""          # openssl rand -base64 32
    volumes:
      - synara_data:/data
      - synara_config:/home/appuser/.config
      - synara_tiddl:/home/appuser/.tiddl
      - synara_backups:/backups
    depends_on:
      db: { condition: service_healthy }
    restart: unless-stopped

  db:
    image: postgres:15
    command: -N 1000                            # Synara opens many connections
    environment:
      POSTGRES_DB: synara
      POSTGRES_PASSWORD: change-me-db-password
    volumes:
      - postgres:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 30s
      start_period: 15s
    restart: unless-stopped

volumes:
  synara_data:
  synara_config:
  synara_tiddl:
  synara_backups:
  postgres:
`,pa=`services:
  synara:
    image: ghcr.io/dertyp7214/synara:latest-dev
    ports: ["8080:8080"]
    environment:
      CLIENT_ID: admin
      CLIENT_SECRET: change-me
      JWT_SECRET: change-me-to-a-long-random-string
      # CREDENTIALS_ENCRYPTION_KEY: ""
      # SERVER_SSL_SUPPORTED: "true"            # if your HTTPS proxy sends no X-Forwarded-Proto
      DB_DRIVER: org.postgresql.Driver
      DB_URL: jdbc:postgresql://db:5432/synara
      DB_USER: postgres
      DB_PASSWORD: change-me-db-password
      REDIS_HOST: redis-cluster
      REDIS_PORT: "7000"
      AUDIO_EMBED_URL: http://audio-embed:8200
      RECSYS_DATA_DIR: /recsys
    volumes:
      - synara_data:/data
      - synara_config:/home/appuser/.config
      - synara_tiddl:/home/appuser/.tiddl
      - synara_backups:/backups
      - recsys_data:/recsys
    depends_on:
      db: { condition: service_healthy }
      redis-cluster: { condition: service_healthy }
    restart: unless-stopped

  db:
    image: postgres:15
    command: -N 1000                            # Synara opens many connections
    environment:
      POSTGRES_DB: synara
      POSTGRES_PASSWORD: change-me-db-password
    volumes: ["postgres:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 30s
      start_period: 15s
    restart: unless-stopped

  redis-cluster:
    image: ghcr.io/dertyp7214/synara-redis-cluster:latest-dev
    environment:
      NODES: "3"
      REPLICAS: "0"
      PORT_START: "7000"
      HOST: redis-cluster
      MAXMEMORY: 1gb
      MAXMEMORY_POLICY: allkeys-lfu
    volumes: ["redis_data:/data"]
    healthcheck:
      test: ["CMD-SHELL", "redis-cli -p 7000 cluster info | grep -q cluster_state:ok"]
      interval: 10s
      start_period: 15s
    restart: unless-stopped

  audio-embed:
    image: ghcr.io/dertyp7214/synara-audio-embed:latest-dev
    volumes: ["synara_data:/data:ro"]
    restart: unless-stopped

  recsys:
    image: ghcr.io/dertyp7214/synara-recsys:latest-dev
    volumes: ["recsys_data:/data"]
    restart: unless-stopped

volumes:
  synara_data:
  synara_config:
  synara_tiddl:
  synara_backups:
  recsys_data:
  postgres:
  redis_data:
`;function S(a,e){const s=P(e);return s==="latest-dev"?a:a.replaceAll(/(ghcr\.io\/dertyp7214\/[a-z-]+):latest-dev/g,`$1:${s}`)}const Oa=a=>S(ca,a),Ia=a=>S(la,a),La=a=>S(pa,a),A="DerTyp7214/Synara",x={stable:"latest-android",dev:"latest-dev-android"},Pa=a=>`https://github.com/${A}/releases/download/${x[a]}/Synara.apk`,N="DerTyp7214/SynaraDesktop",ua=`https://github.com/${N}/releases/download/latest-dev`,B=[{kind:"deb",os:"linux",suffix:"linux-x64.deb",label:"Linux",format:"Debian / Ubuntu",ext:".deb"},{kind:"tar",os:"linux",suffix:"linux-x64.tar.gz",label:"Linux",format:"Portable archive",ext:".tar.gz"},{kind:"msi",os:"windows",suffix:"windows-x64.msi",label:"Windows",format:"Installer",ext:".msi"},{kind:"dmg",os:"macos",suffix:"macos-arm64.dmg",label:"macOS (Apple Silicon)",format:"Disk image",ext:".dmg"}];function Aa(a){return B.find(e=>e.os===a)?.kind??null}const I=null;function xa(a){return a==="stable"&&!0}function M(a){return a==="stable"&&I?I:ua}function Na(a,e){const s=M(a),t={};for(const r of B)t[r.kind]=`${s}/${e}-${r.suffix}`;return t}function Ba(a){return`[synara]
SigLevel = Optional TrustAll
Server = ${M(a)}`}const ma=600*1e3;async function U(a,e){const s=`synara-gh:${a}`;try{const n=JSON.parse(sessionStorage.getItem(s)??"null");if(n&&Date.now()-n.at<ma)return n.data}catch{}const t=await fetch(`https://api.github.com/repos/${a}`,{headers:{Accept:"application/vnd.github+json"},signal:e});if(!t.ok)throw new Error(`GitHub API ${t.status}`);const r=await t.json();try{sessionStorage.setItem(s,JSON.stringify({at:Date.now(),data:r}))}catch{}return r}const ga=(a,e)=>U(`${a}/releases?per_page=20`,e),_a=(a,e,s)=>U(`${a}/releases/tags/${e}`,s);async function Ma(a){return(await _a(N,"latest-dev",a)).assets.filter(t=>t.name.startsWith("Synara-")).map(t=>t.updated_at).sort().at(-1)??null}async function Ua(a){const e=await ga(A,a),s={};for(const t of["stable","dev"]){const r=e.find(n=>n.tag_name===x[t])?.assets.find(n=>n.name==="Synara.apk");r&&(s[t]={updated:r.updated_at,size:r.size})}return s}function $a(a){const e=new Date(a);return Number.isNaN(e.getTime())?"":e.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}function Ga(a){return`${Math.round(a/1024/1024)} MB`}function Ha(){if(typeof navigator>"u")return null;const e=(navigator.userAgentData?.platform??"").toLowerCase(),s=navigator.userAgent.toLowerCase();return e==="android"||s.includes("android")?"android":/iphone|ipad|ipod/.test(s)||s.includes("macintosh")&&navigator.maxTouchPoints>1?"ios":e==="windows"||s.includes("windows")?"windows":e==="macos"||s.includes("mac os")?"macos":e==="linux"||e==="chrome os"||s.includes("linux")||s.includes("x11")?"linux":null}export{Ta as C,B as D,Da as a,Na as b,Ra as c,xa as d,Pa as e,$a as f,Ga as g,Ca as h,wa as i,Ha as j,Ma as k,Ua as l,La as m,Ia as n,Oa as o,Ba as p,Aa as r,P as s,ka as w};
