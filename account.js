/* STRIDE account and revision-aware synchronization. No privileged API keys. */
window.createStrideAccount=function(A){
  const guestKey='stride-online-v1', redirect=location.origin==='https://stride-nine-pied.vercel.app'?'https://stride-nine-pied.vercel.app/':'https://mikevotterlo.github.io/Stride/';
  const authUrl='https://troeznmuccuxvvnnhhtw.supabase.co', publicKey='sb_publishable_sSfTdY1kiidXgnT_bn6hUA_fgX63nfd';
  const oauthStorageKey='stride-social-oauth', oauthRedirect=redirect+'?auth=stride-oauth';
  const callbackUrl=new URL(location.href);
  const isOAuthCallback=callbackUrl.origin+callbackUrl.pathname===redirect &&
    callbackUrl.searchParams.get('auth')==='stride-oauth';
  let createClient, oauthClient;
  const box=document.getElementById('accountBar'), dialog=document.getElementById('accountDialog');
  let client=null,clientPromise=null,user=null,rev=0,base=null,known=false,remote=null,busy=false,loading=true,epoch=0,timer=null,mode='login',recovery=false,activation=null,oauthBusy=false;
  const empty=()=>({paces:{cols:[],rows:[]},trainings:[],weights:[],notified:[],device:A.uid()});
  const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
  const key=()=>user?guestKey+'-account-'+user.id:guestKey;
  function snapshot(d){return {paces:d.paces,trainings:d.trainings,weights:d.weights||[],races:d.races||[],importGroup:d.importGroup==='u20'?'u20':'general'}}
  const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
  const encode=d=>JSON.stringify(canonical(snapshot(d)));
  const normalizeBase=x=>{try{return typeof x==='string'?encode(JSON.parse(x)):null}catch{return null}};
  const json=()=>encode(A.get());
  const dirty=()=>!!user&&json()!==base;
  const meta=()=>{try{localStorage.setItem(key()+'-cloud-meta',JSON.stringify({rev,base,known}))}catch{}};
  function status(msg){box.querySelector('[data-account-status]').textContent=msg}
  function ui(msg){box.querySelector('[data-account-label]').textContent=user?user.email||'Mijn account':'Gastmodus';box.querySelector('[data-account-open]').textContent=user?'Mijn account':'Inloggen / registreren';box.querySelector('[data-account-sync]').hidden=!user;status(msg||(!user?'Gegevens blijven op dit apparaat.':dirty()?'Nog niet gesynchroniseerd.':'Gesynchroniseerd')); }
  function block(v){loading=v;document.querySelector('main').inert=v;document.getElementById('newTop').disabled=v;box.querySelector('[data-account-open]').disabled=v;box.querySelector('[data-account-sync]').disabled=v}
  function saveLocal(){try{localStorage.setItem(key(),JSON.stringify(A.get()));meta()}catch{status('Lokale opslag vol of niet beschikbaar. Exporteer een back-up.');}}
  function use(d){const current=A.get();const safe=A.valid(d)?d:empty();A.switch({...safe,weights:safe.weights||[],notified:safe.notified||[],device:current.device||A.uid()},key());saveLocal();}
  function adopt(row){if(!A.valid(row.snapshot))throw Error('Cloudgegevens zijn ongeldig; lokale gegevens blijven behouden.');rev=Number(row.revision);known=true;base=encode(row.snapshot);remote=null;use(row.snapshot);meta();}
  function dataExists(d){return A.valid(d)&&(d.trainings.length||d.paces.rows.length||(d.weights||[]).length||(d.races||[]).length)}
  async function fetchRow(id){const {data,error}=await client.from('stride_user_data').select('snapshot,revision').eq('user_id',id).maybeSingle();if(error)throw error;return data;}
  function conflict(row){remote=row;status('Synchronisatieconflict — open Mijn account om een versie te kiezen.');}
  function activate(session){
    const id=session?.user?.id||null;
    if(activation&&activation.id===id)return activation.promise;
    if(!loading&&(user?.id||null)===id)return Promise.resolve();
    const task={id,promise:null};activation=task;
    task.promise=activateNow(session).finally(()=>{if(activation===task)activation=null});return task.promise;
  }
  async function activateNow(session){
    const next=session?.user||null;
    const generation=++epoch;clearTimeout(timer);busy=false;remote=null;known=false;base=null;rev=0;block(true);
    A.accountChanged?.(null,null);
    if(!next){const wasUser=!!user;user=null;recovery=false;if(wasUser)use(read(guestKey)||empty());else saveLocal();block(false);ui();return}
    user=next;const k=key(),cached=read(k),m=read(k+'-cloud-meta');
    if(A.valid(cached)){rev=Number.isSafeInteger(m?.rev)&&m.rev>=0?m.rev:0;base=normalizeBase(m?.base);known=m?.known===true;use(cached)}
    else use(empty());
    try{
      const row=await fetchRow(next.id);if(generation!==epoch)return;
      if(row){
        if(!A.valid(row.snapshot))throw Error('Ongeldige cloudgegevens.');
        if(A.valid(cached)&&json()!==base&&Number(row.revision)!==rev)conflict(row);
        else if(A.valid(cached)&&json()!==base&&Number(row.revision)===rev){known=true;meta();}
        else adopt(row);
      }else if(!A.valid(cached)){
        const guest=read(guestKey);
        if(!A.trainerMode?.()&&dataExists(guest)&&confirm('Wil je jouw bestaande gegevens op dit apparaat naar dit nieuwe account kopiëren? De gastgegevens blijven ook bewaard.'))use(guest);
        rev=0;base=null;known=true;meta();
      }else if(rev!==0){conflict({snapshot:snapshot(empty()),revision:0})}
      else{known=true;meta()}
      block(false);ui(remote?'Synchronisatieconflict — open Mijn account.':undefined);
      if(!remote)void sync(true);
    }catch(e){if(generation!==epoch)return;block(false);ui(A.valid(cached)?'Offline of cloud niet bereikbaar. Lokale accountkopie actief.':'Cloud niet bereikbaar. Er worden geen bestaande cloudgegevens overschreven.');}
    finally{if(generation===epoch){A.accountChanged?.(user,client);if(user)void checkUpgrade?.()}}
  }
  async function sync(force=false){
    if(!user||loading||busy||remote||!client)return;
    const generation=epoch,id=user.id;busy=true;
    try{
      if(!navigator.onLine){status('Offline — wijzigingen blijven lokaal.');return}
      if(!known){
        const row=await fetchRow(id);if(generation!==epoch)return;
        if(row){if(dirty()&&json()!==encode(empty())) {conflict(row);return}adopt(row)}
        else{known=true;rev=0;meta()}
      }
      if(dirty()){
        const sent=json(),expected=rev;if(!A.valid(JSON.parse(sent)))throw Error('Ongeldige lokale gegevens; exporteer een back-up.');
        status('Synchroniseren…');
        const {data,error}=await client.rpc('stride_save_snapshot',{p_snapshot:JSON.parse(sent),p_expected_revision:expected});
        if(generation!==epoch)return;
        if(error){if(error.code==='40001'||String(error.message).includes('STRIDE_SYNC_CONFLICT')){const row=await fetchRow(id);if(generation===epoch)conflict(row||{snapshot:snapshot(empty()),revision:0});return}throw error}
        rev=Number(data);base=sent;known=true;meta();status(dirty()?'Nieuwe wijzigingen wachten op synchronisatie.':'Gesynchroniseerd ✓');
      }else if(force||A.safeRefresh()){
        const row=await fetchRow(id);if(generation!==epoch)return;
        if(row&&Number(row.revision)!==rev){
          if(dirty()){conflict(row);return}
          if(A.safeRefresh()||(force&&A.canRefreshManually()&&confirm('Een nieuwere cloudversie ophalen? Niet-opgeslagen invoervelden worden gewist.')))adopt(row);else{status('Nieuwere cloudversie beschikbaar. Sluit je invoervelden en synchroniseer.');return}
        }
        status('Gesynchroniseerd ✓');
      }
    }catch(e){if(generation===epoch)status('Synchronisatie niet gelukt. Gegevens blijven lokaal; probeer opnieuw.')}
    finally{if(generation===epoch)busy=false}
  }
  function changed(){if(!user)return;clearTimeout(timer);meta();if(!remote){status('Wijzigingen lokaal opgeslagen…');timer=setTimeout(()=>sync(),700)}}
  const msg=()=>dialog.querySelector('[data-auth-message]');
  function message(t){msg().textContent=t}
  function show(m='login'){
    mode=m;
    const signed=!!user&&!recovery;
    dialog.querySelector('[data-auth-title]').textContent=signed?'Mijn account':m==='register'?'Account maken':m==='reset'?'Wachtwoord vergeten':m==='password'?'Nieuw wachtwoord':'Inloggen bij STRIDE';
    dialog.querySelector('[data-auth-form]').hidden=signed;
    dialog.querySelector('[data-auth-member]').hidden=!signed;
    dialog.querySelector('[data-auth-email-wrap]').hidden=m==='password';
    dialog.querySelector('[data-auth-password-wrap]').hidden=m==='reset';
    const email=dialog.querySelector('[name=email]'),pass=dialog.querySelector('[name=password]');
    email.required=m!=='password'&&!signed;pass.required=m!=='reset'&&!signed;pass.minLength=m==='login'?1:8;pass.autocomplete=m==='login'?'current-password':'new-password';pass.value='';
    dialog.querySelector('[data-auth-submit]').textContent=m==='register'?'Registreren':m==='reset'?'Stuur herstelmail':m==='password'?'Wachtwoord opslaan':'Inloggen';
    dialog.querySelector('[data-auth-switches]').hidden=m==='password';
    const social=dialog.querySelector('[data-auth-social]');if(social)social.hidden=signed||!['login','register'].includes(m);
    dialog.querySelector('[data-auth-member-email]').textContent=user?.email||'';
    dialog.querySelector('[data-conflict]').hidden=!remote;
    message(remote?'Er is een nieuwere versie op een ander apparaat. Exporteer je lokale gegevens vóór je een versie kiest.':'');
    if(!dialog.open)dialog.showModal();
  }
  function exportLocal(){const url=URL.createObjectURL(new Blob([JSON.stringify(A.get(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='stride-account-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  async function resolve(useRemote){
    if(!remote||busy)return;
    const row=remote;if(!confirm(useRemote?'Cloudversie gebruiken? Lokale wijzigingen worden vervangen. Exporteer ze eerst als je ze wilt bewaren.':'Deze apparaatversie opslaan in de cloud en de andere versie vervangen?'))return;
    if(useRemote){if(!A.valid(row.snapshot)){message('Ongeldige cloudversie; exporteer je lokale back-up.');return}if(row.revision===0){rev=0;base=null;known=true;remote=null;use(row.snapshot);meta();ui();show();await sync(true);return}adopt(row);ui();show();return}
    rev=Number(row.revision);base=encode(row.snapshot);known=true;remote=null;meta();show();await sync(true);
  }
  async function loadClient(){
    if(client)return client;
    if(clientPromise)return clientPromise;
    clientPromise=(async()=>{const lib=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm');
    createClient=lib.createClient;
    client=createClient(authUrl,publicKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:!isOAuthCallback,storageKey:'stride-supabase-auth-v1'}});
    client.auth.onAuthStateChange((event,session)=>{setTimeout(async()=>{if(event==='PASSWORD_RECOVERY'){recovery=true;await activate(session);if(recovery&&user)show('password')}else if(event==='SIGNED_OUT'||event==='SIGNED_IN'||event==='INITIAL_SESSION'){await activate(session)}},0)});
    return client;})();try{return await clientPromise}finally{clientPromise=null}
  }
  // Keep the PKCE verifier in the initiating tab, independently of e-mail links.
  function socialClient(){
    if(!oauthClient)oauthClient=createClient(authUrl,publicKey,{auth:{
      flowType:'pkce',storage:sessionStorage,storageKey:oauthStorageKey,
      persistSession:true,autoRefreshToken:false,detectSessionInUrl:false
    }});
    return oauthClient;
  }
  async function finishSocialSignIn(c,session){
    const params=callbackUrl.searchParams;
    history.replaceState(history.state,'',A.trainerMode?.()?redirect+'?trainer=1':redirect);
    try{
      if(session)return session;
      if(params.has('error')||params.has('error_code')||
        new URLSearchParams(callbackUrl.hash.slice(1)).has('error'))throw Error('OAuth rejected');
      const code=params.get('code');
      if(!code||!sessionStorage.getItem(oauthStorageKey+'-pending'))throw Error('No matching OAuth attempt');
      const exchanged=await socialClient().auth.exchangeCodeForSession(code);
      if(exchanged.error||!exchanged.data.session)throw Error('OAuth exchange failed');
      const {access_token,refresh_token}=exchanged.data.session;
      const result=await c.auth.setSession({access_token,refresh_token});
      if(result.error||!result.data.session)throw Error('Could not establish session');
      return result.data.session;
    }finally{
      sessionStorage.removeItem(oauthStorageKey+'-pending');
      sessionStorage.removeItem(oauthStorageKey+'-code-verifier');
      sessionStorage.removeItem(oauthStorageKey);
      sessionStorage.removeItem('stride-trainer-return');
    }
  }
  async function socialSignIn(provider){
    if(provider!=='google'||user||oauthBusy||!['login','register'].includes(mode))return;
    const buttons=[...dialog.querySelectorAll('[data-auth-provider]')],submit=dialog.querySelector('[data-auth-submit]');
    if(submit.disabled)return;
    oauthBusy=true;buttons.forEach(b=>b.disabled=true);submit.disabled=true;message('Google openen…');
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
      await loadClient();
      const response=await fetch(authUrl+'/auth/v1/settings',{headers:{apikey:publicKey},signal:controller.signal,cache:'no-store'});
      if(!response.ok)throw Error('auth unavailable');
      const settings=await response.json();
      if(!dialog.open||user||!['login','register'].includes(mode))return;
      if(settings.external?.[provider]!==true){message('Inloggen met Google is nog niet geactiveerd. Gebruik voorlopig je e-mailadres en wachtwoord.');return}
      const {data,error}=await socialClient().auth.signInWithOAuth({provider,options:{redirectTo:oauthRedirect,skipBrowserRedirect:true}});
      if(error)throw error;
      const target=new URL(data?.url||'');
      if(target.origin!==new URL(authUrl).origin||target.pathname!=='/auth/v1/authorize')throw Error('unexpected OAuth destination');
      if(!dialog.open||user||!['login','register'].includes(mode))return;
      sessionStorage.setItem(oauthStorageKey+'-pending',provider);
      if(A.trainerMode?.())sessionStorage.setItem('stride-trainer-return','1');
      else sessionStorage.removeItem('stride-trainer-return');
      location.assign(target.href);
    }catch{message('Inloggen met Google lukt op dit moment niet. Probeer opnieuw of gebruik je e-mailadres en wachtwoord.');}
    finally{clearTimeout(timeout);oauthBusy=false;buttons.forEach(b=>b.disabled=false);submit.disabled=false;}
  }
  box.addEventListener('click',e=>{if(e.target.closest('[data-account-open]'))show(recovery?'password':'login');if(e.target.closest('[data-account-sync]')){if(remote)show();else void sync(true)}});
  dialog.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-auth-close')){dialog.close();return}
    if(b.dataset.authProvider){await socialSignIn(b.dataset.authProvider);return}
    if(b.dataset.authMode){show(b.dataset.authMode);return}
    if(b.hasAttribute('data-auth-export')){exportLocal();return}
    if(b.hasAttribute('data-use-cloud')){await resolve(true);return}
    if(b.hasAttribute('data-use-local')){await resolve(false);return}
    if(b.hasAttribute('data-auth-signout')){
      if(busy||loading){message('Synchronisatie is bezig. Probeer opnieuw.');return}
      if(dirty()&&!remote)await sync(true);
      if(dirty()&&!confirm('Er zijn niet-gesynchroniseerde wijzigingen. Je lokale accountkopie blijft bewaard. Toch uitloggen?'))return;
      try{const oldKey=key(),pending=dirty();const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;await activate(null);if(!pending){try{for(const suffix of ['', '-recovery','-damaged','-cloud-meta'])localStorage.removeItem(oldKey+suffix)}catch{}}dialog.close()}catch{message('Uitloggen mislukt. Probeer opnieuw.')}
    }
  });
  dialog.querySelector('[data-auth-form]').addEventListener('submit',async e=>{
    e.preventDefault();e.stopPropagation();const form=e.currentTarget,button=form.querySelector('[data-auth-submit]');if(button.disabled||oauthBusy)return;button.disabled=true;message('Even bezig…');
    try{
      const action=mode,email=form.elements.email.value.trim(),password=form.elements.password.value,c=await loadClient();let result;
      if(action==='register'){result=await c.auth.signUp({email,password,options:{emailRedirectTo:redirect}});if(result.error)throw result.error;if(!result.data.session){message(A.trainerMode?.()?'Bevestig je e-mailadres. Open daarna de trainersomgeving opnieuw om je trainersaccount te activeren.':'Controleer je inbox en bevestig je e-mailadres. Daarna kun je inloggen.');return}}
      else if(action==='reset'){result=await c.auth.resetPasswordForEmail(email,{redirectTo:redirect});if(result.error)throw result.error;message('Als het account bestaat, ontvang je een herstelmail.');return}
      else if(action==='password'){result=await c.auth.updateUser({password});if(result.error)throw result.error;recovery=false;message('Wachtwoord gewijzigd.');dialog.close();return}
      else{result=await c.auth.signInWithPassword({email,password});if(result.error)throw result.error}
      if(result.data.session)await activate(result.data.session);dialog.close();
    }catch(err){message('Niet gelukt: '+(err?.message||'Controleer je internetverbinding en gegevens.'))}
    finally{form.elements.password.value='';button.disabled=false}
  });
  // A visit is one page load, history restoration or standalone app foregrounding.
  function installUpgradeNotice(){
    const next='https://stride-2-0.vercel.app/';
    const pop=document.createElement('dialog');
    pop.id='upgradeStride';pop.setAttribute('aria-labelledby','upgradeTitle');
    pop.innerHTML=`<style>
    #upgradeStride{box-sizing:border-box;width:min(440px,calc(100vw - 28px));max-width:100%;max-height:90dvh;overflow:auto;background:#141517;color:#fafafa;border:1px solid #343539;border-radius:18px;padding:clamp(18px,5vw,28px);margin:auto;text-align:left;box-shadow:0 20px 70px #0005;font:15px/1.45 system-ui,sans-serif}
    #upgradeStride::backdrop{background:#050608bb;backdrop-filter:blur(4px)}
    #upgradeStride .up-logo{color:white;font-weight:950;letter-spacing:-.05em;font-style:italic;font-size:21px;display:flex;align-items:center;gap:8px}
    #upgradeStride .up-logo i{width:26px;height:17px;background:repeating-linear-gradient(90deg,#ff7435 0 6px,transparent 6px 10px);transform:skew(-24deg);margin-left:4px}
    #upgradeStride .up-logo span{color:#ff864c;font-size:16px}
    #upgradeStride h2{color:white;margin:20px 0 10px;font-size:clamp(23px,6vw,29px);line-height:1.12;letter-spacing:-.04em}
    #upgradeStride ol{padding:0 0 0 21px;margin:18px 0}
    #upgradeStride li{margin:10px 0;padding-left:4px}
    #upgradeStride li::marker{font-weight:bold;color:#ff884b}
    #upgradeStride p{font-size:13px;color:#c3c4c9;margin:10px 0 16px}
    #upgradeStride button{display:block;width:100%;padding:12px 6px;font-size:15px;font-weight:650;min-height:45px;border:0;border-radius:9px;color:#eee;background:#292b30}
    #upgradeStride button:first-of-type{background:#ff7435;color:#140e0b;margin-bottom:8px}
    #upgradeStride button:focus-visible{outline:2px solid white;outline-offset:2px}
    </style>
    <div class="up-logo"><i></i>STRIDE <span>2.0</span></div>
    <h2 id="upgradeTitle">Stap over naar Stride 2.0</h2>
    <ol><li>Kies <b>Nu doen</b> om de nieuwe app te openen.</li>
    <li data-step></li><li>Controleer je planning en zet Stride 2.0 op je beginscherm of in je favorieten. Open voortaan die versie.</li></ol>
    <p data-warning></p>
    <button type="button" data-open>Nu doen</button>
    <button type="button" data-later>Herinner me later</button>`;
    document.body.append(pop);
    let pass=0,waiting=false,shownFor=null,hiddenAt=0;
    const cacheKey=id=>'stride-upgraded-v2-'+id;
    const current=()=>user?.id||'guest';
    async function completed(id){
      if(id==='guest'||!client)return false;
      try{if(localStorage.getItem(cacheKey(id))==='1')return true}catch{}
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),4500);
      try{
        const {data:code,error}=await client.rpc('stride_my_upgrade_key').abortSignal(controller.signal);
        if(error||!code||id!==current())return false;
        const response=await fetch('https://njezcozzzewaxkiqnxkv.supabase.co/rest/v1/rpc/stride_upgrade_complete',{
          method:'POST',headers:{apikey:'sb_publishable_6qGLjqEqyMLexq_MK30g2Q_E33Lfj0N','Content-Type':'application/json'},
          credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,body:JSON.stringify({p_lookup:code})
        });
        if(!response.ok||await response.json()!==true)return false;
        try{localStorage.setItem(cacheKey(id),'1')}catch{}
        return true;
      }catch{return false}finally{clearTimeout(timeout)}
    }
    function display(){
      if(!waiting||document.hidden||pop.open||loading||recovery||document.querySelector('dialog[open]'))return;
      waiting=false;
      pop.querySelector('[data-step]').textContent=user?'Kies Inloggen en gebruik hetzelfde Google-account of hetzelfde e-mailadres en wachtwoord als hier.':'Kies Inloggen. Gebruik je bestaande account of kies Account maken als je alleen als gast hebt getraind.';
      pop.querySelector('[data-warning]').textContent=!user?'Gastgegevens blijven op dit apparaat. Maak vóór de overstap een back-up via Instellingen en importeer die in een lege Stride 2.0-planning.': 'Op 17 december zijn de toen bestaande accounts eenmalig overgezet. Latere wijzigingen en lokale gegevens gaan niet automatisch mee. Controleer die voordat je de oude app verwijdert.';
      pop.showModal();
    }
    async function check(force=false){
      const id=current();
      if(!force&&shownFor===id)return;
      if(shownFor!==id&&pop.open)pop.close();
      shownFor=id;waiting=false;
      const run=++pass;
      if(await completed(id)||pass!==run||id!==current())return;
      waiting=true;display();
    }
    pop.querySelector('[data-later]').onclick=()=>pop.close();
    pop.querySelector('[data-open]').onclick=()=>{
      pop.close();
      const url=next+(A.trainerMode?.()?'?trainer=1':'');
      window.open(url,'_blank','noopener,noreferrer');
    };
    document.addEventListener('close',()=>setTimeout(display,0),true);
    window.addEventListener('pageshow',e=>{if(e.persisted)void check(true)});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){hiddenAt=Date.now();return}
      if(hiddenAt&&(navigator.standalone||matchMedia('(display-mode: standalone)').matches)&&!pop.open&&!document.querySelector('dialog[open]'))void check(true);
      else display();
      hiddenAt=0;
    });
    return check;
  }
  let checkUpgrade;
  async function start(){
    block(true);ui('Accountstatus controleren…');
    try{
      const c=await loadClient();
      const {data,error}=await c.auth.getSession();
      if(error)throw error;
      let session=data.session, failed=false;
      if(isOAuthCallback){
        try{session=await finishSocialSignIn(c,session)}catch{failed=true}
      }
      await activate(session);
      if(failed&&!user){
        show();
        message('Aanmelden is afgebroken of verlopen. Probeer opnieuw of gebruik je e-mailadres en wachtwoord.');
      }
    }
    catch{block(false);ui('Accountservice niet bereikbaar. Gastmodus beschikbaar.')}
    checkUpgrade=installUpgradeNotice();void checkUpgrade();
    setInterval(()=>{if(document.visibilityState==='visible')void sync()},20000);
    window.addEventListener('online',()=>void sync());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void sync()});
  }
  return {start,changed,show,isLoading:()=>loading};
};
