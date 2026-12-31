import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import './style.css';
import hero from './hero.jpg';
import coffret from './coffret.jpg';

// Clé publique : les données sont protégées par les règles RLS de Supabase.
const db=createClient('https://zrmcidytsdldfxymgjuk.supabase.co','sb_publishable_nLI_GdU84Nd5wBFm30bzqw_uoAQDvKX');
const WA='243845474792';
const prix=n=>Number(n).toLocaleString('fr-FR')+' $';
const wa=t=>`https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
const photo=p=>p.images?.[0]||p.image_url;
const PAY={livraison:'Paiement à la livraison',mpesa:'M-Pesa',airtel:'Airtel Money',orange:'Orange Money'};

function App(){
 const [route,setRoute]=useState(location.hash),[products,setProducts]=useState([]),[cats,setCats]=useState([]),[msg,setMsg]=useState('Chargement…');
 const [cart,setCart]=useState(()=>{try{return JSON.parse(localStorage.cart)||{}}catch{return {}}});
 const load=async()=>{
  const [p,c]=await Promise.all([db.from('products').select('*').order('created_at',{ascending:false}),db.from('categories').select('*').order('name')]);
  setMsg(p.error?'Le catalogue ne répond pas. Vérifiez votre connexion puis rechargez.':'');setProducts(p.data||[]);setCats(c.data||[]);
 };
 useEffect(()=>{load();const h=()=>{setRoute(location.hash);scrollTo(0,0)};addEventListener('hashchange',h);return()=>removeEventListener('hashchange',h)},[]);
 useEffect(()=>{try{localStorage.cart=JSON.stringify(cart)}catch{}},[cart]);
 useEffect(()=>{const {data}=db.auth.onAuthStateChange(e=>{if(e==='PASSWORD_RECOVERY'){sessionStorage.recup='1';location.hash='admin'}});return()=>data.subscription.unsubscribe()},[]);
 const shop=products.filter(p=>p.active);
 const add=(id,n=1)=>setCart(c=>{const max=Math.min(20,shop.find(p=>p.id===id)?.stock||0),q=Math.min(max,(c[id]||0)+n),r={...c,[id]:q};if(q<=0)delete r[id];return r});
 const count=Object.values(cart).reduce((a,b)=>a+b,0);
 const one=route.startsWith('#p-')&&shop.find(p=>p.id===route.slice(3));
 return <>
  <nav><a href="#"><b>DiaSalam</b></a><div><a href="#">Boutique</a><a href="#panier">Panier ({count})</a></div></nav>
  {route==='#admin'?<main><Admin products={products} cats={cats} reload={load}/></main>
  :route==='#suivi'?<main><Suivi/></main>
  :route==='#infos'?<main><Infos/></main>
  :route==='#panier'?<main><Cart shop={shop} cart={cart} add={add} clear={()=>setCart({})} reload={load}/></main>
  :one?<main className="fiche"><div className="photos">{(one.images?.length?one.images:[one.image_url]).filter(Boolean).map(u=><img key={u} src={u} alt={one.name}/>)}</div><div><h2>{one.name}</h2><h3>{prix(one.price)}</h3><p>{one.description}</p>
    <button disabled={one.stock<1} onClick={()=>{add(one.id);location.hash='panier'}}>{one.stock>0?'Ajouter au panier':'Épuisé'}</button>
    <a className="btn" href={wa(`Bonjour, je voudrais commander : ${one.name} (${prix(one.price)})`)}>Commander sur WhatsApp</a></div></main>
  :<Home shop={shop} cats={cats} msg={msg}/>}
  <footer><h3>DiaSalam Élégance</h3><p>Livraison à Kisangani. Commandes partout en RDC.</p><p><a href="#suivi">Suivre ma commande</a> | <a href="#infos">Livraison, paiement et confidentialité</a></p><a href={wa('Bonjour DiaSalam')}>WhatsApp +243 845 474 792</a><br/><a href="https://wa.me/243818616951">WhatsApp +243 818 616 951</a></footer>
  {route!=='#admin'&&<a className="flottant" href={wa('Bonjour DiaSalam')}>WhatsApp</a>}
 </>;
}

function Home({shop,cats,msg}){
 const [cat,setCat]=useState(''),[q,setQ]=useState('');
 const list=shop.filter(p=>(!cat||p.category_id===cat)&&p.name.toLowerCase().includes(q.toLowerCase()));
 const voir=()=>document.getElementById('collection').scrollIntoView({behavior:'smooth'});
 return <>
 <header className="hero">
  <img src={hero} alt="Femme portant un collier et un bracelet à cœurs dorés"/>
  <div><h1>L’élégance à votre portée</h1><p>Des bijoux et accessoires raffinés, livrés à Kisangani et commandés partout en RDC.</p>
   <button className="or" onClick={voir}>Voir la collection</button><a className="btn" href={wa('Bonjour DiaSalam, je voudrais précommander.')}>Précommander sur WhatsApp</a></div>
 </header>
 <ul className="atouts"><li><b>Livraison</b>à Kisangani</li><li><b>Paiement</b>à la livraison ou Mobile Money</li><li><b>Conseil</b>direct sur WhatsApp</li></ul>
 <main id="collection"><h2>La collection</h2>
  <input type="search" aria-label="Rechercher" placeholder="Rechercher un article" value={q} onChange={e=>setQ(e.target.value)}/>
  <div className="chips">{[{id:'',name:'Tout'},...cats].map(c=><button key={c.id} aria-pressed={cat===c.id} onClick={()=>setCat(c.id)}>{c.name}</button>)}</div>
  {msg?<p className="vide">{msg}</p>:!list.length&&<p className="vide">{shop.length?'Aucun article ne correspond à votre recherche.':'La collection arrive bientôt. Les précommandes sont ouvertes sur WhatsApp.'}</p>}
  <div className="grid">{list.map(p=><a className="card" key={p.id} href={'#p-'+p.id}>{photo(p)?<img src={photo(p)} alt={p.name} loading="lazy"/>:<div className="ph"/>}<h3>{p.name}</h3><span>{prix(p.price)}{p.stock<1&&' · Épuisé'}</span></a>)}</div>
 </main>
 <section className="coffret"><img src={coffret} alt="Coffret avec collier, boucles d’oreilles et bracelet à cœurs" loading="lazy"/><div><h2>Une idée cadeau parfaite</h2><p>Collier, boucles d’oreilles et bracelet assortis, en coffret.</p><a className="btn" href={wa('Bonjour, je suis intéressé(e) par le coffret à cœurs.')}>Demander le coffret</a></div></section>
 </>;
}

function Cart({shop,cart,add,clear,reload}){
 const [f,setF]=useState({name:'',phone:'',address:'',pay:'livraison'}),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[done,setDone]=useState('');
 const [code,setCode]=useState(''),[promo,setPromo]=useState(null),[info,setInfo]=useState('');
 const appliquer=async()=>{const {data}=await db.rpc('check_promo',{p_code:code});setPromo(data?{code,pct:data}:null);setInfo(data?`Réduction de ${data} % appliquée.`:'Ce code n’est pas valide.')};
 const items=shop.filter(p=>cart[p.id]),total=items.reduce((s,p)=>s+p.price*cart[p.id],0);
 const net=()=>total-Math.round(total*(promo?.pct||0))/100;
 const send=async e=>{e.preventDefault();setBusy(true);setErr('');
  const {data,error}=await db.rpc('create_order',{p_name:f.name,p_phone:f.phone,p_address:f.address,p_payment:f.pay,p_items:items.map(p=>({id:p.id,qty:cart[p.id]})),p_promo:promo?.code||null});
  setBusy(false);if(error)return setErr('Commande non envoyée : '+error.message);
  setDone(`Bonjour, commande ${data.slice(0,8)} de ${f.name} : ${items.map(p=>cart[p.id]+' × '+p.name).join(', ')}. Total ${prix(net())}. ${PAY[f.pay]}.`);clear();reload();
 };
 const field=(k,l)=><input required placeholder={l} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>;
 if(done)return <><h2>Commande enregistrée</h2><p>Numéro de commande : <b>{done.split(' ')[2]}</b>. Notez-le pour <a href="#suivi"><u>suivre votre commande</u></a>.</p><p>Confirmez-la sur WhatsApp. Pour Mobile Money, nous vous indiquerons le numéro de paiement.</p><a className="btn" href={wa(done)}>Confirmer sur WhatsApp</a></>;
 if(!items.length)return <><h2>Votre panier est vide</h2><a className="btn" href="#">Voir la collection</a></>;
 return <><h2>Votre panier</h2>{items.map(p=><div className="row" key={p.id}><span>{p.name}<br/>{prix(p.price)}</span><span><button onClick={()=>add(p.id,-1)}>−</button> {cart[p.id]} <button onClick={()=>add(p.id,1)}>+</button></span></div>)}<input aria-label="Code promo" placeholder="Code promo (facultatif)" value={code} onChange={e=>{setCode(e.target.value.toUpperCase());setPromo(null);setInfo('')}}/><button type="button" disabled={!code} onClick={appliquer}>Appliquer</button><p>{info}</p><h3>Total : {prix(net())}</h3>
  <form onSubmit={send}>{field('name','Nom complet')}{field('phone','Téléphone')}{field('address','Adresse de livraison')}
   <select value={f.pay} onChange={e=>setF({...f,pay:e.target.value})}>{Object.entries(PAY).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
   <p>{err}</p><button disabled={busy}>{busy?'Envoi…':'Valider la commande'}</button></form></>;
}

const EMPTY={name:'',price:'',stock:'',category_id:'',description:'',images:[],active:true};
function Admin({products,cats,reload}){
 const [user,setUser]=useState(null),[log,setLog]=useState({email:'',password:''}),[orders,setOrders]=useState([]),[f,setF]=useState(EMPTY),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
 const admin=user?.app_metadata?.role==='admin';
 useEffect(()=>{db.auth.getSession().then(({data})=>setUser(data.session?.user||null))},[]);
 const loadOrders=()=>db.from('orders').select('*,order_items(quantity,products(name))').order('created_at',{ascending:false}).then(({data})=>setOrders(data||[]));
 useEffect(()=>{if(admin){loadOrders();reload()}},[admin]);
 const login=async e=>{e.preventDefault();const {data,error}=await db.auth.signInWithPassword(log);if(error)return setMsg('E-mail ou mot de passe incorrect.');setMsg('');setUser(data.user)};
 const logout=async()=>{await db.auth.signOut();setUser(null);setOrders([]);reload()};
 if(!admin)return <form onSubmit={login}><h2>Administration</h2><input type="email" placeholder="E-mail" required onChange={e=>setLog({...log,email:e.target.value})}/><input type="password" placeholder="Mot de passe" required onChange={e=>setLog({...log,password:e.target.value})}/><p>{user?'Ce compte n’est pas administrateur.':msg}</p><button>Se connecter</button><button type="button" onClick={async()=>{if(!log.email)return setMsg('Saisissez d’abord votre e-mail.');const {error}=await db.auth.resetPasswordForEmail(log.email,{redirectTo:location.origin});setMsg(error?'Envoi impossible. Réessayez plus tard.':'Consultez votre boîte e-mail.')}}>Mot de passe oublié</button>{user&&<button type="button" onClick={logout}>Se déconnecter</button>}</form>;
 const upload=async e=>{setBusy(true);const urls=[];
  for(const file of e.target.files){const path=crypto.randomUUID()+'.'+file.type.split('/')[1];const {error}=await db.storage.from('produits').upload(path,file);if(error)setMsg('Photo refusée (5 Mo maximum, JPG, PNG ou WebP).');else urls.push(db.storage.from('produits').getPublicUrl(path).data.publicUrl)}
  setF(x=>({...x,images:[...x.images,...urls]}));setBusy(false)};
 const save=async e=>{e.preventDefault();const {created_at,...row}={...f,category_id:f.category_id||null,image_url:f.images[0]||null};
  const {error}=await db.from('products').upsert(row);setMsg(error?'Non enregistré : '+error.message:'Article enregistré.');if(!error){setF(EMPTY);reload()}};
 const status=async(o,s)=>{const {error}=await db.from('orders').update({status:s}).eq('id',o.id);setMsg(error?'Statut non modifié (stock insuffisant ?)':'Statut mis à jour.');loadOrders();reload()};
 const inp=(k,l,t='text')=><input type={t} step="any" min="0" required placeholder={l} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>;
 const sold=orders.filter(o=>['confirmed','delivered'].includes(o.status));
 return <><h2>Tableau de bord</h2><p>Ventes : {prix(sold.reduce((s,o)=>s+Number(o.total),0))}<br/>Commandes : {orders.length}, dont {orders.filter(o=>o.status==='pending').length} en attente<br/>Stock faible (moins de 3) : {products.filter(p=>p.stock<3).length}</p><button onClick={logout}>Se déconnecter</button><MotDePasse/><p role="status">{msg}</p>
  <h2>{f.id?'Modifier l’article':'Nouvel article'}</h2><form onSubmit={save}>{inp('name','Nom')}{inp('price','Prix en dollars','number')}{inp('stock','Stock','number')}
   <select value={f.category_id||''} onChange={e=>setF({...f,category_id:e.target.value})}><option value="">Catégorie</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
   <textarea placeholder="Description" value={f.description||''} onChange={e=>setF({...f,description:e.target.value})}/>
   <label>Photos<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={upload}/></label><div className="vignettes">{f.images.map(u=><button type="button" key={u} aria-label="Retirer cette photo" onClick={()=>setF({...f,images:f.images.filter(x=>x!==u)})}><img src={u} alt=""/>Retirer</button>)}</div>
   <label><input type="checkbox" checked={f.active} onChange={e=>setF({...f,active:e.target.checked})}/> Visible dans la boutique</label><br/><button disabled={busy}>Enregistrer</button>{f.id&&<button type="button" onClick={()=>setF(EMPTY)}>Annuler</button>}</form>
  <Promos/>
  <Categories cats={cats} reload={reload}/>
  <h2>Articles</h2>{products.map(p=><div className="row" key={p.id}><span>{p.name}, {prix(p.price)}, stock {p.stock}</span><button onClick={()=>{setF({...p,images:p.images||[]});scrollTo(0,0)}}>Modifier</button></div>)}
  <h2>Commandes</h2>{orders.map(o=><div key={o.id} className="row" style={{display:'block'}}><b>{o.customer_name}</b>, {o.phone}<br/>{o.address}<br/>{o.order_items.map(i=>i.quantity+' × '+i.products?.name).join(', ')}<br/>N° {o.id.slice(0,8)}, {prix(o.total)}{o.promo_code&&` (code ${o.promo_code})`}, {PAY[o.payment_method]}<div><a className="btn" href={'tel:+'+intl(o.phone)}>Appeler</a><a className="btn" href={`https://wa.me/${intl(o.phone)}?text=${encodeURIComponent(`Bonjour ${o.customer_name}, ici DiaSalam au sujet de votre commande ${o.id.slice(0,8)}.`)}`}>WhatsApp</a></div><label><input type="checkbox" checked={!!o.paid} onChange={async e=>{const {error}=await db.from('orders').update({paid:e.target.checked}).eq('id',o.id);setMsg(error?'Paiement non enregistré.':'Paiement mis à jour.');loadOrders()}}/> Payée</label><select value={o.status} onChange={e=>status(o,e.target.value)}><option value="pending">En attente</option><option value="confirmed">Confirmée</option><option value="delivered">Livrée</option><option value="cancelled">Annulée</option></select></div>)}</>;
}
const ETATS={pending:'En attente de confirmation',confirmed:'Confirmée',delivered:'Livrée',cancelled:'Annulée'};
function Suivi(){
 const [f,setF]=useState({code:'',phone:''}),[res,setRes]=useState('');
 const chercher=async e=>{e.preventDefault();const {data,error}=await db.rpc('track_order',{p_code:f.code,p_phone:f.phone});const o=data?.[0];setRes(error?'Recherche impossible. Réessayez.':o?`${ETATS[o.status]}. Total : ${prix(o.total)}.`:'Aucune commande trouvée avec ces informations.')};
 return <form onSubmit={chercher}><h2>Suivre ma commande</h2><input required placeholder="Numéro de commande (8 caractères)" onChange={e=>setF({...f,code:e.target.value})}/><input required type="tel" placeholder="Téléphone utilisé" onChange={e=>setF({...f,phone:e.target.value})}/><button>Rechercher</button><p role="status">{res}</p></form>;
}
function Infos(){
 return <><h2>Informations</h2><h3>Livraison</h3><p>Nous livrons à Kisangani et prenons les commandes partout en RDC. Les frais et le délai vous sont confirmés sur WhatsApp avant l’envoi.</p><h3>Paiement</h3><p>À la livraison, ou par M-Pesa, Airtel Money ou Orange Money après confirmation de la commande.</p><h3>Vos données</h3><p>Votre nom, votre téléphone et votre adresse servent à traiter et livrer votre commande. Pour les faire corriger ou supprimer, écrivez-nous sur WhatsApp.</p></>;
}
function Promos(){
 const [list,setList]=useState([]),[f,setF]=useState({code:'',percent:''}),[msg,setMsg]=useState('');
 const load=()=>db.from('promo_codes').select('*').order('code').then(({data})=>setList(data||[]));
 useEffect(()=>{load()},[]);
 const save=async row=>{const {error}=await db.from('promo_codes').upsert(row);setMsg(error?'Code refusé : 3 à 20 caractères, réduction de 1 à 90 %.':'Code enregistré.');load()};
 return <><h2>Codes promo</h2><form onSubmit={e=>{e.preventDefault();save({code:f.code.trim().toUpperCase(),percent:Number(f.percent)})}}><input required placeholder="Code, ex. BIENVENUE" value={f.code} onChange={e=>setF({...f,code:e.target.value})}/><input required type="number" min="1" max="90" placeholder="Réduction en %" value={f.percent} onChange={e=>setF({...f,percent:e.target.value})}/><button>Créer</button><p>{msg}</p></form>{list.map(c=><div className="row" key={c.code}><span>{c.code}, −{c.percent} %</span><button onClick={()=>save({...c,active:!c.active})}>{c.active?'Désactiver':'Activer'}</button></div>)}</>;
}
const intl=t=>{const n=t.replace(/\D/g,'').replace(/^00/,'');return n.startsWith('0')?'243'+n.slice(1):n.length===9?'243'+n:n};
function MotDePasse(){
 const [open,setOpen]=useState(()=>sessionStorage.recup==='1'),[v,setV]=useState(''),[msg,setMsg]=useState('');
 const save=async e=>{e.preventDefault();const {error}=await db.auth.updateUser({password:v});setMsg(error?'Refusé : choisissez un autre mot de passe (8 caractères minimum).':'Mot de passe changé.');if(!error){delete sessionStorage.recup;setV('')}};
 if(!open)return <button onClick={()=>setOpen(true)}>Changer le mot de passe</button>;
 return <form onSubmit={save}><input type="password" minLength="8" required placeholder="Nouveau mot de passe" value={v} onChange={e=>setV(e.target.value)}/><button>Enregistrer le mot de passe</button><p>{msg}</p></form>;
}
function Categories({cats,reload}){
 const [name,setName]=useState(''),[edit,setEdit]=useState(null),[msg,setMsg]=useState('');
 const save=async e=>{e.preventDefault();const row={name:name.trim()};const {error}=await(edit?db.from('categories').update(row).eq('id',edit):db.from('categories').insert(row));setMsg(error?'Non enregistrée : ce nom existe peut-être déjà.':'Catégorie enregistrée.');if(!error){setName('');setEdit(null);reload()}};
 return <><h2>Catégories</h2><form onSubmit={save}><input required placeholder="Nom de la catégorie" value={name} onChange={e=>setName(e.target.value)}/><button>{edit?'Renommer':'Ajouter'}</button><p>{msg}</p></form>{cats.map(c=><div className="row" key={c.id}><span>{c.name}</span><button onClick={()=>{setEdit(c.id);setName(c.name)}}>Modifier le nom</button></div>)}</>;
}
createRoot(document.getElementById('root')).render(<App/>);
