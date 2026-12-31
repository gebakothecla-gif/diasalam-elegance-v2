import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import './style.css';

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
 const shop=products.filter(p=>p.active);
 const add=(id,n=1)=>setCart(c=>{const max=Math.min(20,shop.find(p=>p.id===id)?.stock||0),q=Math.min(max,(c[id]||0)+n),r={...c,[id]:q};if(q<=0)delete r[id];return r});
 const count=Object.values(cart).reduce((a,b)=>a+b,0);
 const one=route.startsWith('#p-')&&shop.find(p=>p.id===route.slice(3));
 return <>
  <nav><a href="#"><b>DiaSalam</b></a><div><a href="#">Boutique</a><a href="#panier">Panier ({count})</a></div></nav>
  {route==='#admin'?<main><Admin products={products} cats={cats} reload={load}/></main>
  :route==='#panier'?<main><Cart shop={shop} cart={cart} add={add} clear={()=>setCart({})} reload={load}/></main>
  :one?<main><div className="photos">{(one.images?.length?one.images:[one.image_url]).filter(Boolean).map(u=><img key={u} src={u} alt={one.name}/>)}</div><h2>{one.name}</h2><h3>{prix(one.price)}</h3><p>{one.description}</p>
    <button disabled={one.stock<1} onClick={()=>{add(one.id);location.hash='panier'}}>{one.stock>0?'Ajouter au panier':'Épuisé'}</button>
    <a className="btn" href={wa(`Bonjour, je voudrais commander : ${one.name} (${prix(one.price)})`)}>Commander sur WhatsApp</a></main>
  :<Home shop={shop} cats={cats} msg={msg}/>}
  <footer><h3>DiaSalam Élégance</h3><p>Livraison à Kisangani. Commandes partout en RDC.</p><a href={wa('Bonjour DiaSalam')}>WhatsApp +243 845 474 792</a></footer>
 </>;
}

function Home({shop,cats,msg}){
 const [cat,setCat]=useState(''),[q,setQ]=useState('');
 const list=shop.filter(p=>(!cat||p.category_id===cat)&&p.name.toLowerCase().includes(q.toLowerCase()));
 return <><header className="hero"><h1>L’élégance à votre portée</h1><p>Bijoux, sacs, montres, parfums et accessoires choisis à Kisangani.</p></header>
 <main><h2>La collection</h2><input placeholder="Rechercher un article" value={q} onChange={e=>setQ(e.target.value)}/>
  <select value={cat} onChange={e=>setCat(e.target.value)}><option value="">Toutes les catégories</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
  <p>{msg||(!list.length&&'Aucun article pour le moment.')}</p>
  <div className="grid">{list.map(p=><a className="card" key={p.id} href={'#p-'+p.id}>{photo(p)?<img src={photo(p)} alt={p.name} loading="lazy"/>:<div className="ph"/>}<h3>{p.name}</h3>{prix(p.price)}{p.stock<1&&' · Épuisé'}</a>)}</div></main></>;
}

function Cart({shop,cart,add,clear,reload}){
 const [f,setF]=useState({name:'',phone:'',address:'',pay:'livraison'}),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[done,setDone]=useState('');
 const items=shop.filter(p=>cart[p.id]),total=items.reduce((s,p)=>s+p.price*cart[p.id],0);
 const send=async e=>{e.preventDefault();setBusy(true);setErr('');
  const {data,error}=await db.rpc('create_order',{p_name:f.name,p_phone:f.phone,p_address:f.address,p_payment:f.pay,p_items:items.map(p=>({id:p.id,qty:cart[p.id]}))});
  setBusy(false);if(error)return setErr('Commande non envoyée : '+error.message);
  setDone(`Bonjour, commande ${data.slice(0,8)} de ${f.name} : ${items.map(p=>cart[p.id]+' × '+p.name).join(', ')}. Total ${prix(total)}. ${PAY[f.pay]}.`);clear();reload();
 };
 const field=(k,l)=><input required placeholder={l} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>;
 if(done)return <><h2>Commande enregistrée</h2><p>Confirmez-la sur WhatsApp. Pour Mobile Money, nous vous indiquerons le numéro de paiement.</p><a className="btn" href={wa(done)}>Confirmer sur WhatsApp</a></>;
 if(!items.length)return <><h2>Votre panier est vide</h2><a className="btn" href="#">Voir la collection</a></>;
 return <><h2>Votre panier</h2>{items.map(p=><div className="row" key={p.id}><span>{p.name}<br/>{prix(p.price)}</span><span><button onClick={()=>add(p.id,-1)}>−</button> {cart[p.id]} <button onClick={()=>add(p.id,1)}>+</button></span></div>)}<h3>Total : {prix(total)}</h3>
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
 if(!admin)return <form onSubmit={login}><h2>Administration</h2><input type="email" placeholder="E-mail" required onChange={e=>setLog({...log,email:e.target.value})}/><input type="password" placeholder="Mot de passe" required onChange={e=>setLog({...log,password:e.target.value})}/><p>{user?'Ce compte n’est pas administrateur.':msg}</p><button>Se connecter</button>{user&&<button type="button" onClick={logout}>Se déconnecter</button>}</form>;
 const upload=async e=>{setBusy(true);const urls=[];
  for(const file of e.target.files){const path=crypto.randomUUID()+'.'+file.type.split('/')[1];const {error}=await db.storage.from('produits').upload(path,file);if(error)setMsg('Photo refusée (5 Mo maximum, JPG, PNG ou WebP).');else urls.push(db.storage.from('produits').getPublicUrl(path).data.publicUrl)}
  setF(x=>({...x,images:[...x.images,...urls]}));setBusy(false)};
 const save=async e=>{e.preventDefault();const {created_at,...row}={...f,category_id:f.category_id||null,image_url:f.images[0]||null};
  const {error}=await db.from('products').upsert(row);setMsg(error?'Non enregistré : '+error.message:'Article enregistré.');if(!error){setF(EMPTY);reload()}};
 const status=async(o,s)=>{const {error}=await db.from('orders').update({status:s}).eq('id',o.id);setMsg(error?'Statut non modifié (stock insuffisant ?)':'Statut mis à jour.');loadOrders();reload()};
 const inp=(k,l,t='text')=><input type={t} step="any" min="0" required placeholder={l} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>;
 const sold=orders.filter(o=>['confirmed','delivered'].includes(o.status));
 return <><h2>Tableau de bord</h2><p>Ventes : {prix(sold.reduce((s,o)=>s+Number(o.total),0))}<br/>Commandes : {orders.length}, dont {orders.filter(o=>o.status==='pending').length} en attente<br/>Stock faible (moins de 3) : {products.filter(p=>p.stock<3).length}</p><button onClick={logout}>Se déconnecter</button><p role="status">{msg}</p>
  <h2>{f.id?'Modifier l’article':'Nouvel article'}</h2><form onSubmit={save}>{inp('name','Nom')}{inp('price','Prix en dollars','number')}{inp('stock','Stock','number')}
   <select value={f.category_id||''} onChange={e=>setF({...f,category_id:e.target.value})}><option value="">Catégorie</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
   <textarea placeholder="Description" value={f.description||''} onChange={e=>setF({...f,description:e.target.value})}/>
   <label>Photos<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={upload}/></label><p>{f.images.length} photo(s) {f.images.length>0&&<button type="button" onClick={()=>setF({...f,images:[]})}>Retirer les photos</button>}</p>
   <label><input type="checkbox" checked={f.active} onChange={e=>setF({...f,active:e.target.checked})}/> Visible dans la boutique</label><br/><button disabled={busy}>Enregistrer</button>{f.id&&<button type="button" onClick={()=>setF(EMPTY)}>Annuler</button>}</form>
  <h2>Articles</h2>{products.map(p=><div className="row" key={p.id}><span>{p.name}, {prix(p.price)}, stock {p.stock}</span><button onClick={()=>{setF({...p,images:p.images||[]});scrollTo(0,0)}}>Modifier</button></div>)}
  <h2>Commandes</h2>{orders.map(o=><div key={o.id} className="row" style={{display:'block'}}><b>{o.customer_name}</b>, {o.phone}<br/>{o.address}<br/>{o.order_items.map(i=>i.quantity+' × '+i.products?.name).join(', ')}<br/>{prix(o.total)}, {PAY[o.payment_method]}<select value={o.status} onChange={e=>status(o,e.target.value)}><option value="pending">En attente</option><option value="confirmed">Confirmée</option><option value="delivered">Livrée</option><option value="cancelled">Annulée</option></select></div>)}</>;
}
createRoot(document.getElementById('root')).render(<App/>);
