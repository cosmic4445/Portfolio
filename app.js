(() => {
  const $=id=>document.getElementById(id);
  const defaults=JSON.parse(JSON.stringify(window.PORTFOLIO_CONTENT));
  const storageKey='cuber-portfolio-v2';
  let content={...defaults};
  try {const saved=JSON.parse(localStorage.getItem(storageKey));if(saved&&typeof saved==='object')content={...defaults,...saved};}catch(e){}
  const clone=x=>JSON.parse(JSON.stringify(x));
  function save(){try{localStorage.setItem(storageKey,JSON.stringify(content));return true;}catch(e){return false;}}
  function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
  function username(){return String(content.github||'').trim().replace(/^https?:\/\/(www\.)?github\.com\//i,'').replace(/\/$/,'');}
  function render(){
    document.querySelectorAll('[data-text]').forEach(el=>el.textContent=content[el.dataset.text]??'');
    if(/^#[0-9a-f]{6}$/i.test(content.accent))document.documentElement.style.setProperty('--accent',content.accent);
    $('profileImage').src=content.profileImage||'assets/profile.svg';
    $('profileImage').alt=content.name+'’s profile picture';
    $('emailLink').href='mailto:'+String(content.email).replace(/[\r\n]/g,'');
    $('githubLink').href='https://github.com/'+encodeURIComponent(username());
    document.title=content.name+' — Portfolio';
    document.querySelectorAll('.hero-index').forEach(n=>n.textContent=content.name.toUpperCase()+' / ONLINE');
  }
  $('year').textContent=new Date().getFullYear();
  render();

  let repos=[],shown=0,request=0,started=false;
  function message(text,action){
    const box=node('div','repo-message',text);
    if(action){box.append(document.createTextNode(' '));const retry=node('button','', 'Try again');retry.type='button';retry.onclick=loadRepos;box.append(retry);}
    $('repos').replaceChildren(box);$('moreRepos').hidden=true;
  }
  function card(repo,i){
    const a=node('a','repo-card');a.href=repo.html_url;a.target='_blank';a.rel='noopener noreferrer';
    const body=node('div','repo-body'),title=node('div','repo-title',repo.name);title.append(node('span','','↗'));
    body.append(title,node('p','repo-description',repo.description||'View this project on GitHub.'));
    const tags=node('div','repo-tags');if(repo.language)tags.append(node('span','language',repo.language));
    tags.append(node('span','','☆ '+repo.stargazers_count),node('span','','⑂ '+repo.forks_count));body.append(tags);
    a.append(body);return a;
  }
  function showBatch(){
    if(shown===0)$('repos').replaceChildren();
    const end=Math.min(shown+6,repos.length);
    for(let i=shown;i<end;i++)$('repos').append(card(repos[i],i));
    shown=end;$('moreRepos').hidden=shown>=repos.length;
  }
  $('moreRepos').onclick=showBatch;
  async function loadRepos(){
    const user=username(),id=++request;repos=[];shown=0;
    if(!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(user)){message('Set a valid GitHub username in Customize.');return;}
    message('Loading projects from GitHub…');
    try{
      let all=[],page=1;
      while(page<=10){
        const res=await fetch('https://api.github.com/users/'+encodeURIComponent(user)+'/repos?per_page=100&sort=updated&page='+page,{headers:{Accept:'application/vnd.github+json'}});
        if(!res.ok)throw Error(res.status===404?'User not found':res.status===403||res.status===429?'Rate limited':'GitHub unavailable');
        const batch=await res.json();if(!Array.isArray(batch))throw Error('Invalid response');
        all.push(...batch);if(batch.length<100)break;page++;
      }
      if(id!==request)return;
      const featured=Array.isArray(content.featuredRepositories)?content.featuredRepositories.map(n=>String(n).toLowerCase()):[];
      repos=all.filter(r=>!r.private&&!r.archived&&(featured.length||!r.fork));
      if(featured.length){repos=repos.filter(r=>featured.includes(r.name.toLowerCase())).sort((a,b)=>featured.indexOf(a.name.toLowerCase())-featured.indexOf(b.name.toLowerCase()));}
      if(!repos.length){message('No matching public projects found. Visit the GitHub profile for more.');return;}
      showBatch();
    }catch(e){if(id===request)message(e.message==='User not found'?'GitHub could not find this username.':e.message==='Rate limited'?'GitHub’s request limit was reached. Please try again later.':'Couldn’t load GitHub projects. Check your connection.',true);}
  }

  const intro=$('introScreen'),video=$('introVideo'),site=$('site');
  let timer,leaving=false;
  function finishIntro(){
    if(leaving||intro.hidden)return;
    leaving=true;clearTimeout(timer);video.pause();intro.classList.add('leaving');
    setTimeout(()=>{
      intro.hidden=true;intro.classList.remove('leaving');document.body.classList.remove('intro-active');
      site.inert=false;document.querySelector('.hero-main').style.animation='none';
      void document.querySelector('.hero-main').offsetWidth;document.querySelector('.hero-main').style.animation='';
      if(!started){started=true;loadRepos();setupReveal();}
      leaving=false;
    },280);
  }
  function playIntro(){
    clearTimeout(timer);intro.hidden=false;intro.classList.remove('leaving');document.body.classList.add('intro-active');site.inert=true;
    $('startIntro').hidden=true;video.hidden=false;video.currentTime=0;
    const playing=video.play();
    if(playing)playing.catch(()=>{if(intro.hidden)return;video.hidden=true;$('startIntro').hidden=false;});
    timer=setTimeout(()=>{if(video.paused||video.readyState<2)finishIntro();},12000);
  }
  video.addEventListener('ended',finishIntro);video.addEventListener('error',finishIntro);
  $('startIntro').onclick=()=>{video.hidden=false;$('startIntro').hidden=true;video.play().catch(()=>finishIntro());};
  playIntro();

  function setupReveal(){
    if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
      if(e.isIntersecting){e.target.classList.remove('reveal-pending');e.target.classList.add('reveal-visible');observer.unobserve(e.target);}
    }),{threshold:.06});
    document.querySelectorAll('.section').forEach(s=>{if(s.getBoundingClientRect().top>=innerHeight){s.classList.add('reveal-pending');observer.observe(s);}});
  }
  $('copyDiscord').onclick=async()=>{
    const value=String(content.discord);let copied=false;
    try{await navigator.clipboard.writeText(value);copied=true;}catch(e){
      const input=node('textarea');input.value=value;input.style.position='fixed';input.style.opacity='0';document.body.append(input);input.select();
      try{copied=document.execCommand('copy');}catch(e){}input.remove();
    }
    $('copyLabel').textContent=copied?'Copied':'Copy';
    $('copyStatus').textContent=copied?'Discord username copied.':'Copy this Discord username: '+value;
    setTimeout(()=>$('copyLabel').textContent='Copy',2200);
  };

  let draft;
  const fields=[['name','Name'],['greeting','Greeting'],['introduction','Introduction',true],['github','GitHub username'],['teamName','Team name'],['teamDescription','Team description',true],['email','Email'],['discord','Discord username'],['accent','Accent color']];
  function buildEditor(){
    draft=clone(content);const form=$('editForm');form.replaceChildren();
    fields.forEach(([key,label,multi])=>{
      const wrap=node('label','',label),input=node(multi?'textarea':'input');
      if(!multi)input.type=key==='accent'?'color':'text';
      input.value=draft[key]||'';input.oninput=()=>draft[key]=input.value;wrap.append(input);form.append(wrap);
    });
    const label=node('label','','Featured GitHub repositories (optional, comma-separated)');
    const input=node('input');input.value=(draft.featuredRepositories||[]).join(', ');
    input.oninput=()=>draft.featuredRepositories=input.value.split(',').map(x=>x.trim()).filter(Boolean);label.append(input);form.append(label);
    const photoLabel=node('label','','Profile picture');const photo=node('input');photo.type='file';photo.accept='image/*';
    photo.onchange=async()=>{
      if(!photo.files[0])return;
      try{
        const bitmap=await createImageBitmap(photo.files[0]),canvas=document.createElement('canvas'),scale=Math.min(1,768/Math.max(bitmap.width,bitmap.height));
        canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
        draft.profileImage=canvas.toDataURL('image/webp',.88);$('editorStatus').textContent='Picture ready to save.';
      }catch(e){$('editorStatus').textContent='Couldn’t open that picture.';}
    };
    photoLabel.append(photo);form.append(photoLabel);
  }
  $('editForm').onsubmit=e=>e.preventDefault();
  $('openEditor').onclick=()=>{buildEditor();$('editorStatus').textContent='';$('editor').showModal();};
  $('closeEditor').onclick=()=>$('editor').close();
  $('saveConfig').onclick=()=>{
    if(!String(draft.name).trim()||!String(draft.github).trim()){$('editorStatus').textContent='Enter a name and GitHub username.';return;}
    const changed=content.github!==draft.github||JSON.stringify(content.featuredRepositories)!==JSON.stringify(draft.featuredRepositories);
    content=clone(draft);const stored=save();render();if(changed)loadRepos();
    $('editorStatus').textContent=stored?'Changes saved.':'Changes applied for this session. Export to keep them.';
  };
  $('exportConfig').onclick=()=>{
    const blob=new Blob(['// Replace content.js with this file to publish your edits.\nwindow.PORTFOLIO_CONTENT = '+JSON.stringify(draft,null,2)+';\n'],{type:'text/javascript'});
    const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='content.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('editorStatus').textContent='Exported. Replace the site’s content.js to publish.';
  };
  $('resetConfig').onclick=()=>{
    if(!confirm('Reset all content to the original defaults?'))return;
    content=clone(defaults);save();render();buildEditor();loadRepos();$('editorStatus').textContent='Defaults restored.';
  };
})();
